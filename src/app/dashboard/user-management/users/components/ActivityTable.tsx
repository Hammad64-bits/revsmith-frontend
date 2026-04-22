import React, {
  useMemo,
  useState,
  useDeferredValue,
  memo,
  useEffect,
} from "react";
import { Button } from "@/components/ui/button";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Info,
  UserCircle,
  Settings,
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { UserStatusSelector } from "@/components/ui/user-status-selector";
import { MaxConversationsInput } from "@/components/ui/max-conversations-input";
import { UserStatus } from "@/types/supabase";
import { useRouter } from "next/navigation";

function formatDuration(seconds: number | null): string {
  if (
    seconds === null ||
    seconds === undefined ||
    isNaN(seconds) ||
    !isFinite(seconds)
  ) {
    return "";
  }

  if (seconds < 0) return "";

  if (seconds === 0) return "0s";

  const days = Math.floor(seconds / (24 * 3600));
  const remainingSeconds = seconds % (24 * 3600);
  const hours = Math.floor(remainingSeconds / 3600);
  const minutes = Math.floor((remainingSeconds % 3600) / 60);
  const secs = Math.round(remainingSeconds % 60);

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (secs > 0 && days === 0 && hours === 0) parts.push(`${secs}s`);

  return parts.length > 0 ? parts.join(" ") : "0s";
}

interface UsersTableProps {
  users: any[];
  isCurrentUserOwner: boolean;
  isCurrentUserAdmin: boolean;
  updateUserRole: (userId: string, newRole: string) => Promise<boolean>;
  updateUserStatus: (userId: string, newStatus: string) => Promise<boolean>;
  updateUserMaxConversations: (
    userId: string,
    newMaxConversations: number
  ) => Promise<boolean>;
}

