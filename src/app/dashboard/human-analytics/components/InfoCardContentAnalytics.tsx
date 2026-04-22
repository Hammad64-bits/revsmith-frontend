"use client";
import { useEffect, useState } from "react";
import { useHumanAnalyticsContext } from "@/contexts/HumanAnalyticsContext";

interface TeamActivityStatsData {
  queuedConversations: number;
  handledByHumans: number;
}

// Helper function to format seconds into a readable time string
function formatTime(seconds: number | null): string {
  if (seconds === null || seconds === 0) return "N/A";
  
  if (seconds < 60) {
    return `${Math.round(seconds)} Seconds`;
  } else if (seconds < 3600) {
    const minutes = Math.round(seconds / 60);
    return `${minutes} ${minutes === 1 ? 'Minute' : 'Minutes'}`;
  } else {
    const hours = Math.round(seconds / 3600);
    return `${hours} ${hours === 1 ? 'Hour' : 'Hours'}`;
  }
}

export default function InfoCardContentAnalytics() {
  const { avgHandlingTime, avgResponseTime, conversationsResolved, loadingStates } = useHumanAnalyticsContext();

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
      {/* Tickets Resolved */}
      <div className="info-card-box">
        <h1 className="info-card-header">Conversations Resolved</h1>
        <div className="text-2xl font-bold text-slate-900">
          {loadingStates.conversationsResolved ? (
            <span className="text-muted-foreground">Loading...</span>
          ) : (
            conversationsResolved ?? 0
          )}
        </div>

      </div>

      {/* Avg Response Time */}
      <div className="info-card-box">
        <div className="info-card-info">
          <h1 className="info-card-header">Avg. Response Time</h1>
          <div className="text-2xl font-bold text-slate-900">
            {loadingStates.avgResponseTime ? (
              <span className="text-muted-foreground">Loading...</span>
            ) : (
              formatTime(avgResponseTime)
            )}
          </div>
        </div>
      </div>

      {/* Avg Resolution Time */}
      <div className="info-card-box">
        <div className="info-card-info">
          <h1 className="info-card-header">Avg. Resolution Time</h1>
          <div className="text-2xl font-bold text-slate-900">
            {loadingStates.avgHandlingTime ? (
              <span className="text-muted-foreground">Loading...</span>
            ) : (
              formatTime(avgHandlingTime)
            )}
          </div>
        </div>
      </div>

      {/* CSAT Score - Placeholder for now */}
      {/* <div className="info-card-box">
        <div className="info-card-info">
          <h1 className="info-card-header">CSAT Score</h1>
          <div className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <span>N/A</span> */}
            {/* Once you have CSAT data, you can add a trend indicator like: */}
            {/* <span className="text-green-600 text-sm">↑</span> */}
          {/* </div>
        </div>
      </div> */}
    </div>
  );
} 