import { BaseManager } from "./baseManager";
import { Conversation } from "./conversation.repository";

export enum ConversationQueueStatus {
    PENDING = 'pending',
    OFFERED = 'offered'
}

export interface ConversationQueue {
    id: string;
    conversation_id:string;
    organization_id:string;
    status: ConversationQueueStatus;
    conversation:Conversation;
    last_offered_to: string | null;
    cut_off_time: Date | null;
}

class ConversationQueueManager extends BaseManager<ConversationQueue> {
    tablename = 'conversation_queue';
  
    constructor(isAdmin: boolean = false) {
      super(isAdmin);
    }

    async insertConversationQueue(conversationId: string, organizationId: string ){
        return this.createOne({ conversation_id: conversationId,status: ConversationQueueStatus.PENDING, organization_id: organizationId });
    }

    async updateConversationQueue(conversationId: string, conversationInQueue: Partial<ConversationQueue>){
        return this.update({ conversation_id: conversationId }, conversationInQueue);
    }

    async getConversationQueue(conversationId: string){
        return this.findOne({ conversation_id: conversationId });
    }

    async getNumberOfOfferedConversationByUserId(userId: string){
        return this.findMany({ last_offered_to: userId, status: ConversationQueueStatus.OFFERED });
    }

    async getPendingConversationsByOrganization(organizationId: string){
        const client = await this.getClient();
        
        const { data, error } = await client
            .from(this.tablename)
            .select("*, conversation:conversation_id(id,channel,organization_id,organization:organization_id(id,time_to_offer_conversation),customer!customer_id(id, whatsapp_phone_number, name))")
            .eq("status", ConversationQueueStatus.PENDING)
            .eq("organization_id", organizationId)
            .order("created_at", { ascending: true });
        
        if (error) throw error;

        return data as ConversationQueue[];
    }

    async getOfferedConversationByUserId(userId: string){
        const client = await this.getClient();
        
        const { data, error } = await client
            .from(this.tablename)
            .select("*, conversation:conversation_id(id,organization_id,channel,customer!customer_id(id, whatsapp_phone_number, name))")
            .eq("status", ConversationQueueStatus.OFFERED)
            .eq("last_offered_to", userId)
            .not("cut_off_time","is", null)
        
        if (error) throw error;

        return data as ConversationQueue[];
    }

    async deleteConversationQueue(conversationId: string){
        return this.deleteBy({ conversation_id: conversationId });
    }
  }
  
  export function getConversationQueueManager(isAdmin: boolean = false) {
    const conversationQueueManager = new ConversationQueueManager(isAdmin);
    return conversationQueueManager;
  }