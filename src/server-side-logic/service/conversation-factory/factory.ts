import { ConversationChannel } from "../../models/conversation.repository";
import { BaseConversation } from "./base.conversation";
import { WhatsappConversation } from "./whatsapp-conversation";
import { WidgetConversation } from "./widget.conversation";
import { InstagramConversation } from "./instagram-conversation";
import { MessengerConversation } from "./messenger-conversation.service";
import { InstagramAccount } from "@/server-side-logic/models/instagram-account.repository";
import { WhatsappAccount } from "@/server-side-logic/models/whatsapp_account.repository";
import { MessengerAccount } from "@/server-side-logic/models/messenger.repository";

export class ConversationChannelFactory {
  static create(channel: ConversationChannel, necsessaryData?: unknown): BaseConversation {
    switch (channel) {

      case ConversationChannel.WHATSAPP:

        if (necsessaryData) {
          const { whatsappAccount, customerPhone } = necsessaryData as { whatsappAccount: WhatsappAccount, customerPhone: string };
          if (! whatsappAccount || !customerPhone ) {
            throw new Error("Whatsapp account and customer phone are required");
          }
        }

        return new WhatsappConversation(necsessaryData as { whatsappAccount: WhatsappAccount, customerPhone: string });

      case ConversationChannel.WIDGET:
      case ConversationChannel.PLAYGROUND:
        return new WidgetConversation(channel, necsessaryData as object );

      case ConversationChannel.INSTAGRAM:

        if (necsessaryData) {
          const { instagramAccount, senderId } = necsessaryData as { instagramAccount: InstagramAccount, senderId: string };
          
          if (! instagramAccount || !senderId) {
            throw new Error("Instagram account and sender ID are required");
          }
          
        }

        return new InstagramConversation( necsessaryData as { instagramAccount: InstagramAccount, senderId: string });
      
      case ConversationChannel.MESSENGER:
       
      if (necsessaryData) {
        
        const { messengerAccount, senderId } = necsessaryData as { messengerAccount: MessengerAccount, senderId: string };
          
        if (! messengerAccount || ! senderId) {
            throw new Error("Messenger account and sender ID are required");
        }

      }
        
      return new MessengerConversation(necsessaryData as { messengerAccount: MessengerAccount, senderId: string });


      default:
        throw new Error(`Unsupported channel ${channel}`);

    }
  }
}