function ActivityTable({
  users,
  isCurrentUserOwner,
  isCurrentUserAdmin,
  updateUserRole,
  updateUserStatus,
  updateUserMaxConversations,
}: UsersTableProps) {
  const deferredUsers = useDeferredValue(users);
  const router = useRouter();
  const [openStatusSelector, setOpenStatusSelector] = useState<string | null>(
    null
  );
  const [currentTime, setCurrentTime] = useState(Date.now());

  // Update current time every second for real-time duration calculation
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Pagination logic (memoized to avoid recompute on unrelated state)
  const sortedUsers = useMemo(() => {
    const rank = (u: any) => {
      if (u?.handed_off_count == null) return 2; // N/A or null -> last
      if (u.handed_off_count === 0) return 1; // zero -> middle
      return 0; // > 0 -> first
    };
    return [...deferredUsers].sort((a, b) => {
      const ra = rank(a),
        rb = rank(b);
      if (ra !== rb) return ra - rb;
      // optional tie-break: for >0 group, sort by count desc
      if (ra === 0)
        return (b.handed_off_count ?? 0) - (a.handed_off_count ?? 0);
      return 0;
    });
  }, [deferredUsers]);

  // number of items per page
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;
  const totalItems = sortedUsers.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentUsers = useMemo(
    () => sortedUsers.slice(startIndex, endIndex),
    [sortedUsers, startIndex, endIndex]
  );

  // Pagination logic (memoized to avoid recompute on unrelated state)
  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const goToPreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const goToNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handleStatusChange = async (userId: string, newStatus: UserStatus) => {
    const success = await updateUserStatus(userId, newStatus);
    if (success) {
      setOpenStatusSelector(null);
    }
  };

  const handleMaxConversationsChange = async (
    userId: string,
    newMaxConversations: number
  ) => {
    const success = await updateUserMaxConversations(
      userId,
      newMaxConversations
    );
  };

  const getStatusDuration = (statusChangedAt: string | null): string => {
    if (!statusChangedAt) return "";
    try {
      const timestamp = new Date(statusChangedAt).getTime();
      if (isNaN(timestamp)) return "";
      const elapsedSeconds = Math.floor((currentTime - timestamp) / 1000);
      if (elapsedSeconds < 0) return "";
      const duration = formatDuration(elapsedSeconds);
      return duration ? ` (${duration})` : "";
    } catch (error) {
      console.error("Error calculating duration:", error);
      return "";
    }
  };

  return (
    <div
      onClick={() => setOpenStatusSelector(null)}
      className="overflow-visible"
    >
      <div className="overflow-visible relative z-20">
        <table className="w-full overflow-visible">
          <thead>
            <tr className="border-b border-t">
              <th className="text-left py-3 px-4 font-medium">User</th>
              <th className="text-left py-3 px-4 font-medium">Status</th>
              <th className="text-left py-3 px-4 font-medium">
                Max Conversations
              </th>
              <th className="text-left py-3 px-4 font-medium">
                <span>Open Conversations</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {currentUsers.map((user: any) => (
              <tr key={user.id} className="border-t">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <UserCircle className="h-5 w-5 text-primary" />
                    </div>
                    <span>{user.full_name || "User"}</span>
                  </div>
                </td>
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-1 rounded-sm text-xs font-medium ${
                        user.status === "online"
                          ? "bg-green-100 text-green-700 border border-green-500"
                          : user.status === "offline"
                            ? "bg-gray-100 text-gray-700 border border-gray-500"
                            : "bg-orange-100 text-orange-700 border border-orange-500"
                      }`}
                    >
                      {user.status}
                      {getStatusDuration(user.statusChangedAt)}
                    </span>
                    <div className="relative overflow-visible">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenStatusSelector(
                                  openStatusSelector === user.id
                                    ? null
                                    : user.id
                                );
                              }}
                              className="p-1 rounded hover:bg-gray-100 transition-colors"
                            >
                              <Settings className="h-4 w-4 text-gray-500 hover:text-primary" />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Change user status</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                      {openStatusSelector === user.id && (
                        <div className="relative">
                          <UserStatusSelector
                            currentStatus={user.status as UserStatus}
                            onStatusChange={(status) =>
                              handleStatusChange(user.id, status)
                            }
                            onClose={() => setOpenStatusSelector(null)}
                            size="sm"
                            targetUserHandedOffCount={
                              user.handed_off_count ?? 0
                            }
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4">
                  <MaxConversationsInput
                    currentValue={user.max_conversations_count || 5}
                    onValueChange={(value) =>
                      handleMaxConversationsChange(user.id, value)
                    }
                    size="sm"
                  />
                </td>
                <td className="py-3 px-4 flex items-center justify-center gap-1 text-center font-semibold">
                  {user.handed_off_count !== null ? (
                    user.handed_off_count > 0 ? (
                      <div className="flex items-center gap-1">
                        <span className="text-gray-500">
                          {user.handed_off_count}
                        </span>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <ExternalLink
                                className="h-3 w-3 text-gray-500 hover:text-primary"
                                onClick={() => {
                                  router.push(
                                    `/dashboard/consolidated-inbox?assignee=${user.id}`
                                  );
                                }}
                              />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>
                                View all conversations assigned to this agent
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    ) : (
                      <span className="text-gray-500">
                        {user.handed_off_count}
                      </span>
                    )
                  ) : (
                    "N/A"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 border-t">
          <div className="text-sm text-muted-foreground">
            Showing {startIndex + 1} to {Math.min(endIndex, totalItems)} of{" "}
            {totalItems} users
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={goToPreviousPage}
              disabled={currentPage === 1}
              className="h-8 w-8 p-0"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>

            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter((page) => {
                  return (
                    page === 1 ||
                    page === totalPages ||
                    Math.abs(page - currentPage) <= 1
                  );
                })
                .map((page, index, array) => {
                  const prevPage = array[index - 1];
                  const showEllipsis = prevPage && page - prevPage > 1;

                  return (
                    <div key={page} className="flex items-center gap-1">
                      {showEllipsis && (
                        <span className="px-2 text-sm text-muted-foreground">
                          ...
                        </span>
                      )}
                      <Button
                        variant={currentPage === page ? "default" : "outline"}
                        size="sm"
                        onClick={() => goToPage(page)}
                        className="h-8 w-8 p-0 text-sm"
                      >
                        {page}
                      </Button>
                    </div>
                  );
                })}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={goToNextPage}
              disabled={currentPage === totalPages}
              className="h-8 w-8 p-0"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default memo(ActivityTable);
