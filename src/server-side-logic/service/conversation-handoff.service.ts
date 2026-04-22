import { ConversationQueue, ConversationQueueStatus, getConversationQueueManager } from "../models/conversation-queue.repository";
import { conversationService } from "./conversation.service";
import { ConversationChannel, ConversationHandoverBy, ConversationStatus } from "../models/conversation.repository";
import { APISource } from "@/enum/api.channel.enum";
import { userService } from "./user.service";
import { supabaseChannels } from "../models/supabase.channels";
import { conversationTagService } from "./conversation-tag.service";
import { ConversationLog, getConversationLogManager, LogAction } from "../models/conversation-transfer-log.repository";
import { User, UserRole, UserStatus  } from "../models/user.repository";
import { inngest } from "@/inngest/client";
import { createAdminClient } from "../../../supabase/server";
import { OfferedConversation } from "../interface/offered-conversation.interface";

interface OfferConversationData {
    userId: string;
    conversationQueue:ConversationQueue;
    organizationId: string;
    timeInSeconds: number;
}

class ConversationHandoffService {

    pickMinUser(availableUsers: User[],usersNotifiedCountMap: Map<string, number>){
        let minUserId: string | null = null;
        let minCount = Infinity;
    
        for (const u of availableUsers) {
          const uid = u.user_id;
        
          const c = usersNotifiedCountMap.get(uid) ?? 0;
          if (c < minCount) {
            minCount = c;
            minUserId = uid;
          }

        }

        return minUserId;
    };

    async addConversationToQueue( conversationId: string ) {
        const conversationQueueManager = getConversationQueueManager(true);
        const conversationLogManager = getConversationLogManager(true);
        const conversation = await conversationService.getConversationById(conversationId);

        if ( ! conversation || conversation.channel === ConversationChannel.PLAYGROUND ) return;

        const { organization_id: organizationId } = conversation;
        await conversationQueueManager.insertConversationQueue(conversationId, organizationId)
        const { totalCapacity, totalCapacityAvailable } = await userService.totalCapacityOfOrganization(organizationId);
    
        const conversationTransferLog: Partial<ConversationLog> = {
            conversation_id: conversationId,
            event_type: LogAction.QUEUED,
            metadata: {
                totalCapacity,
                totalCapacityAvailable
            }
        }
    
        await Promise.all([
            inngest.send({
                name: 'conversation/queue/process',
                data: {
                    organizationId: organizationId
                }
            }),
            conversationService.updateConversation(conversationId, { status: ConversationStatus.HUMAN, handoff_by: ConversationHandoverBy.AI}),
            conversationLogManager.insertConversationLog(conversationTransferLog)
        ]);
    }

    async handleConversationAcceptance( conversationId: string,apiChannel: APISource, userId: string ) {
        await inngest.send({
            name: 'conversation/acceptance',
            data: {
                conversationId,
                userId,
                apiChannel
            }
        });
    }

    async changeStatusToHuman( conversationId: string, apiChannel: APISource, userId: string ) {
        const conversationQueueManager = getConversationQueueManager(true);
        const conversationLogManager = getConversationLogManager(true);
        let handedoffBy: ConversationHandoverBy = ConversationHandoverBy.AI;
        let sendNotificationToChannel: boolean = true;

        let { isAvailable } = await userService.checkIfUserIsAvailable(userId);
        
        if (!isAvailable) throw new Error("User is not available");

        if (apiChannel === APISource.INTERNAL) {
            handedoffBy = ConversationHandoverBy.AI;
            sendNotificationToChannel = false;
        } 

        else if (apiChannel === APISource.USER) {
            handedoffBy = ConversationHandoverBy.HUMAN;
        }

        const conversation = await conversationService.getConversationById(conversationId);

        if (! conversation || conversation.handed_off_to ) throw new Error("Conversation not found");

        const {  channel, organization_id } = conversation;


        const summary = await conversationService.summarizeConversation( conversationId );

        const conversationUpdate = {
            status: ConversationStatus.HUMAN,
            summary: summary.summary,
            sentiment: summary.sentiment,
            handoff_by: handedoffBy,
            handoff_at: new Date(),
            handed_off_to: userId
        };

        const operations = [
            conversationService.updateConversation(conversationId, conversationUpdate),
            ...( sendNotificationToChannel || [ ConversationChannel.WIDGET, ConversationChannel.PLAYGROUND ].includes( channel )
                ?  [ conversationService.sendNotificationToChannel( "Conversation is being handed off to a human", channel, conversationId, organization_id, { apiSource: apiChannel } ) ] : [] ),
            ...summary.tags.map(( tag ) => conversationTagService.tagConversation( conversationId, tag.tagName, tag.subTags, organization_id )),
            userService.updateHandedOffCount(userId, "increment"),
            conversationLogManager.insertConversationLog({ conversation_id: conversationId, to_user_id: userId, event_type: LogAction.PICKED }),
            conversationQueueManager.deleteConversationQueue(conversationId)
        ];

        await Promise.all(operations);

        return conversation;
    }

