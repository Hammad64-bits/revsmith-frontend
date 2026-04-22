import { Conversation, ConversationChannel, ConversationStatus } from "../../models/conversation.repository";
import { ConversationDetail, SenderDetailType, getConversationDetailManager } from "../../models/conversation-detail.repository";
import { SupabaseEvent, supabaseChannels } from "../../models/supabase.channels";
import { fastApiRestApiService, Message, MessageType, ToolUsed } from "../fast-api.rest-api.service";
import { getConversationDetailToolCallManager } from "../../models/conversation_detail_tool_call.repository";
import { ConversationDetailToolCall } from "../../models/conversation_detail_tool_call.repository";
import { waitUntil } from "@vercel/functions";
import { APISource } from "@/enum/api.channel.enum";
import { randomUUID } from "crypto";
export interface NotificationOptions {
  apiSource?:APISource;
}

export abstract class BaseConversation {
    constructor(public readonly channel: ConversationChannel) {}

    abstract messages: Message[];

    abstract mapIncomingPayload(raw?: unknown): Promise<void>;
    abstract processIcomingMessages(conversation:Conversation,metadata:object): Promise<ConversationDetail | null>;
    abstract sendMessageToChannel(detail: ConversationDetail): Promise<void>;
    abstract sendNotificationToChannel(text: string, conversationId: string, options?:NotificationOptions ): Promise<void>;
    abstract sendHumanMessageToChannel(detail: ConversationDetail): Promise<void>;

    async saveConversationDetail(detail: ConversationDetail, tools_used?: ToolUsed[], sources?: string[] ) {
      const conversationDetailManagerAdmin = getConversationDetailManager(true)
      const conversationDetail = await conversationDetailManagerAdmin.createConversationDetail(detail)

      if (  detail.sender_type === SenderDetailType.AI && tools_used?.length ) {
        await this.createConversationDetailToolCalls( conversationDetail.id as string, tools_used, sources );
      }

      return conversationDetail
    }
  
    protected async saveAndBroadcast(detail: ConversationDetail, tools_used?: ToolUsed[], sources?: string[] ) {
      const conversationDetail = await this.saveConversationDetail(detail, tools_used, sources)
      await supabaseChannels.sendMessageToChannels( detail.conversation_id, conversationDetail, SupabaseEvent.NEW_MESSAGE)
      return conversationDetail
    }
  
    private async createConversationDetailToolCalls( conversationDetailId: string,tools: ToolUsed[], sources: string[] = [] ) {
      const conversationDetailToolCallManagerAdmin = getConversationDetailToolCallManager(true)
    
      const rows: ConversationDetailToolCall[] = tools.map((t) => ({
        conversation_detail_id: conversationDetailId,
        tool_name: t.name || "Tool",
        request: t.request,
        response: t.response,
        sources: sources
      }));

      await conversationDetailToolCallManagerAdmin.createConversationDetailToolCalls( rows );
    }
  
    protected async forwardMessagesToAI(agentId: string,messages: Message[],metadata:object, conversationId: string ) {
      return fastApiRestApiService.forwardMessageToAI(agentId,messages,metadata,conversationId);
    }

    async processIncomingMessages( conversation: Conversation): Promise<ConversationDetail> {
      let detail:ConversationDetail | null = null
      const conversationId = conversation.id;  

      console.log("processIncomingMessages", this.messages)

      for (const m of this.messages) {

       const savedDetail = {
          conversation_id: conversationId,
          message: m.text,
          sender_type: SenderDetailType.USER,
          organization_id: conversation.organization_id,
          message_type: m.messageType,
          file_url: m.metadata?.fileUrl,
        };

        detail = await this.saveAndBroadcast(savedDetail);

      }

      return detail as ConversationDetail;
    }

    async trasnferMessagesToAI( conversation: Conversation, agentId: string, metadata:object = {} ) {
      let messageType:MessageType = MessageType.TEXT;
      let structuredResponse:Object = {};

      if (conversation.status !== ConversationStatus.AI) return null;

      let toolsUsed:ToolUsed[] = [];

      const conversationId = conversation.id;
      const aiCallStart = Date.now()
      const ai = await this.forwardMessagesToAI( agentId,this.messages, metadata, conversationId);

      for (const tool of ai.tools_used){
          
          if ( tool.name === 'render_table'){
            messageType = MessageType.TABLE;
            structuredResponse = JSON.parse(tool.request as string) as Object;
            continue;
          }
        
          toolsUsed.push(tool)
      }
    
      const aiCallEnd = Date.now()
      
      console.log("AI call took", aiCallEnd - aiCallStart, "ms")

      const aiDetail: ConversationDetail = {
        id: randomUUID(),
        conversation_id: conversationId,
        message: ai.message as string,
        structured_response: structuredResponse,
        message_type: messageType,
        sender_type: SenderDetailType.AI,
        organization_id: conversation.organization_id,
        request_tokens: ai.usage.request_tokens,
        response_tokens: ai.usage.response_tokens,
        cached_tokens: ai.usage?.details?.cached_tokens || 0,
        no_of_requests: ai.usage.requests,
        created_at:new Date().toISOString()
      };

      waitUntil(this.saveAndBroadcast(aiDetail, toolsUsed, ai.sources));
      
      return aiDetail;
    }
  }