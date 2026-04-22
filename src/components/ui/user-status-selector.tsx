"use client";

import { Circle, CircleOff, Clock } from "lucide-react";
import { Button } from "./button";
import { cn } from "@/lib/utils";
import { UserStatus } from "@/types/supabase";
import { useUserStatus } from "@/contexts/UserStatusContext";
import { toast } from "sonner";
import {
  Tooltip,
  TooltipProvider,
  TooltipContent,
  TooltipTrigger,
} from "./tooltip";

interface UserStatusSelectorProps {
  onClose: () => void;
  size?: "sm" | "md" | "lg";
  currentStatus?: UserStatus;
  onStatusChange?: (status: UserStatus) => void;
  isRenderInAppBar?: boolean;
  openUpwards?: boolean;
  targetUserHandedOffCount?: number;
}

const statusOptions = [
  {
    value: "available" as UserStatus,
    label: "Available",
    icon: Circle,
    color: "#10B981",
    description: "Available and ready to Chat",
  },
  {
    value: "offline" as UserStatus,
    label: "Offline",
    icon: CircleOff,
    color: "#6B7280",
    description: "You are offline and not available for chat",
  },
  {
    value: "busy" as UserStatus,
    label: "Busy",
    icon: Clock,
    color: "#F59E0B",
    description:
      "New conversations will not be assigned, but you will be able to chat",
  },
  {
    value: "onBreak" as UserStatus,
    label: "On Break",
    icon: Clock,
    color: "#EF4444",
    description:
      "New conversations will not be assigned, nor will you be able to chat",
  },
    {
    value: "unavailable" as UserStatus,
    label: "Unavailable",
    icon: CircleOff,
    color: "#6B7280",
    description:
      "Unavailable for assignment or chats",
  },
];

export function UserStatusSelector({
  onClose,
  size = "md",
  currentStatus,
  onStatusChange,
  isRenderInAppBar = false,
  openUpwards = false,
  targetUserHandedOffCount,
}: UserStatusSelectorProps) {
  const { userStatus, handedOffCount, updateUserStatus } = useUserStatus();
  const url = document.location.href;

  // Use props if provided (admin mode), otherwise use context (user's own status)
  const actualCurrentStatus = currentStatus ?? userStatus;
  const actualOnStatusChange = onStatusChange ?? updateUserStatus;
  
  // Determine if we're in admin mode (when currentStatus prop is provided)
  const isAdminMode = currentStatus !== undefined;
  
  // Filter out unavailable status for non-admin users
  const filteredStatusOptions = isAdminMode 
    ? statusOptions 
    : statusOptions.filter(option => option.value !== "unavailable");

  const sizeClasses = {
    sm: {
      button: "h-7 py-5 px-2 text-xs",
      icon: "h-3 w-3",
      dot: "w-2 h-2",
    },
    md: {
      button: "h-8 p-2.5 text-sm",
      icon: "h-3.5 w-3.5",
      dot: "w-2.5 h-2.5",
    },
    lg: {
      button: "h-9 p-3 text-base ",
      icon: "h-4 w-4",
      dot: "w-3 h-3",
    },
  };

  const currentSize = sizeClasses[size];

  const handleStatusChange = async (status: UserStatus) => {
    // Validate status change for non-admin users
    if (!isAdminMode && handedOffCount > 0 && (status === "offline" || status === "onBreak")) {
      toast.error("Can't change status to offline/on break until current conversations are resolved.");
      return;
    }
    
    // Validate status change for admin mode
    if (isAdminMode && targetUserHandedOffCount && targetUserHandedOffCount > 0 && (status === "offline" || status === "onBreak")) {
      toast.error("Can't change status to offline/on break until current conversations are resolved. Please re-assign those conversations to someone else.");
      return;
    }
    
    await actualOnStatusChange(status);
    onClose();
  };

  return (
    <div
      className={`absolute left-0 ${openUpwards ? 'bottom-full mb-1' : 'top-full mt-1'} bg-white border border-gray-200 rounded-lg shadow-none z-[9999] min-w-[125px]`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <div className="p-1.5 space-y-0.5">
        {filteredStatusOptions.map((option) => {
          const Icon = option.icon;
          const isSelected = option.value === actualCurrentStatus;

          return (
            <Button
              key={option.value}
              variant="ghost"
              className={cn(
                "w-full justify-start gap-2 transition-all duration-200 my-1",
                currentSize.button,
                isSelected && "bg-primary/10 text-primary",
                "hover:bg-muted/50"
              )}
              onClick={async (e) => {
                e.preventDefault();
                e.stopPropagation();
                await handleStatusChange(option.value);
              }}
            >
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <div className="flex items-center gap-2">
                      <div
                        className={cn(
                          "rounded-full transition-all duration-200",
                          currentSize.dot
                        )}
                        style={{ backgroundColor: option.color }}
                      />
                      <Icon className={currentSize.icon} />
                      <span className="font-medium text-xs">
                        {option.label}
                      </span>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>{option.description}</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
