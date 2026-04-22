// src/server-side-logic/utils/conversation-filters.ts
import { PostgrestFilterBuilder } from "@supabase/postgrest-js";

export interface InboxFilters {
  channels?: string[];
  statuses?: string[];
  handlers?: string[];
  assignees?: string[];
  dateRange?: { start?: string; end?: string };
  userId?: string;
  userRole?: string;
  consolidatedMode?: boolean;
  agentId?: string;
  searchQuery?: string;
}

/**
 * ✅ Matches your working fetchTickets logic
 * ✅ TypeScript-safe (loosens constraints where Supabase types conflict)
 */
export function applyInboxFilters(
  query: PostgrestFilterBuilder<any, any, any>, // <-- relaxed generics
  filters: InboxFilters
) {
  const {
    channels,
    statuses,
    handlers,
    assignees,
    dateRange,
    userId,
    userRole,
    consolidatedMode,
    agentId,
    searchQuery,
  } = filters;

  // 🧩 Channels
  if (channels?.length) {
    query = query.in("channel", channels as any);
  }

  // 🧩 Statuses (open/closed)
  if (statuses?.length) {
    const hasOpen = statuses.includes("open");
    const hasClosed = statuses.includes("closed");

    if (hasOpen && !hasClosed) {
      query = query.eq("is_closed", false as any);
    } else if (hasClosed && !hasOpen) {
      query = query.eq("is_closed", true as any);
    }
  }

  // 🧠 Handler logic (AI / human)
  if (handlers?.length) {
    const handlerStatuses = handlers.map((h) =>
      h === "human" ? h.toLowerCase() : h.toUpperCase()
    );

    if (handlerStatuses.includes("human") && userRole === "member" && userId) {
      const nonHuman = handlerStatuses.filter((h) => h !== "human").join(",");
      query = query.or(
        `and(status.eq.human,handed_off_to.eq.${userId}),status.in.(${nonHuman})`
      );
    } else {
      query = query.in("status", handlerStatuses as any);
    }
  } else if (userRole === "member" && userId) {
    query = query.or(
      `and(status.eq.human,handed_off_to.eq.${userId}),status.eq.AI`
    );
  }

  // 👥 Assignees
  if (assignees?.length) {
    query = query.in("handed_off_to", assignees as any);
  }

  // 🕒 Date Range
  if (dateRange?.start) query = query.gte("created_at", dateRange.start);
  if (dateRange?.end) {
    const endDate = new Date(dateRange.end);
    endDate.setHours(23, 59, 59, 999);
    query = query.lte("created_at", endDate.toISOString());
  }

  // Note: searchQuery is handled by a separate search endpoint
  // See /api/inbox/search for search implementation

  // 👨‍💼 Consolidated Mode / Roles
  if (!consolidatedMode && agentId) {
    query = query.eq("agent_id", agentId as any);
  } else if (userRole !== "owner" && userRole !== "admin" && userId) {
    query = query.eq("handed_off_to", userId as any);
  }

  return query;
}
