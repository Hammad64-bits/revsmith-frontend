"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import DateRangePicker, { DateRangeValue } from "@/components/ui/date-range-picker";
import { Calendar } from "lucide-react";
import { format } from "date-fns";
import CapacityChart from "./CapacityChart";
import QueuedPerPeriodChart from "./QueuedPerPeriodChart";
import AvgRejectionsPerHourChart from "./AvgRejectionsPerHourChart";
import AvgTimeInQueuePerHourChart from "./AvgTimeInQueuePerHourChart";
import AgentConversationStatsTable from "./AgentConversationStatsTable";
import UserStatusTimeTable from "./UserStatusTimeTable";
import PerformanceMetricCards from "./PerformanceMetricCards";
import { HumanAnalyticsProvider, useHumanAnalyticsContext } from "@/contexts/HumanAnalyticsContext";
import { useHumanAnalytics } from "@/hooks/use-human-analytics";

function Inner() {
  const { dateRange, setDateRange, isLoading, error, capacity, queuedPerPeriod, avgRejectionsPerHour, avgTimeInQueuePerHour, agentConversationStats, userMetrics } = useHumanAnalyticsContext();
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  const formattedRange = `${format(dateRange.startDate, "MMM dd, yyyy")} - ${format(dateRange.endDate, "MMM dd, yyyy")}`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex flex-col pt-2">
          <h3 className="text-lg font-semibold">Human Analytics</h3>
          <p className="text-sm text-muted-foreground">Organization-level human performance metrics</p>
        </div>
        <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className="bg-white border-slate-200 hover:bg-slate-50 flex items-center gap-2"
            >
              <Calendar className="h-4 w-4" />
              <span>{formattedRange}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-auto p-0 border-slate-200 shadow-lg">
            <DateRangePicker value={dateRange as DateRangeValue} onChange={setDateRange} />
          </PopoverContent>
        </Popover>
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="py-10 text-sm text-muted-foreground">Loading analytics…</CardContent>
        </Card>
      ) : error ? (
        <Card>
          <CardHeader>
            <CardTitle>Unable to load analytics</CardTitle>
            <CardDescription className="text-red-600">{error}</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <>
          <PerformanceMetricCards />
          <div className="flex flex-col gap-6">
            <UserStatusTimeTable />
            <AgentConversationStatsTable data={agentConversationStats} userMetrics={userMetrics} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-6">
            <div className="xl:col-span-6 md:col-span-2 col-span-1">
              <CapacityChart data={capacity} />
            </div>
            <div className="xl:col-span-6 md:col-span-2 col-span-1">
              <QueuedPerPeriodChart data={queuedPerPeriod} />
            </div>
            <div className="xl:col-span-6 md:col-span-2 col-span-1">
              <AvgRejectionsPerHourChart data={avgRejectionsPerHour} />
            </div>
            <div className="xl:col-span-6 md:col-span-2 col-span-1">
              <AvgTimeInQueuePerHourChart data={avgTimeInQueuePerHour} />
            </div>
          </div>
         
        </>
      )}
    </div>
  );
}

export default function HumanAnalyticsSection() {
  const state = useHumanAnalytics();

  return (
    <HumanAnalyticsProvider value={state}>
      <Inner />
    </HumanAnalyticsProvider>
  );
}


