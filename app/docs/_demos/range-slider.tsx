"use client";

/* Live demos for Range Slider: the hero on the overview, and the scenes on its
   own page, each one a range that means something as the thumbs come together. */

import { useState, type CSSProperties, type ReactNode } from "react";
import { RangeSlider, type RangeSliderValue } from "../../../components/range-slider/range-slider";
import { DemoStage } from "../_shell/demo-stage";

/* on the stage, each slider fills the scene's width, so it lines up with the heading above it */
function Fill({ children }: { children: ReactNode }) {
  return <div className="w-full max-w-md" style={{ "--gk-range-slider-width": "100%" } as CSSProperties}>{children}</div>;
}

function Heading({ title, note, value }: { title: string; note?: string; value: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <span className="font-semibold">{title}{note && <small className="mt-0.5 block text-xs font-normal text-muted">{note}</small>}</span>
      <span className="text-right font-semibold tabular-nums">{value}</span>
    </div>
  );
}

/* a shop's price filter: how many things are left in the range */
const PRICES = [24, 38, 45, 59, 64, 72, 89, 95, 110, 128, 135, 149, 165, 180, 199, 215, 240, 265, 299, 320, 349, 380, 420, 465];
function Price() {
  const [range, setRange] = useState<RangeSliderValue>([60, 300]);
  const count = PRICES.filter((p) => p >= range[0] && p <= range[1]).length;
  const marks = Array.from({ length: 11 }, (_, i) => ({ value: i * 50, major: i % 5 === 0, label: i % 5 === 0 ? `$${i * 50}` : undefined }));
  return (
    <div className="flex flex-col gap-3.5">
      <Heading title="Price" note={`${count} of ${PRICES.length} lamps`} value={`$${range[0]} – $${range[1]}`} />
      <RangeSlider aria-label="Price" min={0} max={500} step={5} value={range} onValueChange={setRange} marks={marks}
        style={{ marginTop: -40 }} thumbLabels={["Lowest price", "Highest price"]}
        formatValue={(v) => `$${v}`} getAriaValueText={(v) => `$${v}`} />
    </div>
  );
}

/* the hero: a price filter where bringing the ends together makes one band */
export function Hero() {
  return <Price />;
}

/* opening hours, never less than an hour apart */
const clock = (h: number) => `${Math.floor(h) % 24}:${h % 1 ? "30" : "00"}`;
function Hours() {
  const [range, setRange] = useState<RangeSliderValue>([9, 17.5]);
  const marks = Array.from({ length: 25 }, (_, h) => ({ value: h, major: h % 6 === 0, label: h % 6 === 0 ? clock(h) : undefined }));
  return (
    <Fill>
      <div className="flex flex-col gap-3.5">
        <Heading title="Opening hours" note="At least an hour" value={`${clock(range[0])} – ${clock(range[1])}`} />
        <RangeSlider aria-label="Opening hours" min={0} max={24} step={0.5} minGap={1} value={range} onValueChange={setRange} marks={marks}
          style={{ marginTop: -40 }} thumbLabels={["Opens", "Closes"]}
          formatValue={clock} getAriaValueText={(v) => clock(v)} />
      </div>
    </Fill>
  );
}

/* thumbs that may meet: an age range can be a single age */
function Ages() {
  const [range, setRange] = useState<RangeSliderValue>([30, 34]);
  const marks = [18, 30, 40, 50, 60, 70, 80].map((a) => ({ value: a, major: true, label: String(a) }));
  return (
    <Fill>
      <div className="flex flex-col gap-3.5">
        <Heading title="Age" note="The thumbs can meet" value={range[0] === range[1] ? `${range[0]}` : `${range[0]} – ${range[1]}`} />
        <RangeSlider aria-label="Age" min={18} max={80} value={range} onValueChange={setRange} marks={marks}
          style={{ marginTop: -40 }} thumbLabels={["Youngest", "Oldest"]} />
      </div>
    </Fill>
  );
}

export function Demos() {
  return (
    <DemoStage scenes={[
      { name: "Price", note: "Bring the ends together and a neck joins them into one band. Pull them apart and it snaps.", demo: <Fill><Price /></Fill> },
      { name: "Hours", note: "minGap keeps the thumbs an hour apart; each one stops short of the other.", demo: <Hours /> },
      { name: "Ages", note: "The thumbs can meet on one value. Drag from there and the direction picks which one moves.", demo: <Ages /> },
      { name: "Disabled", note: "Not focusable, no bubble.", demo: (
        <Fill>
          <RangeSlider aria-label="Locked" defaultValue={[20, 70]} disabled marks={[{ value: 0, label: "0", major: true }, { value: 100, label: "100", major: true }]} />
        </Fill>
      ) },
    ]} />
  );
}
