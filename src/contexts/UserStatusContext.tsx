"use client";

import React, { createContext, useContext, useEffect, useState, useRef } from "react";
import { createClient } from "../../supabase/client";
import { UserStatus } from "@/types/supabase";
import { useUser } from "../app/context/UserContext";
import { toast } from "sonner";

interface UserStatusContextType {
  userStatus: UserStatus;
  handedOffCount: number;
  updateUserStatus: (status: UserStatus) => Promise<void>;
  isLoading: boolean;
}

const UserStatusContext = createContext<UserStatusContextType>({
  userStatus: "offline",
  handedOffCount: 0,
  updateUserStatus: async () => {},
  isLoading: true,
});

export function UserStatusProvider({ children }: { children: React.ReactNode }) {
  const { user, supabase, organizationId } = useUser();
  const [userStatus, setUserStatus] = useState<UserStatus>("offline");
  const [handedOffCount, setHandedOffCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  
  // Track user-initiated changes to avoid false positive notifications
  const userInitiatedChangeRef = useRef(false);
  const lastStatusRef = useRef<UserStatus>("offline");

  // Fetch initial user status
  const fetchUserStatus = async () => {
    if (!user?.id || !supabase) return;
    
    try {
      const { data: userData, error } = await supabase
        .from("users")
        .select("status, handed_off_count")
        .eq("id", user.id)
        .single();

      if (userData?.status) {
        // Validate that the status is a valid UserStatus
        const validStatuses: UserStatus[] = ["available", "unavailable", "offline", "busy", "onBreak"];
        const newStatus = validStatuses.includes(userData.status as UserStatus) 
          ? (userData.status as UserStatus)
          : "offline";
        
        setUserStatus(newStatus);
        lastStatusRef.current = newStatus;
      }
      
      if (userData?.handed_off_count !== undefined && userData?.handed_off_count !== null) {
        setHandedOffCount(Number(userData.handed_off_count));
      }
    } catch (error) {
      console.error("Error fetching user status:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Update user status in database
  const updateUserStatus = async (status: UserStatus) => {
    if (!user?.id || !organizationId) return;

    setIsLoading(true);
    userInitiatedChangeRef.current = true; // Mark as user-initiated

    try {
      const response = await fetch('/api/user/protected/update-status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: user.id,
          status: status,
          organizationId: organizationId,
          changedBy: user.id
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update status');
      }

      setUserStatus(status);
      lastStatusRef.current = status;
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Failed to update status");
    } finally {
      setIsLoading(false);
    }
  };

  // Set up Supabase Realtime subscription
  useEffect(() => {
    if (!user?.id || !supabase) return;

    const channel = supabase
      .channel(`user-status-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "users",
          filter: `id=eq.${user.id}`,
        },
        (payload: any) => {
          const newStatus = payload.new.status as UserStatus;
          const oldStatus = payload.old.status as UserStatus;
          const newHandedOffCount = payload.new.handed_off_count;
          const oldHandedOffCount = payload.old.handed_off_count;
         console.log('---status-changed-in-DB',payload);
          
          // Update handed_off_count if it changed
          if (newHandedOffCount !== undefined && newHandedOffCount !== oldHandedOffCount) {
            setHandedOffCount(Number(newHandedOffCount) || 0);
          }
          
          // Only handle if status actually changed and is valid
          if (newStatus !== oldStatus && newStatus) {
            // Validate that the status is a valid UserStatus
            const validStatuses: UserStatus[] = ["available", "unavailable", "offline", "busy", "onBreak"];
            const validatedNewStatus = validStatuses.includes(newStatus as UserStatus) 
              ? (newStatus as UserStatus)
              : "offline";

            // Check if this was a user-initiated change
            if (userInitiatedChangeRef.current) {
              // Reset the flag after handling user-initiated change
              userInitiatedChangeRef.current = false;
              return;
            }

            // This is a backend-initiated change - update the status
            setUserStatus(validatedNewStatus);
            lastStatusRef.current = validatedNewStatus;

            // Show notification if user was set to offline due to failing to accept conversation
            if (validatedNewStatus === "offline" && oldStatus !== "offline") {
              toast.error("Status Changed to Offline", {
                description: "Your status has been set to offline as you failed to accept the conversation.",
                duration: 5000,
              });
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, supabase]);

  // Fetch initial status when user changes
  useEffect(() => {
    if (user?.id) {
      fetchUserStatus();
    }
  }, [user?.id]);

  return (
    <UserStatusContext.Provider
      value={{
        userStatus,
        handedOffCount,
        updateUserStatus,
        isLoading,
      }}
    >
      {children}
    </UserStatusContext.Provider>
  );
}

export function useUserStatus() {
  const context = useContext(UserStatusContext);
  if (!context) {
    throw new Error("useUserStatus must be used within a UserStatusProvider");
  }
  return context;
}
