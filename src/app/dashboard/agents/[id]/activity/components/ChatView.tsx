"use client";

import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { createClient } from "../../../../../../../supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  TooltipProvider,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import {
  Send,
  Copy,
  Image as ImageIcon,
  Loader2,
  Terminal,
  X,
  ArrowLeft,
  Edit,
  Trash2,
  Check,
  Plus,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import Image from "next/image";
import ToolCallView from "../../../../../../components/ToolCallView";
import { AudioPlayer } from "../../../../../../components/chat-components/AudioPlayer";
import { ImageMessage } from "../../../../../../components/chat-components/ImageMessage";
import { useUser } from "@/app/context/UserContext";
import { useUserStatus } from "@/contexts/UserStatusContext";

interface Message {
  id: string;
  message: string;
  sender_type: "user" | "ai" | "human";
  created_at: string;
  conversation_id: string;
  message_type?: "text" | "audio" | "image";
  file_url?: string;
}

export interface Customer {
  whatsapp_phone_number: string;
  name?: string;
}

interface ChatViewProps {
  conversationId: string;
  onBack: () => void;
  onToggleChatList?: (show: boolean) => void;
  tags: any[];
  agentId: string;
  onTagsUpdate?: (updatedTags: any[]) => void;
  customer?: Customer;
  onConversationClosed?: (conversationId: string) => void;
}

