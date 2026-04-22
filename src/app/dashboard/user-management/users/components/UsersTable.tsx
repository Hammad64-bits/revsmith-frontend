import React, { useMemo, useState, useDeferredValue, memo } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import {
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  UserCircle,
} from "lucide-react";

interface UsersTableProps {
  users: any[];
  isCurrentUserOwner: boolean;
  isCurrentUserAdmin: boolean;
  updateUserRole: (userId: string, newRole: string) => Promise<boolean>;
}

function UsersTable({
  users,
  isCurrentUserOwner,
  isCurrentUserAdmin,
  updateUserRole,
}: UsersTableProps) {
  const deferredUsers = useDeferredValue(users);
  const [currentPage, setCurrentPage] = useState(1);

  // number of items per page
  const itemsPerPage = 5;

  // Pagination logic (memoized to avoid recompute on unrelated state)
  const totalItems = deferredUsers.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentUsers = useMemo(
    () => deferredUsers.slice(startIndex, endIndex),
    [deferredUsers, startIndex, endIndex]
  );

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

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-t">
              <th className="text-left py-3 px-4 font-medium">User</th>
              <th className="text-left py-3 px-4 font-medium">Email</th>
              <th className="text-left py-3 px-4 font-medium">Role</th>
              <th className="text-left py-3 px-4 font-medium">Joined</th>
              {(isCurrentUserOwner || isCurrentUserAdmin) && (
                <th className="text-left py-3 px-4 font-medium">Actions</th>
              )}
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
                    <span>
                      {!user.email_confirmed_at
                        ? "Invited User"
                        : user.full_name || "User"}
                    </span>
                  </div>
                </td>
                <td className="py-3 px-4">{user.email}</td>

                <td className="py-3 px-4">
                  <span
                    className={`px-2 py-1 rounded-sm text-xs font-medium ${
                      !user.email_confirmed_at
                        ? "bg-amber-100 text-amber-700 border border-amber-500 text-nowrap"
                        : user.role === "admin"
                          ? "bg-purple-100 text-purple-700 border border-purple-500"
                          : user.role === "light_agent"
                            ? "bg-blue-100 text-blue-700 border border-blue-500"
                            : user.role === "agent"
                              ? "bg-green-100 text-green-700 border border-green-500"
                              : user.role === "owner"
                                ? "bg-red-100 text-red-700 border border-red-500"
                                : "bg-gray-100 text-gray-700 border border-gray-500"
                    }`}
                  >
                    {!user.email_confirmed_at
                      ? "Pending Invite"
                      : user.role === "admin"
                        ? "Admin"
                        : user.role === "light_agent"
                          ? "Light Agent"
                          : user.role === "agent"
                            ? "Agent"
                            : user.role === "owner"
                              ? "Owner"
                              : user.role.charAt(0).toUpperCase() +
                                user.role.slice(1)}
                  </span>
                </td>
                <td className="py-3 px-4">
                  {!user.email_confirmed_at
                    ? "Pending Invite"
                    : new Date(
                        user.invited_at || user.email_confirmed_at
                      ).toLocaleDateString()}
                </td>
                {(isCurrentUserOwner || isCurrentUserAdmin) && (
                  <td className="py-3 px-4">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => updateUserRole(user.id, "agent")}
                          disabled={
                            user.role === "agent" ||
                            (!isCurrentUserOwner && user.role === "owner")
                          }
                        >
                          Set as Agent
                        </DropdownMenuItem>

                        {isCurrentUserOwner && (
                          <DropdownMenuItem
                            onClick={() => updateUserRole(user.id, "admin")}
                            disabled={user.role === "admin"}
                          >
                            Set as Admin
                          </DropdownMenuItem>
                        )}
                        {isCurrentUserOwner && (
                          <DropdownMenuItem
                            onClick={() => updateUserRole(user.id, "owner")}
                            disabled={user.role === "owner"}
                          >
                            Set as Owner
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                )}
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

export default memo(UsersTable);
