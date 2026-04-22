import * as React from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@radix-ui/react-icons";
import { DayPicker } from "react-day-picker";

import { buttonVariants } from "../../components/ui/button";
import { cn } from "@/lib/utils";

export type CalendarProps = React.ComponentProps<typeof DayPicker> & {date?: number};

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn("p-3", className)}
      classNames={{
        months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
        month: "space-y-4",
        caption: "flex justify-center pt-1 relative items-center",
        caption_label: "text-base font-semibold text-slate-800",
        nav: "space-x-1 flex items-center",
        nav_button: cn(
          buttonVariants({ variant: "outline" }),
          "h-8 w-8 bg-slate-100 border border-slate-300 text-slate-700 hover:bg-slate-200 hover:border-slate-400 transition-all rounded-full shadow-sm",
        ),
        nav_button_previous: "absolute left-1",
        nav_button_next: "absolute right-1",
        table: "w-full border-collapse space-y-1",
        head_row: "flex",
        head_cell:
          "text-slate-500 rounded-md w-8 font-semibold text-xs tracking-wide",
        row: "flex w-full mt-2",
        cell: "text-center text-sm p-0 relative [&:has([aria-selected])]:bg-blue-50 first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
        day: cn(
          buttonVariants({ variant: "ghost" }),
          "h-8 w-8 p-0 font-normal rounded-full transition-all hover:bg-blue-100 hover:text-blue-700 aria-selected:opacity-100",
        ),
        day_selected:
          "bg-blue-600 text-white hover:bg-blue-700 hover:text-white focus:bg-blue-700 focus:text-white font-bold border-2 border-blue-700 shadow-md",
        day_today: "border border-blue-400 text-blue-700 font-semibold",
        day_outside: "text-slate-300 opacity-50",
        day_disabled: "text-slate-300 opacity-50 cursor-not-allowed",
        day_range_middle:
          "bg-blue-100 text-blue-700 border border-blue-200",
        day_range_start:
          "bg-blue-500 text-white rounded-l-full border-2 border-blue-700",
        day_range_end:
          "bg-blue-500 text-white rounded-r-full border-2 border-blue-700",
        day_hidden: "invisible",
        ...classNames,
      }}
      // components={{
      //   IconLeft: ({ ...props }) => <ChevronLeftIcon className="h-4 w-4" />,
      //   IconRight: ({ ...props }) => <ChevronRightIcon className="h-4 w-4" />,
      // }}
      {...props}
    />
  );
}
Calendar.displayName = "Calendar";

export { Calendar };
