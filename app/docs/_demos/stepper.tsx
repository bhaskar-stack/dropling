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

/* a table booking: one unit per guest */
function Guests() {
  const [guests, setGuests] = useState(2);
  return (
    <div className="flex flex-col items-start gap-3">
      <span className="text-sm text-muted">Table for</span>
      <Stepper aria-label="Guests" min={1} max={8} value={guests} onValueChange={setGuests}
        getAriaValueText={(n) => `${n} ${n === 1 ? "guest" : "guests"}`} />
    </div>
  );
}

/* the hero: a table that grows a seat at a time */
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

/* a step of two: the pair comes out one after the other */
function Pairs() {
  return (
    <Row title="Chairs" note="Sold in pairs">
      {(id) => <Stepper aria-labelledby={id} min={0} max={10} step={2} defaultValue={4} name="chairs" />}
    </Row>
  );
}

/* the strip alone, filling up: a goal you're counting towards */
function Glasses() {
  const [n, setN] = useState(3);
  return (
    <div className="flex flex-col items-center gap-3">
      <Stepper aria-label="Glasses of water today" min={0} max={8} value={n} onValueChange={setN}
        getAriaValueText={(v) => `${v} of 8 glasses`} />
      <span className="text-sm text-muted tabular-nums">{n === 8 ? "Goal reached" : `${8 - n} to go`}</span>
    </div>
  );
}

export function Demos() {
  return (
    <DemoStage scenes={[
      { name: "Guests", note: "Each guest buds a unit off the last one; take one away and it melts back. Try past 8.", demo: <Guests /> },
      { name: "Water", note: "A daily goal: hold + and the units come out one after another.", demo: <Glasses /> },
      { name: "Pairs", note: "A step of 2 brings its units out one after the other.", demo: <Pairs /> },
      { name: "Plain", note: "With units off it's a plain stepper, for counts that don't need picturing.", demo: <Tickets /> },
    ]} />
  );
}
