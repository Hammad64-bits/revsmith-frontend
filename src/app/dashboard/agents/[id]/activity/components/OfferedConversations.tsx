"use client";

import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Clock, CheckCircle } from "lucide-react";
import Image from "next/image";
import { OfferedConversation } from "@/server-side-logic/interface/offered-conversation.interface";
import { useNotificationContext } from "@/contexts/NotificationContext";

interface OfferedConversationsProps {
  userId: string;
}

interface ConversationOffer extends OfferedConversation {
  remainingTime: number;
  isExpired: boolean;
  isRemoving: boolean;
}

export default function OfferedConversations({ userId }: OfferedConversationsProps) {
  const [offeredConversations, setOfferedConversations] = useState<ConversationOffer[]>([]);
  const [acceptingConversation, setAcceptingConversation] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  const { setOnHandoffNotification } = useNotificationContext();

  const calculateRemainingTime = (cutOffTime: Date): number => {
    const now = new Date();
    const cutoff = new Date(cutOffTime);
    const diff = Math.max(0, cutoff.getTime() - now.getTime());
    return Math.floor(diff / 1000); // Return seconds
  };

  const fetchOfferedConversations = useCallback(async () => {
    if (!userId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(
        `/api/conversation/protected/offered-conversation?userId=${userId}`
      );
      
      if (!response.ok) {
        throw new Error("Failed to fetch offered conversations");
      }

      const data = await response.json();
      const conversations = (data.offeredConversations || []).map((conv: OfferedConversation) => ({
        ...conv,
        remainingTime: calculateRemainingTime(conv.cutOffTime),
        isExpired: false,
        isRemoving: false,
      }));

      setOfferedConversations(conversations);
    } catch (error) {
      console.error("Error fetching offered conversations:", error);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchOfferedConversations();

    // Update timers every second
    const interval = setInterval(() => {
      setOfferedConversations((prev) => {
        return prev
          .map((conv) => {
            const newRemainingTime = calculateRemainingTime(conv.cutOffTime);
            const isExpired = newRemainingTime <= 0;

            // If expired, trigger removal animation
            if (isExpired && !conv.isRemoving) {
              setTimeout(() => {
                setOfferedConversations((current) => {
                  const updated = current.filter((c) => c.id !== conv.id);
                  // Only show toast if there are still other conversations
                  if (current.length > 1) {
                    toast({
                      title: "Offer Expired",
                      description: "The conversation offer has expired",
                      duration: 2000,
                    });
                  }
                  return updated;
                });
              }, 300); // Wait for animation to complete

              // Show toast for the first expired conversation
              if (prev.length === 1) {
                toast({
                  title: "Offer Expired",
                  description: "The conversation offer has expired",
                  duration: 2000,
                });
              }

              return { ...conv, isRemoving: true, remainingTime: 0 };
            }

            return { ...conv, remainingTime: newRemainingTime, isExpired };
          })
          .filter((conv) => !conv.isRemoving || conv.remainingTime > 0);
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [fetchOfferedConversations, toast]);

  // Subscribe to handoff notifications to trigger refetch
  useEffect(() => {
    if (!setOnHandoffNotification) return;

    // Set up the callback to refetch when handoff notification is received
    setOnHandoffNotification(() => {
      fetchOfferedConversations();
    });

    // Cleanup: remove callback when component unmounts
    return () => {
      setOnHandoffNotification(undefined);
    };
  }, [setOnHandoffNotification, fetchOfferedConversations]);

  const formatTime = (seconds: number): string => {
    if (seconds <= 0) return "00:00";

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    }
    return `${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const getChannelImage = (channel: string): string => {
    switch (channel) {
      case "whatsapp":
        return "/inbox/whatsapp.png";
      case "instagram":
        return "/logos/instagram.png";
      case "widget":
        return "/inbox/live-chat.png";
      case "messenger":
        return "/logos/messenger.png";
      default:
        return "/logos/instagram.png";
    }
  };

  const getChannelName = (channel: string): string => {
    switch (channel) {
      case "whatsapp":
        return "WhatsApp";
      case "instagram":
        return "Instagram";
      case "widget":
        return "Live Chat";
      case "messenger":
        return "Messenger";
      default:
        return channel;
    }
  };

  const handleAcceptConversation = async (conversationId: string) => {
    setAcceptingConversation(conversationId);

    try {
      const response = await fetch("/api/conversation/protected/accept-conversation", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ conversationId }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to accept conversation");
      }

      // Remove conversation with animation
      setOfferedConversations((prev) => {
        return prev.map((conv) =>
          conv.conversationId === conversationId ? { ...conv, isRemoving: true } : conv
        );
      });

      // Remove after animation
      setTimeout(() => {
        setOfferedConversations((prev) => prev.filter((conv) => conv.conversationId !== conversationId));
      }, 300);

      toast({
        title: "Conversation Accepted",
        description: "You have successfully accepted the conversation",
        duration: 2000,
      });
    } catch (error: any) {
      console.error("Error accepting conversation:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to accept conversation",
        variant: "destructive",
        duration: 3000,
      });
    } finally {
      setAcceptingConversation(null);
    }
  };

  // Don't render anything while loading or if there are no offered conversations
  if (isLoading || offeredConversations.length === 0) {
    return null;
  }

  return (
    <div className="px-4 py-3 space-y-2 border-b border-gray-200 bg-gradient-to-r from-amber-50 to-orange-50">
      {offeredConversations.map((conversation) => (
        <div
          key={conversation.id}
          className={`transition-all duration-300 rounded-lg border-2 p-3 ${
            conversation.isRemoving
              ? "opacity-0 translate-x-4 scale-95"
              : "opacity-100 translate-x-0 scale-100 animate-in slide-in-from-top-2 duration-200"
          } ${
            conversation.isExpired
              ? "border-red-300 bg-red-50"
              : "border-orange-300 bg-white shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            {/* Left side: Customer info and channel */}
            <div className="flex items-center gap-3 flex-1 min-w-0">
              {/* Channel icon */}
              <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-orange-100 to-amber-100 flex items-center justify-center flex-shrink-0 shadow-sm">
                <Image
                  src={getChannelImage(conversation.channel)}
                  alt={getChannelName(conversation.channel)}
                  width={24}
                  height={24}
                  className="object-contain"
                />
              </div>

              {/* Customer name and channel badge */}
              <div className="flex flex-col gap-1 min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-gray-900 truncate">
                    {conversation.customerName || "Unknown Visitor"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant="secondary"
                    className="text-xs px-2 py-0.5 bg-orange-100 text-orange-800 border-orange-200"
                  >
                    {getChannelName(conversation.channel)}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Right side: Timer and Accept button */}
            <div className="flex items-center gap-2 flex-shrink-0">
              {/* Countdown timer */}
              <div
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg ${
                  conversation.isExpired
                    ? "bg-red-100 text-red-700"
                    : "bg-blue-50 text-blue-700"
                }`}
              >
                <Clock className="h-4 w-4" />
                <span className="text-xs font-mono font-semibold tabular-nums">
                  {formatTime(conversation.remainingTime)}
                </span>
              </div>

              {/* Accept button */}
              <Button
                onClick={() => handleAcceptConversation(conversation.conversationId)}
                disabled={conversation.isExpired || acceptingConversation === conversation.conversationId}
                size="sm"
                className="text-xs font-medium px-3 py-1.5 h-8 gap-1.5 bg-green-600 hover:bg-green-700 text-white disabled:opacity-50"
              >
                {acceptingConversation === conversation.conversationId ? (
                  <>
                    <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Accepting...
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-3.5 w-3.5" />
                    Accept
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

