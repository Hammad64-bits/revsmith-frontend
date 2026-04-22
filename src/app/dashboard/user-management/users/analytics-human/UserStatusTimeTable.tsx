"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusTimeData, useHumanAnalyticsContext } from "@/contexts/HumanAnalyticsContext";
import { useMemo, useState, useEffect } from "react";
import { RefreshCw } from "lucide-react";
import { useUser } from "@/app/context/UserContext";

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
  
  try {
    // Handle formats like "3 days 40:58:32.204965" or "01:05:44.82444"
    const trimmed = duration.trim();
    
    // Check if it has days
    let days = 0;
    let timePart = trimmed;
    
    const daysMatch = trimmed.match(/(\d+)\s*days?\s*/i);
    if (daysMatch) {
      days = parseInt(daysMatch[1], 10) || 0;
      timePart = trimmed.replace(daysMatch[0], '').trim();
    }
    
    // Parse the time part (HH:MM:SS or HH:MM:SS.ssssss)
    const parts = timePart.split(":");
    if (parts.length < 3) return days * 24 * 3600;
    
    const [hh, mm, rest] = parts;
    if (hh == null || mm == null || rest == null) return days * 24 * 3600;
    const ss = parseFloat(rest);
    const hours = parseInt(hh, 10) || 0;
    const mins = parseInt(mm, 10) || 0;
    const secs = isNaN(ss) ? parseInt(rest, 10) || 0 : ss;
    const total = days * 24 * 3600 + hours * 3600 + mins * 60 + secs;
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
  
  return parts.length > 0 ? parts.join(' ') : "0s";
}

function resolveUserName(userId: string, usersMap: Map<string, any>): string {
  if (!userId) return "Unknown";
  const user = usersMap.get(userId);
  if (user) {
    // Try to get name from various fields
    if (user.name && user.name.trim().length > 0) return user.name;
    if (user.full_name && user.full_name.trim().length > 0) return user.full_name;
    if (user.email && user.email.trim().length > 0) return user.email;
  }
  // Fall back to truncated ID
  return `${userId.slice(0, 8)}…`;
}

type SortKey = "user" | "available" | "busy" | "unavailable" | "onBreak" | "total";

interface UserStatusRow {
  user_id: string;
  user_name: string;
  available: string;
  available_seconds: number;
  busy: string;
  busy_seconds: number;
  unavailable: string;
  unavailable_seconds: number;
  onBreak: string;
  onBreak_seconds: number;
  total_seconds: number;
}

