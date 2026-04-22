import { SenderDetailType } from "../models/conversation-detail.repository";
import { ConversationDetail } from "../models/conversation-detail.repository";
import {
ConversationStatus,
CreateConversation,
ConversationChannel,
ConversationManager,
ConversationCloser,
getConversationManager,
Conversation
} from "../models/conversation.repository";
import { fastApiRestApiService } from "./fast-api.rest-api.service";
import { CreateInstagramCustomer, Customer, getCustomerManager } from "../models/customer.repository";
import { APISource } from "@/enum/api.channel.enum";
import { getSubscriptionOrganizationManager } from "../models/subscription_organization.repository";
import { BaseConversation } from "./conversation-factory/base.conversation";
import { ConversationChannelFactory } from "./conversation-factory/factory";
import { WhatsappConversation } from "./conversation-factory/whatsapp-conversation";
import { WidgetMessage } from "../interface/widget.message.interface";
import { conversationTagService } from "./conversation-tag.service";
import { agentService } from "./agent.service";
import { inngest } from "@/inngest/client";
import { SendEventOutput } from "inngest/types";
import { rpcService } from "../models/rpc.service";
import { NotificationOptions } from "./conversation-factory/base.conversation";
import { InstagramService } from "./instagram-rest.service";
import { getInstagramAccountManager } from "../models/instagram-account.repository";
import { MessengerRestService } from "./messenger-rest.service";
import { userService } from "./user.service";
import {conversationHandoffService} from "./conversation-handoff.service";
import { LogAction } from "../models/conversation-transfer-log.repository";

class ConversationService {

  async sendNotificationToChannel( message: string, channel: ConversationChannel,conversationId: string,organizationId: string,options: NotificationOptions) {
    const conversationAdapter = ConversationChannelFactory.create(channel);
    
    const conversationDetail: ConversationDetail = {
      conversation_id: conversationId,
      message: message,
      sender_type: SenderDetailType.AI,
      organization_id: organizationId,
    };
    await Promise.all([
      conversationAdapter.sendNotificationToChannel(message,conversationId,options),
      conversationAdapter.saveConversationDetail(conversationDetail),
    ]);
  }

  async getConversationById(conversationId: string): Promise<Conversation> {
    const conversationManager = getConversationManager(true);
    return conversationManager.getConversationById(conversationId);
  }

  async updateConversation(conversationId: string, conversation: Partial<Conversation>) {
    const conversationManager = getConversationManager(true);
    return conversationManager.updateConversation(conversationId, conversation);
  }

  async summarizeConversation(conversationId: string) {
    const { summary, tags, sentiment } = await fastApiRestApiService.summarizeConversation(conversationId);
    return { summary, tags, sentiment };
  }

  async initiateConversation(agentId: string,organizationId: string,metadata: object,conversationAdapter: BaseConversation,customerId?: number) {
    let conversationStatus = ConversationStatus.AI;
    const subscriptionOrganizationManagerAdmin = getSubscriptionOrganizationManager(true);

    const subscriptionOrganization = await subscriptionOrganizationManagerAdmin.getSubscriptionOrganizationByOrganizationId(organizationId);

    if (! subscriptionOrganization) throw new Error("Subscription for organization not found");

    const agent = await agentService.getAgentDetailsById(agentId);
    const { feature_consumption, feature_capacity } = subscriptionOrganization;

    if (feature_consumption.conversations >= feature_capacity.conversations || !agent.is_active ) conversationStatus = ConversationStatus.HUMAN;

    const createConversation: CreateConversation = {
      agent_id: agentId,
      status: conversationStatus,
      organization_id: organizationId,
      channel: conversationAdapter.channel,
      customer_id: customerId,
    };

    const conversationManager = getConversationManager(true);
    const conversation =  await conversationManager.createConversation(createConversation);
    await conversationHandoffService.createConversationLog(conversation.id, LogAction.CREATED)
    const conversationDetail = await conversationAdapter.processIcomingMessages(conversation,metadata);

    if ( ! conversationDetail ) {
      return {
        conversation_id: conversation.id,
        status: conversation.status
      }
    }

    return {
      id: conversationDetail.id,
      conversation_id: conversation.id,
      status: conversation.status,
      message: conversationDetail.message,
      message_type: conversationDetail.message_type,
      structured_response: conversationDetail.structured_response
    };
  }

