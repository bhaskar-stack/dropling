"use client";

/*
  Range Calendar: a month on the page, always open, for picking a span of
  days. The first press is the start; the days between fuse into one band
  that follows the pointer or the keys along the weeks, melting out of one
  week's end and budding into the next; the second press is the end.

  It's the Date Picker's range mode without the field (the same grid, band
  and keys), so the two always behave alike.
*/

import { DatePicker, type DatePickerRangeProps } from "../date-picker/date-picker";

export type { DateRange } from "../date-picker/date-picker";
export type RangeCalendarProps = Omit<DatePickerRangeProps, "mode" | "placeholder" | "inline">;

export function RangeCalendar(props: RangeCalendarProps) {
  return <DatePicker {...props} mode="range" inline />;
}
