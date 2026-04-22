"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import { QueuedPerPeriodPoint, useHumanAnalyticsContext } from "@/contexts/HumanAnalyticsContext";
import { formatHourTick, convertUtcToLocal } from "@/utils/analytics-time";
import { RefreshCw } from "lucide-react";

interface Props {
  data: QueuedPerPeriodPoint[];
}

export default function QueuedPerPeriodChart({ data }: Props) {
  const { refreshQueuedPerPeriod, loadingStates } = useHumanAnalyticsContext();
  
  // Filter out invalid data and sort by UTC timestamp
  // Display conversion happens in formatHourTick and tooltip formatters
  const formatted = [...data]
    .filter(d => d.period && typeof d.period === 'string' && d.period.trim() !== '')
    .sort((a, b) => {
      // Sort using UTC timestamps converted to Date objects for comparison
      const dateA = convertUtcToLocal(a.period);
      const dateB = convertUtcToLocal(b.period);
      if (!dateA || !dateB) return 0;
      return dateA.getTime() - dateB.getTime();
    })
    .map(d => ({
      period: d.period, // Keep UTC timestamp, conversion happens in display functions
      conversations: Number(d.conversations ?? 0),
    }));

  // Calculate date range span to show dates in labels for multi-day ranges
  const spanMs = formatted.length > 0
    ? (() => {
        const first = convertUtcToLocal(formatted[0].period);
        const last = convertUtcToLocal(formatted[formatted.length - 1].period);
        if (!first || !last) return 0;
        return last.getTime() - first.getTime();
      })()
    : 0;

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Queued per Period</CardTitle>
            <CardDescription>Number of queued conversations by time period</CardDescription>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => refreshQueuedPerPeriod()}
            disabled={loadingStates.queuedPerPeriod}
            className="h-8 w-8"
          >
            <RefreshCw className={`h-4 w-4 ${loadingStates.queuedPerPeriod ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[320px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={formatted}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="period" 
                tick={{ fontSize: 12 }} 
                minTickGap={24} 
                tickFormatter={(v: string) => formatHourTick(v, spanMs)}
              />
              <YAxis 
                tick={{ fontSize: 12 }} 
                domain={[0, 'dataMax + 1']} 
                allowDecimals={false}
                tickFormatter={(value: number) => Number(value).toFixed(0)}
              />
              <Tooltip 
                labelFormatter={(value: string) => {
                  // Convert UTC timestamp to local time for display
                  const date = convertUtcToLocal(value);
                  if (!date) return value || 'Invalid date';
                  return date.toLocaleString(undefined, { 
                    month: 'short', 
                    day: 'numeric', 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  });
                }}
                formatter={(value: any) => (value == null ? "N/A" : Number(value).toFixed(0))} 
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="conversations" 
                name="Queued Conversations" 
                stroke="#f59e0b" 
                strokeWidth={3}
                dot={{ r: 4 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