    async tranferConversation(conversationId: string,toUserId: string, actionExecutorUserId: string ) {
        const conversationLogManager = getConversationLogManager(true);
        
        const [newAssignee, actionExecutor] = await Promise.all([
            userService.checkIfUserIsAvailable(toUserId),
            userService.findUserById(actionExecutorUserId)
        ])
        
        const { isAvailable: isNewAssigneeAvailable, handedOffCount: newAssigneeHandedOffCount } = newAssignee;
        if (! isNewAssigneeAvailable) throw new Error("Assignee is not available");

        if ( ! [ UserRole.ADMIN,UserRole.OWNER ].includes(actionExecutor.role)) {
            throw new Error("Action executor is not authorized to transfer conversations");
        }

        const conversation = await conversationService.getConversationById(conversationId);
        
        if ( ! conversation ) throw new Error("Conversation not found");

        const transferLog: Partial<ConversationLog> = {
            conversation_id: conversationId,
            to_user_id: toUserId,
            event_type: LogAction.REASSIGN,
            actor_id: actionExecutorUserId,
            ...(conversation.handed_off_to && { from_user_id: conversation.handed_off_to })
        }

        if ( ! conversation.handed_off_to ) {
            await this.handleConversationAcceptance(conversationId, APISource.INTERNAL, toUserId);
            await supabaseChannels.TransferNotfication(toUserId, conversationId, actionExecutorUserId)
            return;
        }

        await userService.updateHandedOffCount(conversation.handed_off_to, "decrement");        
        await Promise.all([
            conversationService.updateConversation(conversationId, { handed_off_to: toUserId }),
            userService.updateHandedOffCount(toUserId, "increment"),
            conversationLogManager.insertConversationLog(transferLog),
            supabaseChannels.TransferNotfication(toUserId, conversationId, actionExecutorUserId)
        ]);
    }

    async rejectConversation(conversationId: string,organizationId: string, user: User) { 
        const conversationQueueManager = getConversationQueueManager(true);
        const conversationLogManager = getConversationLogManager(true);

        const { user_id: userId } = user;

        const transferLog: Partial<ConversationLog> = {
            conversation_id: conversationId,
            event_type: user.status === UserStatus.AVAILABLE ? LogAction.OFFERED_EXPIRED : LogAction.OFFERED_CANCELLED,
            to_user_id: userId
        }

        if (user.status === UserStatus.AVAILABLE) {
            await userService.makeUserOffline(userId);
        }

        await conversationQueueManager.updateConversationQueue(conversationId, { status: ConversationQueueStatus.PENDING, last_offered_to: null, cut_off_time: null });
        await conversationLogManager.insertConversationLog(transferLog)
        await inngest.send({
            name: 'conversation/queue/process',
            data: {
                organizationId: organizationId
            }
        })
    }

    async getOfferedConversationByUserId(userId: string){
        const offeredConversations: OfferedConversation[] = [];
        const conversationQueueManager = getConversationQueueManager(true);
        const conversations = await conversationQueueManager.getOfferedConversationByUserId(userId);

        for (const conversation of conversations) {
            offeredConversations.push({
                id: conversation.id,
                conversationId: conversation.conversation_id,
                channel: conversation.conversation.channel,
                customerName: conversation.conversation.customer.name ?? "",
                cutOffTime: conversation.cut_off_time as Date,
            });
        }

        return offeredConversations;
    }

    async createConversationLog(conversationId: string, eventType: LogAction, userId?: string) {
        const conversationLogManager = getConversationLogManager(true);
        const conversationTransferLog: Partial<ConversationLog> = {
            conversation_id: conversationId,
            event_type: eventType,
            ...( userId && { to_user_id: userId })
        }

        await conversationLogManager.insertConversationLog(conversationTransferLog);
    }
}

export const conversationHandoffService = new ConversationHandoffService();


