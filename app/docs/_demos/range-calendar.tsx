"use client";

/* Live demos for Range Calendar: booking leave, a report's dates with a limit
   on how far back, and a disabled one. */

import { useState } from "react";
import { RangeCalendar, type DateRange } from "../../../components/range-calendar/range-calendar";
import { DemoStage } from "../_shell/demo-stage";

const at = (d: number) => new Date(2026, 11, d);
const nights = (r: DateRange) => Math.round((r.end.getTime() - r.start.getTime()) / 864e5);
const weekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6;

/* leave: weekdays only count, the weekend is still part of the span */
function Leave() {
  const [r, setR] = useState<DateRange>({ start: at(21), end: at(24) });
  let work = 0;
  for (let d = new Date(r.start); d <= r.end; d.setDate(d.getDate() + 1)) if (!weekend(d)) work++;
  return (
    <div className="flex w-80 flex-col gap-3">
      <RangeCalendar aria-label="Leave" value={r} onValueChange={setR} />
      <p className="px-1 text-xs text-muted">{work} working day{work === 1 ? "" : "s"} off · {nights(r) + 1} days away</p>
    </div>
  );
}

/* a report: up to three months back, nothing after today */
function Report() {
  const today = new Date(), back = new Date(today.getFullYear(), today.getMonth() - 3, today.getDate());
  return (
    <div className="w-80">
      <RangeCalendar aria-label="Report dates" min={back} max={today} weekStartsOn={0} locale="en-US"
        defaultValue={{ start: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 9), end: today }} />
    </div>
  );
}

export function Hero() {
  return <Leave />;
}

export function Demos() {
  return (
    <DemoStage tall scenes={[
      { name: "Leave", note: "Press a start, and the band follows you along the weeks, wrapping from one to the next; press the end.", demo: <Leave /> },
      { name: "Report", note: "Limited to the last three months; weeks from Sunday.", demo: <Report /> },
      { name: "Disabled", note: "Shows the span; can't be changed.", demo: <div className="w-80"><RangeCalendar aria-label="Booked" defaultValue={{ start: at(19), end: at(22) }} disabled /></div> },
    ]} />
  );
}
