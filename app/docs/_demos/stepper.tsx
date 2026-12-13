"use client";

/* Live demos for Stepper: counts of things you can picture, so a unit budding
   onto the strip reads as one more of them. */

import { useId, useState, type ReactNode } from "react";
import { Stepper } from "../../../components/stepper/stepper";
import { DemoStage } from "../_shell/demo-stage";

function Row({ title, note, children }: { title: string; note?: string; children: (labelId: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="flex w-80 items-center justify-between gap-6">
      <span id={id} className="font-semibold">{title}{note && <small className="mt-0.5 block text-xs font-normal text-muted">{note}</small>}</span>
      {children(id)}
    </div>
  );
}

/* the pictures on the units, so each reads as what it counts */
const PERSON = <><circle cx="8" cy="5.5" r="2.5" /><path d="M3.5 13.5c.6-2.6 2.4-4 4.5-4s3.9 1.4 4.5 4" /></>;
const GLASS = <><path d="M4 2.5h8l-1.1 11H5.1z" /><path d="M4.5 7.5h7" /></>;
const CHAIR = <path d="M5 2.5v11M5 8.5h6.5v5" />;

/* a table booking: a seat round the table per guest, the empty ones faint */
function Guests() {
  const [guests, setGuests] = useState(2);
  return (
    <div className="flex flex-col items-start gap-3">
      <span className="text-sm text-muted">Table for</span>
      <Stepper aria-label="Guests" min={1} max={8} value={guests} onValueChange={setGuests}
        unitLayout="ring" unitIcon={PERSON} showSlots getAriaValueText={(n) => `${n} ${n === 1 ? "guest" : "guests"}`} />
    </div>
  );
}

/* the hero: a table that takes a guest at a time */
export function Hero() {
  return <Guests />;
}

/* tickets, with the total following */
function Tickets() {
  const [n, setN] = useState(1);
  return (
    <div className="flex w-80 flex-col gap-3">
      <Row title="Tickets" note="$18 each · up to 6">
        {(id) => <Stepper aria-labelledby={id} min={0} max={6} value={n} onValueChange={setN} units={false} />}
      </Row>
      <div className="flex justify-between border-t border-line pt-3 text-sm text-muted tabular-nums">
        <span>Total</span><b className="font-semibold text-fg">${n * 18}</b>
      </div>
    </div>
  );
}

/* a step of two: chairs sold in pairs, so they come out a pair at a time, one after the other */
function Pairs() {
  const id = useId();
  return (
    <div className="flex flex-col items-start gap-3">
      <span id={id} className="font-semibold">Chairs<small className="mt-0.5 block text-xs font-normal text-muted">Sold in pairs</small></span>
      <Stepper aria-labelledby={id} min={0} max={8} step={2} defaultValue={4} name="chairs" unitLayout="pairs" unitIcon={CHAIR} showSlots />
    </div>
  );
}

/* the strip alone, filling up: a goal you're counting towards */
function Glasses() {
  const [n, setN] = useState(3);
  return (
    <div className="flex flex-col items-center gap-3">
      <Stepper aria-label="Glasses of water today" min={0} max={8} value={n} onValueChange={setN} unitIcon={GLASS} showSlots
        getAriaValueText={(v) => `${v} of 8 glasses`} />
      <span className="text-sm text-muted tabular-nums">{n === 8 ? "Goal reached" : `${8 - n} to go`}</span>
    </div>
  );
}

export function Demos() {
  return (
    <DemoStage scenes={[
      { name: "Guests", note: "Each guest takes a seat: it buds off the last one and slides round the table. Take one away and it melts back. Try past 8.", demo: <Guests /> },
      { name: "Water", note: "A daily goal of 8 glasses: hold + and they come out one after another.", demo: <Glasses /> },
      { name: "Pairs", note: "Chairs sold in pairs: a step of 2 brings a pair out, one after the other.", demo: <Pairs /> },
      { name: "Plain", note: "With units off it's a plain stepper, for counts that don't need picturing.", demo: <Tickets /> },
    ]} />
  );
}
