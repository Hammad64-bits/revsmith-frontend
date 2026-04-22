"use client";
import { useEffect, useState, useRef } from "react";
import { useSearchParams } from "next/navigation";
import ChatView from "@/app/dashboard/agents/[id]/activity/components/ChatView";
import ChatList from "@/app/dashboard/agents/[id]/activity/components/ChatList";
import OfferedConversations from "@/app/dashboard/agents/[id]/activity/components/OfferedConversations";
import { SubscriptionCheck } from "@/utils/subscription-check";
import DashboardLayout from "@/components/dashboard-layout";
import { RealtimeChannel } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { X, Filter, ChevronUp, ChevronDown, Users, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useOrganization } from "@/app/context/OrganizationContext";
import { useUser } from "@/app/context/UserContext";
import Loader from "@/components/styling/Loader";
import { Conversation } from "@/server-side-logic/models/inbox.repository";
import { useToast } from "@/hooks/use-toast";
import {
  fetchTicketsCalls,
  searchTicketsCalls,
  SpecificConversationCall,
  AssignUserCall,
} from "../activitySB/ActivityCalls";
import { Input as AntdInput } from "antd";
// Add animation styles
const styles = `
  @keyframes borderFlow {
    0% {
      background-position: 0% 0%;
    }
    50% {
      background-position: 200% 0%;
    }
    100% {
      background-position: 0% 0%;
    }
  }
`;

const availableChannels = [
  "widget",
  "whatsapp",
  "instagram",
  "playground",
  "messenger",
];

interface AgentActivityProps {
  params: {
    id: string;
  };
  consolidatedMode?: boolean; // New prop to enable organization-only filtering
}

