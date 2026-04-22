"use client";

import { useUserStatus } from "@/contexts/UserStatusContext";
import { UserStatus } from "@/types/supabase";

export function useUserStatusMonitor() {
  const { userStatus, updateUserStatus, isLoading } = useUserStatus();

  return {
    userStatus,
    updateUserStatus,
    isLoading,
  };
}