  async sendMessageToConversation( conversation: Conversation, conversationAdapter: BaseConversation,metadata: object) {
    const conversationDetail = await conversationAdapter.processIcomingMessages(conversation, metadata);

    if (conversation.is_followed_up) {
      const conversationManager = getConversationManager(true);
      await conversationManager.updateConversation(conversation.id, {
        is_followed_up: false,
        is_followed_up_date: null,
      });
    }

    return conversationDetail;
  }

  async handleWidgetMessage( agentId: string, organizationId: string, message: WidgetMessage, widgetUserId: string,metadata: object ) {
    const start = Date.now();
    let customer: Customer | null = null;
    const customerManager = getCustomerManager(true);

    const { conversation, customer: widgetCustomer } = await rpcService.getWidgetConversationDetail(widgetUserId, agentId);

    if (! widgetCustomer) {
      customer = await customerManager.createCustomer({widget_user_id: widgetUserId});
    }

    const customerId = widgetCustomer ? widgetCustomer.id : customer?.id;
    const widgetConversationAdapter = ConversationChannelFactory.create(ConversationChannel.WIDGET,metadata);
    const widgetMessage: WidgetMessage = { ...message, organizationId };
    await widgetConversationAdapter.mapIncomingPayload(widgetMessage);

    if ( ! conversation ) {
      const response = await this.initiateConversation( agentId,organizationId,{},widgetConversationAdapter,customerId);
      return response;
    }

    const response = await this.sendMessageToConversation( conversation, widgetConversationAdapter,metadata );
    console.log("Widget message took", Date.now() - start, "ms");

    if ( ! response ) {
      return {
        conversation_id: conversation.id,
        status: conversation.status
      }
    }

    return response;
  }

  async handlePlaygroundConversations(agentId: string,organizationId: string,message: WidgetMessage,metadata: object,conversationId?: string) {
    const start = Date.now();
    const widgetConversationAdapter = ConversationChannelFactory.create( ConversationChannel.PLAYGROUND,metadata);
    const widgetMessage: WidgetMessage = { ...message, organizationId };
    await widgetConversationAdapter.mapIncomingPayload(widgetMessage);

    if (! conversationId) {
      const response = await this.initiateConversation( agentId,organizationId,{},widgetConversationAdapter);
      return response;
    }

    const conversationManager = getConversationManager(true);
    const conversation = await conversationManager.getConversationById(conversationId);

    const response = await this.sendMessageToConversation(conversation,widgetConversationAdapter,metadata);
    console.log("=== handlePlaygroundConversations ended at",Date.now() - start,"ms");
    return response;
  }

  async handleWhatsappMessage(phoneNumberId: string,customerPhone: string,customerName?: string) {
    let newCustomer: Customer | null = null;
    const customerManager = getCustomerManager(true);
    const { whatsapp_account: whatsappAccount, customer, conversation } = await rpcService.getWhatsappConversationDetail(phoneNumberId,customerPhone);

    if (!customer) {
      newCustomer = await customerManager.upsertAndReturn(
        {
          whatsapp_phone_number: customerPhone,
          whatsapp_phone_number_id: phoneNumberId,
          name: customerName,
        },
        "whatsapp_phone_number_id,whatsapp_phone_number"
      );
    }

    const whatsappConversationAdapter = ConversationChannelFactory.create(ConversationChannel.WHATSAPP, { whatsappAccount, customerPhone }) as WhatsappConversation;
    await whatsappConversationAdapter.mapIncomingPayload();

    if ( ! conversation ) {

      if ( ! whatsappAccount ) throw new Error("Whatsapp account not found");

      const { agent_id, organization_id } = whatsappAccount;
      const customerId = customer ? customer.id : newCustomer?.id;

      const formattedPhoneNumber = await whatsappConversationAdapter.formatPhoneNumberForAgent( customerPhone, agent_id );

      await this.initiateConversation( agent_id,organization_id,{ phone_number: formattedPhoneNumber }, whatsappConversationAdapter,customerId );
      return;
    }

    const formattedPhoneNumber = await whatsappConversationAdapter.formatPhoneNumberForAgent( customerPhone, conversation.agent_id );

    await this.sendMessageToConversation( conversation, whatsappConversationAdapter,{ phone_number: formattedPhoneNumber });
  }

