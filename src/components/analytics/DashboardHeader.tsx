import { Button } from "@/components/ui/button";
import { Calendar, Download } from "lucide-react";
import DateRangePicker, { DateRangeValue } from "@/components/ui/date-range-picker";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { format } from "date-fns";
import React from "react";

interface DashboardHeaderProps {
  dateRange: DateRangeValue;
  onDateRangeChange: (range: DateRangeValue) => void;
}

export const DashboardHeader = ({ dateRange, onDateRangeChange }: DashboardHeaderProps) => {
  const [open, setOpen] = React.useState(false);

  const formattedRange = `${format(dateRange.startDate, "MMM dd, yyyy")} - ${format(dateRange.endDate, "MMM dd, yyyy")}`;

  return (
    <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
      <div className="mb-4 md:mb-0">
        <h1 className="text-4xl font-bold text-slate-900 mb-2">
          Support Analytics Dashboard
        </h1>
        <p className="text-slate-600 text-lg">
          Monitor AI agent performance and human support metrics
        </p>
      </div>
      <div className="flex gap-3 items-center">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className="bg-white/80 backdrop-blur-sm border-slate-200 hover:bg-white flex items-center"
            >
              <Calendar className="h-4 w-4 mr-2 text-black" />
              <span>{formattedRange}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-auto p-0 border-slate-200 shadow-lg">
            <DateRangePicker
              value={dateRange}
              onChange={onDateRangeChange}
            />
          </PopoverContent>
        </Popover>
        <Button className="bg-black hover:scale-105 duration-300">
          <Download className="h-4 w-4 mr-2" />
          Export
        </Button>
      </div>
    </div>
  );
};



