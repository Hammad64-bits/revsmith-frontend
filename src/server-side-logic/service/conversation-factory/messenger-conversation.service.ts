import { Conversation, ConversationChannel, getConversationManager } from "../../models/conversation.repository";
import { BaseConversation } from "./base.conversation";
import { ConversationDetail } from "../../models/conversation-detail.repository";
import { Message, MessageType } from "../fast-api.rest-api.service";
import { MessengerWebhookMessage } from "../../interface/messenger.message.interface";
import { getRedisClient } from "@/utils/redis.client";
import { ConversationStatus } from "../../models/conversation.repository";
import { getMessengerAccountManager, MessengerAccount } from "../../models/messenger.repository";
import { MessengerRestService, SendMessageParams } from "../messenger-rest.service";
import { MessengerMetadata } from "../fast-api.rest-api.service";
import { uploadMedia } from "@/utils/utils";
import { waitUntil } from "@vercel/functions";
import { NotificationOptions } from "./base.conversation";

export class MessengerConversation extends BaseConversation {
    private messengerPageId: string;
    private senderId: string;
    private messengerAccount: MessengerAccount | null = null;
    messages: Message[] = [];

    constructor( necsessaryData?: { messengerAccount: MessengerAccount, senderId: string } ) {
      super(ConversationChannel.MESSENGER);
      this.messengerAccount = necsessaryData?.messengerAccount || null;
      this.messengerPageId = necsessaryData?.messengerAccount.messenger_page_id || "";
      this.senderId = necsessaryData?.senderId || "";
    }

    private async getMessagesFromRedis() {
        const redis = await getRedisClient();
        const redisData = await redis.get(`messenger:${this.messengerPageId}:${this.senderId}`) 
        const messages = JSON.parse(redisData as string) as MessengerWebhookMessage[]
        return messages;
    }

    private async removeMessagesFromCache(messengerPageId: string,senderId: string,ids:string[]) {
        const redis = await getRedisClient();
        const redisData = await redis.get(`messenger:${messengerPageId}:${senderId}`)
        const messages = JSON.parse(redisData as string) as MessengerWebhookMessage[]
        const filteredMessages = messages.filter((message: MessengerWebhookMessage) => ! ids.includes(message.messageId))
        await redis.set(`messenger:${messengerPageId}:${senderId}`, JSON.stringify(filteredMessages))
    }

    async mapIncomingPayload(): Promise<void> {
        if (! this.messengerAccount) throw new Error("Messenger account not found");

        const messages = await this.getMessagesFromRedis();

        if (! messages.length ) throw new Error(" No messages found"); 

        for (const msg of messages) {
            const { messageType, text, mediaId, mimeType, messageId } = msg;
            const { organization_id: organizationId } = this.messengerAccount;

            if ( messageType === MessageType.TEXT && text ) {
                this.messages.push({
                    channel: this.channel,
                    messageType: msg.messageType,
                    text: msg.text || "",
                    metadata: { id: messageId }
                });
            }

            else if ( [ MessageType.IMAGE, MessageType.AUDIO ].includes(messageType) && mediaId && this.messengerPageId ) {
                const mediaUpload = await uploadMedia({ mediaId,organizationId, mediaType: messageType })
                this.messages.push({
                    channel: this.channel,
                    messageType: messageType,
                    text: text || "",
                    metadata: {
                        id: messageId,
                        mediaId,
                        mime_type: mimeType || "",
                        fileUrl: mediaUpload?.data?.fullPath
                    }
                })
            }
        }
    }
  
    async sendMessageToChannel(detail: ConversationDetail) {
      const conversationManager = getConversationManager(true);
      const messengerAccountManagerAdmin = getMessengerAccountManager(true);
      
      if (! this.messengerAccount ){
        const conversation = await conversationManager.getConversationWithCustomerDetails(detail.conversation_id)
        this.messengerAccount = await messengerAccountManagerAdmin.getMessengerAccountByAgentId( conversation.agent_id )
        this.senderId = conversation.customer.messenger_user_id
      }
  
      const payload: SendMessageParams = {
        recipientId: this.senderId,
        message: detail.message,
        accessToken: this.messengerAccount.access_token,
        pageId: this.messengerPageId
      };

      await MessengerRestService.sendMessage(payload);
    }

    async processIcomingMessages(conversation:Conversation,metadata:object): Promise<ConversationDetail | null > {        
        if (!this.messengerAccount) throw new Error("Messenger account not found");

        if (conversation.status === ConversationStatus.AI) {

            waitUntil(MessengerRestService.markMessageAsRead({
                recipientId: this.senderId,
                accessToken: this.messengerAccount.access_token,
                pageId: this.messengerPageId
            }))

            waitUntil(MessengerRestService.typingOn({
                recipientId: this.senderId,
                accessToken: this.messengerAccount.access_token,
                pageId: this.messengerPageId
            }))
        }

        waitUntil(this.processIncomingMessages(conversation))
        const aiConversationDetail = await this.trasnferMessagesToAI(conversation, conversation.agent_id, metadata)

        if ( conversation.status === ConversationStatus.AI  && aiConversationDetail ) {
            await this.sendMessageToChannel( aiConversationDetail )
            waitUntil(MessengerRestService.typingOff({
                recipientId: this.senderId,
                accessToken: this.messengerAccount.access_token,
                pageId: this.messengerPageId
            }))
        }

        const ids = this.messages.map((message) => {
            const messengerMetadata = message.metadata as MessengerMetadata
            return messengerMetadata.id
        })

        waitUntil(this.removeMessagesFromCache(this.messengerPageId, this.senderId, ids))

        return aiConversationDetail
    }
  
    async sendNotificationToChannel( text: string, conversationId: string, options?:NotificationOptions ) {
        const conversationManager = getConversationManager(true);
        const messengerAccountManagerAdmin = getMessengerAccountManager(true);

        const conversation = await conversationManager.getConversationWithCustomerDetails(conversationId)
        this.messengerAccount = await messengerAccountManagerAdmin.getMessengerAccountByAgentId( conversation.agent_id )
        this.senderId = conversation.customer.messenger_user_id

        await MessengerRestService.sendMessage({
            recipientId: this.senderId,
            message: text,
            accessToken: this.messengerAccount.access_token,
            pageId: this.messengerPageId
        })
    }

    async sendHumanMessageToChannel(detail: ConversationDetail) {
        await Promise.all([
            this.sendMessageToChannel(detail),
            this.saveAndBroadcast(detail)
        ])
    }
}