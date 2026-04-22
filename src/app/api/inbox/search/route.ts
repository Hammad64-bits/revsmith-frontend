import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/../../supabase/server";
import { applyInboxFilters, InboxFilters } from "@/server-side-logic/utils/inbox-filters";

export async function POST(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const page = Number(url.searchParams.get("page") || 0);
    const pageSize = Number(url.searchParams.get("pageSize") || 20);
    
    const orgId = url.searchParams.get("orgId");
    const userRole = url.searchParams.get("userRole");
    const userId = url.searchParams.get("userId");
    
    const filters = await req.json();
    const supabase = await createClient();

    if (!userId || !orgId) {
      return NextResponse.json({ error: "Missing required user data" }, { status: 400 });
    }
    
    const searchQuery = filters.searchQuery?.trim();

    if (!orgId) {
      console.error(" [Security] No organization_id provided");
      return NextResponse.json(
        { error: "Organization not found" },
        { status: 403 }
      );
    }

    if (!searchQuery) {
      return NextResponse.json(
        { error: "Search query is required" },
        { status: 400 }
      );
    }

    const { data: matchingCustomers } = await supabase
      .from("customer")
      .select("id")
      .or(`name.ilike.%${searchQuery}%,whatsapp_phone_number.ilike.%${searchQuery}%`)
      .limit(100);

    const customerIds = new Set<number>();
    
    if (matchingCustomers) {
      matchingCustomers.forEach((customer: any) => customerIds.add(customer.id));
    }

    if (customerIds.size === 0) {
      return NextResponse.json({ data: [], totalCount: 0 });
    }

    let baseQuery = supabase
      .from("conversations")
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
      .in("customer_id", Array.from(customerIds) as any);

    const filtersWithoutSearch: InboxFilters = {
      ...filters,
      userId: userId,
      userRole,
      searchQuery: undefined,
    };

    const query = applyInboxFilters(baseQuery, filtersWithoutSearch);

    let countBaseQuery = supabase
      .from("conversations")
      .select("*", { count: "exact", head: true })
      .eq("organization_id", orgId)
      .in("customer_id", Array.from(customerIds) as any);

    const countQuery = applyInboxFilters(countBaseQuery, filtersWithoutSearch);

    const [countRes, dataRes] = await Promise.all([
      countQuery,
      query
        .order("created_at", { ascending: false })
        .range(page * pageSize, (page + 1) * pageSize - 1),
    ]);

    if (countRes?.error || dataRes?.error) {
      console.error(" [Search Query Error]", {
        countError: countRes?.error,
        dataError: dataRes?.error,
      });
      throw (
        countRes?.error ||
        dataRes?.error ||
        new Error("Failed to search conversations")
      );
    }

    const count = countRes.count || 0;
    const data = dataRes.data || [];


    if (!data.length) {
      return NextResponse.json({ data: [], totalCount: count });
    }

    const conversationIdsForRpc = data.map((conv: any) => conv.id);

    const { data: details, error: detailsError } = await supabase.rpc(
      "get_latest_messages",
      { conversation_ids: conversationIdsForRpc }
    );

    if (detailsError) {
      console.error(" [RPC Error: get_latest_messages]", detailsError);
      throw detailsError;
    }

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

      if (
        !existing.latest_message_timestamp ||
        new Date(msg.created_at) > new Date(existing.latest_message_timestamp)
      ) {
        existing.latest_message_timestamp = msg.created_at;
      }

      detailsMap.set(msg.conversation_id, existing);
    });

    const merged = data.map((conv: any) => {
      const detail = detailsMap.get(conv.id);

      return {
        ...conv,
        last_message: detail?.messages[0]?.message || "",
        latest_message: detail?.messages || [],
        latest_message_timestamp: detail?.latest_message_timestamp || null,
      };
    });

    return NextResponse.json({ data: merged, totalCount: count });
  } catch (err: any) {
    console.error(" [Search route error]:", err);
    return NextResponse.json(
      { error: err.message || "Failed to search inbox" },
      { status: 500 }
    );
  }
}

