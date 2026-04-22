import { BaseManager } from "./baseManager";
import { ConversationDetail } from "./conversation-detail.repository";
import { Agent } from "./agent.repository";
import { Customer } from "./customer.repository";
import { Organization } from "./organization.repository";

export enum ConversationStatus {
  AI = "AI",
  HUMAN = "human",
}

export enum ConversationChannel {
  WIDGET = "widget",
  WHATSAPP = "whatsapp",
  PLAYGROUND = "playground",
  INSTAGRAM = "instagram",
  MESSENGER = "messenger",
}

export enum ConversationCloser {
  AI = "AI",
  HUMAN = "human",
  MAX_TIME_REACHED = "max_time_reached",
}

export enum ConversationHandoverBy {
  AI = "AI",
  HUMAN = "human",
}

export interface Conversation {
  id: string;
  agent_id: string;
  status: ConversationStatus;
  organization_id: string;
  created_at: Date;
  updated_at: Date;
  is_closed: boolean;
  conversation_details: ConversationDetail[];
  agents: Agent;
  channel: ConversationChannel;
  customer_id: number;
  summary: string;
  closed_at: Date;
  closed_by: ConversationCloser;
  handoff_at: Date;
  handoff_by: ConversationHandoverBy;
  handed_off_to: string | null;
  customer: Customer;
  sentiment: string;
  is_followed_up: boolean;
  is_followed_up_date: Date | null;
  organization:Organization;
}

export interface CreateConversation {
  agent_id: string;
  status: ConversationStatus;
  organization_id: string;
  channel: ConversationChannel;
  customer_id?: number;
}

export interface Filters {
  channels?: string[];
  statuses?: string[];
  handlers?: string[];
  dateRange?: { from: Date | undefined; to: Date | undefined };
  assignees?: string[];
}

export class ConversationManager extends BaseManager<Conversation> {
  tablename = "conversations";

  constructor(isAdmin: boolean = false) {
    super(isAdmin);
  }

  async createConversation(conversation: CreateConversation) {
    return this.createOne(conversation);
  }

  async getConversationById(
    conversationId: string,
    checkIsClosed: boolean = true
  ) {
    return this.findOne({
      id: conversationId,
      ...(checkIsClosed && { is_closed: false }),
    });
  }

  async updateConversation(
    conversationId: string,
    conversation: Partial<Conversation>
  ) {
    return this.update({ id: conversationId }, conversation);
  }

  async getOpenConversations() {
    return this.findMany(
      { is_closed: false },
      [
        "id",
        "created_at",
        "agent_id",
        "is_closed",
        "conversation_details( id,sender_type,created_at )",
        "agents!agent_id(id, max_time_to_close)",
      ],
      undefined,
      undefined,
      undefined,
      {
        channel: ConversationChannel.PLAYGROUND,
      }
    );
  }

  async getConversationWithCustomerDetails(conversationId: string) {
    try {
      return this.findOne({ id: conversationId }, [
        "id",
        "customer_id",
        "customer!customer_id(id, whatsapp_phone_number, whatsapp_phone_number_id, instagram_account_id, messenger_user_id )",
      ]);
    } catch (error) {
      console.error("Error getting conversation with customer details", error);
      throw error;
    }
  }

  async getConversationByCustomerId(customerId: number) {
    return this.findOne({
      is_closed: false,
      customer_id: customerId,
    });
  }

  async getConversationByCustomerIdAndAgentId(
    customerId: number,
    agentId: string
  ) {
    return this.findOne({
      is_closed: false,
      customer_id: customerId,
      agent_id: agentId,
    });
  }

  async updateConversationSummary(conversationId: string, summary: string) {
    return this.update({ id: conversationId }, { summary });
  }

  async getConversationsByAgentId(agentId: string) {
    return this.findMany({ agent_id: agentId }, ["id"]);
  }

  async getOpenAiConversationsByAgentId(agentId: string) {
    return this.findMany(
      { agent_id: agentId, status: ConversationStatus.AI, is_closed: false },
      ["id"],
      undefined,
      undefined,
      undefined,
      { channel: ConversationChannel.PLAYGROUND }
    );
  }

  async getOpenConversationsByWidgetUserId(
    widgetUserId: string,
    agentId: string
  ) {
    const client = await this.getClient();

    const { data, error } = await client
      .from("conversations")
      .select("* , conversation_details(*), customer!inner(id,widget_user_id)")
      .eq("is_closed", false)
      .eq("customer.widget_user_id", widgetUserId)
      .eq("agent_id", agentId)
      .order("created_at", { ascending: true })
      .maybeSingle();

    if (error) return null;
    return data as Conversation;
  }
}

export function getConversationManager(isAdmin: boolean = false) {
  const conversationManager = new ConversationManager(isAdmin);
  return conversationManager;
}
