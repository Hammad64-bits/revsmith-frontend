import api from "@/app/api/axiosWrapper";
import { ConversationChannel } from "../models/conversation.repository";
import { keysToSnakeCase } from "@/utils/camel-case-to-snake-case";
import { Tag } from "@/app/api/tags/protected/route";

export enum MessageType {
    TEXT = "text",
    IMAGE = "image",
    AUDIO = "audio",
    TABLE = "table",
    VIDEO = "video",
    DOCUMENT = "document"
}
export interface AiMessageRequest {
    agent_id: string
    latest_user_message: Message
    conversation_id?: string
    thread_id?: string
    metadata?: object
}
export interface ToolUsed {
    name: string,
    request?: Object,
    response?: Object,
}
interface AiMessageResponse {
    conversation_id: string,
    messages: {
        role: string
        content: string | Object
    }[],
    usage: {
        requests:number,
        request_tokens:number,
        response_tokens:number,
        details:{
            cached_tokens:number,
        }
    },
    tools_used: ToolUsed[],
    sources: string[]
}

export interface WhatsappMediaMetadata {
    id: string,
    mediaId?: string,
    phoneNumberId: string,
    caption?: string,
    fileUrl?: string,
    media_path?: string,
    mime_type?: string,
}

export interface MessengerMetadata {
    id: string,
    mediaId?: string,
    mime_type?: string,
    fileUrl?: string
}
export interface WidgetMediaMetadata {
    fileUrl?: string,
    fileName?: string,
    filePath?: string,
    media_path?: string,
}

export interface InstagramMediaMetadata {
    id: string,
    mediaId?: string,
    mime_type?: string,
    fileUrl?: string,
}

export interface Message {
    text: string,
    channel: ConversationChannel,
    messageType: MessageType,
    metadata?: WhatsappMediaMetadata | WidgetMediaMetadata | InstagramMediaMetadata | MessengerMetadata
}

class FastApiRestApiService {

    async forwardMessageToAI(agentId: string, message: Message[], metadata:object, conversationId?: string){        
        const snakeCaseMessage = keysToSnakeCase(message)
        
        const aiMessageRequest: AiMessageRequest = {
            agent_id: agentId,
            latest_user_message: snakeCaseMessage,
            thread_id: conversationId,
            metadata: metadata
        }
        
        const response = await api.post('/agent/graph', aiMessageRequest)
        const messages = response.data as AiMessageResponse

        const aiMessage = messages.messages[messages.messages.length - 1]
        return {
            message: aiMessage.content,
            thread_id: messages.conversation_id,
            usage: messages.usage,
            tools_used: messages.tools_used,
            sources: messages.sources
        }
    }

    async summarizeConversation(conversationId: string) {
        try {
            const response = await api.post(`/agent/summarize?thread_id=${conversationId}`)
            return response.data as { summary: string, tags: Tag[], sentiment: string }
        } catch (error) {
            return { summary: "", tags: [], sentiment: "" };
        }
    }

    async getTags(description: string) {
        const response = await api.post<{ tags:Tag[] }>(`/agent/create_tags`, { description })
        return response.data.tags
    }

    async enrichTag(tag:string,description:string){
        const response = await api.post(`/agent/enrich_tag`,{tag,description})
        return response.data
    }

    async getFollowUpMessages(conversationId: string) {
        const response = await api.get(`/agent/follow-up-message?thread_id=${conversationId}`)
        return response.data
    }

    async removeAppfromCache(agentId: string, appName: string) {
        const response = await api.post(`/tools/external-action/delete-cache`,{ "agent_id": agentId, "app_name": appName.toLowerCase() })
        return response.data
    }
}

export const fastApiRestApiService = new FastApiRestApiService();