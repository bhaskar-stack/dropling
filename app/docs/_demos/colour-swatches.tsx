"use client";

/* Live demos for Colour Swatches. Each answers what the colour is about to
   change: the item itself, the events that belong to one calendar, or one
   part of a thing and not the rest. */

import { useId, useRef, useState, type CSSProperties } from "react";
import { ColourSwatches, type ColourSwatch } from "../../../components/colour-swatches/colour-swatches";
import { SegmentedControl } from "../../../components/segmented-control/segmented-control";
import { DemoFrame } from "../_shell/demo-frame";
import { DemoStage } from "../_shell/demo-stage";
import { useHeadphones3D, type Part } from "./headphones-3d";
import { useTee3D } from "./tee-3d";

const swatches = (list: [string, string][]): ColourSwatch[] => list.map(([label, color]) => ({ value: label.toLowerCase(), label, color }));
const starts = (color: string) => ({ "--dl-colour-swatches-from": color }) as CSSProperties;

/* a T-shirt, in 3D: the colour pours up into it and splashes over the fabric, which ripples where it's hit (see tee-3d.tsx) */
export const TEE = swatches([["Sand", "#d9c3a0"], ["Sage", "#8fa784"], ["Clay", "#c0694c"], ["Cobalt", "#3557c8"], ["Plum", "#7a3e6c"], ["Black", "#26262a"]]);
const STOCK = TEE.map((t) => (t.value === "plum" ? { ...t, label: "Plum (sold out)", disabled: true } : t));
function Product() {
  const id = useId();
  const [pick, setPick] = useState("sage");
  const name = TEE.find((t) => t.value === pick)!.label;
  const { target: shirt, art } = useTee3D("#8fa784", `Heavyweight tee in ${name}`);
  return (
    <div className="flex w-72 flex-col gap-4">
      {art}
      <div className="flex items-baseline justify-between">
        <span className="font-semibold">Heavyweight tee</span><span className="tabular-nums">$38</span>
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between text-sm text-muted">
          <span id={id}>Colour · <span className="text-fg">{name}</span></span><span className="text-xs">Plum is sold out</span>
        </div>
        <ColourSwatches aria-labelledby={id} options={STOCK} value={pick} onValueChange={setPick} pourInto={shirt} pourAt={[0.5, 0.42]} />
      </div>
    </div>
  );
}

/* a week of three calendars: recolour one, and only its events change, wherever in the week they are. Press an event to pick its
   calendar. Every colour here is dark enough for the white words on it. */
