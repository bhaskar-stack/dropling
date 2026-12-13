"use client";

/* Live demos for Segmented Control: small choices that change what's around
   them, the way a pricing toggle or a calendar's view does. */

import { useEffect, useRef, useState } from "react";
import { reduced } from "../../../core/spring.js";
import { SegmentedControl } from "../../../components/segmented-control/segmented-control";
import { DemoStage } from "../_shell/demo-stage";
import { blurSwap, gooSwap } from "./goo-text";

/* a pricing card: the price follows the billing period. The price melts from
   one into the other through goo, the same feel as the capsule pouring across;
   the small grey words are too thin for the goo, so they trade over through a
   soft blur on the same beat. Under reduced motion the words just swap. */
function Billing() {
  const [period, setPeriod] = useState("monthly");
  const yearly = period === "yearly";
  const words = useRef<HTMLParagraphElement>(null), was = useRef<string[]>([]);
  useEffect(() => {
    const els = [...words.current!.querySelectorAll<HTMLElement>("[data-goo-text]")];
    const now = els.map((el) => el.firstElementChild?.textContent ?? "");
    const before = was.current;
    was.current = now;
    if (!before.length || reduced()) return;
    els.forEach((el, i) => {
      if (before[i] !== now[i]) (el.dataset.gooText === "price" ? gooSwap : blurSwap)(el, before[i]);
    });
  }, [period]);
  /* each changing word sits in a one-cell grid, so the old one can lie over the new while they trade */
  const swappable = "inline-grid [&>*]:[grid-area:1/1]";
  return (
    <div className="flex flex-col items-center gap-5">
      <SegmentedControl aria-label="Billing period" value={period} onValueChange={setPeriod}
        options={[{ value: "monthly", label: "Monthly" }, { value: "yearly", label: "Yearly" }]} />
      <p ref={words} className="flex flex-col items-center tabular-nums">
        <span className="text-3xl font-semibold tracking-tight">
          <span className={swappable} data-goo-text="price"><span>${yearly ? 120 : 12}</span></span>
          <span className="text-base font-normal text-muted"> / <span className={swappable} data-goo-text="per"><span>{yearly ? "year" : "month"}</span></span></span>
        </span>
        <span className={`h-5 justify-items-center text-sm text-muted ${swappable}`} data-goo-text="note"><span>{yearly ? "Two months free" : "Cancel any time"}</span></span>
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
