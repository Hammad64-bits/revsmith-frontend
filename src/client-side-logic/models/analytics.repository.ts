import { ClientBaseManager } from "./baseManager";

interface Analytics {
    agent_id: string;
    conversation_count: number;
}

// Interface for the agent summary data returned by get_agent_summary RPC
interface AgentSummaryData {
    id: string;
    name: string;
    created_at: string;
    user_id: string;
    conversation_count_total: number;
    conversation_open_count: number;
    human_resolved: number;
    ai_resolved: number;
    total_human_conversations: number;
    conversation_human_handoff: number;
    conversation_human_takeover: number;
    total_duration: string;
    has_whatsapp: boolean;
    integrations: number;
    description: string;
    positive: number;
    negative: number;
    neutral: number;
}

// Interface for the conversation summary data returned by get_conversation_summary RPC
interface ConversationSummaryData {
    conversation_id: string;
    resolved_at: string | null;
    is_closed: boolean;
    handoff: string;
    messages_per_conversation: number;
    avg_response_time_blended: string;
    avg_human_response_time: string | null;
    avg_ai_response_time: string;
    total_resolution_time: string;
    sentiment: string;
}

interface TagsSummaryData {
    tag_name: string;
    subtags: string;
    conversations: number;
}

export class AnalyticsRepository extends ClientBaseManager<Analytics> {
    tablename = "conversations";

    async getAgentSummary(agentId: string, fromDate: string, toDate: string): Promise<AgentSummaryData | null> {
        try {
            const { data, error } = await this.getClient().rpc('get_agent_summary', {
                from_date: fromDate,
                input_agent_id: agentId,
                to_date: toDate
            });
            
            if (error) {
                console.error('Database error:', error);
                return null;
            }
            
            // RPC returns an array, get the first (and should be only) result
            const result = Array.isArray(data) && data.length > 0 ? data[0] : null;
            
            return result;
        } catch (error) {
            console.error('Error in getAgentSummary:', error);
            return null;
        }
    } // pie

    async getConversationSummary(agentId: string, fromDate: string, toDate: string): Promise<ConversationSummaryData[] | null> {
        try {
            const { data, error } = await this.getClient().rpc('get_conversation_summary', {
                from_date: fromDate,
                input_agent_id: agentId,
                to_date: toDate
            });
            
            if (error) {
                console.error('Database error:', error);
                return null;
            }
            
            return data;
        } catch (error) {
            console.error('Error in getConversationSummary:', error);
            return null;
        }
    } // timeseries

    async getTagsSummary(agentId: string, fromDate: string, toDate: string): Promise<TagsSummaryData[] | null> {
        try {
            const { data, error } = await this.getClient().rpc('get_conversation_tags_summary', {
                from_date: fromDate,
                input_agent_id: agentId,
                to_date: toDate
            });

            if (error) {
                console.error('Database error:', error);
                return null;
            }
            
            return data;
        } catch (error) {
            console.error('Error in getTagsSummary:', error);
            return null;
        }
    }
}

export type { AgentSummaryData, ConversationSummaryData };

