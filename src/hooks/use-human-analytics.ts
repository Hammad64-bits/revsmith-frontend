"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { addDays } from "date-fns";
import { DateRangeValue } from "@/components/ui/date-range-picker";
import { useUser } from "@/app/context/UserContext";
import { CapacityPoint, QueuedPerPeriodPoint, AvgRejectionsPoint, AvgTimeInQueuePoint, AgentConversationStat, UserMetric, StatusTimeData } from "@/contexts/HumanAnalyticsContext";

interface UseHumanAnalyticsResult {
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
  userStatusTime: Record<string, StatusTimeData[]>;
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

export function useHumanAnalytics(): UseHumanAnalyticsResult {
  const { user, supabase } = useUser();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [capacity, setCapacity] = useState<CapacityPoint[]>([]);
  const [queuedPerPeriod, setQueuedPerPeriod] = useState<QueuedPerPeriodPoint[]>([]);
  const [avgRejectionsPerHour, setAvgRejectionsPerHour] = useState<AvgRejectionsPoint[]>([]);
  const [avgTimeInQueuePerHour, setAvgTimeInQueuePerHour] = useState<AvgTimeInQueuePoint[]>([]);
  const [agentConversationStats, setAgentConversationStats] = useState<AgentConversationStat[]>([]);
  const [userMetrics, setUserMetrics] = useState<UserMetric[]>([]);
  const [userStatusTime, setUserStatusTime] = useState<Record<string, StatusTimeData[]>>({});
  const [avgTimeInQueue, setAvgTimeInQueue] = useState<number | null>(null);
  const [avgHandlingTime, setAvgHandlingTime] = useState<number | null>(null);
  const [avgResponseTime, setAvgResponseTime] = useState<number | null>(null);
  const [conversationsResolved, setConversationsResolved] = useState<number | null>(null);
  
  // Per-metric loading states
  const [loadingCapacity, setLoadingCapacity] = useState(false);
  const [loadingQueuedPerPeriod, setLoadingQueuedPerPeriod] = useState(false);
  const [loadingAvgRejections, setLoadingAvgRejections] = useState(false);
  const [loadingAvgTimeInQueue, setLoadingAvgTimeInQueue] = useState(false);
  const [loadingAgentConversationStats, setLoadingAgentConversationStats] = useState(false);
  const [loadingUserMetrics, setLoadingUserMetrics] = useState(false);
  const [loadingUserStatusTime, setLoadingUserStatusTime] = useState(false);
  const [loadingAvgTimeInQueueMetric, setLoadingAvgTimeInQueueMetric] = useState(false);
  const [loadingAvgHandlingTime, setLoadingAvgHandlingTime] = useState(false);
  const [loadingAvgResponseTime, setLoadingAvgResponseTime] = useState(false);
  const [loadingConversationsResolved, setLoadingConversationsResolved] = useState(false);

  const defaultRange = useMemo<DateRangeValue>(() => {
    const endDate = new Date();
    const startDate = addDays(endDate, -1);
    return { startDate, endDate, key: "selection" } as DateRangeValue;
  }, []);

  const [dateRange, setDateRange] = useState<DateRangeValue>(defaultRange);

  const fetchCapacity = useCallback(async (setGlobalLoading = true) => {
    if (!user || !dateRange?.startDate || !dateRange?.endDate) return;
    if (setGlobalLoading) setIsLoading(true);
    setLoadingCapacity(true);
    setError(null);
    try {
      const startISO = dateRange.startDate.toISOString();
      const endISO = dateRange.endDate.toISOString();
      const res = await fetch(`/api/human-analytics/capacity?p_start_time=${encodeURIComponent(startISO)}&p_end_time=${encodeURIComponent(endISO)}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error || `Request failed (${res.status})`);
      }
      const json = await res.json();
      const normalized: CapacityPoint[] = (json?.data || []).map((d: any) => ({
        period: d.period,
        total_capacity: d.total_capacity ?? null,
        total_capacity_available: d.total_capacity_available ?? null,
      }));

      setCapacity(normalized);
    } catch (e: any) {
      setError(e?.message || "Failed to fetch capacity");
      setCapacity([]);
    } finally {
      if (setGlobalLoading) setIsLoading(false);
      setLoadingCapacity(false);
    }
  }, [user, dateRange]);

  const fetchQueuedPerPeriod = useCallback(async (setGlobalLoading = true) => {
    if (!user || !dateRange?.startDate || !dateRange?.endDate) return;
    if (setGlobalLoading) setIsLoading(true);
    setLoadingQueuedPerPeriod(true);
    setError(null);
    try {
      const startISO = dateRange.startDate.toISOString();
      const endISO = dateRange.endDate.toISOString();
      const res = await fetch(`/api/human-analytics/queued-per-period?p_start_time=${encodeURIComponent(startISO)}&p_end_time=${encodeURIComponent(endISO)}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error || `Request failed (${res.status})`);
      }
      const json = await res.json();
      const normalized: QueuedPerPeriodPoint[] = (json?.data || []).map((d: any) => ({
        period: d.period,
        conversations: Number(d.conversations ?? 0),
      }));

      setQueuedPerPeriod(normalized);
    } catch (e: any) {
      setError(e?.message || "Failed to fetch queued per period");
      setQueuedPerPeriod([]);
    } finally {
      if (setGlobalLoading) setIsLoading(false);
      setLoadingQueuedPerPeriod(false);
    }
  }, [user, dateRange]);

