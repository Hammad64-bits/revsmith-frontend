"use client"
import React, { useState, useEffect } from 'react'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Badge } from '@/components/ui/badge'
import { Conversation } from '@/server-side-logic/models/inbox.repository'
import Image from 'next/image'
import { Hash, UserPlus, Check, Loader2 } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'
import { fetchAssignableUsersCall } from '../activitySB/ActivityCalls'

interface ChatListProps {
  tickets: Conversation[];
  groupConversationsByDate: (conversations: Conversation[]) => { [key: string]: Conversation[] };
  selectedTicket: Conversation | null;
  handleTicketClick: (ticket: Conversation) => void;
  formatRelativeTime: (date: string | null) => string;
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
  totalCount: number;
  userRole?: string | null;
  orgUsers?: any[];
  organizationId?: string | null;
  onAssignUser?: (conversationId: string, userId: string) => Promise<void>;
}

function ChatList({
  tickets,
  groupConversationsByDate,
  selectedTicket,
  handleTicketClick,
  formatRelativeTime,
  loading,
  loadingMore,
  hasMore,
  onLoadMore,
  totalCount,
  userRole,
  orgUsers = [],
  organizationId,
  onAssignUser
}: ChatListProps) {

  const [error, setError] = useState<string | null>(null);
  const [filteredTickets, setFilteredTickets] = useState<Conversation[]>(tickets || []);
  const [assigningConversation, setAssigningConversation] = useState<string | null>(null);
  const [copiedTicketId, setCopiedTicketId] = useState<string | null>(null);
  const [showCopiedTooltip, setShowCopiedTooltip] = useState<string | null>(null);
  const [assignableUsers, setAssignableUsers] = useState<any[]>([]);
  const [loadingAssignableUsers, setLoadingAssignableUsers] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setFilteredTickets(tickets);
  }, [tickets]);

  const copyToClipboard = async (text: string, ticketId: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTicketId(ticketId);
      setShowCopiedTooltip(ticketId);
      
      // Reset icon after 1.5 seconds
      setTimeout(() => setCopiedTicketId(null), 1500);
      // Hide tooltip after 1 second
      setTimeout(() => setShowCopiedTooltip(null), 1000);
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to copy to clipboard",
        variant: "destructive",
        duration: 2000,
      });
    }
  };

  const fetchAssignableUsers = async () => {
    if (!organizationId) return;
    
    setLoadingAssignableUsers(true);
    try {
      const users = await fetchAssignableUsersCall(organizationId);
      setAssignableUsers(users || []);
    } catch (err: any) {
      console.error("Error fetching assignable users:", err);
      toast({
        title: "Error",
        description: err.message || "Failed to fetch assignable users",
        variant: "destructive",
        duration: 2000,
      });
      setAssignableUsers([]);
    } finally {
      setLoadingAssignableUsers(false);
    }
  };

  const handleAssignConversation = async (conversationId: string, userId: string) => {
    if (!onAssignUser) return;
    
    setAssigningConversation(conversationId);
    try {
      await onAssignUser(conversationId, userId);
      // Only show success toast if assignment succeeds (errors are handled in AgentActivity)
      toast({
        title: "Success!",
        description: "Conversation assigned successfully",
        duration: 2000,
      });
    } catch (err) {
      // Error toast is shown in AgentActivity, just log here
      console.error("Error assigning conversation:", err);
    } finally {
      setAssigningConversation(null);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: 'none' }}>
      {loading ? (
        <div className="flex items-center justify-center h-full">
          <div className="animate-pulse flex flex-col items-center">
            <div className="w-8 h-8 bg-gray-200 rounded-full mb-4"></div>
            <div className="text-sm text-gray-400">Loading conversations...</div>
          </div>
        </div>
      ) : error ? (
        <div className="flex items-center justify-center h-full">
          <div className="text-sm text-red-500">{error}</div>
        </div>
      ) : filteredTickets.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-full text-center px-6">
          <svg className="w-12 h-12 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          <div className="text-sm text-gray-500">No conversations yet</div>
          <p className="text-xs text-gray-400 mt-1">Start chatting to see your conversations here</p>
        </div>
      ) : (
        <>
          <div className="divide-y divide-gray-100">
            {Object.entries(groupConversationsByDate(filteredTickets)).map(([date, conversations]) => (
              <div key={date}>
               <div className="sticky top-0 bg-white px-4 py-2 border-b border-gray-100 z-50">
                  <h3 className="text-xs font-medium text-gray-500">{date}</h3>
                </div>

                {(conversations as Conversation[]).map((ticket) => (
                  <div
                    key={ticket.id}
                    data-conversation-id={ticket.id}
                    className={`relative transition-all duration-200 border-l-4 ${
                      selectedTicket?.id === ticket.id
                        ? 'border-blue-500 bg-blue-50 shadow-sm'
                        : 'border-transparent hover:bg-gray-50 hover:border-gray-200'
                    }`}
                    onClick={() => handleTicketClick(ticket)}
                  >
                    <div className="p-4 cursor-pointer">
                      <div className="flex items-start space-x-4">
                        <div className="relative">
                          <div className={`relative w-12 h-12 rounded-full bg-gradient-to-br flex items-center justify-center flex-shrink-0 shadow-sm ${
                            selectedTicket?.id === ticket.id
                              ? 'from-blue-100 to-blue-200 ring-2 ring-blue-300 ring-opacity-50'
                              : 'from-gray-100 to-gray-200'
                          }`}>
                            <span className={`text-lg ${
                              selectedTicket?.id === ticket.id ? 'text-blue-600' : 'text-gray-600'
                            }`}>👤</span>

                            {ticket.channel && ticket.channel !== 'playground' && (
                              <span className="absolute top-8 left-9 w-5 h-5 rounded-full bg-white flex items-center justify-center shadow border border-gray-200">
                                <Image
                                  src={ticket.channel === 'widget' ? '/inbox/live-chat.png' : ticket.channel === 'whatsapp' ? '/inbox/whatsapp.png' : ticket.channel === 'instagram' ? '/logos/instagram.png' : ticket.channel === 'messenger' ? '/logos/messenger.png' : '/logos/instagram.png'}
                                  alt={ticket.channel === 'widget' ? 'Live Chat' : ticket.channel === 'whatsapp' ? 'WhatsApp' : ticket.channel === 'instagram' ? 'Instagram' : ticket.channel === 'messenger' ? 'Messenger' : 'Instagram'}
                                  width={20}
                                  height={20}
                                  className="object-contain"
                                />
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center justify-between gap-x-1 w-full">
                              <div>
                                {ticket.customer?.name && (
                                  <span className={`text-sm font-bold flex items-center gap-x-1 ${
                                    selectedTicket?.id === ticket.id ? 'text-blue-900' : 'text-gray-800'
                                  }`}>
                                    {ticket.customer.name}
                                    <div className="relative">
                                      <TooltipProvider>
                                        <Tooltip>
                                          <TooltipTrigger asChild>
                                            <span
                                              className={`text-xs transition-all duration-300 ease-in-out cursor-pointer ${
                                                selectedTicket?.id === ticket.id 
                                                  ? 'text-blue-600 hover:text-blue-800' 
                                                  : 'text-gray-500 hover:text-gray-800'
                                              }`}
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                copyToClipboard(ticket.customer?.whatsapp_phone_number || '', ticket.id);
                                              }}
                                            >
                                              <div className="relative w-4 h-4">
                                                <Hash className={`w-4 h-4 absolute transition-all duration-300 ease-in-out ${
                                                  copiedTicketId === ticket.id ? 'opacity-0 scale-75' : 'opacity-100 scale-100'
                                                }`} />
                                                <Check className={`w-4 h-4 absolute text-green-600 transition-all duration-300 ease-in-out ${
                                                  copiedTicketId === ticket.id ? 'opacity-100 scale-100' : 'opacity-0 scale-75'
                                                }`} />
                                              </div>
                                            </span>
                                          </TooltipTrigger>
                                          <TooltipContent>
                                            <span className="text-xs text-white">
                                              Click to copy: {ticket.customer.whatsapp_phone_number}
                                            </span>
                                          </TooltipContent>
                                        </Tooltip>
                                      </TooltipProvider>
                                      
                                      {/* Visible "Copied" tooltip */}
                                      {showCopiedTooltip === ticket.id && (
                                        <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded shadow-lg z-50 animate-in fade-in-0 zoom-in-95 duration-200">
                                          Copied!
                                          <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-800"></div>
                                        </div>
                                      )}
                                    </div>
                                  </span>
                                )}
                                {ticket.conversation_tags && ticket.conversation_tags.length > 0 && (
                                  <div className="flex items-end gap-x-0.5">
                                    <TooltipProvider>
                                      <Tooltip>
                                        <TooltipTrigger>
                                          <Badge
                                            variant="secondary"
                                            className={`text-xs px-1 py-0.5 transition-colors ${
                                              selectedTicket?.id === ticket.id
                                                ? 'bg-blue-200 text-blue-900 hover:bg-blue-300'
                                                : 'bg-blue-100 text-blue-800 hover:bg-blue-200'
                                            }`}
                                          >
                                            {typeof ticket.conversation_tags[0] === 'string'
                                              ? ticket.conversation_tags[0]
                                              : (ticket.conversation_tags[0] as any)?.tag_name}
                                          </Badge>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                          <div className="flex flex-col gap-1">
                                            {typeof ticket.conversation_tags[0] === 'string'
                                              ? ticket.conversation_tags[0]
                                              : (ticket.conversation_tags[0] as any)?.tag_name}
                                          </div>
                                        </TooltipContent>
                                      </Tooltip>
                                    </TooltipProvider>

                                    {ticket.conversation_tags.length > 1 && (
                                      <TooltipProvider>
                                        <Tooltip>
                                          <TooltipTrigger>
                                            <Badge
                                              variant="outline"
                                              className={`text-xs px-1 py-0.5 transition-colors cursor-help ${
                                                selectedTicket?.id === ticket.id
                                                  ? 'bg-blue-100 text-blue-700 hover:bg-blue-200 border-blue-300'
                                                  : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                                              }`}
                                            >
                                              +{ticket.conversation_tags.length - 1}
                                            </Badge>
                                          </TooltipTrigger>
                                          <TooltipContent>
                                            <div className="flex flex-col gap-1">
                                              {ticket.conversation_tags.slice(1).map((tag: any, index: number) => (
                                                <span key={index} className="text-sm">
                                                  {typeof tag === 'string' ? tag : tag?.tag_name}
                                                </span>
                                              ))}
                                            </div>
                                          </TooltipContent>
                                        </Tooltip>
                                      </TooltipProvider>
                                    )}
                                  </div>
                                )}
                              </div>
                              <span className={`text-xs ${
                                selectedTicket?.id === ticket.id ? 'text-blue-600' : 'text-gray-500'
                              }`}>
                                {formatRelativeTime(ticket.latest_message_timestamp || ticket.updated_at)}
                              </span>
                            </div>
                          </div>

                          <p className={`text-sm flex items-center justify-between ${
                            selectedTicket?.id === ticket.id ? 'text-blue-800' : 'text-gray-600'
                          }`}>
                            {
                              ticket.last_message === '' ? (
                                <span className="max-w-[200px] truncate block">Media File</span>
                              ) : (
                                <span className="max-w-[200px] truncate block">{ticket.last_message}</span>
                              )
                            }
                            {/* <span className="max-w-[200px] truncate block">{ticket.last_message}</span> */}
                            <div className="flex items-center gap-x-0.5">
                              {ticket.channel === 'playground' ? (
                                <span className={`ml-2 inline-flex items-center px-2.5 py-1 text-xs rounded-full flex-shrink-0 ${
                                  selectedTicket?.id === ticket.id
                                    ? 'bg-purple-200 text-purple-900'
                                    : 'bg-purple-100 text-purple-800'
                                }`}>
                                  Playground
                                </span>
                              ) : (
                                <span className={`ml-2 inline-flex items-center px-2.5 py-1 text-xs rounded-full flex-shrink-0 ${
                                  ticket.is_closed
                                    ? selectedTicket?.id === ticket.id
                                      ? 'bg-gray-200 text-gray-900'
                                      : 'bg-gray-100 text-gray-800'
                                    : selectedTicket?.id === ticket.id
                                      ? 'bg-green-200 text-green-900'
                                      : 'bg-green-100 text-green-800'
                                }`}>
                                  {ticket.is_closed ? 'Closed' : 'Open'}
                                </span>
                              )}

                              {ticket.sentiment && (
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger>
                                      <Badge 
                                        variant="secondary" 
                                        className={`text-xs px-1 py-0.5 transition-colors ${
                                          ticket.sentiment === 'positive' 
                                            ? selectedTicket?.id === ticket.id
                                              ? 'bg-green-200 hover:bg-green-300'
                                              : 'bg-green-100 hover:bg-green-200'
                                            : ticket.sentiment === 'negative' 
                                              ? selectedTicket?.id === ticket.id
                                                ? 'bg-red-200 hover:bg-red-300'
                                                : 'bg-red-100 hover:bg-red-200'
                                              : selectedTicket?.id === ticket.id
                                                ? 'bg-gray-200 hover:bg-gray-300'
                                                : 'bg-gray-100 hover:bg-gray-200'
                                        }`}
                                      >
                                        {ticket.sentiment === 'positive' ? '👍' : ticket.sentiment === 'negative' ? '👎' : '😐'}
                                      </Badge>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      {ticket.sentiment === 'positive' ? 'Positive' : ticket.sentiment === 'negative' ? 'Negative' : 'Neutral'}
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              )}
                            </div>
                          </p>

                          <div className="flex items-center mt-2 space-x-2">
                            {ticket.channel !== 'playground' && !ticket.is_closed && ticket.status === 'AI' && (
                              <span className={`inline-flex items-center px-2.5 py-1 text-xs rounded-full ${
                                
                                   selectedTicket?.id === ticket.id
                                    ? 'text-blue-700 bg-blue-50 relative before:absolute before:inset-0 before:rounded-full before:p-[1px] before:bg-gradient-to-r before:from-blue-300 before:via-blue-500 before:to-blue-300 before:bg-[length:300%_100%] before:animate-[borderFlow_2s_linear_infinite] before:content-[""] before:-z-10'
                                    : 'text-gray-600 bg-white relative before:absolute before:inset-0 before:rounded-full before:p-[1px] before:bg-gradient-to-r before:from-slate-200 before:via-slate-500 before:to-slate-200 before:bg-[length:300%_100%] before:animate-[borderFlow_2s_linear_infinite] before:content-[""] before:-z-10'
                                  
                              }`}>
                                {'✨ this conversation is being handled by AI'
                                  }
                              </span>
                            )}
                            
                            {/* Assignment Status - Only show for admin/owner */}
                            {(userRole === 'owner' || userRole === 'admin') && ticket.status === 'human' && !ticket.is_closed && (
                              <div className="flex items-center gap-1">
                                {/* Show assigned user badge - now shows alongside dropdown */}
                                {ticket.assigned_user && (
                                  <span className={`inline-flex items-center px-2.5 py-1 text-xs rounded-full ${
                                    selectedTicket?.id === ticket.id
                                      ? 'bg-green-200 text-green-900'
                                      : 'bg-green-100 text-green-800'
                                  }`}>
                                    <span className="truncate max-w-[200px]">
                                      👤 {ticket.assigned_user.full_name || 'Unknown'}
                                    </span>
                                  </span>
                                )}
                                
                                {/* Assignment Dropdown - Now shows for ALL conversations (assigned or unassigned) */}
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <div onClick={(e) => e.stopPropagation()}>
                                        <Select 
                                          onValueChange={(userId) => handleAssignConversation(ticket.id, userId)}
                                          disabled={assigningConversation === ticket.id}
                                          onOpenChange={(open) => {
                                            if (open && organizationId) {
                                              fetchAssignableUsers();
                                            }
                                          }}
                                        >
                                          <SelectTrigger 
                                            className={`h-7 px-2 gap-1 text-xs font-medium border ${
                                              selectedTicket?.id === ticket.id 
                                                ? 'border-blue-300 bg-blue-50 hover:bg-blue-100 text-blue-700' 
                                                : 'border-gray-300 bg-white hover:bg-gray-50 text-gray-700'
                                            } ${assigningConversation === ticket.id ? 'opacity-50' : ''}`}
                                          >
                                            <UserPlus className={`h-3.5 w-3.5 ${
                                              assigningConversation === ticket.id ? 'animate-pulse' : ''
                                            }`} />
                                            <span>{ticket.assigned_user ? 'Reassign' : 'Assign'}</span>
                                          </SelectTrigger>
                                          <SelectContent 
                                            onClick={(e) => e.stopPropagation()}
                                            className="z-[9999] max-h-[300px] overflow-y-auto"
                                          >
                                            {loadingAssignableUsers ? (
                                              <div className="flex items-center justify-center py-4">
                                                <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
                                                <span className="ml-2 text-xs text-gray-500">Loading users...</span>
                                              </div>
                                            ) : assignableUsers.length === 0 ? (
                                              <div className="px-2 py-4 text-xs text-gray-500 text-center">
                                                No available users found
                                              </div>
                                            ) : (
                                              assignableUsers.map((user) => {
                                                const userId = user?.user_id || user?.id;
                                                const displayName = user?.full_name || user?.email || userId;
                                                const isCurrentlyAssigned = ticket.assigned_user && 
                                                  (ticket.assigned_user.id === userId || ticket.assigned_user.user_id === userId);
                                                
                                                return (
                                                  <SelectItem 
                                                    key={userId} 
                                                    value={userId}
                                                    className={isCurrentlyAssigned ? 'bg-green-50 font-medium' : ''}
                                                  >
                                                    {displayName} {isCurrentlyAssigned ? '(Current)' : ''}
                                                  </SelectItem>
                                                );
                                              })
                                            )}
                                          </SelectContent>
                                        </Select>
                                      </div>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      <p className="text-xs">
                                        {ticket.assigned_user 
                                          ? 'Reassign conversation to another team member' 
                                          : 'Assign conversation to a team member'}
                                      </p>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>

          {/* Load More Button */}
          {hasMore && filteredTickets.length > 0 && (
            <div className="p-4 border-t border-gray-100">
              <button
                onClick={onLoadMore}
                disabled={loadingMore}
                className="w-full py-2 px-4 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loadingMore ? (
                  <div className="flex items-center justify-center">
                    <div className="w-4 h-4 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin mr-2"></div>
                    Loading more...
                  </div>
                ) : (
                  `Load More (${Math.max(0, totalCount - filteredTickets.length)} remaining)`
                )}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default ChatList