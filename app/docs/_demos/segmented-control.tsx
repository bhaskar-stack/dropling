"use client";

/* Live demos for Segmented Control: small choices that change what's around
   them, the way a pricing toggle or a calendar's view does. */

import { useState } from "react";
import { SegmentedControl } from "../../../components/segmented-control/segmented-control";
import { DemoStage } from "../_shell/demo-stage";

/* a pricing card: the price follows the billing period */
function Billing() {
  const [period, setPeriod] = useState("monthly");
  const yearly = period === "yearly";
  return (
    <div className="flex flex-col items-center gap-5">
      <SegmentedControl aria-label="Billing period" value={period} onValueChange={setPeriod}
        options={[{ value: "monthly", label: "Monthly" }, { value: "yearly", label: "Yearly" }]} />
      <p className="flex flex-col items-center tabular-nums">
        <span className="text-3xl font-semibold tracking-tight">${yearly ? 120 : 12}<span className="text-base font-normal text-muted"> / {yearly ? "year" : "month"}</span></span>
        <span className="h-5 text-sm text-muted">{yearly ? "Two months free" : "Cancel any time"}</span>
      </p>
    </div>
  );
}

/* the hero: the pricing toggle */
export function Hero() {
  return <Billing />;
}

const VIEWS = ["Day", "Week", "Month", "Year"];
const SHOWING: Record<string, string> = { Day: "Tuesday, 8 December", Week: "7 – 13 December", Month: "December 2026", Year: "2026" };

function CalendarView() {
  const [view, setView] = useState("Week");
  return (
    <div className="flex flex-col items-center gap-4">
      <SegmentedControl aria-label="Calendar view" value={view} onValueChange={setView} options={VIEWS.map((v) => ({ value: v, label: v }))} />
      <p className="text-sm text-muted">Showing <span className="font-medium text-fg">{SHOWING[view]}</span></p>
    </div>
  );
}

function Delivery() {
  return (
    <SegmentedControl aria-label="Delivery" name="delivery" defaultValue="standard"
      options={[
        { value: "standard", label: "Standard" },
        { value: "express", label: "Express" },
        { value: "same-day", label: "Same day", disabled: true },
        { value: "pickup", label: "Pick up" },
      ]} />
  );
}

export function Demos() {
  return (
    <DemoStage scenes={[
      { name: "Billing", note: "Switch to yearly and back before it lands: the capsule turns around mid-way.", demo: <Billing /> },
      { name: "Calendar", note: "Jump from Day to Year: the further it goes, the longer the stretch.", demo: <CalendarView /> },
      { name: "Unavailable", note: "Same day is off: clicks and arrow keys pass over it.", demo: <Delivery /> },
    ]} />
  );
}
