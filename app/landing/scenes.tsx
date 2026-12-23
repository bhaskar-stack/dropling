"use client";

/* The answers: ordinary bits of ordinary apps. Some make one move of their own as you arrive, so the answer is seen
   before anything's been touched; after that they're yours. */

import { useEffect, useRef, useState } from "react";
import { GroupSelect } from "../../components/group-select/group-select";
import { Mascot, type MascotState } from "../../components/mascot/mascot";
import { Slider } from "../../components/slider/slider";
import { Stepper } from "../../components/stepper/stepper";
import { Tabs } from "../../components/tabs/tabs";
import { reduced } from "../../core/index.js";
import { Inbox } from "../docs/_demos/drop-target";
import { SEAT_ROWS, SEATS } from "../docs/_demos/group-select";
import { PAGES } from "../docs/_demos/tabs";
import { DemoFrame } from "../docs/_shell/demo-frame";

/* once, a moment after it comes to rest on the screen, unless it's already been touched */
function useArrival(show: (el: HTMLElement) => void) {
  const box = useRef<HTMLDivElement>(null), run = useRef(show);
  useEffect(() => {
    const el = box.current!;
    let timer = 0;
    const done = () => { clearTimeout(timer); io.disconnect(); el.removeEventListener("pointerdown", done); el.removeEventListener("keydown", done); };
    const io = new IntersectionObserver(([e]) => { clearTimeout(timer); if (e.isIntersecting) timer = window.setTimeout(() => { done(); run.current(el); }, 900); }, { threshold: .9 });
    io.observe(el); el.addEventListener("pointerdown", done); el.addEventListener("keydown", done);
    return done;
  }, []);
  return box;
}

export function Where() {
  const [page, setPage] = useState("overview");
  const box = useArrival(() => setPage("activity"));
  return <div ref={box} className="land-scene"><DemoFrame heading="Website" status="3 open"><Tabs aria-label="Project" className="w-full" value={page} onValueChange={setPage} items={PAGES} /></DemoFrame></div>;
}

export const Sorting = () => <Inbox mail={3} />;

export function Party() {
  const [size, setSize] = useState(3), [from, setFrom] = useState("D6"), [seats, setSeats] = useState(["D6", "D7", "D8"]);
  const box = useArrival(() => { setFrom("E4"); setSeats(["E4", "E5", "E6"]); });
  return (
    <div ref={box} className="land-seats">
      <GroupSelect aria-label="Seats" rows={SEATS} rowLabels={SEAT_ROWS} size={size} value={from} onValueChange={(at, all) => { setFrom(at); setSeats(all); }} />
      <div className="flex items-center gap-3">
        <Stepper aria-label="Party size" value={size} onValueChange={setSize} min={1} max={5} />
        <span className="text-sm text-muted">{seats.length ? `${seats.length} ${seats.length === 1 ? "seat" : "seats"} · €${seats.length * 11}` : "Doesn’t fit there"}</span>
      </div>
    </div>
  );
}

/* splitting a bill. Arriving, the arrow key is pressed for you a few times: the number rises out of the thumb, and what
   it does to the bill is there to read */
export function Tip() {
  const [tip, setTip] = useState(15);
  const each = (48 * (1 + tip / 100)) / 2;
  const box = useArrival((el) => {
    const slider = el.querySelector('[role="slider"]');
    for (let i = 0; i < 5; i++) window.setTimeout(() => slider?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })), i * 170);
  });
  return (
    <div ref={box} className="land-scene">
      <DemoFrame heading="Dinner for two" status={`€${each.toFixed(2)} each`}>
        <span className="text-sm font-medium">Tip</span>
        <Slider aria-label="Tip" max={30} stops={[10, 15, 20]} value={tip} onValueChange={setTip} formatValue={(v) => `${v}%`} style={{ width: "100%" }} />
      </DemoFrame>
    </div>
  );
}

/* a face, since that's the one thing nobody has to learn to read */
const TURNS: [MascotState, number][] = [["listening", 4200], ["thinking", 2600], ["speaking", 3400]];
export function Listening() {
  const box = useRef<HTMLDivElement>(null), [at, setAt] = useState(0), [state, ms] = TURNS[at];
  useEffect(() => {
    let timer = 0;
    const io = new IntersectionObserver(([e]) => { clearTimeout(timer); if (e.isIntersecting && !reduced()) timer = window.setTimeout(() => setAt((n) => (n + 1) % TURNS.length), ms); }, { threshold: .5 });
    io.observe(box.current!);
    return () => { clearTimeout(timer); io.disconnect(); };
  }, [ms, at]);
  return <div ref={box} className="land-face"><Mascot name="Assistant" state={state} size={300} toward="left" /></div>;
}
