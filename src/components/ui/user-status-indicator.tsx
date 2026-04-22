"use client";

import { useState, useEffect, useRef } from "react";
import { Circle, CircleOff, Clock, ChevronDown } from "lucide-react";
import { Button } from "./button";
import { cn } from "@/lib/utils";
import { UserStatus } from "@/types/supabase";
import { UserStatusSelector } from "./user-status-selector";

interface UserStatusIndicatorProps {
  status: UserStatus;
  onStatusChange: (status: UserStatus) => void;
  isLoading?: boolean;
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  className?: string;
  openUpwards?: boolean;
}

const statusConfig = {
  available: {
    color: "#10B981",
    bgColor: "bg-green-500",
    textColor: "text-green-600",
    icon: Circle,
    label: "Available"
  },
  offline: {
    color: "#6B7280",
    bgColor: "bg-gray-500",
    textColor: "text-gray-600",
    icon: CircleOff,
    label: "Offline"
  },
  busy: {
    color: "#F59E0B",
    bgColor: "bg-yellow-500",
    textColor: "text-yellow-600",
    icon: Clock,
    label: "Busy"
  },
  onBreak: {
    color: "#EF4444",
    bgColor: "bg-red-500",
    textColor: "text-red-600",
    icon: Clock,
    label: "On Break"
  },
  unavailable: {
    color: "#6B7280",
    bgColor: "bg-gray-500",
    textColor: "text-gray-600",
    icon: CircleOff,
    label: "Unavailable"
  }
};

export function UserStatusIndicator({
  status,
  onStatusChange,
  isLoading = false,
  size = "md",
  showText = true,
  className,
  openUpwards = false,
}: UserStatusIndicatorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Add fallback to handle invalid or undefined status values
  const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.offline;
  const Icon = config.icon;

  // Calculate dropdown position when opening
  useEffect(() => {
    if (isOpen && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const dropdownHeight = 200; // Approximate height of dropdown
      const dropdownWidth = 200; // Approximate width of dropdown
      
      let top = rect.bottom + window.scrollY + 4;
      let left = rect.left + window.scrollX;
      
      // Check if dropdown would go off-screen vertically
      if (rect.bottom + dropdownHeight > window.innerHeight) {
        top = rect.top + window.scrollY - dropdownHeight - 4;
      }
      
      // Check if dropdown would go off-screen horizontally
      if (rect.left + dropdownWidth > window.innerWidth) {
        left = rect.right + window.scrollX - dropdownWidth;
      }
      
      setDropdownPosition({ top, left });
    }
  }, [isOpen]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const sizeClasses = {
    sm: {
      dot: "w-2 h-2",
      icon: "h-3 w-3",
      text: "text-xs",
      button: "h-6 px-1.5"
    },
    md: {
      dot: "w-2.5 h-2.5",
      icon: "h-3.5 w-3.5",
      text: "text-sm",
      button: "h-7 px-2"
    },
    lg: {
      dot: "w-3 h-3",
      icon: "h-4 w-4",
      text: "text-base",
      button: "h-8 px-2.5"
    }
  };

  const currentSize = sizeClasses[size];

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <Button
        variant="ghost"
        size="sm"
        className={cn(
          "flex items-center gap-2 transition-all duration-200 hover:bg-muted/50",
          currentSize.button,
          isLoading && "opacity-50 cursor-not-allowed"
        )}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsOpen(!isOpen);
        }}
        disabled={isLoading}
      >
        <div className="flex items-center gap-2">
          <div
            className={cn(
              "rounded-full transition-all duration-200",
              currentSize.dot,
              config.bgColor,
              isLoading && "animate-pulse"
            )}
            style={{ backgroundColor: config.color }}
          />
          {showText && (
            <span className={cn(currentSize.text, config.textColor)}>
              {config.label}
            </span>
          )}
        </div>
        
      </Button>

      {isOpen && (
        <UserStatusSelector
          currentStatus={status}
          onStatusChange={onStatusChange}
          onClose={() => setIsOpen(false)}
          size={size}
          openUpwards={openUpwards}
        />
      )}
    </div>
  );
}