export const processConversationQueueByOrganization = inngest.createFunction(
    {
      id: 'process-conversation-queue-by-organization',
      retries:2,
      concurrency:{
        limit:1,
        key:'event.data.organizationId'
      }
    },
    { event: 'conversation/queue/process' },
    async ({ event }) => {
        const { organizationId } = event.data;
        const conversationQueueManager = getConversationQueueManager(true);
        const usersNotifiedCountMap = new Map<string, number>();
        const usersLimit = new Map<string, number>();
        let availableUsers:User[] = [];
      
        const conversations = await conversationQueueManager.getPendingConversationsByOrganization(organizationId);
          
        let onlineUsers = await userService.findAllAvailableUsers([organizationId]);
      
        if (! onlineUsers.length ) return;
      
        for (const user of onlineUsers) {
          const numberOfOfferedConversations = await conversationQueueManager.getNumberOfOfferedConversationByUserId(user.user_id);
          const availablibity = user.max_conversations_count - ( user.handed_off_count + numberOfOfferedConversations.length );

          if (availablibity > 0) {
            availableUsers.push(user);
          }

          usersLimit.set(user.user_id, availablibity);
          usersNotifiedCountMap.set(user.user_id, 0);
        }

        for (const conversationQueue of conversations) {
          const { conversation_id } = conversationQueue;
          const timeToOfferConversation = conversationQueue.conversation.organization.time_to_offer_conversation;
          const userId = conversationHandoffService.pickMinUser(availableUsers, usersNotifiedCountMap);
          
          if (!userId) continue;
          
          await conversationQueueManager.updateConversationQueue(conversation_id, {
                status: ConversationQueueStatus.OFFERED,
                last_offered_to: userId
            });
        
          await inngest.send({
            name: 'conversation/offer',
            data: {
                userId,
                conversationQueue,
                organizationId,
                timeInSeconds: timeToOfferConversation
            }
          });
      
          const count = usersNotifiedCountMap.get(userId) ?? 0;

          usersNotifiedCountMap.set(userId, count + 1);

          if (count + 1 >= (usersLimit.get(userId) ?? 0)) {
            availableUsers = availableUsers.filter((u) => u.user_id !== userId);
          }
          
        }
    });

export const offerConversation = inngest.createFunction(
    {
      id: 'offer-conversation',
      retries:2,
      concurrency:{
        limit:1,
        key:'event.data.userId'
      }
    },
    { event: 'conversation/offer' },
    async ({ event }) => {      
        const { userId,conversationQueue,organizationId,timeInSeconds } : OfferConversationData  = event.data;
        const conversationQueueManager = getConversationQueueManager(true);
        const conversationLogManager = getConversationLogManager(true);

        const user = await userService.findUserById(userId);

        if ( ! user ) throw new Error("User not found");

        if ( user.status !== UserStatus.AVAILABLE ) {
            await conversationHandoffService.rejectConversation(conversationQueue.conversation_id,organizationId,user);
            return;
        }

        const offeredConversation: OfferedConversation = {
            id: conversationQueue.id,
            conversationId: conversationQueue.conversation_id,
            channel: conversationQueue.conversation.channel,
            customerName: conversationQueue.conversation.customer.name ?? "",
            cutOffTime: new Date(Date.now() + timeInSeconds * 1000),
        }

        await Promise.all([
            supabaseChannels.offerConversationToUser(userId, offeredConversation),
            conversationQueueManager.updateConversationQueue(conversationQueue.conversation_id, { cut_off_time: new Date(Date.now() + timeInSeconds * 1000) }),
            conversationLogManager.insertConversationLog({ conversation_id: conversationQueue.conversation_id, event_type: LogAction.OFFERED, to_user_id: userId })
        ]);
        
        let handoffResolver: (() => void) | null = null;
        let timeoutResolver: (() => void) | null = null;

        const handoffPromise = new Promise<void>((resolve) => {
            handoffResolver = resolve;
        });

        const timeoutPromise = new Promise<void>((resolve) => {
            timeoutResolver = resolve;
            setTimeout(() => resolve(), (timeInSeconds) * 1000);
        });
        const supabase = createAdminClient();

        const channel = supabase.channel(`conversation-handoff-${conversationQueue.conversation_id}`)
            .on("postgres_changes", {
                event: "UPDATE",
                schema: "public",
                table: "conversations",
                filter: `id=eq.${conversationQueue.conversation_id}`
            },
            (payload:any) => {

                const newHandedOffTo = payload.new.handed_off_to;

                if (newHandedOffTo !== null && newHandedOffTo !== undefined) {
                            
                    if (handoffResolver) {
                        handoffResolver();
                    }
                }
            }).subscribe();

        const handoffResolved = await Promise.race([
            handoffPromise.then(() => 'handoff'),
            timeoutPromise.then(() => 'timeout')
        ]);

        supabase.removeChannel(channel);

        if (handoffResolved === 'handoff') {
            return; 
        }

        const m = getConversationQueueManager(true);
        const stillQueued = await m.getConversationQueue(conversationQueue.conversation_id);

        if (stillQueued) {
            await conversationHandoffService.rejectConversation(
                conversationQueue.conversation_id,
                organizationId,
                user
            );
        }
    }
);