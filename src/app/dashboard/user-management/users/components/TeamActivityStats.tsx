"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Inbox, Users } from "lucide-react";
import { useEffect, useState } from "react";

interface TeamActivityStatsData {
  queuedConversations: number;
  handledByHumans: number;
}

export default function TeamActivityStats() {
  const [stats, setStats] = useState<TeamActivityStatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch('/api/user/protected/team-activity-stats');
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to fetch stats');
        }

        const data = await response.json();
        setStats(data);
      } catch (err: any) {
        console.error('Error fetching team activity stats:', err);
        setError(err.message || 'Failed to load stats');
      } finally {
        setLoading(false);
      }
    };

    fetchStats();

    // Refresh stats every 30 seconds to keep them up-to-date
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
      <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border shadow-none">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-slate-600">
            Currently Queued Conversations
          </CardTitle>
          <Inbox className="h-4 w-4 text-blue-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-slate-900">
            {loading ? (
              <span className="text-muted-foreground">Loading...</span>
            ) : error ? (
              <span className="text-red-600">Error</span>
            ) : (
              stats?.queuedConversations ?? 0
            )}
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Conversations waiting in queue
          </p>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-r from-emerald-50 to-teal-50 border shadow-none">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-slate-600">
            Currently Handled by Humans
          </CardTitle>
          <Users className="h-4 w-4 text-emerald-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-slate-900">
            {loading ? (
              <span className="text-muted-foreground">Loading...</span>
            ) : error ? (
              <span className="text-red-600">Error</span>
            ) : (
              stats?.handledByHumans ?? 0
            )}
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Total conversations being handled by team
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

