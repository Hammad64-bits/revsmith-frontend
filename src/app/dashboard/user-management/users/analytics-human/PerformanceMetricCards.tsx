"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock, Timer, MessageSquare, CheckCircle } from "lucide-react";
import { useHumanAnalyticsContext } from "@/contexts/HumanAnalyticsContext";

function formatDuration(seconds: number | null): string {
  if (seconds === null || seconds === undefined || isNaN(seconds) || !isFinite(seconds)) {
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

export default function PerformanceMetricCards() {
  const { avgTimeInQueue, avgHandlingTime, avgResponseTime, conversationsResolved, loadingStates } = useHumanAnalyticsContext();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
      <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border shadow-none">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-slate-600">Avg Time in Queue</CardTitle>
          <Clock className="h-4 w-4 text-blue-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-slate-900">
          {loadingStates.avgResponseTime ? (
              <span className="text-muted-foreground">Loading...</span>
            ) : (
              formatDuration(avgResponseTime)
            )}
          </div>
          <p className="text-xs text-slate-600 mt-1">Average wait time before pickup</p>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-r from-emerald-50 to-teal-50 border shadow-none">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-slate-600">Avg Resolution Time</CardTitle>
          <Timer className="h-4 w-4 text-emerald-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-slate-900">
            {loadingStates.avgHandlingTime ? (
              <span className="text-muted-foreground">Loading...</span>
            ) : (
              formatDuration(avgHandlingTime)
            )}
          </div>
          <p className="text-xs text-slate-600 mt-1">Average time to resolve conversations</p>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-r from-purple-50 to-pink-50 border shadow-none">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-slate-600">Avg Response Time</CardTitle>
          <MessageSquare className="h-4 w-4 text-purple-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-slate-900">
            {loadingStates.avgResponseTime ? (
              <span className="text-muted-foreground">Loading...</span>
            ) : (
              formatDuration(avgResponseTime)
            )}
          </div>
          <p className="text-xs text-slate-600 mt-1">Average response time per conversation</p>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-r from-amber-50 to-orange-50 border shadow-none">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-slate-600">Conversations Resolved</CardTitle>
          <CheckCircle className="h-4 w-4 text-amber-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-slate-900">
          {loadingStates.conversationsResolved ? (
              <span className="text-muted-foreground">Loading...</span>
            ) : (
              conversationsResolved !== null ? conversationsResolved : "N/A"
            )}
          </div>
          <p className="text-xs text-slate-600 mt-1">Total human conversations closed</p>
        </CardContent>
      </Card>
    </div>
  );
}

