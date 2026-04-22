"use client";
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
        const response = await fetch("/api/user/protected/team-activity-stats");

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to fetch stats");
        }

        const data = await response.json();
        setStats(data);
      } catch (err: any) {
        console.error("Error fetching team activity stats:", err);
        setError(err.message || "Failed to load stats");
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
    <div className="analytics-info-cards-row">
      <div className="info-card-box">
        <h1 className="info-card-header">Chats in queue</h1>
        <div className="text-2xl font-bold text-slate-900">
          {loading ? (
            <span className="text-muted-foreground">Loading...</span>
          ) : error ? (
            <span className="text-red-600">Error</span>
          ) : (
            (stats?.queuedConversations ?? 0)
          )}
        </div>
      </div>
      <div className="info-card-box">
        <div className="info-card-info">
          <h1 className="info-card-header">ActiveChats</h1>
          <div className="text-2xl font-bold text-slate-900">
            {loading ? (
              <span className="text-muted-foreground">Loading...</span>
            ) : error ? (
              <span className="text-red-600">Error</span>
            ) : (
              (stats?.handledByHumans ?? 0)
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
