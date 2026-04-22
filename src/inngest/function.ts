import { conversationService } from '@/server-side-logic/service/conversation.service';
import { inngest } from './client';
import { APISource } from '@/enum/api.channel.enum';
import { conversationHandoffService } from '@/server-side-logic/service/conversation-handoff.service';
import { userService } from '@/server-side-logic/service/user.service';


export const handleWhatsAppMessage = inngest.createFunction(
  {
     id: 'handle-whatsapp-message',
     debounce:{
       key:'event.data.customerPhone',
       period:'3s'
     },
     timeouts:{
      finish:'5m'
     },
     concurrency:{
      limit:1,
      key:'event.data.customerPhone'
     }
    },
  { event: 'whatsapp/message.received' },
  async ({ event }) => {

    const { phoneNumberId, customerPhone, customerName } = event.data;

    if ( !phoneNumberId || !customerPhone) {
      throw new Error('Missing required parameters');
    }
    
    await conversationService.handleWhatsappMessage(phoneNumberId, customerPhone, customerName);
  }
);

export const handleInstagramMessage = inngest.createFunction(
  {
     id: 'handle-instagram-message',
     debounce:{
       key:'event.data.senderId',
       period:'3s'
     },
     timeouts:{
      finish:'5m'
     },
     concurrency:{
      limit:1,
      key:'event.data.senderId'
     }
  },
  { event: 'instagram/message.received' },
    async ({ event }) => {
      const { instagramAccountId, senderId } = event.data;

      if ( !instagramAccountId || !senderId) {
        throw new Error('Missing required parameters');
      }

      await conversationService.handleInstagramMessage(instagramAccountId, senderId);
    }
  );

  export const handleConversationHandover = inngest.createFunction(
    {
      id: 'handle-conversation-handover',
      retries:1,
      concurrency:{
        limit:1,
        key:'event.data.conversationId'
      }
    },
    { event: 'conversation/handover' },
    async ({ event }) => {
      const { conversationId } = event.data;

      await conversationHandoffService.addConversationToQueue(conversationId);
    }
  ); 
  
  export const handleConversationClose = inngest.createFunction(
    {
      id: 'handle-conversation-close',
      retries:2,
      concurrency:{
        limit:1,
        key:'event.data.conversationId'
      }
    },
    { event: 'conversation/close' },
    async ({ event }) => {
      const { conversationId } = event.data;
      await conversationService.changeConversationResolution(conversationId, true, APISource.CRON);
    }
  );


  export const handleConversationFollowUp = inngest.createFunction(
    {
      id: 'handle-conversation-follow-up',
      retries:2,
      concurrency:{
        limit:1,
        key:'event.data.conversationId'
      }
    },
    { event: 'conversation/follow-up' },
    async ({ event }) => {      
      const { conversationId } = event.data;

      await conversationService.sendFollowUpMessageToConversation(conversationId);
    }
  );

  export const handleMessengerMessage = inngest.createFunction(
    {
      id: 'handle-messenger-message',
      retries:2,
      concurrency:{
        limit:1,
        key:'event.data.senderId'
      },
      timeouts:{
        finish:'5m'
      }
    },
    { event: 'messenger/message.received' },
    async ({ event }) => {
      const { senderId, pageId } = event.data;
      await conversationService.handleMessengerMessage( pageId, senderId );
    }
  );


export const handleConversationAcceptance = inngest.createFunction(
    {
      id: 'handle-conversation-acceptance',
      retries:2,
      concurrency:{
        limit:1,
        key:'event.data.userId'
      }
    },
    { event: 'conversation/acceptance' },
    async ({ event }) => {      
      const { conversationId, userId, apiChannel } = event.data;
      await conversationHandoffService.changeStatusToHuman(conversationId,apiChannel,userId);
    }
);