"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import { AvgTimeInQueuePoint, useHumanAnalyticsContext } from "@/contexts/HumanAnalyticsContext";
import { autoscaleDuration, formatHms, formatHourTick, convertUtcToLocal } from "@/utils/analytics-time";
import { RefreshCw } from "lucide-react";

interface Props {
  data: AvgTimeInQueuePoint[];
}

function formatSecondsToMmSs(totalSeconds: number): string {
  if (!isFinite(totalSeconds) || totalSeconds <= 0) return "00:00";
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.round(totalSeconds % 60);
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return `${mm}:${ss}`;
}

function formatDurationHumanReadable(totalSeconds: number): string {
  if (!isFinite(totalSeconds) || totalSeconds <= 0) return "0s";
  
  const hours = Math.floor(totalSeconds / 3600);
  const remainingSeconds = totalSeconds % 3600;
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = Math.round(remainingSeconds % 60);
  
  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (seconds > 0) parts.push(`${seconds}s`);
  
  return parts.length > 0 ? parts.join(' ') : "0s";
}

export default function AvgTimeInQueuePerHourChart({ data }: Props) {
  const { refreshAvgTimeInQueue, loadingStates } = useHumanAnalyticsContext();
  
  const formatted = [...data]
    .filter(d => {
      if (!d || !d.bucket_hour) {
        return false;
      }
      
      const bucketHourStr = String(d.bucket_hour).trim();
      if (bucketHourStr === '' || bucketHourStr === 'null' || bucketHourStr === 'undefined') {
        return false;
      }
      
      const date = convertUtcToLocal(d.bucket_hour);
      if (date === null) {
        return false;
      }
      
      return true;
    })
    .sort((a, b) => {
      const dateA = convertUtcToLocal(a.bucket_hour);
      const dateB = convertUtcToLocal(b.bucket_hour);
      if (!dateA || !dateB) return 0;
      return dateA.getTime() - dateB.getTime();
    })
    .map(d => ({
      hour: d.bucket_hour, // Keep UTC timestamp, conversion happens in display functions
      seconds: d.avg_time_in_queue_seconds ?? 0,
    }));


  const spanMs = formatted.length > 0
    ? (() => {
        const first = convertUtcToLocal(formatted[0].hour);
        const last = convertUtcToLocal(formatted[formatted.length - 1].hour);
        if (!first || !last) return 0;
        return last.getTime() - first.getTime();
      })()
    : 0;

  const maxSeconds = Math.max(0, ...formatted.map(d => d.seconds));
  const unit = autoscaleDuration(maxSeconds).unit; // choose display unit by max
  const withValue = formatted.map(d => ({
    ...d,
    value: autoscaleDuration(d.seconds, maxSeconds).value,
  }));

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Avg Time in Queue </CardTitle>
            <CardDescription>Average time spent in queue</CardDescription>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => refreshAvgTimeInQueue()}
            disabled={loadingStates.avgTimeInQueue}
            className="h-8 w-8"
          >
            <RefreshCw className={`h-4 w-4 ${loadingStates.avgTimeInQueue ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[320px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={withValue}>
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
                label={{ value: unit, angle: -90, position: "insideLeft" }} 
                tickFormatter={(value: number) => Number(value).toFixed(2)}
              />
              <Tooltip 
                labelFormatter={(value: string) => {
                  const date = convertUtcToLocal(value);
                  if (!date) return value || 'Invalid date';
                  return date.toLocaleString(undefined, { 
                    month: 'short', 
                    day: 'numeric', 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  });
                }}
                formatter={(value: number, __, props: any) => {
                  const seconds = props?.payload?.seconds ?? 0;
                  const formatted = formatDurationHumanReadable(seconds);
                  return [formatted, "Avg Time"];
                }} 
              />
              <Legend />
              <Bar dataKey="value" name={unit === 'hours' ? 'Avg Hours' : 'Avg Minutes'} fill="#10B981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}



