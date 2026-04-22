"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AgentConversationStat, UserMetric, useHumanAnalyticsContext } from "@/contexts/HumanAnalyticsContext";
import { useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";

interface Props {
  data: AgentConversationStat[];
  userMetrics?: UserMetric[];
  userIdToName?: Record<string, string>;
}

function resolveAgentName(userId: string | null, name?: string | null, map?: Record<string, string>): string {
  if (!userId) return "Unassigned";
  // Prefer name from data if available
  if (name && name.trim().length > 0) return name;
  // Fall back to userIdToName map if provided
  const mapName = map?.[userId];
  if (mapName && mapName.trim().length > 0) return mapName;
  // Finally fall back to truncated ID
  return `${userId.slice(0, 8)}…`;
}

function parseDurationToSeconds(duration: string | number | null | undefined): number {
  if (duration === null || duration === undefined) return 0;
  
  // If it's already a number (seconds), validate and return
  if (typeof duration === 'number') {
    return isNaN(duration) || !isFinite(duration) ? 0 : duration;
  }
  
  // If it's not a string, return 0
  if (typeof duration !== 'string') {
    return 0;
  }
  
  // Empty string
  if (duration.trim() === '') return 0;
  
  // Supports HH:MM:SS or HH:MM:SS.ssssss format from PostgreSQL interval
  try {
    const parts = duration.split(":");
    if (parts.length < 3) return 0;
    
    const [hh, mm, rest] = parts;
    if (hh == null || mm == null || rest == null) return 0;
    const ss = parseFloat(rest);
    const hours = parseInt(hh, 10) || 0;
    const mins = parseInt(mm, 10) || 0;
    const secs = isNaN(ss) ? parseInt(rest, 10) || 0 : ss;
    const total = hours * 3600 + mins * 60 + secs;
    return isNaN(total) || !isFinite(total) ? 0 : total;
  } catch (e) {
    return 0;
  }
}

function formatDuration(duration: string | number | null | undefined): string {
  if (duration === null || duration === undefined) return "N/A";
  
  // If it's already a number (seconds), use it directly
  let seconds: number;
  if (typeof duration === 'number') {
    if (isNaN(duration) || !isFinite(duration)) return "N/A";
    seconds = duration;
  } else if (typeof duration === 'string') {
    seconds = parseDurationToSeconds(duration);
    if (seconds === 0 && duration.trim() !== '0' && duration.trim() !== '') {
      return "N/A";
    }
  } else {
    return "N/A";
  }
  
  if (seconds === 0) return "0s";
  if (seconds < 60) {
    return `${Math.round(seconds)}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.round(seconds % 60);
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
}

function formatChatsResolved(count: number | null | undefined): string {
  if (count === null || count === undefined) return "N/A";
  if (typeof count !== 'number') return "N/A";
  if (isNaN(count) || !isFinite(count)) return "N/A";
  return Math.round(count).toString();
}

type SortKey = "agent" | "chats_resolved" | "avg_response_time" | "avg_resolution_time" | "total_offered" | "total_picked" | "total_expired" | "total_closed";

export default function AgentConversationStatsTable({ data, userMetrics, userIdToName }: Props) {
  const { refreshAgentConversationStats, refreshUserMetrics, loadingStates } = useHumanAnalyticsContext();
  const [sortKey, setSortKey] = useState<SortKey>("total_offered");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  // Create a map of user_id to UserMetric for efficient lookup
  const userMetricsMap = useMemo(() => {
    const map = new Map<string, UserMetric>();
    userMetrics?.forEach(metric => {
      if (metric.user_id) {
        map.set(metric.user_id, metric);
      }
    });
    return map;
  }, [userMetrics]);

  const rows = useMemo(() => {
    const enriched = data.map(d => {
      const userMetric = d.user_id ? userMetricsMap.get(d.user_id) : null;
      
      // Parse duration values for sorting
      const avgResponseTimeSeconds = userMetric?.avg_response_time_per_human 
        ? parseDurationToSeconds(userMetric.avg_response_time_per_human) 
        : 0;
      const avgResolutionTimeSeconds = userMetric?.resolution_time_human 
        ? parseDurationToSeconds(userMetric.resolution_time_human) 
        : 0;

      return {
        agent: resolveAgentName(d.user_id, d.name, userIdToName),
        user_id: d.user_id,
        chats_resolved: userMetric?.chats_resolved ?? null,
        avg_response_time: userMetric?.avg_response_time_per_human ?? null,
        avg_response_time_seconds: avgResponseTimeSeconds,
        avg_resolution_time: userMetric?.resolution_time_human ?? null,
        avg_resolution_time_seconds: avgResolutionTimeSeconds,
        total_offered: d.total_offered,
        total_picked: d.total_picked,
        total_expired: d.total_expired,
        total_closed: d.total_closed,
      };
    });
    
    enriched.sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      if (sortKey === "agent") return a.agent.localeCompare(b.agent) * dir;
      if (sortKey === "chats_resolved") {
        const aVal = a.chats_resolved ?? 0;
        const bVal = b.chats_resolved ?? 0;
        return (aVal - bVal) * dir;
      }
      if (sortKey === "avg_response_time") {
        return (a.avg_response_time_seconds - b.avg_response_time_seconds) * dir;
      }
      if (sortKey === "avg_resolution_time") {
        return (a.avg_resolution_time_seconds - b.avg_resolution_time_seconds) * dir;
      }
      return ((a as any)[sortKey] - (b as any)[sortKey]) * dir;
    });
    return enriched;
  }, [data, userMetricsMap, userIdToName, sortKey, sortDir]);

  function handleSort(key: SortKey) {
    if (key === sortKey) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  const headerClass = "px-3 py-2 text-left text-sm font-medium cursor-pointer select-none";
  const cellClass = "px-3 py-2 text-sm";

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Agent Conversation Stats</CardTitle>
            <CardDescription>Sortable per-agent totals</CardDescription>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              refreshAgentConversationStats();
              refreshUserMetrics();
            }}
            disabled={loadingStates.agentConversationStats || loadingStates.userMetrics}
            className="h-8 w-8"
          >
            <RefreshCw className={`h-4 w-4 ${loadingStates.agentConversationStats || loadingStates.userMetrics ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="min-w-full border rounded-md">
            <thead>
              <tr className="border-b">
                <th className={headerClass} onClick={() => handleSort("agent")}>Agent</th>
                <th className={headerClass} onClick={() => handleSort("chats_resolved")}>Chats Resolved</th>
                <th className={headerClass} onClick={() => handleSort("avg_response_time")}>Avg Response Time</th>
                <th className={headerClass} onClick={() => handleSort("avg_resolution_time")}>Avg Resolution Time</th>
                <th className={headerClass} onClick={() => handleSort("total_expired")}>Expired</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, idx) => (
                <tr key={idx} className="border-b hover:bg-muted/30">
                  <td className={cellClass}>{r.agent}</td>
                  <td className={cellClass}>{formatChatsResolved(r.chats_resolved)}</td>
                  <td className={cellClass}>{formatDuration(r.avg_response_time)}</td>
                  <td className={cellClass}>{formatDuration(r.avg_resolution_time)}</td>
                  <td className={cellClass}>{Number(r.total_expired).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}