export default function AgentActivity({
  params,
  consolidatedMode = false,
}: AgentActivityProps) {
  const searchParams = useSearchParams();
  const { users } = useOrganization();
  const { toast } = useToast();
  const { user, supabase } = useUser();

  const [tickets, setTickets] = useState<Conversation[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<Conversation | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showAgents, setShowAgents] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string[]>(["open"]);
  const [handlerFilter, setHandlerFilter] = useState<string[]>(["human"]);
  const [dateRange, setDateRange] = useState<{
    from: Date | undefined;
    to: Date | undefined;
  }>({
    from: undefined,
    to: undefined,
  });
  const [showChatList, setShowChatList] = useState(true);
  const [activeTab, setActiveTab] = useState("all");
  const agentId = params.id;
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize] = useState(20);
  const [hasMore, setHasMore] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [selectedChannels, setSelectedChannels] = useState<string[]>([
    "whatsapp",
    "instagram",
    "widget",
    "messenger",
  ]);
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");

  const currentFiltersRef = useRef({
    channels: selectedChannels,
    statuses: statusFilter,
    handlers: handlerFilter,
    dateRange: dateRange,
    assignees: selectedAssignees,
    searchQuery: searchQuery,
  });

  useEffect(() => {
    const assignee = searchParams.get("assignee");
    if (assignee) {
      setSelectedAssignees([assignee]);
      setSelectedChannels(["whatsapp", "instagram", "widget", "messenger"]);
      setStatusFilter(["open"]);
      setHandlerFilter(["human"]);
      fetchTickets(0, false, {
        channels: selectedChannels,
        statuses: statusFilter,
        handlers: handlerFilter,
        dateRange: dateRange,
        assignees: selectedAssignees,
        searchQuery: searchQuery,
      });
    }
  }, []);

  useEffect(() => {
    setUserRole(user?.user_metadata.role);
  }, [user]);

  useEffect(() => {
    currentFiltersRef.current = {
      channels: selectedChannels,
      statuses: statusFilter,
      handlers: handlerFilter,
      dateRange: dateRange,
      assignees: selectedAssignees,
      searchQuery: searchQuery,
    };
  }, [
    selectedChannels,
    statusFilter,
    handlerFilter,
    dateRange,
    selectedAssignees,
    searchQuery,
  ]);

  const orgUsers: any[] = Array.isArray((users as any)?.users)
    ? (users as any).users
    : Array.isArray(users)
      ? (users as any[])
      : users
        ? [users]
        : [];

  const agentUsers = orgUsers.filter(
    (u) => (u?.role || "").toLowerCase() === "agent"
  );

  const conversationIdFromUrl = searchParams.get("conversationId");

  const fetchTickets = async (
    page: number = 0,
    append: boolean = false,
    filters?: {
      channels?: string[];
      statuses?: string[];
      handlers?: string[];
      dateRange?: { from?: Date; to?: Date };
      assignees?: string[];
      searchQuery?: string;
    }
  ) => {
    if (!append) {
      setLoading(true);
    }
    setLoadingMore(true);

    const hasSearchQuery =
      filters?.searchQuery && filters.searchQuery.trim().length > 0;
    const apiCall = hasSearchQuery ? searchTicketsCalls : fetchTicketsCalls;

    apiCall(page, pageSize, filters, userRole as string, user)
      .then((result) => {
        const { data, totalCount } = result;
        if (append) {
          setTickets((prev) => [...prev, ...data]);
        } else {
          setTickets(data);
        }

        setTotalCount(totalCount);
        setHasMore((page + 1) * pageSize < totalCount);
        setCurrentPage(page);
      })
      .catch((err) => {
        console.error("Error fetching tickets:", err);
        setError("Failed to fetch tickets");
      })
      .finally(() => {
        setLoading(false);
        setLoadingMore(false);
      });
  };

  const loadMoreConversations = async () => {
    if (!loadingMore && hasMore && user.user_metadata.organization_id) {
      await fetchTickets(currentPage + 1, true, {
        channels: selectedChannels,
        statuses: statusFilter,
        handlers: handlerFilter,
        dateRange: dateRange,
        assignees: selectedAssignees,
        searchQuery: searchQuery,
      });
    }
  };

  useEffect(() => {
    if (user === null) return;
    let subscription: {
      conversations: RealtimeChannel;
      details: RealtimeChannel;
    } | null = null;

    const setupSubscription = async () => {
      const orgId = user.user_metadata.organization_id;
      const userRole = user.user_metadata.role;
      if (!orgId) return;

      const conversationsSubscription = supabase
        .channel("conversations-changes")
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "conversations",
            filter: `organization_id=eq.${orgId}`,
          },
          async (payload: any) => {
            if (payload.eventType === "INSERT") {
              if (consolidatedMode || payload.new.agent_id === agentId) {
                const shouldShowConversation =
                  payload.new.status === "AI" ||
                  (payload.new.status === "human" &&
                    (userRole === "owner" ||
                      userRole === "admin" ||
                      payload.new.handed_off_to === user.id));

                if (shouldShowConversation) {
                  const currentFilters = currentFiltersRef.current;
                  if (conversationMatchesFilters(payload.new, currentFilters)) {
                    const { data: newConversation } = await supabase
                      .from("conversations")
                      .select(
                        `
                        *,
                        customer:customer_id(
                          whatsapp_phone_number,
                          name
                        ),
                        latest_message:conversation_details!conversation_id(
                          message,
                          sender_type,
                          created_at
                        ),
                        assigned_user:handed_off_to(
                          id,
                          full_name,
                          user_id
                        )
                      `
                      )
                      .eq("id", payload.new.id)
                      .order("created_at", {
                        foreignTable: "conversation_details",
                        ascending: false,
                      })
                      .limit(1, { foreignTable: "conversation_details" })
                      .single();

                    if (newConversation) {
                      const latestMessage = newConversation.latest_message?.[0];
                      const conversationWithTimestamp = {
                        ...newConversation,
                        last_message: truncateMessage(
                          latestMessage?.message || ""
                        ),
                        latest_message_timestamp:
                          latestMessage?.created_at ||
                          newConversation.updated_at ||
                          newConversation.created_at,
                      };

                      setTickets((prev) => [
                        conversationWithTimestamp,
                        ...prev,
                      ]);
                      setTotalCount((prev) => prev + 1);
                    }
                  }
                }
              }
            } else if (payload.eventType === "UPDATE") {
              const currentFilters = currentFiltersRef.current;
              const conversationMatchesCurrentFilters =
                conversationMatchesFilters(payload.new, currentFilters);
              const shouldShowConversation =
                payload.new.status === "AI" ||
                (payload.new.status === "human" &&
                  (userRole === "owner" ||
                    userRole === "admin" ||
                    payload.new.handed_off_to === user.id));
              if (
                !conversationMatchesCurrentFilters ||
                !shouldShowConversation
              ) {
                setTickets((prev) =>
                  prev.filter((ticket) => ticket.id !== payload.new.id)
                );
                return;
              }
              const fetchUpdatedConversation = async () => {
                const { data: updatedConversation } = await supabase
                  .from("conversations")
                  .select(
                    `
                    *,
                    customer:customer_id(
                      whatsapp_phone_number,
                      name
                    ),
                    latest_message:conversation_details!conversation_id(
                      message,
                      sender_type,
                      created_at
                    ),
                    assigned_user:handed_off_to(
                      id,
                      full_name,
                      user_id
                    )
                  `
                  )
                  .eq("id", payload.new.id)
                  .order("created_at", {
                    foreignTable: "conversation_details",
                    ascending: false,
                  })
                  .limit(1, { foreignTable: "conversation_details" })
                  .single();

                if (updatedConversation) {
                  const latestMessage = updatedConversation.latest_message?.[0];
                  const conversationWithTimestamp = {
                    ...updatedConversation,
                    last_message: truncateMessage(latestMessage?.message || ""),
                    latest_message_timestamp:
                      latestMessage?.created_at ||
                      updatedConversation.updated_at ||
                      updatedConversation.created_at,
                  };
                  setTickets((prev) => {
                    const existingTicketIndex = prev.findIndex(
                      (ticket) => ticket.id === payload.new.id
                    );
                    if (existingTicketIndex >= 0) {
                      const updatedTickets = [...prev];
                      updatedTickets[existingTicketIndex] =
                        conversationWithTimestamp;
                      return updatedTickets;
                    } else {
                      return [conversationWithTimestamp, ...prev];
                    }
                  });
                }
              };

              fetchUpdatedConversation();
            } else if (payload.eventType === "DELETE") {
              setTickets((prev) =>
                prev.filter((ticket) => ticket.id !== payload.old.id)
              );
              setTotalCount((prev) => Math.max(0, prev - 1));
            }
          }
        )
        .subscribe();

      const conversationDetailsSubscription = supabase
        .channel("conversation-details-changes")
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "conversation_details",
          },
          async (payload: any) => {
            // Check if this message belongs to a conversation for this agent
            const { data: conversation } = await supabase
              .from("conversations")
              .select("agent_id, organization_id, status, handed_off_to")
              .eq("id", payload.new.conversation_id)
              .single();

            if (
              conversation &&
              conversation.organization_id === orgId &&
              (consolidatedMode || conversation.agent_id === agentId)
            ) {
              const shouldShowConversation =
                conversation.status === "AI" ||
                (conversation.status === "human" &&
                  (userRole === "owner" ||
                    userRole === "admin" ||
                    conversation.handed_off_to === user.id));

              if (shouldShowConversation) {
                const { data: updatedConversation } = await supabase
                  .from("conversations")
                  .select(
                    `
                    *,
                    customer:customer_id(
                      whatsapp_phone_number,
                      name
                    ),
                    latest_message:conversation_details!conversation_id(
                      message,
                      sender_type,
                      created_at
                    ),
                    assigned_user:handed_off_to(
                      id,
                      full_name,
                      user_id
                    )
                  `
                  )
                  .eq("id", payload.new.conversation_id)
                  .order("created_at", {
                    foreignTable: "conversation_details",
                    ascending: false,
                  })
                  .limit(1, { foreignTable: "conversation_details" })
                  .single();

                if (updatedConversation) {
                  const currentFilters = currentFiltersRef.current;
                  if (
                    conversationMatchesFilters(
                      updatedConversation,
                      currentFilters
                    )
                  ) {
                    const latestMessage =
                      updatedConversation.latest_message?.[0];
                    const conversationWithTimestamp = {
                      ...updatedConversation,
                      last_message: truncateMessage(
                        latestMessage?.message || ""
                      ),
                      latest_message_timestamp:
                        latestMessage?.created_at ||
                        updatedConversation.updated_at ||
                        updatedConversation.created_at,
                    };

                    setTickets((prev) => {
                      const filtered = prev.filter(
                        (ticket) => ticket.id !== payload.new.conversation_id
                      );
                      return [conversationWithTimestamp, ...filtered];
                    });
                  } else {
                    setTickets((prev) =>
                      prev.filter(
                        (ticket) => ticket.id !== payload.new.conversation_id
                      )
                    );
                  }
                }
              }
            }
          }
        )
        .subscribe();

      subscription = {
        conversations: conversationsSubscription,
        details: conversationDetailsSubscription,
      };
    };
    setupSubscription();

    fetchTickets(0, false, {
      channels: selectedChannels,
      statuses: statusFilter,
      handlers: handlerFilter,
      dateRange: dateRange,
      assignees: selectedAssignees,
      searchQuery: searchQuery,
    });

    return () => {
      if (subscription) {
        if (subscription.conversations) {
          supabase.removeChannel(subscription.conversations);
        }
        if (subscription.details) {
          supabase.removeChannel(subscription.details);
        }
      }
    };
  }, [user, agentId]);

  useEffect(() => {
    if (conversationIdFromUrl && tickets.length > 0) {
      const targetConversation = tickets.find(
        (ticket) => ticket.id === conversationIdFromUrl
      );
      if (targetConversation) {
        setSelectedTicket(targetConversation);
        setShowChatList(true);

        setTimeout(() => {
          const conversationElement = document.querySelector(
            `[data-conversation-id="${conversationIdFromUrl}"]`
          );
          if (conversationElement) {
            conversationElement.classList.add(
              "bg-blue-50",
              "border-l-4",
              "border-blue-500"
            );

            conversationElement.scrollIntoView({
              behavior: "smooth",
              block: "center",
            });

            setTimeout(() => {
              conversationElement.classList.remove(
                "bg-blue-50",
                "border-l-4",
                "border-blue-500"
              );
            }, 3000);
          }
        }, 100);
      } else {
        fetchSpecificConversation(conversationIdFromUrl);
      }
    }
  }, [conversationIdFromUrl, tickets]);

  useEffect(() => {
    if (conversationIdFromUrl && !loading && (tickets?.length || 0) === 0) {
      fetchSpecificConversation(conversationIdFromUrl);
    }
  }, [conversationIdFromUrl, loading, tickets?.length]);

  useEffect(() => {
    if (!user || !user.user_metadata.organization_id) return;

    const timeoutId = setTimeout(() => {
      fetchTickets(0, false, {
        channels: selectedChannels,
        statuses: statusFilter,
        handlers: handlerFilter,
        dateRange: dateRange,
        assignees: selectedAssignees,
        searchQuery: searchQuery,
      });
    }, 500); // 500ms debounce

    return () => clearTimeout(timeoutId);
  }, [
    searchQuery,
    selectedChannels,
    statusFilter,
    handlerFilter,
    dateRange,
    selectedAssignees,
    user,
  ]);

  if (user === null) {
    return (
      <div>
        <Loader
          title="Loading..."
          subtitle="Please wait while we load the conversations"
        />
      </div>
    );
  }

  const fetchSpecificConversation = async (conversationId: string) => {
    try {
      const userRole = user?.user_metadata.role;

      // Use the extracted API call
      const { data, error } = await SpecificConversationCall(
        supabase,
        conversationId,
        user.user_metadata.organization_id,
        agentId,
        consolidatedMode
      );

      if (error) {
        console.error("Error fetching specific conversation:", error);
        return;
      }

      if (data) {
        const shouldShowConversation =
          data.status === "AI" ||
          (data.status === "human" &&
            (userRole === "owner" ||
              userRole === "admin" ||
              data.handed_off_to === user.id));

        if (!shouldShowConversation) {
          return;
        }

        const latestMessage = data.latest_message?.[0];
        const conversationWithTimestamp = {
          ...data,
          last_message: truncateMessage(latestMessage?.message || ""),
          latest_message_timestamp:
            latestMessage?.created_at || data.updated_at || data.created_at,
        };
        setSelectedTicket(conversationWithTimestamp);
        setShowChatList(true);

        setTimeout(() => {
          const conversationElement = document.querySelector(
            `[data-conversation-id="${conversationId}"]`
          );
          if (conversationElement) {
            conversationElement.classList.add(
              "bg-blue-50",
              "border-l-4",
              "border-blue-500"
            );

            conversationElement.scrollIntoView({
              behavior: "smooth",
              block: "center",
            });

            setTimeout(() => {
              conversationElement.classList.remove(
                "bg-blue-50",
                "border-l-4",
                "border-blue-500"
              );
            }, 3000);
          }
        }, 100);
      }
    } catch (err) {
      console.error("Error fetching specific conversation:", err);
    }
  };

  const conversationMatchesFilters = (
    conversation: any,
    filters: {
      channels: string[];
      statuses: string[];
      handlers: string[];
      dateRange: { from: Date | undefined; to: Date | undefined };
      assignees?: string[]; // NEW
      searchQuery?: string;
    }
  ) => {
    if (
      filters.channels.length > 0 &&
      !filters.channels.includes(conversation.channel)
    ) {
      return false;
    }

    if (filters.statuses.length > 0) {
      const isOpen = !conversation.is_closed;
      const isClosed = conversation.is_closed;

      if (
        filters.statuses.includes("open") &&
        !filters.statuses.includes("closed") &&
        !isOpen
      ) {
        return false;
      }
      if (
        filters.statuses.includes("closed") &&
        !filters.statuses.includes("open") &&
        !isClosed
      ) {
        return false;
      }
    }

    if (filters.handlers.length > 0) {
      const handlerStatuses = filters.handlers.map((h) =>
        h === "human" ? h.toLowerCase() : h.toUpperCase()
      );
      if (!handlerStatuses.includes(conversation.status)) {
        return false;
      }
    }

    if (filters.dateRange.from || filters.dateRange.to) {
      const conversationDate = new Date(conversation.created_at);

      if (filters.dateRange.from && conversationDate < filters.dateRange.from) {
        return false;
      }

      if (filters.dateRange.to) {
        const endDate = new Date(filters.dateRange.to);
        endDate.setHours(23, 59, 59, 999);
        if (conversationDate > endDate) {
          return false;
        }
      }
    }

    if (filters.assignees && filters.assignees.length > 0) {
      const handedTo = conversation.handed_off_to;
      if (!filters.assignees.includes(handedTo)) {
        return false;
      }
    }

    return true;
  };

  const filteredTickets = tickets
    .filter((ticket) => {
      if (activeTab === "all") return true;
      if (activeTab === "open") return !ticket.is_closed;
      if (activeTab === "closed") return ticket.is_closed;
      if (activeTab === "ai")
        return ticket.status === "AI" && !ticket.is_closed;
      if (activeTab === "human")
        return ticket.status === "human" && !ticket.is_closed;

      return true;
    })
    .sort((a, b) => {
      const dateA = new Date(
        a.latest_message_timestamp || a.updated_at || a.created_at || 0
      );
      const dateB = new Date(
        b.latest_message_timestamp || b.updated_at || b.created_at || 0
      );
      return dateB.getTime() - dateA.getTime();
    });

  const clearAllFilters = (agents?: boolean) => {
    if (agents) {
      setSelectedAssignees([]);
      fetchTickets(0, false, {
        channels: selectedChannels,
        statuses: statusFilter,
        handlers: handlerFilter,
        dateRange: dateRange,
        assignees: [], // NEW
        searchQuery: searchQuery,
      });
      return;
    }
    setSelectedChannels([]);
    setStatusFilter([]);
    setHandlerFilter([]);
    setDateRange({ from: undefined, to: undefined });
    resetPagination();

    fetchTickets(0, false, {
      channels: [],
      statuses: [],
      handlers: [],
      dateRange: { from: undefined, to: undefined },
      assignees: selectedAssignees, // NEW
      searchQuery: searchQuery,
    });
  };

  const applyAllFilters = () => {
    setSelectedChannels(availableChannels);
    setStatusFilter(["open", "closed"]);
    setHandlerFilter(["ai", "human"]);
    setDateRange({ from: undefined, to: undefined });
    setSelectedAssignees([]); // do not preselect all agents
    resetPagination();

    // Refetch data without filters (show all)
    fetchTickets(0, false, {
      channels: [],
      statuses: [],
      handlers: [],
      dateRange: { from: undefined, to: undefined },
      assignees: [], // NEW
      searchQuery: searchQuery,
    });
  };

  const resetPagination = () => {
    setCurrentPage(0);
    setHasMore(true);
    setTickets([]);
  };

  const toggleChannel = (channel: string) => {
    const newChannels = selectedChannels.includes(channel)
      ? selectedChannels.filter((c) => c !== channel)
      : [...selectedChannels, channel];
    setSelectedChannels(newChannels);
    resetPagination();
    fetchTickets(0, false, {
      channels: newChannels,
      statuses: statusFilter,
      handlers: handlerFilter,
      dateRange: dateRange,
      assignees: selectedAssignees,
      searchQuery: searchQuery,
    });
  };

  const toggleStatus = (status: string) => {
    const newStatuses = statusFilter.includes(status)
      ? statusFilter.filter((s) => s !== status)
      : [...statusFilter, status];

    setStatusFilter(newStatuses);
    resetPagination();

    fetchTickets(0, false, {
      channels: selectedChannels,
      statuses: newStatuses,
      handlers: handlerFilter,
      dateRange: dateRange,
      assignees: selectedAssignees,
      searchQuery: searchQuery,
    });
  };

  const toggleHandler = (handler: string) => {
    const newHandlers = handlerFilter.includes(handler)
      ? handlerFilter.filter((h) => h !== handler)
      : [...handlerFilter, handler];

    setHandlerFilter(newHandlers);
    resetPagination();

    fetchTickets(0, false, {
      channels: selectedChannels,
      statuses: statusFilter,
      handlers: newHandlers,
      dateRange: dateRange,
      assignees: selectedAssignees,
      searchQuery: searchQuery,
    });
  };

  const toggleAssignee = (userId: string) => {
    const newAssignees = selectedAssignees.includes(userId)
      ? selectedAssignees.filter((id) => id !== userId)
      : [...selectedAssignees, userId];
    setSelectedAssignees(newAssignees);
    resetPagination();
    fetchTickets(0, false, {
      channels: selectedChannels,
      statuses: statusFilter,
      handlers: handlerFilter,
      dateRange: dateRange,
      assignees: newAssignees,
      searchQuery: searchQuery,
    });
  };
  const handleSearch = () => {
    resetPagination();
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    resetPagination();
  };

  const groupConversationsByDate = (conversations: Conversation[]) => {
    const groups: { [key: string]: Conversation[] } = {};

    conversations.forEach((conversation) => {
      const date = new Date(
        conversation.latest_message_timestamp ||
          conversation.updated_at ||
          conversation.created_at ||
          0
      );
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      let groupKey: string;
      if (date.toDateString() === today.toDateString()) {
        groupKey = "Today";
      } else if (date.toDateString() === yesterday.toDateString()) {
        groupKey = "Yesterday";
      } else {
        groupKey = date.toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year:
            date.getFullYear() !== today.getFullYear() ? "numeric" : undefined,
        });
      }

      if (!groups[groupKey]) {
        groups[groupKey] = [];
      }
      groups[groupKey].push(conversation);
    });

    return groups;
  };

  const formatRelativeTime = (date: string | null) => {
    if (!date) return "Recently";

    const now = new Date();
    const messageDate = new Date(date);
    const diffInMinutes = Math.floor(
      (now.getTime() - messageDate.getTime()) / (1000 * 60)
    );

    if (diffInMinutes < 1) return "Just now";
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return messageDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
    });
  };

  const truncateMessage = (message: string, maxLength: number = 35) => {
    if (!message) return "No message content available";
    const cleanMessage = message.trim().replace(/\s+/g, " ");
    return cleanMessage.length > maxLength
      ? cleanMessage.substring(0, maxLength) + "..."
      : cleanMessage;
  };

  const handleTicketClick = (ticket: Conversation) => {
    setSelectedTicket(ticket);
  };

  const handleBackToList = () => {
    setSelectedTicket(null);
  };

  const handleToggleChatList = (show: boolean) => {
    setShowChatList(show);
  };

  const handleTagsUpdate = (updatedTags: any[]) => {
    if (!selectedTicket) return;

    const updatedSelectedTicket = {
      ...selectedTicket,
      conversation_tags: updatedTags,
    };
    setSelectedTicket(updatedSelectedTicket);

    setTickets((prev) =>
      prev.map((ticket) =>
        ticket.id === selectedTicket.id
          ? { ...ticket, conversation_tags: updatedTags }
          : ticket
      )
    );
  };

  const handleConversationClosed = (conversationId: string) => {
    // Optimistically remove the conversation from the list
    setTickets((prev) => prev.filter((ticket) => ticket.id !== conversationId));
    
    // Update total count
    setTotalCount((prev) => Math.max(0, prev - 1));
    
    // Clear selected ticket if it matches
    if (selectedTicket?.id === conversationId) {
      setSelectedTicket(null);
    }
  };

  const handleAssignUser = async (conversationId: string, toUserId: string) => {
    let response: any;
    try {
      const actionExecutorUserId = user.id; 
      response = await AssignUserCall(conversationId, toUserId, actionExecutorUserId);

      // Check if response has error property
      if (response.error) {
        toast({
          title: "Error",
          description: response.error,
          variant: "destructive",
          duration: 2000,
        });
        throw new Error(response.error);
      }

      // The real-time subscription will handle updating the UI
    } catch (error: any) {
      console.error("Error assigning conversation:", error);
      // Only show toast if error message is not already shown (i.e., if it's a network error)
      const errorMessage = error.message || "";
      const responseError = response?.error || "";
      if (!errorMessage.includes(responseError) && responseError) {
        // Error already shown via response.error check above
        // Don't show duplicate toast
      } else if (!response?.error) {
        // Network or other error not from API response
        toast({
          title: "Error",
          description: errorMessage || "Failed to assign conversation",
          variant: "destructive",
          duration: 2000,
        });
      }
      throw error;
    }
  };

  return (
    <SubscriptionCheck bypassCheck={true}>
      <style>{styles}</style>
      <DashboardLayout>
        <div className="flex flex-col h-full bg-gray-50">
          <div className="flex flex-1 overflow-hidden">
            <div
              className={`${showChatList ? "w-96" : "w-0"} flex flex-col border-r border-gray-200 transition-all duration-300 overflow-hidden`}
            >
              <div className=" flex flex-col">
                <div className="pt-4 pb-2 px-4 border-b border-gray-200">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-gray-900">
                      Conversations
                    </h2>

                    {(userRole === "owner" || userRole === "admin") && (
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setShowAgents(!showAgents);
                            setShowFilters(false);
                          }}
                          className="text-xs relative"
                        >
                          <Users className="h-4 w-4 mr-1" />
                          Assignee
                          {(() => {
                            const activeUserFilterCount =
                              selectedAssignees.length;
                            return activeUserFilterCount > 0 ? (
                              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5 min-w-[18px] h-[18px] flex items-center justify-center font-medium">
                                {activeUserFilterCount}
                              </span>
                            ) : null;
                          })()}
                          {showAgents ? (
                            <ChevronUp className="h-4 w-4 ml-1" />
                          ) : (
                            <ChevronDown className="h-4 w-4 ml-1" />
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setShowFilters(!showFilters);
                            setShowAgents(false);
                          }}
                          className="text-xs relative"
                        >
                          <Filter className="h-4 w-4 mr-1" />
                          Filters
                          {(() => {
                            const activeFilterCount =
                              selectedChannels.length +
                              statusFilter.length +
                              handlerFilter.length +
                              (dateRange.from ? 1 : 0);
                            return activeFilterCount > 0 ? (
                              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5 min-w-[18px] h-[18px] flex items-center justify-center font-medium">
                                {activeFilterCount}
                              </span>
                            ) : null;
                          })()}
                          {showFilters ? (
                            <ChevronUp className="h-4 w-4 ml-1" />
                          ) : (
                            <ChevronDown className="h-4 w-4 ml-1" />
                          )}
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex-1 max-w-md mx-4">
                  <div className="relative my-2">
                    <AntdInput.Search
                      placeholder="Search by conversation ID, customer name, or phone..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                    />
                  </div>
                </div>

                {/* Offered Conversations Component */}
                <OfferedConversations userId={user.id} />

                {showAgents && (
                  <div className="p-4 bg-gray-50 border-b border-gray-200">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-medium text-gray-700">
                        Chats assigned to
                      </h3>
                      <div className="flex items-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            clearAllFilters(true);
                          }}
                          className="h-8 text-xs text-gray-500"
                        >
                          Clear all
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowAgents(false)}
                          className="h-8 text-xs text-gray-500"
                        >
                          Done
                        </Button>
                      </div>
                    </div>

                    {selectedAssignees.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-4">
                        {selectedAssignees.map((aid) => {
                          const u = orgUsers.find(
                            (u) => u?.user_id === aid || u?.id === aid
                          );
                          const label =
                            u?.full_name || u?.email || aid?.slice(0, 6) + "…";
                          return (
                            <Badge
                              key={aid}
                              variant="secondary"
                              className="py-1"
                            >
                              {label}
                              <X
                                className="ml-1 h-3 w-3 cursor-pointer"
                                onClick={() => toggleAssignee(aid)}
                              />
                            </Badge>
                          );
                        })}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2 max-h-64 overflow-auto pr-2">
                      {agentUsers.length === 0 && (
                        <div className="col-span-2 text-xs text-gray-400">
                          No agents found
                        </div>
                      )}
                      {agentUsers.map((u) => {
                        const uid = u?.user_id || u?.id;
                        if (!uid) return null;
                        const name = u?.full_name || u?.email || uid;
                        return (
                          <div
                            key={uid}
                            className="flex items-center gap-2 min-w-0"
                          >
                            <Checkbox
                              id={`assignee-${uid}`}
                              checked={selectedAssignees.includes(uid)}
                              onCheckedChange={() => toggleAssignee(uid)}
                            />
                            <Label
                              htmlFor={`assignee-${uid}`}
                              className="text-xs cursor-pointer block flex-1 truncate"
                              title={name}
                            >
                              {name}
                            </Label>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {showFilters && (
                  <div className="p-4 bg-gray-50 border-b border-gray-200">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-medium text-gray-700">
                        Filters
                      </h3>
                      <div className="flex items-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => clearAllFilters(false)}
                          className="h-8 text-xs text-gray-500"
                        >
                          Clear all
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={applyAllFilters}
                          className="h-8 text-xs text-gray-500"
                        >
                          Apply all
                        </Button>
                      </div>
                    </div>

                    {(selectedChannels.length > 0 ||
                      statusFilter.length > 0 ||
                      handlerFilter.length > 0 ||
                      dateRange.from) && (
                      <div className="flex flex-wrap gap-2 mb-4">
                        {selectedChannels.map((channel) => (
                          <Badge
                            key={channel}
                            variant="secondary"
                            className="py-1"
                          >
                            {channel === "widget"
                              ? "Live Chat"
                              : channel === "whatsapp"
                                ? "WhatsApp"
                                : channel === "instagram"
                                  ? "Instagram"
                                  : channel === "playground"
                                    ? "Playground"
                                    : channel}
                            <X
                              className="ml-1 h-3 w-3 cursor-pointer"
                              onClick={() => toggleChannel(channel)}
                            />
                          </Badge>
                        ))}
                        {statusFilter.map((status) => (
                          <Badge
                            key={status}
                            variant="secondary"
                            className="py-1"
                          >
                            {status.charAt(0).toUpperCase() + status.slice(1)}
                            <X
                              className="ml-1 h-3 w-3 cursor-pointer"
                              onClick={() => toggleStatus(status)}
                            />
                          </Badge>
                        ))}
                        {handlerFilter.map((handler) => (
                          <Badge
                            key={handler}
                            variant="secondary"
                            className="py-1"
                          >
                            {handler === "ai" ? "AI Handled" : "Human Handled"}
                            <X
                              className="ml-1 h-3 w-3 cursor-pointer"
                              onClick={() => toggleHandler(handler)}
                            />
                          </Badge>
                        ))}
                        {dateRange.from && (
                          <Badge variant="secondary" className="py-1">
                            {format(dateRange.from, "PP")}{" "}
                            {dateRange.to && `- ${format(dateRange.to, "PP")}`}
                            <X
                              className="ml-1 h-3 w-3 cursor-pointer"
                              onClick={() => {
                                setDateRange({
                                  from: undefined,
                                  to: undefined,
                                });
                                resetPagination();
                                fetchTickets(0, false, {
                                  channels: selectedChannels,
                                  statuses: statusFilter,
                                  handlers: handlerFilter,
                                  dateRange: { from: undefined, to: undefined },
                                  assignees: selectedAssignees,
                                });
                              }}
                            />
                          </Badge>
                        )}
                        {selectedAssignees.map((aid) => {
                          const u = orgUsers.find(
                            (u) => u?.user_id === aid || u?.id === aid
                          );
                          const label =
                            u?.full_name || u?.email || aid?.slice(0, 6) + "…";
                          return (
                            <Badge
                              key={aid}
                              variant="secondary"
                              className="py-1"
                            >
                              {label}
                              <X
                                className="ml-1 h-3 w-3 cursor-pointer"
                                onClick={() => toggleAssignee(aid)}
                              />
                            </Badge>
                          );
                        })}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <h4 className="text-xs font-medium text-gray-500 mb-2">
                          Channels
                        </h4>
                        <div className="space-y-2">
                          {availableChannels.map((channel) => (
                            <div
                              key={channel}
                              className="flex items-center space-x-2"
                            >
                              <Checkbox
                                id={`channel-${channel}`}
                                checked={selectedChannels.includes(channel)}
                                onCheckedChange={() => toggleChannel(channel)}
                              />
                              <Label
                                htmlFor={`channel-${channel}`}
                                className="text-xs cursor-pointer"
                              >
                                {channel === "widget"
                                  ? "Live Chat"
                                  : channel === "whatsapp"
                                    ? "WhatsApp"
                                    : channel === "instagram"
                                      ? "Instagram"
                                      : channel === "playground"
                                        ? "Playground"
                                        : channel === "messenger"
                                          ? "Messenger"
                                          : channel}
                              </Label>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <h4 className="text-xs font-medium text-gray-500 mb-2">
                            Status
                          </h4>
                          <div className="space-y-2">
                            <div className="flex items-center space-x-2">
                              <Checkbox
                                id="status-open"
                                checked={statusFilter.includes("open")}
                                onCheckedChange={() => toggleStatus("open")}
                              />
                              <Label
                                htmlFor="status-open"
                                className="text-xs cursor-pointer"
                              >
                                Open
                              </Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Checkbox
                                id="status-closed"
                                checked={statusFilter.includes("closed")}
                                onCheckedChange={() => toggleStatus("closed")}
                              />
                              <Label
                                htmlFor="status-closed"
                                className="text-xs cursor-pointer"
                              >
                                Closed
                              </Label>
                            </div>
                          </div>
                        </div>

                        {/* Handler Filter */}
                        <div>
                          <h4 className="text-xs font-medium text-gray-500 mb-2">
                            Handled By
                          </h4>
                          <div className="space-y-2">
                            <div className="flex items-center space-x-2">
                              <Checkbox
                                id="handler-ai"
                                checked={handlerFilter.includes("ai")}
                                onCheckedChange={() => toggleHandler("ai")}
                              />
                              <Label
                                htmlFor="handler-ai"
                                className="text-xs cursor-pointer"
                              >
                                AI
                              </Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Checkbox
                                id="handler-human"
                                checked={handlerFilter.includes("human")}
                                onCheckedChange={() => toggleHandler("human")}
                              />
                              <Label
                                htmlFor="handler-human"
                                className="text-xs cursor-pointer"
                              >
                                Human
                              </Label>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Ticket List */}
              <ChatList
                tickets={filteredTickets}
                groupConversationsByDate={groupConversationsByDate}
                selectedTicket={selectedTicket}
                handleTicketClick={handleTicketClick}
                formatRelativeTime={formatRelativeTime}
                loading={loading}
                loadingMore={loadingMore}
                hasMore={hasMore}
                onLoadMore={loadMoreConversations}
                totalCount={totalCount}
                userRole={userRole}
                orgUsers={orgUsers}
                organizationId={user?.user_metadata?.organization_id || null}
                onAssignUser={handleAssignUser}
              />
            </div>

            {/* Right Panel - Chat View */}
            <div className="flex-1 flex bg-white relative">
              {/* Show Chat List Button when hidden */}
              {!showChatList && (
                <div className="absolute top-4 left-4 z-10">
                  <button
                    onClick={() => setShowChatList(true)}
                    className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg shadow-md border border-gray-200 dark:border-gray-600 transition-colors"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 6h16M4 12h16M4 18h16"
                      />
                    </svg>
                    <span className="text-sm font-medium">
                      Show Conversations
                    </span>
                  </button>
                </div>
              )}

              {selectedTicket ? (
                <ChatView
                  customer={selectedTicket.customer}
                  conversationId={selectedTicket.id}
                  onBack={handleBackToList}
                  onToggleChatList={handleToggleChatList}
                  tags={selectedTicket.conversation_tags || []}
                  agentId={agentId}
                  onTagsUpdate={handleTagsUpdate}
                  onConversationClosed={handleConversationClosed}
                />
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                    <svg
                      className="w-8 h-8 text-gray-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No Conversation Selected
                  </h3>
                  <p className="text-sm text-gray-500 max-w-sm">
                    Choose a conversation from the list to start chatting or
                    take over an AI conversation
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </DashboardLayout>
    </SubscriptionCheck>
  );
}
