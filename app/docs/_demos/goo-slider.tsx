"use client";

/* Live demos for Goo Slider: the hero on the overview, and the scenes on its
   own page, each one a place the value has somewhere to go. */

import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { GooSlider } from "../../../components/goo-slider/goo-slider";
import { DemoStage } from "../_shell/demo-stage";

const money = (n: number) => "$" + n.toFixed(2);

/* a checkout tip: stops at the usual amounts, and the tip lands in the total */
function TipSlider() {
  const ORDER = 28, STOPS = [10, 15, 20, 25];
  const [tip, setTip] = useState(15);
  const total = useRef<HTMLElement>(null);
  const marks = [];
  for (let p = 0; p <= 30; p++) if (p % 2 === 0 || STOPS.includes(p)) marks.push({ value: p, major: p % 10 === 0 || STOPS.includes(p), label: p % 10 === 0 || p === 15 || p === 25 ? `${p}%` : undefined });
  const bump = () => {
    const el = total.current;
    if (!el) return;
    el.classList.remove("demo-bump"); void el.offsetWidth; el.classList.add("demo-bump");
  };
  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-baseline justify-between gap-4">
        <span className="font-semibold">Tip for Ravi<small className="mt-0.5 block text-xs font-normal text-muted">Order {money(ORDER)}</small></span>
        <span className="text-right text-muted tabular-nums">Total <b ref={total} className="inline-block font-semibold text-fg">{money(ORDER * (1 + tip / 100))}</b>
          <small className="mt-0.5 block text-xs">{tip ? `${tip}% tip` : "No tip"}</small></span>
      </div>
      <GooSlider aria-label="Tip" min={0} max={30} value={tip} onValueChange={setTip} stops={STOPS} marks={marks} detach onDetach={bump}
        style={{ marginTop: -40 }}
        formatValue={(v) => <><span>{money(ORDER * v / 100)}</span><small>{v}%</small></>}
        getAriaValueText={(v) => `${v}%, ${money(ORDER * v / 100)}`} />
    </div>
  );
}

/* on the stage, each slider fills the scene's width, so it lines up with the heading and total above it */
function Fill({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`w-full max-w-md ${className}`} style={{ "--gk-goo-slider-width": "100%" } as CSSProperties}>{children}</div>;
}

/* the hero: a tip whose amount floats up into the total when you let go */
export function Hero() {
  return <TipSlider />;
}

function Volume() {
  const [log, setLog] = useState<string[]>([]);
  return (
    <Fill className="flex flex-col items-center gap-2">
      <GooSlider aria-label="Volume" defaultValue={40} marks={[{ value: 0, label: "0", major: true }, { value: 50, label: "50", major: true }, { value: 100, label: "100", major: true }]}
        formatValue={(v) => `${v}%`} onValueCommit={(v) => setLog((l) => [`committed ${v}`, ...l].slice(0, 3))} name="volume" />
      <p className="h-4 font-mono text-xs text-muted">{log[0] ?? " "}</p>
    </Fill>
  );
}

function Chapters() {
  const CHAPTERS: [number, string][] = [[0, "Intro"], [95, "Setup"], [260, "The build"], [410, "Wrap-up"]];
  const time = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const chapter = (s: number) => [...CHAPTERS].reverse().find(([at]) => s >= at)![1];
  return (
    <Fill>
      <GooSlider aria-label="Video position" min={0} max={540} defaultValue={120} segments={CHAPTERS.slice(1).map(([at]) => at)}
        stops={CHAPTERS.slice(1).map(([at]) => at)}
        formatValue={(v) => <><span>{time(v)}</span><small>{chapter(v)}</small></>}
        getAriaValueText={(v) => `${time(v)}, ${chapter(v)}`} />
    </Fill>
  );
}

export function Demos() {
  return (
    <DemoStage scenes={[
      { name: "Tip", note: "Stops at the common tips. Let go and the amount floats up into the total.", demo: <Fill><TipSlider /></Fill> },
      { name: "Plain", note: "No stops or detach: the reading rises while you hold it and sinks back after.", demo: <Volume /> },
      { name: "Chapters", note: "The track breaks at each chapter, and the starts are stops, so you land on them.", demo: <Chapters /> },
      { name: "Disabled", note: "Not focusable, no bubble.", demo: (
        <Fill>
          <GooSlider aria-label="Locked" defaultValue={30} disabled marks={[{ value: 0, label: "0", major: true }, { value: 100, label: "100", major: true }]} />
        </Fill>
      ) },
    ]} />
  );
}