export default function UserStatusTimeTable() {
  const { userStatusTime, refreshUserStatusTime, loadingStates } = useHumanAnalyticsContext();
  const { supabase } = useUser();
  const [sortKey, setSortKey] = useState<SortKey>("total");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [usersMap, setUsersMap] = useState<Map<string, any>>(new Map());

  // Fetch users to get names
  useEffect(() => {
    async function fetchUsers() {
      if (!supabase) return;
      try {
        const { data: orgUsers, error } = await supabase.rpc('get_users_by_org_id');
        if (error) {
          console.error("Error fetching users:", error);
          return;
        }
        if (orgUsers) {
          const map = new Map<string, any>();
          orgUsers.forEach((user: any) => {
            if (user.id) {
              map.set(user.id, user);
            }
          });
          setUsersMap(map);
        }
      } catch (e) {
        console.error("Error fetching users:", e);
      }
    }
    fetchUsers();
  }, [supabase]);

  const rows = useMemo(() => {
    const userRows: UserStatusRow[] = [];
    
    // Get user IDs from userStatusTime keys (only users with status data)
    const userIds = new Set<string>();
    Object.keys(userStatusTime).forEach(userId => {
      if (userStatusTime[userId] && userStatusTime[userId].length > 0) {
        userIds.add(userId);
      }
    });
    
    userIds.forEach(userId => {
      const statusData = userStatusTime[userId] || [];
      
      // Extract time for each status
      let available = "N/A";
      let available_seconds = 0;
      let busy = "N/A";
      let busy_seconds = 0;
      let unavailable = "N/A";
      let unavailable_seconds = 0;
      let onBreak = "N/A";
      let onBreak_seconds = 0;
      
      statusData.forEach((item: StatusTimeData) => {
        const seconds = parseDurationToSeconds(item.time_in_status);
        const formatted = formatDuration(item.time_in_status);
        const statusLower = item.status?.toLowerCase() || '';
        
        if (statusLower === 'available') {
          available = formatted;
          available_seconds = seconds;
        } else if (statusLower === 'busy') {
          busy = formatted;
          busy_seconds = seconds;
        } else if (statusLower === 'unavailable') {
          unavailable = formatted;
          unavailable_seconds = seconds;
        } else if (statusLower === 'onbreak' || statusLower === 'on_break') {
          onBreak = formatted;
          onBreak_seconds = seconds;
        }
      });
      
      const total_seconds = available_seconds + busy_seconds + unavailable_seconds + onBreak_seconds;
      
      userRows.push({
        user_id: userId,
        user_name: resolveUserName(userId, usersMap),
        available,
        available_seconds,
        busy,
        busy_seconds,
        unavailable,
        unavailable_seconds,
        onBreak,
        onBreak_seconds,
        total_seconds,
      });
    });
    
    // Sort rows
    userRows.sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      if (sortKey === "user") {
        return a.user_name.localeCompare(b.user_name) * dir;
      }
      if (sortKey === "available") {
        return (a.available_seconds - b.available_seconds) * dir;
      }
      if (sortKey === "busy") {
        return (a.busy_seconds - b.busy_seconds) * dir;
      }
      if (sortKey === "unavailable") {
        return (a.unavailable_seconds - b.unavailable_seconds) * dir;
      }
      if (sortKey === "onBreak") {
        return (a.onBreak_seconds - b.onBreak_seconds) * dir;
      }
      // total
      return (a.total_seconds - b.total_seconds) * dir;
    });
    
    return userRows;
  }, [userStatusTime, usersMap, sortKey, sortDir]);

  function handleSort(key: SortKey) {
    if (key === sortKey) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else {
      setSortKey(key);
      setSortDir("desc");
    }
  }

  const headerClass = "px-3 py-2 text-left text-sm font-medium cursor-pointer select-none hover:bg-muted/50";
  const cellClass = "px-3 py-2 text-sm";

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>User Status Time</CardTitle>
            <CardDescription>Time spent in each status for agent role users</CardDescription>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => refreshUserStatusTime()}
            disabled={loadingStates.userStatusTime}
            className="h-8 w-8"
          >
            <RefreshCw className={`h-4 w-4 ${loadingStates.userStatusTime ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {loadingStates.userStatusTime && rows.length === 0 ? (
          <div className="py-10 text-sm text-muted-foreground text-center">Loading status data…</div>
        ) : rows.length === 0 ? (
          <div className="py-10 text-sm text-muted-foreground text-center">No status data available</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full border rounded-md">
              <thead>
                <tr className="border-b">
                  <th className={headerClass} onClick={() => handleSort("user")}>
                    User {sortKey === "user" && (sortDir === "asc" ? "↑" : "↓")}
                  </th>
                  <th className={headerClass} onClick={() => handleSort("available")}>
                    Available {sortKey === "available" && (sortDir === "asc" ? "↑" : "↓")}
                  </th>
                  <th className={headerClass} onClick={() => handleSort("busy")}>
                    Busy {sortKey === "busy" && (sortDir === "asc" ? "↑" : "↓")}
                  </th>
                  <th className={headerClass} onClick={() => handleSort("unavailable")}>
                    Unavailable {sortKey === "unavailable" && (sortDir === "asc" ? "↑" : "↓")}
                  </th>
                  <th className={headerClass} onClick={() => handleSort("onBreak")}>
                    On Break {sortKey === "onBreak" && (sortDir === "asc" ? "↑" : "↓")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.user_id} className="border-b hover:bg-muted/30">
                    <td className={cellClass}>{r.user_name}</td>
                    <td className={cellClass}>{r.available}</td>
                    <td className={cellClass}>{r.busy}</td>
                    <td className={cellClass}>{r.unavailable}</td>
                    <td className={cellClass}>{r.onBreak}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

