"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import { CapacityPoint, useHumanAnalyticsContext } from "@/contexts/HumanAnalyticsContext";
import { formatHourTick, convertUtcToLocal } from "@/utils/analytics-time";
import { RefreshCw } from "lucide-react";

interface Props {
  data: CapacityPoint[];
}

export default function CapacityChart({ data }: Props) {
  const { refreshCapacity, loadingStates } = useHumanAnalyticsContext();
  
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
      totalCapacity: d.total_capacity === null ? null : Number(d.total_capacity),
      availableCapacity: d.total_capacity_available === null ? null : Number(d.total_capacity_available),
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
            <CardTitle>Capacity</CardTitle>
            <CardDescription>Total capacity and available capacity over time</CardDescription>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => refreshCapacity()}
            disabled={loadingStates.capacity}
            className="h-8 w-8"
          >
            <RefreshCw className={`h-4 w-4 ${loadingStates.capacity ? 'animate-spin' : ''}`} />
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
                yAxisId="left" 
                tick={{ fontSize: 12 }} 
                domain={[0, 'dataMax + 5']} 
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

              {/* Total Capacity */}
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="totalCapacity"
                name="Total Capacity"
                stroke="#111827"
                strokeWidth={2}
                dot={false}
                connectNulls
              />

              {/* Available Capacity */}
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="availableCapacity"
                name="Available Capacity"
                stroke="#10b981"
                strokeWidth={2}
                dot={false}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