  async handleMessengerMessage(messengerPageId: string, senderId: string) {
    const start = Date.now();
    let newCustomer: Customer | null = null;
    const customerManager = getCustomerManager(true);
    const { messenger_account: messengerAccount, customer, conversation } = await rpcService.getMessengerConversationDetail(messengerPageId,senderId);

    if (!messengerAccount) throw new Error("Messenger account not found");

    if (!customer) {
      const data = await MessengerRestService.getFacebookFirstName(senderId,messengerAccount.access_token);
      if (!data) throw new Error("Failed to fetch Facebook user details");
      const { firstName, lastName } = data;
      newCustomer = await customerManager.upsertAndReturn({ messenger_user_id: senderId, name: `${firstName} ${lastName}` },"messenger_user_id");
    }

    const customerId = newCustomer ? newCustomer.id : customer.id;
    const messengerConversationAdapter = ConversationChannelFactory.create( ConversationChannel.MESSENGER, { messengerAccount, senderId } );
    await messengerConversationAdapter.mapIncomingPayload();

    if (!conversation) {
      const { agent_id, organization_id } = messengerAccount;

      await this.initiateConversation( agent_id, organization_id, { messenger_user_id: senderId }, messengerConversationAdapter, customerId );
      return;
    }

    await this.sendMessageToConversation( conversation, messengerConversationAdapter, { messenger_user_id: senderId });
    console.log("Messenger message took", Date.now() - start, "ms");
  }

  async handleInstagramMessage(instagramAccountId: string, senderId: string) {
    const start = Date.now();
    let newCustomer: Customer | null = null;
    const customerManager = getCustomerManager(true);

    const { instagram_account, customer, conversation } = await rpcService.getInstagramConversationDetail( instagramAccountId,senderId );

    if (!customer) {
      const instagramAccountManager = getInstagramAccountManager(true);
      const instagramAccount = await instagramAccountManager.getInstagramAccountByAccountId(instagramAccountId);
      
      const instagramAccountDetails = await InstagramService.getInstagramAccountDetails({
        accessToken: instagramAccount.access_token,
        instagramAccountId: senderId,
        fields:["name","username"]
      });

      if (!instagramAccountDetails.success) throw new Error("Failed to get Instagram account details");
      const { name } = instagramAccountDetails.data;
      
      const createCustomer: CreateInstagramCustomer = {
        instagram_account_id: senderId,
        name: name,
      };

      newCustomer = await customerManager.createCustomer(createCustomer);
    }

    const customerId = newCustomer ? newCustomer.id : customer.id;
    const instagramConversationAdapter = ConversationChannelFactory.create( ConversationChannel.INSTAGRAM, { instagramAccount: instagram_account, senderId } );
    await instagramConversationAdapter.mapIncomingPayload();

    if (!conversation) {
      await this.initiateConversation( instagram_account.agent_id, instagram_account.organization_id, { instagram_account_id: senderId }, instagramConversationAdapter, customerId );
      return;
    }

    await this.sendMessageToConversation( conversation, instagramConversationAdapter,{ instagram_account_id: senderId });
    console.log("Instagram message took", Date.now() - start, "ms");
  }

  async sendHumanMessageToConversation( conversationId: string, message: string ) { 
    const conversationManager = getConversationManager();
    const conversation =  await conversationManager.getConversationById(conversationId);

    if (!conversation) throw new Error("Conversation not found");

    const { organization_id, status, channel } = conversation;

    if (status !== ConversationStatus.HUMAN) throw new Error("Conversation is not a human conversation");

    const createHumanConversationDetail: ConversationDetail = {
      conversation_id: conversationId,
      message: message,
      sender_type: SenderDetailType.HUMAN,
      organization_id: organization_id,
    };

    const conversationAdapter = ConversationChannelFactory.create(channel);
    await conversationAdapter.sendHumanMessageToChannel(createHumanConversationDetail);

    return createHumanConversationDetail;
  }

