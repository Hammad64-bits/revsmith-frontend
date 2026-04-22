"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import { AvgRejectionsPoint, useHumanAnalyticsContext } from "@/contexts/HumanAnalyticsContext";
import { formatHourTick, convertUtcToLocal } from "@/utils/analytics-time";
import { RefreshCw } from "lucide-react";

interface Props {
  data: AvgRejectionsPoint[];
}

export default function AvgRejectionsPerHourChart({ data }: Props) {
  const { refreshAvgRejections, loadingStates } = useHumanAnalyticsContext();
  
  // Filter out invalid data and sort by UTC timestamp
  // Display conversion happens in formatHourTick and tooltip formatters
  const formatted = [...data]
    .filter(d => d.bucket_hour && typeof d.bucket_hour === 'string' && d.bucket_hour.trim() !== '')
    .sort((a, b) => {
      // Sort using UTC timestamps converted to Date objects for comparison
      const dateA = convertUtcToLocal(a.bucket_hour);
      const dateB = convertUtcToLocal(b.bucket_hour);
      if (!dateA || !dateB) return 0;
      return dateA.getTime() - dateB.getTime();
    })
    .map(d => ({
      hour: d.bucket_hour, // Keep UTC timestamp, conversion happens in display functions
      count: d.rejections_count === null ? null : Number(d.rejections_count),
    }));

  // Calculate date range span to show dates in labels for multi-day ranges
  const spanMs = formatted.length > 0
    ? (() => {
        const first = convertUtcToLocal(formatted[0].hour);
        const last = convertUtcToLocal(formatted[formatted.length - 1].hour);
        if (!first || !last) return 0;
        return last.getTime() - first.getTime();
      })()
    : 0;

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Rejections per Period</CardTitle>
            <CardDescription>Rejection count by time period</CardDescription>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => refreshAvgRejections()}
            disabled={loadingStates.avgRejections}
            className="h-8 w-8"
          >
            <RefreshCw className={`h-4 w-4 ${loadingStates.avgRejections ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[320px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={formatted}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="hour" 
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
                dataKey="count" 
                name="Rejections" 
                stroke="#6366F1" 
                strokeWidth={2}
                dot={{ fill: '#6366F1', strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}


