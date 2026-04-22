import { createAdminClient } from "@/../../supabase/server"
import { SupabaseClient } from "@supabase/supabase-js";
import { InstagramAccount } from "./instagram-account.repository";
import { Customer } from "./customer.repository";
import { Conversation } from "./conversation.repository";
import { WhatsappAccount } from "./whatsapp_account.repository";
import { MessengerAccount } from "./messenger.repository";

class RpcService {
    supabase: SupabaseClient;
    constructor() {
        this.supabase = createAdminClient()
    }

    async getConversationsToClose() {
        const { data, error } = await this.supabase.rpc('get_conversations_to_close')
        if (error) throw error
        return data
    }

    async getInstagramConversationDetail(instagramUserId: string, senderId: string) {
        const { data, error } = await this.supabase.rpc('get_ig_context', { p_instagram_user_id: instagramUserId, p_sender_id: senderId })
        if (error) throw error
        return data[0] as unknown as { instagram_account: InstagramAccount, customer:Customer , conversation:Conversation }
    }

    async getWhatsappConversationDetail(phoneNumberId: string, customerPhone: string) {
        const { data, error } = await this.supabase.rpc('get_wa_context', { p_phone_number_id: phoneNumberId, p_customer_phone: customerPhone })
        if (error) throw error
        return data[0] as unknown as { whatsapp_account: WhatsappAccount, customer:Customer , conversation:Conversation }
    }

    async getWidgetConversationDetail( widgetUserId: string, agentId: string) {
        const { data, error } = await this.supabase.rpc('get_widget_context', { p_widget_user_id: widgetUserId, p_agent_id: agentId })
        if (error) throw error
        return data[0] as unknown as { customer:Customer , conversation:Conversation }
    }

    async getMessengerConversationDetail( messengerPageId: string, senderId: string) {
        const { data, error } = await this.supabase.rpc('get_messenger_context', { p_messenger_page_id: messengerPageId, p_sender_id: senderId })
        if (error) throw error
        return data[0] as unknown as { messenger_account: MessengerAccount, customer:Customer , conversation:Conversation }
    }

    async updateUserHandOffCount(userId:string, delta:number){
        await this.supabase.rpc('update_handoff_count', { p_user_id:userId, p_delta:delta });
    }
}

export const rpcService = new RpcService()  