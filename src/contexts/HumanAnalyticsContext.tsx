"use client";

import React, { createContext, useContext } from "react";
import { DateRangeValue } from "@/components/ui/date-range-picker";

export interface CapacityPoint {
  period: string;
  total_capacity: number | null;
  total_capacity_available: number | null;
}

export interface QueuedPerPeriodPoint {
  period: string;
  conversations: number;
}

export interface AvgRejectionsPoint {
  bucket_hour: string;
  rejections_count: number | null;
}

export interface AvgTimeInQueuePoint {
  bucket_hour: string;
  avg_time_in_queue_seconds: number;
}

export interface AgentConversationStat {
  user_id: string | null;
  name?: string | null;
  total_offered: number;
  total_expired: number;
  total_picked: number;
  total_closed: number;
}

export interface UserMetric {
  user_id: string;
  chats_resolved: number | null;
  avg_response_time_per_human: string | number | null; // Duration in PostgreSQL interval format or seconds
  resolution_time_human: string | number | null; // Duration in PostgreSQL interval format or seconds
  user_occupancy: number | null;
}

export interface StatusTimeData {
  status: string;
  time_in_status: string;
}

interface HumanAnalyticsContextValue {
  dateRange: DateRangeValue;
  setDateRange: (range: DateRangeValue) => void;
  isLoading: boolean;
  error: string | null;
  capacity: CapacityPoint[];
  queuedPerPeriod: QueuedPerPeriodPoint[];
  avgRejectionsPerHour: AvgRejectionsPoint[];
  avgTimeInQueuePerHour: AvgTimeInQueuePoint[];
  agentConversationStats: AgentConversationStat[];
  userMetrics: UserMetric[];
  userStatusTime: Record<string, StatusTimeData[]>; // Maps user_id to status data array
  avgTimeInQueue: number | null;
  avgHandlingTime: number | null;
  avgResponseTime: number | null;
  conversationsResolved: number | null;
  // Refresh functions
  refreshCapacity: () => Promise<void>;
  refreshQueuedPerPeriod: () => Promise<void>;
  refreshAvgRejections: () => Promise<void>;
  refreshAvgTimeInQueue: () => Promise<void>;
  refreshAgentConversationStats: () => Promise<void>;
  refreshUserMetrics: (userId?: string) => Promise<void>;
  refreshUserStatusTime: () => Promise<void>;
  refreshTotalAvgTimeInQueue: () => Promise<void>;
  refreshAvgHandlingTime: () => Promise<void>;
  refreshAvgResponseTimePerOrg: () => Promise<void>;
  refreshConversationsResolved: () => Promise<void>;
  // Per-metric loading states
  loadingStates: {
    capacity: boolean;
    queuedPerPeriod: boolean;
    avgRejections: boolean;
    avgTimeInQueue: boolean;
    agentConversationStats: boolean;
    userMetrics: boolean;
    userStatusTime: boolean;
    avgTimeInQueueMetric: boolean;
    avgHandlingTime: boolean;
    avgResponseTime: boolean;
    conversationsResolved: boolean;
  };
}

const HumanAnalyticsContext = createContext<HumanAnalyticsContextValue | undefined>(undefined);

export function useHumanAnalyticsContext(): HumanAnalyticsContextValue {
  const ctx = useContext(HumanAnalyticsContext);
  if (!ctx) {
    throw new Error("useHumanAnalyticsContext must be used within HumanAnalyticsProvider");
  }
  return ctx;
}

interface HumanAnalyticsProviderProps {
  value: HumanAnalyticsContextValue;
  children: React.ReactNode;
}

export function HumanAnalyticsProvider({ value, children }: HumanAnalyticsProviderProps) {
  return <HumanAnalyticsContext.Provider value={value}>{children}</HumanAnalyticsContext.Provider>;
}