  async changeConversationResolution( conversationId: string, isClosed: boolean, apiChannel: APISource ) {
    let manager: ConversationManager = getConversationManager();
    let closedBy: ConversationCloser = ConversationCloser.AI;
    let sendNotificationToChannel: boolean = true;

    if (apiChannel === APISource.INTERNAL) {

      manager = getConversationManager(true);
      closedBy = ConversationCloser.AI;
      sendNotificationToChannel = false;

    }
     else if (apiChannel === APISource.USER) {
      manager = getConversationManager();
      closedBy = ConversationCloser.HUMAN;

    } 
    else if (apiChannel === APISource.CRON) {

      manager = getConversationManager(true);
      closedBy = ConversationCloser.MAX_TIME_REACHED;

    }

    const conversation = await manager.getConversationById(conversationId);
    
    if (!conversation) throw new Error("Conversation not found");

    const { is_closed, channel, organization_id, handed_off_to } = conversation;

    if (is_closed === isClosed) throw new Error( `Conversation is already ${isClosed ? "open" : "closed"}`);

    await manager.updateConversation(conversationId, {
      is_closed: isClosed,
      closed_by: closedBy,
      closed_at: new Date(),
    });

    const summary = await this.summarizeConversation(conversationId);

    const operations = [
      manager.updateConversation(conversationId, {
        summary: summary.summary,
        sentiment: summary.sentiment
      }),
      ...(sendNotificationToChannel ? [ this.sendNotificationToChannel( `Conversation is ${isClosed ? "now closed" : "now open"}`, channel, conversationId, organization_id, { apiSource: apiChannel } ) ] : []),
      ...summary.tags.map((tag) =>
        conversationTagService.tagConversation(conversationId, tag.tagName, tag.subTags, organization_id )),
    ];

    if (isClosed && handed_off_to) {

      await userService.updateHandedOffCount(handed_off_to, "decrement");
      await conversationHandoffService.createConversationLog(conversationId, LogAction.CLOSED, handed_off_to);
      await inngest.send({
        name: 'conversation/queue/process',
        data: {
          organizationId: organization_id
        }
      })      
    }

    await Promise.all(operations);

    if (!isClosed) return conversation;

    return conversation;
  }

  async closeOpenConversation() {
    const openConversations = await rpcService.getConversationsToClose();
    const closeConversationPromises: Promise< SendEventOutput<{ id: string }>>[] = [];
    const followUpConversationPromises: Promise<SendEventOutput<{ id: string }> >[] = [];

    for (const conversation of openConversations) {
      const { id, is_followed_up: isFollowedUp, is_followed_up_date: isFollowedUpDate } = conversation;

      try {

        if (! isFollowedUp) {

          followUpConversationPromises.push( inngest.send({
              name: "conversation/follow-up",
              data: {
                conversationId: id,
              },
            })
          );
          continue;
        }

        const twentyMinutesAgoUTC = new Date(Date.now() - 1000 * 60 * 20);
        const followedUpDate = new Date(isFollowedUpDate);

        if (isFollowedUp && followedUpDate < twentyMinutesAgoUTC) {
          closeConversationPromises.push(
            inngest.send({
              name: "conversation/close",
              data: {
                conversationId: conversation.id,
              },
            })
          );
        }
      } catch (error) {
        continue;
      }
    }

    await Promise.all(closeConversationPromises);
    await Promise.all(followUpConversationPromises);

    return {
      success: true,
      message: "All open conversations have been closed",
    };

  }

  async sendNotificationToConversation( conversationId: string, message: string ) {
    const conversationManager = getConversationManager(true);
    const conversation = await conversationManager.getConversationById(conversationId);

    if (! conversation) throw new Error("Conversation not found");

    const { channel, organization_id } = conversation;

    await this.sendNotificationToChannel( message, channel, conversationId, organization_id, { apiSource: APISource.INTERNAL } ); 
  }

  async getAiConversationsByAgentId(agentId: string) {
    const conversationManager = getConversationManager(true);
    return conversationManager.getOpenAiConversationsByAgentId(agentId);
  }

  async sendFollowUpMessageToConversation(conversationId: string) {
    const conversationManager = getConversationManager(true);
    const conversation = await conversationManager.getConversationById(conversationId);

    if (!conversation) throw new Error("Conversation not found");

    if (conversation.is_followed_up) throw new Error("Conversation is already followed up");

    const { channel, organization_id } = conversation;

    const followUpMessageResponse = await fastApiRestApiService.getFollowUpMessages(conversationId) as { followUpMessage: string };
    const followUpMessage = followUpMessageResponse.followUpMessage;
    await Promise.all([ 
      conversationManager.updateConversation(conversationId, { is_followed_up: true,is_followed_up_date: new Date() }),
      this.sendNotificationToChannel( followUpMessage, channel, conversationId, organization_id, { apiSource: APISource.INTERNAL } ),   
    ]);
  }

  async getOpenConversationsByWidgetUserId( widgetUserId: string, agentId: string ) {
    const conversationManager = getConversationManager(true);
    const conversation =await conversationManager.getOpenConversationsByWidgetUserId(widgetUserId,agentId);

    if (!conversation) return null;

    return {
      conversationId: conversation.id,
      conversation_details: (conversation.conversation_details || []).map(
        (detail) => ({
          message: detail.message,
          sender_type: detail.sender_type,
          created_at: detail.created_at,
          message_type: detail.message_type,
          structured_response: detail.structured_response,
        })
      ),
    };
  }

}

export const conversationService = new ConversationService();