const INKS = swatches([["Cobalt", "#3557c8"], ["Evergreen", "#1f7a5a"], ["Berry", "#b32d63"], ["Brick", "#b0452b"], ["Iris", "#6d4bd1"], ["Slate", "#475569"]]);
const CALENDARS = { work: "Work", family: "Family", climbing: "Climbing" };
type CalendarKey = keyof typeof CALENDARS;
const FIRST: Record<CalendarKey, string> = { work: "cobalt", family: "brick", climbing: "slate" };
const ink = (value: string) => INKS.find((i) => i.value === value)!;
/* day, row it starts on, rows it takes, what it is */
const WEEK: [day: number, from: number, rows: number, calendar: CalendarKey, name: string][] = [
  [0, 1, 2, "work", "Plan"], [0, 4, 1, "family", "School"], [1, 2, 1, "climbing", "Gym"], [1, 3, 2, "work", "Review"],
  [2, 1, 1, "family", "Dentist"], [2, 3, 1, "work", "1:1"], [3, 1, 2, "work", "Demo"], [3, 4, 1, "climbing", "Gym"], [4, 2, 1, "work", "Retro"], [4, 3, 2, "family", "Dinner"],
];
function Calendar() {
  const id = useId();
  const week = useRef<HTMLDivElement>(null);
  const [calendar, setCalendar] = useState<CalendarKey>("work");
  const [colours, setColours] = useState(FIRST);
  return (
    <DemoFrame heading="This week" status={`${WEEK.filter((e) => e[3] === calendar).length} in ${CALENDARS[calendar]}`} className="w-96 max-w-full">
      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-5 gap-1.5 text-center text-xs text-muted" aria-hidden="true">{["Mon", "Tue", "Wed", "Thu", "Fri"].map((d) => <span key={d}>{d}</span>)}</div>
        <div ref={week} className="grid grid-cols-5 grid-rows-[repeat(4,36px)] gap-1.5">
          {WEEK.map(([day, from, rows, key, name]) => (
            <button key={`${day}-${from}`} type="button" data-calendar={key} aria-pressed={key === calendar} aria-label={`${name}, ${CALENDARS[key]}, ${ink(colours[key]).label}`}
              onClick={() => setCalendar(key)}
              className="dl-colour-swatches-target flex cursor-pointer items-start overflow-hidden rounded-lg px-1 py-1.5 text-left text-[11px] leading-tight whitespace-nowrap sm:px-1.5 sm:text-xs font-medium text-white outline-none focus-visible:underline focus-visible:underline-offset-2"
              style={{ ...starts(ink(FIRST[key]).color), gridColumn: day + 1, gridRow: `${from} / span ${rows}` }}>{name}</button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <SegmentedControl aria-label="Calendar" value={calendar} onValueChange={(v) => setCalendar(v as CalendarKey)} options={Object.entries(CALENDARS).map(([value, label]) => ({ value, label }))} />
        <div className="flex items-center justify-between gap-3">
          <span id={id} className="text-sm font-medium"><span className="sr-only">{CALENDARS[calendar]} </span>{ink(colours[calendar]).label}</span>
          <ColourSwatches aria-labelledby={id} size="sm" options={INKS} value={colours[calendar]} onValueChange={(v) => setColours((c) => ({ ...c, [calendar]: v }))}
            pourInto={() => week.current?.querySelectorAll<HTMLElement>(`[data-calendar="${calendar}"]`) ?? []} />
        </div>
      </div>
    </DemoFrame>
  );
}

/* headphones made to order: the same swatches, poured into whichever part you're on (see headphones-3d.tsx) */
const FINISHES = swatches([["Bone", "#e4dccb"], ["Moss", "#7d8f69"], ["Clay", "#c0694c"], ["Cobalt", "#3557c8"], ["Plum", "#7a3e6c"], ["Graphite", "#35363b"]]);
const finish = (value: string) => FINISHES.find((f) => f.value === value)!;
function Parts() {
  const id = useId();
  const [part, setPart] = useState<Part>("cups");
  const [picks, setPicks] = useState<{ value: Record<Part, string>; color: Record<Part, string> }>({
    value: { cups: "bone", band: "graphite", cushions: "clay" },
    color: { cups: finish("bone").color, band: finish("graphite").color, cushions: finish("clay").color },
  });
  const { art, into } = useHeadphones3D(picks.color, part, setPart);
  return (
    <div className="flex w-72 flex-col gap-4">
      {art}
      <div className="flex items-baseline justify-between">
        <span className="font-semibold">Wireless headphones</span><span className="tabular-nums">$149</span>
      </div>
      <SegmentedControl aria-label="Part" value={part} onValueChange={(v) => setPart(v as Part)}
        options={[{ value: "cups", label: "Cups" }, { value: "band", label: "Band" }, { value: "cushions", label: "Cushions" }]} />
      <div className="flex items-center justify-between gap-3">
        <span id={id} className="text-sm text-fg"><span className="sr-only">{part} colour, </span>{finish(picks.value[part]).label}</span>
        <ColourSwatches aria-labelledby={id} size="sm" options={FINISHES} value={picks.value[part]} pourInto={into}
          onValueChange={(v, s) => setPicks((p) => ({ value: { ...p.value, [part]: v }, color: { ...p.color, [part]: s.color } }))} />
      </div>
    </div>
  );
}

export function Demos() {
  return (
    <DemoStage tall scenes={[
      { name: "Product", demo: <Product /> },
      { name: "Calendar", demo: <Calendar /> },
      { name: "Parts", demo: <Parts /> },
    ]} />
  );
}
