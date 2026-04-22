import React from "react";
import { DateRange, RangeKeyDict } from "react-date-range";
import { addDays } from "date-fns";
import "react-date-range/dist/styles.css";
import "react-date-range/dist/theme/default.css";

export interface DateRangeValue {
  startDate: Date;
  endDate: Date;
  key: string;
}

interface DateRangePickerProps {
  value: DateRangeValue;
  onChange: (range: DateRangeValue) => void;
}

const DateRangePicker: React.FC<DateRangePickerProps> = ({ value, onChange }) => {
  const rangeValue = {
    startDate: value.startDate,
    endDate: value.endDate,
    key: 'selection',
  };

  return (
    <div className="rounded-lg border bg-white shadow-md p-2">
      <DateRange
        ranges={[rangeValue]}
        onChange={(item: RangeKeyDict) => {
          const range = item.selection;
          
          // Create new Date objects with adjusted times
          const rawStartDate = range.startDate || range.endDate || new Date();
          const rawEndDate = range.endDate || range.startDate || new Date();
          
          // Set startDate to start of day (00:00:00.000)
          const startDate = new Date(rawStartDate);
          startDate.setHours(0, 0, 0, 0);
          
          // Set endDate to end of day (23:59:59.999)
          const endDate = new Date(rawEndDate);
          endDate.setHours(23, 59, 59, 999);
          
          onChange({
            startDate,
            endDate,
            key: 'selection',
          });
        }}
        moveRangeOnFirstSelection={false}
        months={1}
        direction="horizontal"
        rangeColors={["#000000"]} // Tailwind blue-600
        showMonthAndYearPickers={true}
        showDateDisplay={false}
        editableDateInputs={true}
      />
    </div>
  );
};

export default DateRangePicker; 