export default function ChatView({
  customer,
  conversationId,
  onBack,
  onToggleChatList,
  tags,
  agentId,
  onTagsUpdate,
  onConversationClosed,
}: ChatViewProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [conversationStatus, setConversationStatus] = useState<string>("AI");
  const [isSending, setIsSending] = useState(false);
  const [isClosed, setIsClosed] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [channel, setChannel] = useState<string>("");
  const [handedOffTo, setHandedOffTo] = useState<string | null>(null);
  
  // Get current user and status
  const { user } = useUser();
  const { userStatus } = useUserStatus();
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(
    null
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [messagesWithToolCalls, setMessagesWithToolCalls] = useState<
    Set<string>
  >(new Set());

  // Tag states
  const [isSavingTag, setIsSavingTag] = useState(false);
  const [localTags, setLocalTags] = useState<any[]>(tags);

  // Tag selection states
  const [availableTags, setAvailableTags] = useState<any[]>([]);
  const [isLoadingTags, setIsLoadingTags] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedTagForSubtags, setSelectedTagForSubtags] = useState<any>(null);
  const [isSubtagDropdownOpen, setIsSubtagDropdownOpen] = useState(false);
  const [tagSearchTerm, setTagSearchTerm] = useState("");

  // Multiselect states
  const [pendingChanges, setPendingChanges] = useState<{
    add: Array<{ tagName: string; subtag?: string }>;
    remove: Array<{ tagName: string; subtag?: string }>;
  }>({ add: [], remove: [] });
  const [showApplyChanges, setShowApplyChanges] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  // Delete confirmation states
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [tagToDelete, setTagToDelete] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null); // Add this new ref

  // Add state to track if user is at bottom
  const [isUserAtBottom, setIsUserAtBottom] = useState(true);

  const [takingOver, setTakingOver] = useState(false);

  // new message count
  const [newMessageCount, setNewMessageCount] = useState(0);
  const prevMessagesLengthRef = useRef<number>(0);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    setIsUserAtBottom(true);
    setNewMessageCount(0);
  }, []);

  const didInitialBottomScrollRef = useRef(false);

  // Clean up temporary human messages after a timeout
  useEffect(() => {
    const cleanupTempMessages = () => {
      setMessages((prev) => {
        const now = Date.now();
        const filtered = prev.filter((msg) => {
          if (msg.id.startsWith("temp-human-")) {
            // Remove temp messages older than 10 seconds
            const messageTime = new Date(msg.created_at).getTime();
            return now - messageTime < 10000;
          }
          return true;
        });

        return filtered;
      });
    };

    const interval = setInterval(cleanupTempMessages, 5000); // Check every 5 seconds
    return () => clearInterval(interval);
  }, []);


  // Sync localTags with tags prop
  useEffect(() => {
    setLocalTags(tags);
  }, [tags]);

  // Helper function to update local tags and notify parent
  const updateLocalTags = (newTags: any[]) => {
    setLocalTags(newTags);
    onTagsUpdate?.(newTags);
  };

  // Prefetch available tags on component mount
  useEffect(() => {
    if (agentId) {
      fetchAvailableTags();
    }
  }, [agentId]);

  // Function to check if a message has tool calls
  const checkMessageForToolCalls = useCallback(
    async (messageId: string): Promise<boolean> => {
      try {
        // Check if messageId is a valid UUID (not a temporary ID)
        const uuidRegex =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(messageId)) {
          return false;
        }

        const supabase = createClient();
        const { data, error } = await supabase
          .from("conversation_detail_tool_call")
          .select("id")
          .eq("conversation_detail_id", messageId)
          .limit(1);

        if (error) {
          console.error("Error checking for tool calls:", error);
          return false;
        }

        return data && data.length > 0;
      } catch (err) {
        console.error("Error checking for tool calls:", err);
        return false;
      }
    },
    []
  );

  // Function to check tool calls for multiple messages
  const checkMessagesForToolCalls = useCallback(
    async (aiMessages: Message[]) => {
      const newMessagesWithToolCalls = new Set<string>();

      for (const message of aiMessages) {
        if (message.sender_type === "ai") {
          const hasToolCalls = await checkMessageForToolCalls(message.id);
          if (hasToolCalls) {
            newMessagesWithToolCalls.add(message.id);
          }
        }
      }

      setMessagesWithToolCalls(newMessagesWithToolCalls);
    },
    [checkMessageForToolCalls]
  );

  // Function to check tool calls for a single message and update state
  const checkSingleMessageForToolCalls = useCallback(
    async (messageId: string) => {
      const hasToolCalls = await checkMessageForToolCalls(messageId);
      if (hasToolCalls) {
        setMessagesWithToolCalls((prev) => {
          const newSet = new Set(prev);
          newSet.add(messageId);
          return newSet;
        });
      }
    },
    [checkMessageForToolCalls]
  );

  // Function to fetch latest conversation status
  const fetchLatestConversationStatus = useCallback(async () => {
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("conversations")
        .select("status, is_closed, handed_off_to")
        .eq("id", conversationId)
        .single();

      if (error) {
        return;
      }

      if (data) {
        setConversationStatus(data.status);
        setIsClosed(data.is_closed || false);
        setHandedOffTo(data.handed_off_to || null);
      }
    } catch (err) {
      console.error("Error fetching latest conversation status:", err);
    }
  }, [conversationId]);

  // Function to refetch messages and gracefully update the UI
  const refetchMessages = useCallback(async () => {
    try {
      const supabase = createClient();

      // Fetch messages from database
      const { data, error: messagesError } = await supabase
        .from("conversation_details")
        .select("*")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });

      if (messagesError) {
        console.error("Error refetching messages:", messagesError);
        return;
      }

      setMessages(data || []);

      // Check for tool calls for AI messages
      if (data && data.length > 0) {
        const aiMessages = data.filter((msg) => msg.sender_type === "ai");
        if (aiMessages.length > 0) {
          await checkMessagesForToolCalls(aiMessages);
        }
      }
    } catch (err) {
      console.error("Error refetching messages:", err);
    }
  }, [conversationId, checkMessagesForToolCalls]);

  const closeConversation = async () => {
    if (isClosing) return;

    try {
      setIsClosing(true);
      const response = await fetch(
        "/api/conversation/protected/close-conversation",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ conversationId, isClosed: true }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to close conversation");
      }

      setIsClosed(true);
      
      // Notify parent component about the closed conversation
      onConversationClosed?.(conversationId);
      
      // Clear selection and show empty state
      onBack();
    } catch (err) {
      console.error("Error closing conversation:", err);
      setError("Failed to close conversation");
    } finally {
      setIsClosing(false);
    }
  };

  // Add function to check if user is at bottom of scroll
  const checkIfUserAtBottom = useCallback(() => {
    if (!messagesContainerRef.current) return true;

    const { scrollTop, scrollHeight, clientHeight } =
      messagesContainerRef.current;
    const threshold = 100; // pixels from bottom
    return scrollHeight - scrollTop - clientHeight < threshold;
  }, []);

  const handleScroll = useCallback(() => {
    const atBottom = checkIfUserAtBottom();
    setIsUserAtBottom(atBottom);
    if (atBottom) setNewMessageCount(0);
  }, [checkIfUserAtBottom]);


  useEffect(() => {
    if (!messagesEndRef.current) return;

    const prevLen = prevMessagesLengthRef.current ?? 0;
    const added = Math.max(0, messages.length - prevLen);

    // Initial or first message → snap to bottom
    if (messages.length <= 1) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
      setIsUserAtBottom(true);
      setNewMessageCount(0);
    } else if (added > 0) {
      // New messages arrived
      if (isUserAtBottom) {
        messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
        setNewMessageCount(0);
      } else {
        setNewMessageCount((c) => c + added);
      }
    }

    prevMessagesLengthRef.current = messages.length;
  }, [messages, isUserAtBottom]);

  useEffect(() => {
    if (didInitialBottomScrollRef.current) return;
    if (!loading && messagesEndRef.current && messages.length > 0) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        setIsUserAtBottom(true);
        setNewMessageCount(0);
        didInitialBottomScrollRef.current = true;
        prevMessagesLengthRef.current = messages.length;
      }, 100);
    }
  }, [loading, messages.length]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && sidebarOpen) {
        setSidebarOpen(false);
        setSelectedMessageId(null);
        onToggleChatList?.(true); // Show chat list when sidebar closes
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [sidebarOpen, onToggleChatList]);

  useEffect(() => {
    const root = messagesContainerRef.current;
    const target = messagesEndRef.current;
    if (!root || !target) return;

    const observer = new IntersectionObserver(
      () => {
        // Use scroll math for consistent thresholded detection
        const atBottom = checkIfUserAtBottom();
        setIsUserAtBottom(atBottom);
        if (atBottom) setNewMessageCount(0);
      },
      {
        root,
        // Make bottom detection slightly strict so a tiny scroll up shows the button
        rootMargin: '0px 0px -16px 0px',
        threshold: 0,
      }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [loading, messages.length, checkIfUserAtBottom]);

  useEffect(() => {
    if (!conversationId) {
      setError("No conversation ID provided");
      setLoading(false);
      return;
    }

    const fetchConversationStatus = async () => {
      try {
        const supabase = createClient();
        const { data, error: statusError } = await supabase
          .from("conversations")
          .select("status, is_closed, channel, handed_off_to")
          .eq("id", conversationId)
          .single();

        if (statusError) {
          console.error("Error fetching conversation status:", statusError);
        } else if (data) {
          setConversationStatus(data.status);
          setIsClosed(data.is_closed || false);
          setChannel(data.channel || "");
          setHandedOffTo(data.handed_off_to || null);
        }
      } catch (err) {
        console.error("Error fetching conversation status:", err);
      }
    };

    const fetchMessages = async () => {
      try {
        setLoading(true);
        const supabase = createClient();

        // Fetch messages
        const { data, error: messagesError } = await supabase
          .from("conversation_details")
          .select("*")
          .eq("conversation_id", conversationId)
          .order("created_at", { ascending: true });

        if (messagesError) {
          console.error("Error fetching messages:", messagesError);
          setError("Error fetching conversation history");
        } else {
          setMessages(data || []);
          setError(null);

          // Check for tool calls for AI messages
          if (data && data.length > 0) {
            const aiMessages = data.filter((msg) => msg.sender_type === "ai");
            if (aiMessages.length > 0) {
              checkMessagesForToolCalls(aiMessages);
            }
          }
        }

        // Fetch the conversation status
        const { data: conversationData, error: conversationError } =
          await supabase
            .from("conversations")
            .select("status")
            .eq("id", conversationId)
            .single();

        if (conversationError) {
          console.error(
            "Error fetching conversation status:",
            conversationError
          );
        } else if (conversationData) {
          setConversationStatus(conversationData.status);
        }
      } catch (err) {
        console.error("Unexpected error:", err);
        setError("An unexpected error occurred");
      } finally {
        setLoading(false);
      }
    };

    // Set up real-time broadcast channel for new messages and conversation status changes
    const setupBroadcastChannel = async () => {
      const supabase = createClient();

      // Create a channel for this conversation
      const channel = supabase.channel(
        `conversation-messages-${conversationId}`,
        {
          config: { broadcast: { self: false } },
        }
      );

      // Listen for new messages
      channel
        .on("broadcast", { event: "new-message" }, (payload) => {
          // Fetch latest conversation status on every message to ensure real-time updates
          fetchLatestConversationStatus();

          const messageData = payload.payload || payload;

          if (messageData && messageData.sender_type) {
            // If it's an AI message, refetch to get conversation_detail_id
            if (messageData.sender_type === "ai") {
              setTimeout(() => {
                refetchMessages();
              }, 500);
              return;
            }

            const newMessage = {
              id: messageData.id || `temp-${Date.now()}`,
              message: messageData.message,
              sender_type: messageData.sender_type,
              created_at: messageData.created_at || new Date().toISOString(),
              conversation_id: messageData.conversation_id || conversationId,
              message_type:
                (messageData.message_type as "text" | "audio" | "image") ||
                "text",
              file_url: messageData.file_url,
            };

            setMessages((prev) => {
              const existingMessageIndex = prev.findIndex(
                (msg) => msg.id === newMessage.id
              );
              if (existingMessageIndex !== -1) {
                const updatedMessages = [...prev];
                updatedMessages[existingMessageIndex] = newMessage;
                return updatedMessages;
              }

              // Check if we have a similar message (same content, sender, and time) with temp ID
              const similarMessageIndex = prev.findIndex(
                (msg) =>
                  msg.message === newMessage.message &&
                  msg.sender_type === newMessage.sender_type &&
                  Math.abs(
                    new Date(msg.created_at).getTime() -
                      new Date(newMessage.created_at).getTime()
                  ) < 3000 &&
                  msg.id.startsWith("temp-")
              );

              if (similarMessageIndex !== -1) {
                const updatedMessages = [...prev];
                updatedMessages[similarMessageIndex] = newMessage;
                return updatedMessages;
              }

              // For human messages, check if we have a very recent similar message
              // This prevents duplicates when human messages are added both via API response and broadcast
              if (newMessage.sender_type === "human") {
                // First, try to find a temporary human message with the same content
                const tempMessageIndex = prev.findIndex(
                  (msg) =>
                    msg.message === newMessage.message &&
                    msg.sender_type === newMessage.sender_type &&
                    msg.id.startsWith("temp-human-")
                );

                if (tempMessageIndex !== -1) {
                  const updatedMessages = [...prev];
                  updatedMessages[tempMessageIndex] = newMessage;
                  return updatedMessages;
                }

                // Fallback: check for any very recent similar message (5 second window)
                const duplicateMessageIndex = prev.findIndex(
                  (msg) =>
                    msg.message === newMessage.message &&
                    msg.sender_type === newMessage.sender_type &&
                    Math.abs(
                      new Date(msg.created_at).getTime() -
                        new Date(newMessage.created_at).getTime()
                    ) < 5000 // 5 second window
                );

                if (duplicateMessageIndex !== -1) {
                  return prev; // Don't add the duplicate
                }
              }

              // If it's an AI message, check for tool calls
              if (newMessage.sender_type === "ai") {
                // Add a small delay to ensure the message is saved to database
                setTimeout(() => {
                  checkSingleMessageForToolCalls(newMessage.id);
                }, 1000);
              }

              return [...prev, newMessage];
            });
          }
        })
        .on("broadcast", { event: "status-update" }, (payload) => {
          // Always fetch the latest status from database instead of relying on broadcast payload
          fetchLatestConversationStatus();
        })
        .on("broadcast", { event: "notification" }, (payload) => {
          const notificationData = payload.payload || payload;

          // Check for conversation status change notifications
          if (notificationData && notificationData.message) {
            fetchLatestConversationStatus();
          }
        })
        .subscribe();

      return channel;
    };

    fetchConversationStatus();
    fetchMessages();
    const channelPromise = setupBroadcastChannel();

    // Cleanup channel when component unmounts
    return () => {
      channelPromise.then((channel) => {
        const supabase = createClient();
        if (channel) {
          supabase.removeChannel(channel);
        }
      });
    };
  }, [
    conversationId,
    fetchLatestConversationStatus,
    refetchMessages,
    checkSingleMessageForToolCalls,
  ]);

  // Calculate if user can send messages based on conversation status, assignment, and user status
  const canSendMessage = useMemo(() => {
    // If conversation is closed, cannot send
    if (isClosed) return false;
    
    // If conversation is in AI mode, can send (will trigger handoff)
    if (conversationStatus !== "human") return true;
    
    // For human conversations, check if user is assigned
    if (conversationStatus === "human") {
      // Check if user is the assigned user
      if (!user?.id || handedOffTo !== user.id) {
        return false;
      }
      
      // Check if user status is valid for sending messages
      const invalidStatuses = ["offline", "onBreak", "unavailable"];
      if (invalidStatuses.includes(userStatus)) {
        return false;
      }
    }
    
    return true;
  }, [isClosed, conversationStatus, handedOffTo, user?.id, userStatus]);

  // Calculate if user can take over conversation (must be admin/owner and status must be available)
  const canTakeOver = useMemo(() => {
    // Check if user has admin or owner role
    const userRole = user?.user_metadata?.role;
    const isAdminOrOwner = userRole === "admin" || userRole === "owner";
    
    // Check if user status is available
    const isStatusAvailable = userStatus === "available";
    
    return isAdminOrOwner && isStatusAvailable;
  }, [user?.user_metadata?.role, userStatus]);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || isSending || !canSendMessage) return;

    try {
      setIsSending(true);
      const supabase = createClient();

      // Validate before sending if conversation is in human mode
      if (conversationStatus === "human") {
        // Check if user is the assigned user
        if (!user?.id || handedOffTo !== user.id) {
          toast.error("Only the assigned user can send messages in this conversation");
          setIsSending(false);
          return;
        }
        
        // Check if user status is valid for sending messages
        const invalidStatuses = ["offline", "onBreak", "unavailable"];
        if (invalidStatuses.includes(userStatus)) {
          const statusDisplay = userStatus === "offline" ? "offline" : 
                               userStatus === "onBreak" ? "on break" : 
                               "unavailable";
          toast.error(`Cannot send messages while your status is ${statusDisplay}. Please update your status first.`);
          setIsSending(false);
          return;
        }
      }

      // Get conversation channel
      const { data: conversation } = await supabase
        .from("conversations")
        .select("channel")
        .eq("id", conversationId)
        .single();


      // Create a temporary message ID to track this specific message
      const tempMessageId = `temp-human-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      // Add the message to UI immediately with temp ID for better UX
      const tempMessageObj = {
        id: tempMessageId,
        message: newMessage,
        sender_type: "human" as const,
        created_at: new Date().toISOString(),
        conversation_id: conversationId,
        message_type: "text" as const,
        file_url: undefined,
      };

      setMessages((prev) => [...prev, tempMessageObj]);

      // Send human message using the new API
      const response = await fetch(
        "/api/conversation/protected/human-message",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            conversationId,
            message: newMessage,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Failed to send message" }));
        throw new Error(errorData.error || "Failed to send message");
      }

      const data = await response.json();

      // Clear the input
      setNewMessage("");
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
    } catch (err: any) {
      console.error("Error sending message:", err);
      setError(err.message || "Failed to send message");

      // Remove the temporary message if there was an error
      setMessages((prev) =>
        prev.filter((msg) => !msg.id.startsWith("temp-human-"))
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleTakeOver = async (ticketId: string, e: React.MouseEvent) => {
    setTakingOver(true);
    e.stopPropagation(); // Prevent the card click event from firing

    try {
      const supabase = createClient();

      // First get the current status and id
      const { data: conversation } = await supabase
        .from("conversations")
        .select("status,id")
        .eq("id", ticketId)
        .single();

      if (!conversation) {
        console.error("Conversation not found");
        toast.error("Conversation not found");
        return;
      }

      // Update the conversation status to 'human'
      const response = await fetch(
        "/api/conversation/protected/takeover-conversation",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ conversationId: ticketId }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Failed to take over conversation" }));
        toast.error(errorData.error || "Failed to take over conversation");
        return;
      }

      // Update local state immediately
      setConversationStatus("human");
    } catch (err: any) {
      console.error("Unexpected error taking over conversation:", err);
      toast.error(err.message || "An unexpected error occurred while taking over the conversation");
    } finally {
      setTakingOver(false);
    }
  };

  // Fetch available tags for dropdown
  const fetchAvailableTags = async () => {
    try {
      setIsLoadingTags(true);
      const response = await fetch(`/api/tags/protected?agentId=${agentId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const tags = await response.json();
      setAvailableTags(tags);
    } catch (error) {
      console.error("Error fetching available tags:", error);
      toast.error("Failed to load available tags");
    } finally {
      setIsLoadingTags(false);
    }
  };

  // Add to pending changes
  const addToPendingChanges = (
    type: "add" | "remove",
    tagName: string,
    subtag?: string
  ) => {
    setPendingChanges((prev) => {
      const opposite = type === "add" ? "remove" : "add";

      // Remove from opposite array if exists
      let newOpposite = prev[opposite].filter(
        (item) => !(item.tagName === tagName && item.subtag === subtag)
      );

      // Add to current type array if not already exists
      const exists = prev[type].some(
        (item) => item.tagName === tagName && item.subtag === subtag
      );

      let newCurrent = exists
        ? prev[type].filter(
            (item) => !(item.tagName === tagName && item.subtag === subtag)
          )
        : [...prev[type], { tagName, subtag }];

      // Smart logic: If we're removing subtags and ALL subtags of this tag would be removed,
      // replace individual subtag removals with a single tag removal
      if (type === "remove" && subtag) {
        // Find the tag in availableTags to get all its subtags
        const tagData = availableTags.find((tag) => tag.tag_name === tagName);
        if (tagData && tagData.subtags) {
          // Get all subtags for this tag
          const allSubtags = tagData.subtags;

          // Get currently selected subtags for this tag
          const currentTag = localTags.find((tag) => tag.tag_name === tagName);
          const currentlySelectedSubtags = currentTag?.subtags || [];

          // Get all subtags that would be removed (in pending changes + this new one)
          const subtagsToRemove = newCurrent
            .filter((item) => item.tagName === tagName && item.subtag)
            .map((item) => item.subtag);

          // Check if we're removing ALL currently selected subtags
          const wouldRemoveAllCurrentSubtags = currentlySelectedSubtags.every(
            (currentSubtag: string) => subtagsToRemove.includes(currentSubtag)
          );

          if (
            wouldRemoveAllCurrentSubtags &&
            currentlySelectedSubtags.length > 0
          ) {
            // Remove all individual subtag removals for this tag
            newCurrent = newCurrent.filter(
              (item) => !(item.tagName === tagName && item.subtag)
            );

            // Add a single tag removal instead
            const tagRemovalExists = newCurrent.some(
              (item) => item.tagName === tagName && !item.subtag
            );

            if (!tagRemovalExists) {
              newCurrent.push({ tagName, subtag: undefined });
            }
          }
        }
      }

      return {
        ...prev,
        [type]: newCurrent,
        [opposite]: newOpposite,
      };
    });

    setShowApplyChanges(true);
  };

  // Check if there are any pending changes
  const hasPendingChanges = () => {
    return pendingChanges.add.length > 0 || pendingChanges.remove.length > 0;
  };

  // Apply all pending changes
  const applyPendingChanges = () => {
    if (!hasPendingChanges()) return;
    setShowConfirmDialog(true);
  };

  // Cancel pending changes
  const cancelPendingChanges = () => {
    setPendingChanges({ add: [], remove: [] });
    setShowApplyChanges(false);
  };

  // Execute all confirmed changes
  const executeAllChanges = async () => {
    try {
      setIsSavingTag(true);

      // Process removals first
      for (const change of pendingChanges.remove) {
        await removeFromConversation(change.tagName, change.subtag);
      }

      // Group additions by tag name to make batch API calls
      const additionsByTag = pendingChanges.add.reduce(
        (acc, change) => {
          if (!acc[change.tagName]) {
            acc[change.tagName] = [];
          }
          if (change.subtag) {
            acc[change.tagName].push(change.subtag);
          }
          // If no subtag, we still want to process this tag (for main tag additions)
          return acc;
        },
        {} as Record<string, string[]>
      );

      // Process each tag with all its subtags in a single API call
      for (const [tagName, newSubtags] of Object.entries(additionsByTag)) {
        // Get current subtags for this tag
        const currentTag = localTags.find((tag) => tag.tag_name === tagName);
        const currentSubtags = currentTag?.subtags || [];

        // Combine current subtags with new ones (remove duplicates)
        const allSubtags = Array.from(
          new Set([...currentSubtags, ...newSubtags])
        );

        // Make single API call for this tag with all subtags
        await addTagToConversationBatch(tagName, allSubtags);
      }

      // Clear pending changes
      setPendingChanges({ add: [], remove: [] });
      setShowApplyChanges(false);
      toast.success("All changes applied successfully!");
    } catch (error) {
      console.error("Error applying changes:", error);
      toast.error("Failed to apply some changes. Please try again.");
    } finally {
      setIsSavingTag(false);
      setShowConfirmDialog(false);
    }
  };

  // Add tag with multiple subtags in a single API call (batch version)
  const addTagToConversationBatch = async (
    tagName: string,
    allSubtags: string[]
  ) => {
    try {
      const response = await fetch("/api/conversation-tags/protected", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          conversationId,
          tagName,
          subtags: allSubtags,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // Update local state
      const newTags = localTags.filter((tag) => tag.tag_name !== tagName);
      const newTag = {
        tag_name: tagName,
        subtags: allSubtags,
      };
      updateLocalTags([...newTags, newTag]);

      // Close dropdowns
      setIsDropdownOpen(false);
      setIsSubtagDropdownOpen(false);
      setSelectedTagForSubtags(null);
    } catch (error) {
      console.error("Error adding tag batch to conversation:", error);
      throw error; // Re-throw to be handled by executeAllChanges
    }
  };

  // Check if a tag is selected (considering current state + pending changes)
  const isTagSelected = (tagName: string) => {
    const currentlySelected = localTags.some((tag) => tag.tag_name === tagName);
    const pendingAdd = pendingChanges.add.some(
      (change) => change.tagName === tagName && !change.subtag
    );
    const pendingRemove = pendingChanges.remove.some(
      (change) => change.tagName === tagName && !change.subtag
    );

    if (pendingAdd) return true;
    if (pendingRemove) return false;
    return currentlySelected;
  };

  // Check if a specific tag/subtag combination is selected (considering pending changes)
  const isTagSubtagSelected = (tagName: string, subtag: string) => {
    const currentlySelected = localTags.some(
      (tag) =>
        tag.tag_name === tagName && tag.subtags && tag.subtags.includes(subtag)
    );
    const pendingAdd = pendingChanges.add.some(
      (change) => change.tagName === tagName && change.subtag === subtag
    );
    const pendingRemove = pendingChanges.remove.some(
      (change) => change.tagName === tagName && change.subtag === subtag
    );

    if (pendingAdd) return true;
    if (pendingRemove) return false;
    return currentlySelected;
  };

  // Remove tag or subtag from conversation
  const removeFromConversation = async (tagName: string, subtag?: string) => {
    try {
      setIsSavingTag(true);

      if (subtag) {
        // Check if this is the last subtag for this tag
        const currentTag = localTags.find((tag) => tag.tag_name === tagName);
        const isLastSubtag =
          currentTag?.subtags &&
          currentTag.subtags.length === 1 &&
          currentTag.subtags.includes(subtag);

        if (isLastSubtag) {
          // If removing the last subtag, remove the entire tag instead
          const url = `/api/conversation-tags/protected?conversationId=${conversationId}&tagName=${encodeURIComponent(tagName)}`;

          const response = await fetch(url, {
            method: "DELETE",
            headers: {
              "Content-Type": "application/json",
            },
          });

          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }

          // Remove entire tag from local state
          updateLocalTags(localTags.filter((tag) => tag.tag_name !== tagName));

          toast.success(
            `Tag "${tagName}" removed (last subtag "${subtag}" removed)!`
          );
        } else {
          // Remove specific subtag using subtag parameter
          const url = `/api/conversation-tags/protected?conversationId=${conversationId}&subtag=${encodeURIComponent(subtag)}`;

          const response = await fetch(url, {
            method: "DELETE",
            headers: {
              "Content-Type": "application/json",
            },
          });

          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }

          // Update local state - remove subtag
          const updatedTags = localTags.map((tag) => {
            if (tag.tag_name === tagName && tag.subtags) {
              const updatedSubtags = tag.subtags.filter(
                (s: string) => s !== subtag
              );
              return { ...tag, subtags: updatedSubtags };
            }
            return tag;
          });
          updateLocalTags(updatedTags);

          toast.success(`Subtag "${subtag}" removed successfully!`);
        }
      } else {
        // Remove entire tag using tagName parameter (for tags with no subtags)
        const url = `/api/conversation-tags/protected?conversationId=${conversationId}&tagName=${encodeURIComponent(tagName)}`;

        const response = await fetch(url, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        // Remove entire tag from local state
        updateLocalTags(localTags.filter((tag) => tag.tag_name !== tagName));

        toast.success(`Tag "${tagName}" removed successfully!`);
      }
    } catch (error) {
      console.error("Error removing from conversation:", error);
      toast.error("Failed to remove tag. Please try again.");
    } finally {
      setIsSavingTag(false);
    }
  };

  // Handle dropdown open
  const handleAddTagClick = () => {
    setIsDropdownOpen(true);
  };

  // Filter tags based on search term
  const filteredTags = availableTags.filter((tag) =>
    tag.tag_name.toLowerCase().includes(tagSearchTerm.toLowerCase())
  );

  // Clear search when dropdown closes
  const handleDropdownOpenChange = (open: boolean) => {
    setIsDropdownOpen(open);
    if (!open) {
      setTagSearchTerm("");
    }
  };

  // Delete entire tag with confirmation
  const handleDeleteTag = (tagName: string) => {
    setTagToDelete(tagName);
    setShowDeleteConfirm(true);
  };

  // Execute tag deletion
  const executeTagDeletion = async () => {
    if (!tagToDelete) return;

    try {
      setIsSavingTag(true);

      // Use tagName parameter to remove entire tag (including all subtags)
      const url = `/api/conversation-tags/protected?conversationId=${conversationId}&tagName=${encodeURIComponent(tagToDelete)}`;

      const response = await fetch(url, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // Remove entire tag from local state
      updateLocalTags(localTags.filter((tag) => tag.tag_name !== tagToDelete));

      toast.success(
        `Tag "${tagToDelete}" and all its subtags removed successfully!`
      );

      // Close dropdowns
      setIsDropdownOpen(false);
      setIsSubtagDropdownOpen(false);
      setSelectedTagForSubtags(null);
    } catch (error) {
      console.error("Error deleting tag:", error);
      toast.error("Failed to delete tag. Please try again.");
    } finally {
      setIsSavingTag(false);
      setShowDeleteConfirm(false);
      setTagToDelete(null);
    }
  };

  const renderMessage = (message: Message) => {
    const isUser = message.sender_type === "user";
    const isSupport = message.sender_type === "human";
    const isAI = message.sender_type === "ai";

    return (
      <motion.div
        key={message.id}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className={`flex ${isUser ? "justify-end" : "justify-start"} mb-4`}
      >
        {!isUser && (
          <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0 mr-2">
            {isSupport ? "👤" : "🤖"}
          </div>
        )}
        <div
          className={`max-w-[70%] rounded-lg p-3 shadow-sm transition-all duration-200 hover:shadow-md ${
            isUser
              ? "bg-black text-white rounded-tr-none"
              : "bg-gray-100 text-gray-800 rounded-tl-none"
          }`}
        >
          <div
            className={`prose prose-sm dark:prose-invert max-w-none ${
              isUser
                ? "prose-headings:text-white prose-a:text-blue-300 prose-strong:text-white prose-code:text-white prose-pre:bg-zinc-800 prose-pre:border prose-pre:border-zinc-700 prose-pre:rounded-lg prose-pre:p-0 prose-blockquote:border-l-white prose-blockquote:bg-zinc-800/50 prose-blockquote:py-1 prose-blockquote:px-4 prose-blockquote:rounded-r-lg prose-table:border prose-table:border-zinc-700 prose-th:bg-zinc-800 prose-th:border-zinc-700 prose-td:border-zinc-700 prose-p:my-2 prose-headings:my-3 prose-ul:my-2 prose-ol:my-2 prose-blockquote:my-3 prose-pre:my-3 prose-table:my-3"
                : "prose-headings:text-primary prose-a:text-primary prose-strong:text-primary/90 prose-code:text-primary prose-pre:bg-zinc-950 prose-pre:border prose-pre:border-border prose-pre:rounded-lg prose-pre:p-0 prose-blockquote:border-l-primary prose-blockquote:bg-muted/50 prose-blockquote:py-1 prose-blockquote:px-4 prose-blockquote:rounded-r-lg prose-table:border prose-table:border-border prose-th:bg-muted prose-th:border-border prose-td:border-border prose-p:my-2 prose-headings:my-3 prose-ul:my-2 prose-ol:my-2 prose-blockquote:my-3 prose-pre:my-3 prose-table:my-3"
            }`}
            style={{ wordBreak: "break-word", overflowWrap: "break-word" }}
          >
            {(() => {
              const hasMedia = (message.message_type === "audio" || message.message_type === "image") && message.file_url;
              const hasText = message.message?.trim();
              
              return (
                <div className="space-y-3">
                  {/* Render media if present */}
                  {hasMedia && message.file_url && (
                    <>
                      {message.message_type === "audio" && (
                        <AudioPlayer fileUrl={message.file_url} />
                      )}
                      {message.message_type === "image" && (
                        <ImageMessage
                          fileUrl={message.file_url}
                          alt={message.message || "Image"}
                        />
                      )}
                    </>
                  )}
                  
                  {/* Render text if present */}
                  {hasText && (
                    <div>
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          code({ node, inline, className, children, ...props }) {
                            const match = /language-(\w+)/.exec(className || "");
                            return !inline && match ? (
                              <div className="relative group">
                                <div className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className={`h-6 w-6 p-0 ${isUser ? "hover:bg-zinc-700" : "hover:bg-zinc-800"}`}
                                    onClick={() =>
                                      navigator.clipboard.writeText(
                                        String(children)
                                      )
                                    }
                                  >
                                    <Copy className="h-3 w-3" />
                                  </Button>
                                </div>
                                <SyntaxHighlighter
                                  language={match[1]}
                                  style={vscDarkPlus}
                                  PreTag="div"
                                  customStyle={{
                                    margin: 0,
                                    padding: "1rem",
                                    fontSize: "0.875rem",
                                    lineHeight: "1.5",
                                    background: isUser ? "#1f2937" : "#C9C9C9",
                                  }}
                                >
                                  {String(children).replace(/\n$/, "")}
                                </SyntaxHighlighter>
                              </div>
                            ) : (
                              <code
                                className={`${isUser ? "bg-zinc-800 text-white" : "bg-[#C9C9C9] text-zinc-900"} px-1.5 py-0.5 rounded text-sm font-mono`}
                                {...props}
                              >
                                {children}
                              </code>
                            );
                          },
                          table: ({ children, ...props }) => (
                            <div className="overflow-x-auto my-2">
                              <table className="w-full border-collapse" {...props}>
                                {children}
                              </table>
                            </div>
                          ),
                          th: ({ children, ...props }) => (
                            <th
                              className={`border p-2 font-semibold text-left ${isUser ? "border-zinc-700" : "border-border"}`}
                              {...props}
                            >
                              {children}
                            </th>
                          ),
                          td: ({ children, ...props }) => (
                            <td
                              className={`border p-2 ${isUser ? "border-zinc-700" : "border-border"}`}
                              {...props}
                            >
                              {children}
                            </td>
                          ),
                          blockquote: ({ children, ...props }) => (
                            <blockquote
                              className={`border-l-4 pl-4 my-2 ${isUser ? "border-white/20" : "border-primary/20"}`}
                              {...props}
                            >
                              {children}
                            </blockquote>
                          ),
                          a: ({ href, children, ...props }) => (
                            <a
                              href={href}
                              className={`${isUser ? "text-blue-300 hover:text-blue-200" : "text-primary hover:underline"}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              {...props}
                            >
                              {children}
                            </a>
                          ),
                          img: ({ src, alt, ...props }) => (
                            <img
                              src={src}
                              alt={alt}
                              className="rounded-lg max-w-full h-auto my-2"
                              {...props}
                            />
                          ),
                          ul: ({ children, ...props }) => (
                            <ul
                              className="list-disc pl-6 space-y-1 my-2"
                              {...props}
                            >
                              {children}
                            </ul>
                          ),
                          ol: ({ children, ...props }) => (
                            <ol
                              className="list-decimal pl-6 space-y-1 my-2"
                              {...props}
                            >
                              {children}
                            </ol>
                          ),
                          li: ({ children, ...props }) => (
                            <li className="mb-0.5" {...props}>
                              {children}
                            </li>
                          ),
                          p: ({ children, ...props }) => (
                            <p className="my-2 leading-relaxed" {...props}>
                              {children}
                            </p>
                          ),
                          h1: ({ children, ...props }) => (
                            <h1
                              className={`text-2xl font-bold mb-2 mt-3 ${isUser ? "text-white" : "text-primary"}`}
                              {...props}
                            >
                              {children}
                            </h1>
                          ),
                          h2: ({ children, ...props }) => (
                            <h2
                              className={`text-xl font-bold mb-2 mt-3 ${isUser ? "text-white" : "text-primary/90"}`}
                              {...props}
                            >
                              {children}
                            </h2>
                          ),
                          h3: ({ children, ...props }) => (
                            <h3
                              className={`text-lg font-bold mb-2 mt-3 ${isUser ? "text-white" : "text-primary/80"}`}
                              {...props}
                            >
                              {children}
                            </h3>
                          ),
                          h4: ({ children, ...props }) => (
                            <h4
                              className={`text-base font-bold mb-2 mt-3 ${isUser ? "text-white" : ""}`}
                              {...props}
                            >
                              {children}
                            </h4>
                          ),
                          h5: ({ children, ...props }) => (
                            <h5
                              className={`text-sm font-bold mb-2 mt-3 ${isUser ? "text-white" : ""}`}
                              {...props}
                            >
                              {children}
                            </h5>
                          ),
                          h6: ({ children, ...props }) => (
                            <h6
                              className={`text-xs font-bold mb-2 mt-3 ${isUser ? "text-white" : ""}`}
                              {...props}
                            >
                              {children}
                            </h6>
                          ),
                        }}
                      >
                        {message.message}
                      </ReactMarkdown>
                    </div>
                  )}
                  
                  {/* Show placeholder if neither media nor text is present */}
                  {!hasMedia && !hasText && (
                    <div className="text-gray-500 italic">
                      {message.message_type === "audio"
                        ? "Audio message"
                        : message.message_type === "image"
                          ? "Image message"
                          : "Empty message"}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          {/* Tool Call Button for AI Messages */}
          {isAI && messagesWithToolCalls.has(message.id) && (
            <div className="mt-3 flex items-center gap-2">
              <button
                onClick={() => {
                  setSelectedMessageId(message.id);
                  setSidebarOpen(true);
                  onToggleChatList?.(false); // Hide chat list when sidebar opens
                }}
                className="flex items-center gap-2 px-3 py-1.5 text-xs bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-lg transition-colors border border-blue-200 dark:border-blue-800"
              >
                <Terminal className="h-3 w-3" />
                View AI Actions
              </button>
            </div>
          )}

          <span className="text-xs mt-2 block opacity-70">
            {isUser ? "User" : isSupport ? "Support Agent" : "AI"} •{" "}
            {new Date(message.created_at).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
            {message.id.startsWith("temp-human-") && (
              <span className="ml-2 text-blue-500">• Sending...</span>
            )}
          </span>
        </div>
        {isUser && (
          <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center flex-shrink-0 ml-2">
            👤
          </div>
        )}
      </motion.div>
    );
  };

  // Memoize selected message to prevent unnecessary re-renders
  const selectedMessage = useMemo(() => {
    if (!selectedMessageId) return null;
    return messages.find((msg) => msg.id === selectedMessageId);
  }, [selectedMessageId, messages]);

  // Memoize isLatestMessage calculation
  const isSelectedMessageLatest = useMemo(() => {
    if (!selectedMessageId || messages.length === 0) return false;
    return selectedMessageId === messages[messages.length - 1].id;
  }, [selectedMessageId, messages]);

  // Stable close handler
  const handleCloseSidebar = useCallback(() => {
    setSidebarOpen(false);
    setSelectedMessageId(null);
    onToggleChatList?.(true);
  }, [onToggleChatList]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col h-full w-full bg-white rounded-lg overflow-hidden relative"
    >
      {/* Tool Call Sidebar - Outside AnimatePresence to prevent flickering */}
      {sidebarOpen &&
        selectedMessageId &&
        selectedMessage &&
        selectedMessage.sender_type === "ai" && (
          <>
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-black bg-opacity-25 z-40"
              onClick={handleCloseSidebar}
            />

            {/* Sidebar */}
            <div
              className={`fixed right-0 top-0 h-full w-[28rem] bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-700 shadow-xl z-50 flex flex-col transition-transform duration-300 ${
                sidebarOpen ? "translate-x-0" : "translate-x-full"
              }`}
            >
              {/* Sidebar Header */}
              <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-2">
                  <Terminal className="h-5 w-5 text-blue-500" />
                  <h3 className="font-medium text-gray-900 dark:text-gray-100">
                    AI Actions
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCloseSidebar}
                    className="flex items-center gap-1 px-2 py-1 text-xs text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition-colors"
                  >
                    <ArrowLeft className="h-3 w-3" />
                    Back to Chat
                  </button>
                  <button
                    onClick={handleCloseSidebar}
                    className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition-colors"
                  >
                    <X className="h-5 w-5 text-gray-500" />
                  </button>
                </div>
              </div>

              {/* Sidebar Content */}
              <div className="flex-1 overflow-y-auto p-4">
                <div className="mb-4">
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    Actions for this message:
                  </p>
                  <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {selectedMessage.message.substring(0, 100)}
                    {selectedMessage.message.length > 100 && "..."}
                  </div>
                </div>

                <ToolCallView
                  key={selectedMessageId} // Add key to prevent re-mount issues
                  messageId={selectedMessageId}
                  isLatestMessage={isSelectedMessageLatest}
                  className=""
                />
              </div>
            </div>
          </>
        )}

      {/* Main Chat Area */}
      <div
        className={`flex flex-col h-full ${sidebarOpen ? "mr-[28rem]" : ""} transition-all duration-300`}
      >
        {/* Header */}
        <motion.div
          initial={{ y: -20 }}
          animate={{ y: 0 }}
          className="border-b border-gray-100 px-6 py-4 bg-white sticky top-0 z-10 shadow-sm"
        >
          <div className="flex items-start">
            <Image
              src={
                channel === "whatsapp"
                  ? `/inbox/whatsapp.png`
                  : channel === "instagram"
                    ? `/logos/Instagram-logo.png`
                    : channel === "messenger"
                      ? `/logos/messenger.png`
                      : `/inbox/live-chat.png`
              }
              alt={
                channel === "whatsapp"
                  ? "WhatsApp"
                  : channel === "instagram"
                    ? "Instagram"
                    : channel === "facebook"
                      ? "Facebook"
                      : "Live Chat"
              }
              width={32}
              height={32}
            />
            <div className="flex-1 ml-2">
              <div className="flex items-center gap-2">
                {customer?.name ? (
                  <h2 className="text-sm text-gray-800 font-bold">
                    {customer.name}
                  </h2>
                ) : (
                  <h2 className="font-semibold text-lg text-gray-900">
                    Conversation
                  </h2>
                )}

                {sidebarOpen && (
                  <span className="px-2 py-1 text-xs bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400 rounded-full">
                    AI Actions View
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-500">
                {isClosed
                  ? "Closed Conversation"
                  : conversationStatus === "human"
                    ? "Human Agent Mode"
                    : "AI Mode"}
              </p>
              <p className="text-xs text-gray-500 font-mono">
                ID: {conversationId || "Unknown"}
              </p>
            </div>
            <div className="flex-col gap-1">
              <div className="flex items-center gap-2 mb-1 justify-end">
                {/* Close Icon */}
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={onBack}
                        className="h-8 w-8 p-0 hover:bg-gray-100 text-gray-500 hover:text-gray-700"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Close view</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <div
                className={`flex items-center ${isClosed ? "justify-end" : ""} gap-2 mb-1`}
              >
                {isClosed ? (
                  <div className="px-3 py-1 rounded-full text-sm bg-gray-100 text-gray-700">
                    Closed
                  </div>
                ) : (
                  <>
                    <div className="px-3 py-1 rounded-full text-sm bg-green-100 text-green-700">
                      Open
                    </div>
                    <div
                      className={`px-3 py-1 rounded-full text-sm ${
                        conversationStatus === "human"
                          ? "bg-green-100 text-green-700"
                          : conversationStatus === "AI"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {conversationStatus}
                    </div>
                  </>
                )}
                {conversationStatus === "human" && !isClosed && user?.id && handedOffTo === user.id && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={closeConversation}
                    disabled={isClosing}
                    className={`text-red-600 border-red-100 hover:bg-red-50 bg-red-200 hover:text-red-700 transition-colors duration-200 ${
                      isClosing ? "opacity-70 cursor-not-allowed" : ""
                    }`}
                  >
                    {isClosing ? (
                      <>
                        <div className="animate-spin rounded-full h-3 w-3 border-2 border-red-600 border-t-transparent mr-2"></div>
                        <span>Closing...</span>
                      </>
                    ) : (
                      "Close Conversation"
                    )}
                  </Button>
                )}
              </div>
              <div className="flex items-center gap-2">
                {/* Existing Tags - Show max 3 chips with +N more */}
                {localTags.slice(0, 3).map((tag, index) => (
                  <Badge
                    key={`${tag.tag_name}-${index}`}
                    variant="secondary"
                    className="text-sm px-3 py-1 bg-blue-100 text-blue-800 hover:bg-blue-200 transition-colors"
                  >
                    {tag.tag_name}
                  </Badge>
                ))}

                {/* +N more tags with tooltip */}
                {localTags.length > 3 && (
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge
                          variant="outline"
                          className="text-sm px-3 py-1 bg-gray-50 text-gray-600 hover:bg-gray-100 transition-colors cursor-help"
                        >
                          +{localTags.length - 3}
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent>
                        <div className="flex flex-col gap-1">
                          {localTags.slice(3).map((tag, index) => (
                            <span key={index} className="text-sm">
                              {tag.tag_name}
                            </span>
                          ))}
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                )}

                {/* Add/Remove Tag Dropdown */}
                {tags.length > 0 && (
                  <Popover
                    open={isDropdownOpen}
                    onOpenChange={handleDropdownOpenChange}
                  >
                    <PopoverTrigger asChild>
                      <Button
                        onClick={handleAddTagClick}
                        size="sm"
                        variant="outline"
                        disabled={isSavingTag}
                        className="h-8 w-8 p-0"
                      >
                        {isLoadingTags ? (
                          <div className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                        ) : (
                          <Plus className="h-3 w-3" />
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-56 p-2">
                      {/* Search Input */}
                      <div className="mb-2">
                        <Input
                          placeholder="Search tags..."
                          value={tagSearchTerm}
                          onChange={(e) => setTagSearchTerm(e.target.value)}
                          className="h-8 text-sm"
                          autoFocus
                        />
                      </div>

                      <div className="space-y-0.5 max-h-48 overflow-y-auto">
                        {filteredTags.length === 0 && tagSearchTerm ? (
                          <div className="text-sm text-gray-500 text-center py-2">
                            No tags found for "{tagSearchTerm}"
                          </div>
                        ) : (
                          filteredTags.map((tag) => (
                            <div
                              key={tag.id}
                              className="relative flex items-center group"
                            >
                              <Popover
                                open={
                                  isSubtagDropdownOpen &&
                                  selectedTagForSubtags?.id === tag.id
                                }
                                onOpenChange={(open) => {
                                  setIsSubtagDropdownOpen(open);
                                  if (!open) setSelectedTagForSubtags(null);
                                }}
                              >
                                <PopoverTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    className={`flex-1 justify-start h-8 px-1 hover:bg-gray-100 ${
                                      isTagSelected(tag.tag_name)
                                        ? "bg-blue-50 border border-blue-200"
                                        : ""
                                    }`}
                                    onClick={() => {
                                      if (
                                        tag.subtags &&
                                        tag.subtags.length > 0
                                      ) {
                                        setSelectedTagForSubtags(tag);
                                        setIsSubtagDropdownOpen(true);
                                      } else {
                                        // Toggle main tag (if no subtags, remove entire tag from conversation)
                                        if (isTagSelected(tag.tag_name)) {
                                          addToPendingChanges(
                                            "remove",
                                            tag.tag_name
                                          );
                                        } else {
                                          addToPendingChanges(
                                            "add",
                                            tag.tag_name
                                          );
                                        }
                                      }
                                    }}
                                  >
                                    <span
                                      className={`text-sm ${
                                        isTagSelected(tag.tag_name)
                                          ? "font-medium text-blue-700"
                                          : ""
                                      }`}
                                    >
                                      {tag.tag_name}
                                    </span>
                                    {tag.subtags && tag.subtags.length > 0 && (
                                      <span className="ml-auto text-xs text-gray-500">
                                        ({tag.subtags.length})
                                      </span>
                                    )}
                                  </Button>
                                </PopoverTrigger>

                                {/* Delete Button - only show for selected tags */}
                                {isTagSelected(tag.tag_name) && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 ml-1 hover:bg-red-50 hover:text-red-600"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteTag(tag.tag_name);
                                    }}
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                )}

                                {tag.subtags && tag.subtags.length > 0 && (
                                  <PopoverContent
                                    side="right"
                                    className="w-48 p-2"
                                  >
                                    <div className="space-y-1">
                                      {tag.subtags.map(
                                        (subtag: string, subIndex: number) => (
                                          <div
                                            key={subIndex}
                                            className="flex items-center gap-2 px-2 py-1 hover:bg-gray-100 rounded cursor-pointer"
                                            onClick={() => {
                                              if (
                                                isTagSubtagSelected(
                                                  tag.tag_name,
                                                  subtag
                                                )
                                              ) {
                                                addToPendingChanges(
                                                  "remove",
                                                  tag.tag_name,
                                                  subtag
                                                );
                                              } else {
                                                addToPendingChanges(
                                                  "add",
                                                  tag.tag_name,
                                                  subtag
                                                );
                                              }
                                            }}
                                          >
                                            <input
                                              type="checkbox"
                                              checked={isTagSubtagSelected(
                                                tag.tag_name,
                                                subtag
                                              )}
                                              onChange={() => {
                                                if (
                                                  isTagSubtagSelected(
                                                    tag.tag_name,
                                                    subtag
                                                  )
                                                ) {
                                                  addToPendingChanges(
                                                    "remove",
                                                    tag.tag_name,
                                                    subtag
                                                  );
                                                } else {
                                                  addToPendingChanges(
                                                    "add",
                                                    tag.tag_name,
                                                    subtag
                                                  );
                                                }
                                              }}
                                              className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                            />
                                            <span className="text-xs flex-1">
                                              {subtag}
                                            </span>
                                          </div>
                                        )
                                      )}
                                    </div>
                                  </PopoverContent>
                                )}
                              </Popover>
                            </div>
                          ))
                        )}
                      </div>
                    </PopoverContent>
                  </Popover>
                )}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Messages Area */}
        <div
          ref={messagesContainerRef}
          className="relative flex-1 overflow-y-auto px-6 py-4 space-y-4 bg-gray-50"
          style={{ scrollBehavior: "smooth", scrollbarWidth: "none" }}
          onScroll={handleScroll}
        >
          {loading ? (
            <div className="flex justify-center items-center h-full">
              <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="bg-white rounded-lg p-4 shadow-sm"
              >
                <div className="flex items-center space-x-3">
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-gray-900 border-t-transparent"></div>
                  <span className="text-gray-600">Loading conversation...</span>
                </div>
              </motion.div>
            </div>
          ) : error ? (
            <div className="flex justify-center items-center h-full">
              <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="bg-red-50 text-red-600 rounded-lg p-4 shadow-sm max-w-md w-full"
              >
                <div className="flex items-center space-x-2">
                  <svg
                    className="h-5 w-5 flex-shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <span>{error}</span>
                </div>
              </motion.div>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex justify-center items-center h-full">
              <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-center max-w-sm"
              >
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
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

                <div className="text-gray-500">No messages yet</div>
                <p className="text-sm text-gray-400 mt-1">
                  Start the conversation to see messages here
                </p>
              </motion.div>
            </div>
          ) : (
            <div className="space-y-4 max-w-4xl mx-auto w-full">
              {messages.map(renderMessage)}
              <div ref={messagesEndRef} />
              {!isUserAtBottom && (
                <div className="fixed bottom-40 right-6 z-20">
                  <button
                    onClick={scrollToBottom}
                    className="relative flex items-center gap-2 px-3 py-3 rounded-full bg-blue-500 opacity-80 text-white shadow-lg hover:bg-blue-600 focus:outline-none"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                    {newMessageCount > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[20px] h-[20px] px-1 text-xs rounded-full bg-red-500 text-white flex items-center justify-center">
                        {newMessageCount}
                      </span>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Message Input Area */}
        <motion.div
          initial={{ y: 20 }}
          animate={{ y: 0 }}
          className="border-t border-gray-100 px-6 py-4 bg-white sticky bottom-0 z-10"
        >
          <div className="flex flex-col gap-3 max-w-4xl mx-auto">
            {isClosed ? (
              <div className="bg-gray-50 rounded-lg p-4 text-center flex flex-col items-center gap-2">
                <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-2">
                  <svg
                    className="w-6 h-6 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                <p className="text-gray-600 text-sm font-medium">
                  This conversation has been closed
                </p>
                <p className="text-gray-400 text-xs">
                  No further messages can be sent
                </p>
              </div>
            ) : conversationStatus === "human" ? (
              <>
                {/* Show blue banner only if user is the assigned user */}
                {user?.id && handedOffTo === user.id && (
                  <div className="bg-blue-50 border border-blue-100 text-blue-700 px-4 py-2 rounded-lg text-sm flex items-center">
                    <svg
                      className="w-4 h-4 mr-2 flex-shrink-0"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13 10V3L4 14h7v7l9-11h-7z"
                      />
                    </svg>
                    <span>
                      You are now handling this conversation as a human agent
                    </span>
                  </div>
                )}

                {/* Show take-over-style UI if user is not assigned */}
                {(!user?.id || handedOffTo !== user.id) ? (
                  <div className="bg-gray-50 rounded-lg p-4 text-center flex flex-col items-center gap-2">
                    <p className="text-gray-600 text-sm">
                      Only the assigned user can send messages in this conversation.
                    </p>
                  </div>
                ) : !canSendMessage ? (
                  /* Show status warning if user is assigned but has invalid status */
                  <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-2 rounded-lg text-sm">
                    <span>
                      Cannot send messages while your status is {userStatus === "offline" ? "offline" : userStatus === "onBreak" ? "on break" : "unavailable"}. Please update your status first.
                    </span>
                  </div>
                ) : (
                  /* Show message input if user is assigned and can send */
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <textarea
                        ref={textareaRef}
                        value={newMessage}
                        onChange={(e) => {
                          setNewMessage(e.target.value);
                          // Auto-resize logic
                          e.target.style.height = "auto";
                          e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
                        }}
                        placeholder="Type your message..."
                        className="resize-none w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all duration-200 bg-gray-50 hover:bg-white min-h-[40px] overflow-y-auto disabled:opacity-50 disabled:cursor-not-allowed"
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey && canSendMessage) {
                            e.preventDefault();
                            handleSendMessage();
                          }
                        }}
                        rows={1}
                        disabled={isSending || !canSendMessage}
                        style={{ scrollbarColor: "black" }}
                      />
                    </div>
                    <Button
                      onClick={handleSendMessage}
                      disabled={!newMessage.trim() || isSending || !canSendMessage}
                      className={`bg-black hover:bg-gray-800 text-white px-4 py-2.5 rounded-lg transition-colors duration-200 flex items-center gap-2 flex-shrink-0 ${
                        isSending || !canSendMessage ? "opacity-70 cursor-not-allowed" : ""
                      }`}
                    >
                      {isSending ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                          <span className="hidden sm:inline">Sending...</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" />
                          <span className="hidden sm:inline">Send</span>
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <div className="bg-gray-50 rounded-lg p-4 text-center flex flex-col items-center gap-2">
                <p className="text-gray-600 text-sm">
                  This conversation is currently handled by AI.
                </p>
                {canTakeOver ? (
                  <Button
                    onClick={(e) => handleTakeOver(conversationId, e)}
                    disabled={takingOver}
                  >
                    {takingOver ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                    ) : (
                      "Take over"
                    )}
                  </Button>
                ) : (
                  <p className="text-sm text-gray-500">
                    Only admins and owners with available status can take over conversations.
                  </p>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Apply/Cancel Changes Buttons */}
      {showApplyChanges && hasPendingChanges() && (
        <div className="fixed bottom-4 right-4 bg-white border border-gray-200 rounded-lg shadow-lg p-4 z-50">
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-600">
              {pendingChanges.add.length + pendingChanges.remove.length} changes
              pending
            </span>
            <Button size="sm" variant="outline" onClick={cancelPendingChanges}>
              Cancel
            </Button>
            <Button size="sm" onClick={applyPendingChanges}>
              Apply Changes
            </Button>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm All Changes</AlertDialogTitle>
            <AlertDialogDescription>
              <div className="space-y-2">
                <p>Are you sure you want to apply the following changes?</p>

                {pendingChanges.add.length > 0 && (
                  <div>
                    <p className="font-medium text-green-700">Add:</p>
                    <ul className="list-disc list-inside pl-4">
                      {pendingChanges.add.map((change, index) => (
                        <li key={index} className="text-sm">
                          {change.tagName}
                          {change.subtag ? ` - ${change.subtag}` : ""}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {pendingChanges.remove.length > 0 && (
                  <div>
                    <p className="font-medium text-red-700">Remove:</p>
                    <ul className="list-disc list-inside pl-4">
                      {pendingChanges.remove.map((change, index) => (
                        <li key={index} className="text-sm">
                          {change.tagName}
                          {change.subtag ? ` - ${change.subtag}` : ""}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setShowConfirmDialog(false);
              }}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={executeAllChanges}
              disabled={isSavingTag}
            >
              {isSavingTag ? (
                <>
                  <div className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
                  Applying Changes...
                </>
              ) : (
                "Apply All Changes"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Tag Deletion Confirmation Dialog */}
      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Tag</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the tag "{tagToDelete}"? This will
              remove the tag and all its subtags from this conversation. This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setShowDeleteConfirm(false);
                setTagToDelete(null);
              }}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={executeTagDeletion}
              disabled={isSavingTag}
              className="bg-red-600 hover:bg-red-700"
            >
              {isSavingTag ? (
                <>
                  <div className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
                  Deleting...
                </>
              ) : (
                "Delete Tag"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
}