  const fetchAvgRejections = useCallback(async (setGlobalLoading = true) => {
    if (!user || !dateRange?.startDate || !dateRange?.endDate) return;
    if (setGlobalLoading) setIsLoading(true);
    setLoadingAvgRejections(true);
    setError(null);
    try {
      const startISO = dateRange.startDate.toISOString();
      const endISO = dateRange.endDate.toISOString();
      const res = await fetch(`/api/human-analytics/rejections-per-period?p_start_time=${encodeURIComponent(startISO)}&p_end_time=${encodeURIComponent(endISO)}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error || `Request failed (${res.status})`);
      }
      const json = await res.json();
      const normalized: AvgRejectionsPoint[] = (json?.data || []).map((d: any) => ({
        bucket_hour: d.period,
        rejections_count: d.conversations === null || d.conversations === undefined ? null : Number(d.conversations),
      }));

      setAvgRejectionsPerHour(normalized);
    } catch (e: any) {
      setError(e?.message || "Failed to fetch rejections count");
      setAvgRejectionsPerHour([]);
    } finally {
      if (setGlobalLoading) setIsLoading(false);
      setLoadingAvgRejections(false);
    }
  }, [user, dateRange]);

  function parseDurationToSeconds(duration: string | null | undefined): number {
    if (!duration) return 0;
    // Supports HH:MM:SS or HH:MM:SS.ssssss
    const [hh, mm, rest] = duration.split(":");
    if (hh == null || mm == null || rest == null) return 0;
    const ss = parseFloat(rest);
    const hours = parseInt(hh, 10) || 0;
    const mins = parseInt(mm, 10) || 0;
    const secs = isNaN(ss) ? parseInt(rest, 10) || 0 : ss;
    return hours * 3600 + mins * 60 + secs;
  }

  const fetchAvgTimeInQueue = useCallback(async (setGlobalLoading = true) => {
    if (!user || !dateRange?.startDate || !dateRange?.endDate) return;
    if (setGlobalLoading) setIsLoading(true);
    setLoadingAvgTimeInQueue(true);
    setError(null);
    try {
      const startISO = dateRange.startDate.toISOString();
      const endISO = dateRange.endDate.toISOString();
      const res = await fetch(`/api/human-analytics/avg-time-in-queue?p_start_time=${encodeURIComponent(startISO)}&p_end_time=${encodeURIComponent(endISO)}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error || `Request failed (${res.status})`);
      }
      const json = await res.json();
      const normalized: AvgTimeInQueuePoint[] = (json?.data || []).map((d: any) => ({
        bucket_hour: d.period || d.bucket_hour, // API returns 'period', but interface expects 'bucket_hour'
        avg_time_in_queue_seconds: parseDurationToSeconds(d.avg_time_in_queue),
      }));
      setAvgTimeInQueuePerHour(normalized);
    } catch (e: any) {
      setError(e?.message || "Failed to fetch average time in queue per hour");
      setAvgTimeInQueuePerHour([]);
    } finally {
      if (setGlobalLoading) setIsLoading(false);
      setLoadingAvgTimeInQueue(false);
    }
  }, [user, dateRange]);

  const fetchAgentConversationStats = useCallback(async (setGlobalLoading = true) => {
    if (!user || !dateRange?.startDate || !dateRange?.endDate) return;
    if (setGlobalLoading) setIsLoading(true);
    setLoadingAgentConversationStats(true);
    setError(null);
    try {
      const startISO = dateRange.startDate.toISOString();
      const endISO = dateRange.endDate.toISOString();
      const res = await fetch(`/api/human-analytics/agent-conversation-stats?p_start_time=${encodeURIComponent(startISO)}&p_end_time=${encodeURIComponent(endISO)}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error || `Request failed (${res.status})`);
      }
      const json = await res.json();
      const normalized: AgentConversationStat[] = (json?.data || []).map((d: any) => ({
        user_id: d.user_id ?? null,
        name: d.name ?? null,
        total_offered: Number(d.total_offered ?? 0),
        total_expired: Number(d.total_expired ?? 0),
        total_picked: Number(d.total_picked ?? 0),
        total_closed: Number(d.total_closed ?? 0),
      }));
      setAgentConversationStats(normalized);
    } catch (e: any) {
      setError(e?.message || "Failed to fetch agent conversation stats");
      setAgentConversationStats([]);
    } finally {
      if (setGlobalLoading) setIsLoading(false);
      setLoadingAgentConversationStats(false);
    }
  }, [user, dateRange]);

  const fetchUserStatusTime = useCallback(async (setGlobalLoading = true) => {
    if (!user || !supabase || !dateRange?.startDate || !dateRange?.endDate) {
      console.log("[fetchUserStatusTime] Skipping - missing dependencies:", { user: !!user, supabase: !!supabase, startDate: !!dateRange?.startDate, endDate: !!dateRange?.endDate });
      return;
    }
    console.log("[fetchUserStatusTime] Starting fetch...");
    if (setGlobalLoading) setIsLoading(true);
    setLoadingUserStatusTime(true);
    setError(null);
    try {
      // Fetch users in organization
      const { data: orgUsers, error: usersError } = await supabase.rpc('get_users_by_org_id');
      if (usersError) {
        throw new Error(usersError.message || "Failed to fetch organization users");
      }
      if (!orgUsers || orgUsers.length === 0) {
        console.log("[fetchUserStatusTime] No organization users found");
        setUserStatusTime({});
        if (setGlobalLoading) setIsLoading(false);
        setLoadingUserStatusTime(false);
        return;
      }

      // Filter users with role 'agent'
      const agentUsers = orgUsers.filter((u: any) => u.role === 'agent');
      console.log(`[fetchUserStatusTime] Found ${agentUsers.length} users with role 'agent' out of ${orgUsers.length} total users`);
      if (agentUsers.length === 0) {
        console.log("[fetchUserStatusTime] No users with role 'agent' found");
        setUserStatusTime({});
        if (setGlobalLoading) setIsLoading(false);
        setLoadingUserStatusTime(false);
        return;
      }

      // Use dateRange from hook state
      const startISO = dateRange.startDate.toISOString();
      const endISO = dateRange.endDate.toISOString();
      console.log(`[fetchUserStatusTime] Fetching status time for date range: ${startISO} to ${endISO}`);

      // Fetch status time for each user in parallel
      const statusTimePromises = agentUsers.map(async (orgUser: any) => {
        const userId = orgUser.id;
        try {
          const url = `/api/human-analytics/user-metrics/time-in-status?p_user_id=${encodeURIComponent(userId)}&p_from_date=${encodeURIComponent(startISO)}&p_to_date=${encodeURIComponent(endISO)}`;
          console.log(`[fetchUserStatusTime] Fetching for user ${userId}...`);
          const res = await fetch(url);
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            console.error(`[fetchUserStatusTime] Error fetching status time for user ${userId}:`, err);
            return { userId, data: [] };
          }
          const json = await res.json();
          console.log(`[fetchUserStatusTime] Got data for user ${userId}:`, json?.data?.length || 0, 'statuses');
          return { userId, data: json?.data || [] };
        } catch (e: any) {
          console.error(`[fetchUserStatusTime] Exception fetching status time for user ${userId}:`, e);
          return { userId, data: [] };
        }
      });

      const results = await Promise.all(statusTimePromises);
      const statusTimeMap: Record<string, StatusTimeData[]> = {};
      results.forEach(({ userId, data }) => {
        if (data && data.length > 0) {
          statusTimeMap[userId] = data;
        }
      });
      console.log(`[fetchUserStatusTime] Completed. Fetched data for ${Object.keys(statusTimeMap).length} users`);
      setUserStatusTime(statusTimeMap);
    } catch (e: any) {
      console.error("[fetchUserStatusTime] Failed to fetch user status time:", e);
      setUserStatusTime({});
      setError(e?.message || "Failed to fetch user status time");
    } finally {
      if (setGlobalLoading) setIsLoading(false);
      setLoadingUserStatusTime(false);
    }
  }, [user, supabase, dateRange]);

  const fetchTotalAvgTimeInQueue = useCallback(async (setGlobalLoading = true) => {
    if (!user || !dateRange?.startDate || !dateRange?.endDate) return;
    if (setGlobalLoading) setIsLoading(true);
    setLoadingAvgTimeInQueueMetric(true);
    setError(null);
    try {
      const startISO = dateRange.startDate.toISOString();
      const endISO = dateRange.endDate.toISOString();
      const res = await fetch(`/api/human-analytics/total-avg-time-in-queue?p_start_time=${encodeURIComponent(startISO)}&p_end_time=${encodeURIComponent(endISO)}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error || `Request failed (${res.status})`);
      }
      const json = await res.json();
      const value = json?.data !== null && json?.data !== undefined ? Number(json.data) : null;
      setAvgTimeInQueue(isNaN(value as number) ? null : value);
    } catch (e: any) {
      setError(e?.message || "Failed to fetch average time in queue");
      setAvgTimeInQueue(null);
    } finally {
      if (setGlobalLoading) setIsLoading(false);
      setLoadingAvgTimeInQueueMetric(false);
    }
  }, [user, dateRange]);

  const fetchAvgHandlingTime = useCallback(async (setGlobalLoading = true) => {
    if (!user || !dateRange?.startDate || !dateRange?.endDate) return;
    if (setGlobalLoading) setIsLoading(true);
    setLoadingAvgHandlingTime(true);
    setError(null);
    try {
      const startISO = dateRange.startDate.toISOString();
      const endISO = dateRange.endDate.toISOString();
      const res = await fetch(`/api/human-analytics/avg-handling-time?p_start_time=${encodeURIComponent(startISO)}&p_end_time=${encodeURIComponent(endISO)}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error || `Request failed (${res.status})`);
      }
      const json = await res.json();
      const value = json?.data !== null && json?.data !== undefined ? Number(json.data) : null;
      setAvgHandlingTime(isNaN(value as number) ? null : value);
    } catch (e: any) {
      setError(e?.message || "Failed to fetch average handling time");
      setAvgHandlingTime(null);
    } finally {
      if (setGlobalLoading) setIsLoading(false);
      setLoadingAvgHandlingTime(false);
    }
  }, [user, dateRange]);

  const fetchAvgResponseTimePerOrg = useCallback(async (setGlobalLoading = true) => {
    if (!user || !dateRange?.startDate || !dateRange?.endDate) return;
    if (setGlobalLoading) setIsLoading(true);
    setLoadingAvgResponseTime(true);
    setError(null);
    try {
      const startISO = dateRange.startDate.toISOString();
      const endISO = dateRange.endDate.toISOString();
      const res = await fetch(`/api/human-analytics/avg-response-time-per-org?p_from_date=${encodeURIComponent(startISO)}&p_to_date=${encodeURIComponent(endISO)}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error || `Request failed (${res.status})`);
      }
      const json = await res.json();
      const value = json?.data !== null && json?.data !== undefined ? Number(json.data) : null;
      setAvgResponseTime(isNaN(value as number) ? null : value);
    } catch (e: any) {
      setError(e?.message || "Failed to fetch average response time");
      setAvgResponseTime(null);
    } finally {
      if (setGlobalLoading) setIsLoading(false);
      setLoadingAvgResponseTime(false);
    }
  }, [user, dateRange]);

  const fetchConversationsResolved = useCallback(async (setGlobalLoading = true) => {
    if (!user || !dateRange?.startDate || !dateRange?.endDate) return;
    if (setGlobalLoading) setIsLoading(true);
    setLoadingConversationsResolved(true);
    setError(null);
    try {
      const startISO = dateRange.startDate.toISOString();
      const endISO = dateRange.endDate.toISOString();
      const res = await fetch(`/api/human-analytics/conversations-resolved?p_start_time=${encodeURIComponent(startISO)}&p_end_time=${encodeURIComponent(endISO)}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error || `Request failed (${res.status})`);
      }
      const json = await res.json();
      const value = json?.data !== null && json?.data !== undefined ? Number(json.data) : null;
      setConversationsResolved(isNaN(value as number) ? null : value);
    } catch (e: any) {
      setError(e?.message || "Failed to fetch conversations resolved");
      setConversationsResolved(null);
    } finally {
      if (setGlobalLoading) setIsLoading(false);
      setLoadingConversationsResolved(false);
    }
  }, [user, dateRange]);

  const fetchUserMetrics = useCallback(async (targetUserId?: string) => {
    if (!user || !supabase) return;
    setLoadingUserMetrics(true);
    try {
      // Fetch users in organization
      const { data: orgUsers, error: usersError } = await supabase.rpc('get_users_by_org_id');
      if (usersError) {
        throw new Error(usersError.message || "Failed to fetch organization users");
      }
      if (!orgUsers || orgUsers.length === 0) {
        setUserMetrics([]);
        setLoadingUserMetrics(false);
        return;
      }

      // Calculate 24-hour date range (now - 24 hours to now)
      const endDate = new Date();
      const startDate = new Date(endDate.getTime() - 24 * 60 * 60 * 1000);
      const startISO = startDate.toISOString();
      const endISO = endDate.toISOString();

      // Filter users if targetUserId is provided
      const usersToFetch = targetUserId 
        ? orgUsers.filter((u: any) => u.id === targetUserId)
        : orgUsers;

      // Fetch metrics for selected users in parallel
      const metricsPromises = usersToFetch.map(async (orgUser: any) => {
        const userId = orgUser.id;
        try {
          const [chatsResolvedRes, avgResponseTimeRes, resolutionTimeRes, ] = await Promise.all([
            fetch(`/api/human-analytics/user-metrics/chats-resolved?p_user_id=${encodeURIComponent(userId)}&p_from_date=${encodeURIComponent(startISO)}&p_to_date=${encodeURIComponent(endISO)}`),
            fetch(`/api/human-analytics/user-metrics/avg-response-time-per-human?p_user_id=${encodeURIComponent(userId)}&p_from_date=${encodeURIComponent(startISO)}&p_to_date=${encodeURIComponent(endISO)}`),
            fetch(`/api/human-analytics/user-metrics/resolution-time-human?p_user_id=${encodeURIComponent(userId)}&p_from_date=${encodeURIComponent(startISO)}&p_to_date=${encodeURIComponent(endISO)}`),
            // fetch(`/api/human-analytics/user-metrics/user-occupancy?p_user_id=${encodeURIComponent(userId)}`),
          ]);

          let chatsResolvedJson, avgResponseTimeJson, resolutionTimeJson, userOccupancyJson;
          
          try {
            [chatsResolvedJson, avgResponseTimeJson, resolutionTimeJson, ] = await Promise.all([
              chatsResolvedRes.ok ? chatsResolvedRes.json() : { data: null },
              avgResponseTimeRes.ok ? avgResponseTimeRes.json() : { data: null },
              resolutionTimeRes.ok ? resolutionTimeRes.json() : { data: null },
              // userOccupancyRes.ok ? userOccupancyRes.json() : { data: null },
            ]);
          } catch (parseError) {
            console.error(`Error parsing JSON for user ${userId}:`, parseError);
            chatsResolvedJson = { data: null };
            avgResponseTimeJson = { data: null };
            resolutionTimeJson = { data: null };
            userOccupancyJson = { data: null };
          }

          // Helper to safely convert to number
          const safeNumber = (value: any, fieldName: string = ''): number | null => {
            if (value === null || value === undefined) return null;
            if (typeof value === 'number') {
              if (isNaN(value) || !isFinite(value)) {
                console.warn(`Invalid number for ${fieldName}:`, value);
                return null;
              }
              return value;
            }
            if (typeof value === 'string' && value.trim() === '') return null;
            const num = Number(value);
            if (isNaN(num) || !isFinite(num)) {
              console.warn(`Could not convert to number for ${fieldName}:`, value);
              return null;
            }
            return num;
          };

          // Helper to safely get interval value (can be string, number, or object)
          const safeInterval = (value: any): string | number | null => {
            if (value === null || value === undefined) return null;
            if (typeof value === 'number') return value;
            if (typeof value === 'string') return value;
            // If it's an object, try to extract a meaningful value
            if (typeof value === 'object') {
              // PostgreSQL intervals might come as objects with properties
              return null; // Let the formatter handle null
            }
            return null;
          };

          return {
            user_id: userId,
            chats_resolved: safeNumber(chatsResolvedJson?.data, 'chats_resolved'),
            avg_response_time_per_human: safeInterval(avgResponseTimeJson?.data),
            resolution_time_human: safeInterval(resolutionTimeJson?.data),
            user_occupancy: safeNumber(userOccupancyJson?.data, 'user_occupancy'),
          } as UserMetric;
        } catch (e: any) {
          console.error(`Error fetching metrics for user ${userId}:`, e);
          return {
            user_id: userId,
            chats_resolved: null,
            avg_response_time_per_human: null,
            resolution_time_human: null,
            user_occupancy: null,
          } as UserMetric;
        }
      });

      const metrics = await Promise.all(metricsPromises);
      if (targetUserId) {
        // Update only the specific user's metrics
        setUserMetrics((prev) => {
          const updated = [...prev];
          const index = updated.findIndex((m) => m.user_id === targetUserId);
          const newMetric = metrics[0];
          if (index >= 0 && newMetric) {
            updated[index] = newMetric;
          } else if (newMetric) {
            updated.push(newMetric);
          }
          return updated;
        });
      } else {
        setUserMetrics(metrics);
      }
    } catch (e: any) {
      console.error("Failed to fetch user metrics:", e);
      if (!targetUserId) {
        setUserMetrics([]);
      }
      // Don't set error state here to avoid overwriting other errors
    } finally {
      setLoadingUserMetrics(false);
    }
  }, [user, supabase]);

  const lastFetchKeyRef = useRef<string | null>(null);
  const lastUserMetricsKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const start = dateRange?.startDate?.toISOString();
    const end = dateRange?.endDate?.toISOString();
    if (!user || !supabase || !start || !end) return;
    const key = `${user.id}|${start}|${end}`;
    if (lastFetchKeyRef.current === key) return;
    lastFetchKeyRef.current = key;

    fetchCapacity();
    fetchQueuedPerPeriod();
    fetchAvgRejections();
    fetchAvgTimeInQueue();
    fetchAgentConversationStats();
    fetchUserStatusTime();
    fetchTotalAvgTimeInQueue();
    fetchAvgHandlingTime();
    fetchAvgResponseTimePerOrg();
    fetchConversationsResolved();
  }, [user, supabase, dateRange]);

  // Fetch user metrics independently (uses 24-hour range, not dateRange)
  useEffect(() => {
    if (!user || !supabase) return;
    const key = `${user.id}`;
    if (lastUserMetricsKeyRef.current === key) return;
    lastUserMetricsKeyRef.current = key;
    fetchUserMetrics();
  }, [user, supabase]);

  // Refresh functions that don't set global loading
  const refreshCapacity = useCallback(() => fetchCapacity(false), [fetchCapacity]);
  const refreshQueuedPerPeriod = useCallback(() => fetchQueuedPerPeriod(false), [fetchQueuedPerPeriod]);
  const refreshAvgRejections = useCallback(() => fetchAvgRejections(false), [fetchAvgRejections]);
  const refreshAvgTimeInQueue = useCallback(() => fetchAvgTimeInQueue(false), [fetchAvgTimeInQueue]);
  const refreshAgentConversationStats = useCallback(() => fetchAgentConversationStats(false), [fetchAgentConversationStats]);
  const refreshUserMetrics = useCallback((userId?: string) => fetchUserMetrics(userId), [fetchUserMetrics]);
  const refreshUserStatusTime = useCallback(() => fetchUserStatusTime(false), [fetchUserStatusTime]);
  const refreshTotalAvgTimeInQueue = useCallback(() => fetchTotalAvgTimeInQueue(false), [fetchTotalAvgTimeInQueue]);
  const refreshAvgHandlingTime = useCallback(() => fetchAvgHandlingTime(false), [fetchAvgHandlingTime]);
  const refreshAvgResponseTimePerOrg = useCallback(() => fetchAvgResponseTimePerOrg(false), [fetchAvgResponseTimePerOrg]);
  const refreshConversationsResolved = useCallback(() => fetchConversationsResolved(false), [fetchConversationsResolved]);

  return { 
    dateRange, 
    setDateRange, 
    isLoading, 
    error, 
    capacity, 
    queuedPerPeriod,
    avgRejectionsPerHour, 
    avgTimeInQueuePerHour, 
    agentConversationStats, 
    userMetrics,
    userStatusTime,
    avgTimeInQueue,
    avgHandlingTime,
    avgResponseTime,
    conversationsResolved,
    refreshCapacity,
    refreshQueuedPerPeriod,
    refreshAvgRejections,
    refreshAvgTimeInQueue,
    refreshAgentConversationStats,
    refreshUserMetrics,
    refreshUserStatusTime,
    refreshTotalAvgTimeInQueue,
    refreshAvgHandlingTime,
    refreshAvgResponseTimePerOrg,
    refreshConversationsResolved,
    loadingStates: {
      capacity: loadingCapacity,
      queuedPerPeriod: loadingQueuedPerPeriod,
      avgRejections: loadingAvgRejections,
      avgTimeInQueue: loadingAvgTimeInQueue,
      agentConversationStats: loadingAgentConversationStats,
      userMetrics: loadingUserMetrics,
      userStatusTime: loadingUserStatusTime,
      avgTimeInQueueMetric: loadingAvgTimeInQueueMetric,
      avgHandlingTime: loadingAvgHandlingTime,
      avgResponseTime: loadingAvgResponseTime,
      conversationsResolved: loadingConversationsResolved,
    },
  };
}


