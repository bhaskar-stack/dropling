"use client";

/* Live demos for Date Picker, each a different job: a stay picked as a range
   on a cabin listing, a table at a restaurant that's closed on Mondays, a
   date of birth in a profile form, and a disabled one. The calendar opens
   over what's below the field, so each keeps what matters above it. */

import { useEffect, useId, useState } from "react";
import { DatePicker, type DateRange } from "../../../components/date-picker/date-picker";
import { DemoStage } from "../_shell/demo-stage";

const NIGHT_EUR = 140;
const DAY_MS = 864e5;

/* today, read once the page is in the browser: the server doesn't know the visitor's day (and a page drawn ahead of
   time would keep a stale one), so the limits that hang off it arrive a moment after the first paint */
function useToday() {
  const [today, setToday] = useState<Date | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the clock is outside React: read it once, after mount
  useEffect(() => setToday(new Date()), []);
  return today;
}

/* a cabin listing: pick the stay, and the nights and the price follow */
function Stay() {
  const [stay, setStay] = useState<DateRange | null>(null);
  const today = useToday();
  const nights = stay ? Math.round((stay.end.getTime() - stay.start.getTime()) / DAY_MS) : 0;
  return (
    <div className="flex w-80 flex-col gap-3">
      <div className="flex items-center gap-3">
        <div className="size-11 flex-none rounded-xl bg-[linear-gradient(150deg,#9ec5a8,#3f7a62_60%,#24403a)]" aria-hidden="true" />
        <div className="flex min-w-0 flex-col">
          <b className="text-sm font-semibold">Cabin by the lake</b>
          <span className="text-xs text-muted">€{NIGHT_EUR} a night · sleeps 4</span>
        </div>
      </div>
      <DatePicker mode="range" aria-label="Stay" value={stay} onValueChange={setStay} min={today ?? undefined} placeholder="Check in – check out" />
      <span className="text-xs text-muted">
        {nights > 0 ? `${nights} night${nights > 1 ? "s" : ""} · €${nights * NIGHT_EUR}` : stay ? "Pick a later check-out" : "Pick your check-in, then your check-out"}
      </span>
    </div>
  );
}

/* a restaurant: one day, from today to two months ahead, never a Monday */
function Table() {
  const today = useToday();
  const until = today && new Date(today.getFullYear(), today.getMonth() + 2, today.getDate());
  return (
    <div className="flex w-72 flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-baseline justify-between">
        <b className="text-sm font-semibold">Osteria Lume</b>
        <span className="text-xs text-muted">Table for 2</span>
      </div>
      <DatePicker aria-label="Reservation date" min={today ?? undefined} max={until ?? undefined} isDateUnavailable={(d) => d.getDay() === 1} placeholder="Choose a day" />
    </div>
  );
}

/* a profile form: years back, so Shift + Page Up earns its keep; US style, weeks from Sunday */
function Profile() {
  const nameId = useId(), dobId = useId();
  const today = useToday();
  return (
    <form className="flex w-72 flex-col gap-3" onSubmit={(e) => e.preventDefault()}>
      <label className="flex flex-col gap-1.5">
        <span id={nameId} className="text-xs font-medium text-muted">Full name</span>
        <input defaultValue="Ana Ruiz" className="h-10 rounded-xl border border-line bg-surface px-3 text-sm text-fg outline-none" />
      </label>
      <div className="flex flex-col gap-1.5">
        <span id={dobId} className="text-xs font-medium text-muted">Date of birth</span>
        <DatePicker aria-labelledby={dobId} defaultValue={new Date(1994, 2, 12)} max={today ?? undefined} weekStartsOn={0} locale="en-US" name="birthday" />
      </div>
    </form>
  );
}

/* the hero: the stay */
export function Hero() {
  return <Stay />;
}

export function Demos() {
  return (
    <DemoStage tall scenes={[
      { name: "Stay", note: "A range: pick the check-in, and the band follows you to the check-out. Pick it and the calendar is drawn back in.", demo: <Stay /> },
      { name: "Table", note: "One day, from today to two months ahead. Mondays are closed. The ink snaps onto your day and the field gulps it down.", demo: <Table /> },
      { name: "Birthday", note: "Years back: Page Up turns a month, Shift + Page Up a year. The grid slides and your day goes with it.", demo: <Profile /> },
      { name: "Disabled", note: "Shows its dates; can't be opened or focused.", demo: <div className="w-72"><DatePicker mode="range" aria-label="Stay" defaultValue={{ start: new Date(2026, 11, 19), end: new Date(2026, 11, 22) }} disabled /></div> },
    ]} />
  );
}
