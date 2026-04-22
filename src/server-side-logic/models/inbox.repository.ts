import { BaseManager } from "./baseManager";
import { applyInboxFilters, InboxFilters } from "../utils/inbox-filters";

export type Conversation = {
  id: string;
  status: "AI" | "human";
  organization_id: string;
  agent_id: string;
  channel?: string;
  last_message: string;
  created_at: string | null;
  updated_at: string | null;
  is_closed: boolean;
  customer_id?: number;
  customer?: {
    whatsapp_phone_number: string;
    name?: string;
  };
  latest_message?: {
    message: string;
    sender_type: string;
    created_at: string;
  }[];
  latest_message_timestamp?: string;
  sentiment: string | null;
  conversation_tags: string[] | null;
  handed_off_to?: string | null;
  assigned_user?: {
    id: string;
    full_name: string | null;
    user_id: string;
  } | null;
};

export class InboxRepository extends BaseManager<any> {
  tablename = "conversations";

  constructor(isAdmin: boolean = true) {
    super(isAdmin);
  }

  async getConversations(
    orgId: string,
    filters: InboxFilters,
    page = 0,
    pageSize = 20
  ) {
    const client = await this.getClient();

    // Base query
    let baseQuery = client
      .from(this.tablename)
      .select(
        `
          *,
          customer:customer_id(
            whatsapp_phone_number,
            name
          ),
          sentiment,
          conversation_tags:conversation_tags!conversation_id(
            id,
            tag_name,
            subtags
          ),
          assigned_user:handed_off_to(
            id,
            full_name,
            user_id
          )
        `
      )
      .eq("organization_id", orgId)
      .order("created_at", { ascending: false });

    // Apply filters
    const query = applyInboxFilters(baseQuery, filters);
    // Count query
    const countPromise = client
      .from(this.tablename)
      .select("*", { count: "exact", head: true })
      .eq("organization_id", orgId);

    const countQuery = applyInboxFilters(countPromise, filters);
    let countRes, dataRes;
    try {
      [countRes, dataRes] = await Promise.all([
        countQuery,
        query.range(page * pageSize, (page + 1) * pageSize - 1),
      ]);
    } catch (err) {
      console.error("💥 [Promise.all Error in getConversations]", err);
      throw err;
    }

    if (countRes?.error || dataRes?.error) {
      console.error("❌ [Supabase Query Error]", {
        countError: countRes?.error,
        dataError: dataRes?.error,
      });
      throw (
        countRes?.error ||
        dataRes?.error ||
        new Error("Failed to get conversations")
      );
    }

    const count = countRes.count || 0;
    const data = dataRes.data || [];
    if (!data.length) {
      console.warn("⚠️ [No Conversations Found]");
      return { data: [], totalCount: count };
    }

    // RPC: get_latest_messages
    const conversationIds = data.map((conv: any) => conv.id);
    const { data: details, error: detailsError } = await client.rpc(
      "get_latest_messages",
      { conversation_ids: conversationIds }
    );

    if (detailsError) {
      console.error("💥 [RPC Error: get_latest_messages]", detailsError);
      throw detailsError;
    }

    // 🧩 Group RPC results by conversation_id
    const detailsMap = new Map<
      string,
      { messages: any[]; latest_message_timestamp: string | null }
    >();

    (details || []).forEach((msg: any) => {
      const existing = detailsMap.get(msg.conversation_id) || {
        messages: [],
        latest_message_timestamp: null,
      };

      existing.messages.push({
        message: msg.message,
        sender_type: msg.sender_type,
        created_at: msg.created_at,
      });

      // Update timestamp if newer
      if (
        !existing.latest_message_timestamp ||
        new Date(msg.created_at) > new Date(existing.latest_message_timestamp)
      ) {
        existing.latest_message_timestamp = msg.created_at;
      }

      detailsMap.set(msg.conversation_id, existing);
    });

    // 🧠 Merge grouped messages with main conversations
    const merged: Conversation[] = data.map((conv: any) => {
      const detail = detailsMap.get(conv.id);

      return {
        ...conv,
        last_message: detail?.messages[0].message || "",
        latest_message: detail?.messages || [],
        latest_message_timestamp: detail?.latest_message_timestamp || null,
      };
    });
    return { data: merged, totalCount: count };
  }
}

export function getInboxRepository(isAdmin: boolean) {
  const inboxRepository = new InboxRepository(isAdmin);
  return inboxRepository;
}
