"use client";

/* Live demos for Colour Swatches: each pick pours out of its swatch into the
   thing it colours, a T-shirt, a cover, a note, a wall, and floods it from
   where it lands, so the new colour is seen to come from the swatch. */

import { useId, useRef, useState } from "react";
import { ColourSwatches, type ColourSwatch } from "../../../components/colour-swatches/colour-swatches";
import { DemoStage } from "../_shell/demo-stage";
import { useTee3D } from "./tee-3d";

const swatches = (list: [string, string][]): ColourSwatch[] => list.map(([label, color]) => ({ value: label.toLowerCase(), label, color }));

/* a T-shirt, in 3D: the colour pours up into it and splashes over the fabric, which ripples where it's hit (see tee-3d.tsx) */
const TEE = swatches([["Sand", "#d9c3a0"], ["Sage", "#8fa784"], ["Clay", "#c0694c"], ["Cobalt", "#3557c8"], ["Plum", "#7a3e6c"], ["Black", "#26262a"]]);
function Tee() {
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
        <span id={id} className="text-sm text-muted">Colour · <span className="text-fg">{name}</span></span>
        <ColourSwatches aria-labelledby={id} options={TEE} value={pick} onValueChange={setPick} pourInto={shirt} pourAt={[0.5, 0.42]} />
      </div>
    </div>
  );
}

/* the hero: the T-shirt */
export function Hero() {
  return <Tee />;
}

/* a profile's cover: the banner floods, the avatar and name stay on top */
const COVER = swatches([["Coral", "#f97362"], ["Marigold", "#f5b83d"], ["Mint", "#5cc8a0"], ["Sky", "#58a6f0"], ["Iris", "#8b7cf6"], ["Graphite", "#4b5563"]]);
function Cover() {
  const banner = useRef<HTMLDivElement>(null);
  const id = useId();
  return (
    <div className="flex w-80 flex-col gap-4">
      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div ref={banner} className="gk-colour-swatches-target h-24" style={{ ["--gk-colour-swatches-from" as string]: "#58a6f0" }} />
        <div className="flex items-end gap-3 px-4 pb-4">
          <div className="-mt-8 size-16 rounded-full border-4 border-[var(--color-surface,#fff)] bg-[#e7ddd0]" />
          <div className="flex flex-col pb-0.5"><span className="font-semibold">Ana Ruiz</span><span className="text-xs text-muted">Product designer</span></div>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <span id={id} className="text-sm font-medium">Cover colour</span>
        <ColourSwatches aria-labelledby={id} options={COVER} defaultValue="sky" pourInto={banner} pourAt={[0.5, 0.55]} />
      </div>
    </div>
  );
}

/* a sticky note on a board: the note fills from where the drop lands */
const NOTE = swatches([["Lemon", "#fde68a"], ["Peach", "#fecaca"], ["Pistachio", "#d9f99d"], ["Ice", "#bae6fd"], ["Lilac", "#e9d5ff"]]);
function Note() {
  const note = useRef<HTMLDivElement>(null);
  const id = useId();
  return (
    <div className="flex w-72 flex-col items-center gap-5">
      <div ref={note} className="gk-colour-swatches-target h-40 w-52 rotate-[-2deg] rounded-md p-4 text-[15px] leading-snug text-[#111] shadow-sm"
        style={{ ["--gk-colour-swatches-from" as string]: "#fde68a" }}>
        Ship the pour demo.<br />Then the Dial.
      </div>
      <span id={id} className="sr-only">Note colour</span>
      <ColourSwatches aria-labelledby={id} options={NOTE} defaultValue="lemon" pourInto={note} pourAt={[0.5, 0.6]} />
    </div>
  );
}

/* a wall: the room's colour floods in behind the furniture */
const PAINT = swatches([["Chalk", "#ece7df"], ["Fern", "#9cae8f"], ["Terracotta", "#c77b5e"], ["Harbour", "#5b7a92"], ["Ochre", "#d4a24c"], ["Ink", "#2f3542"]]);
function Room() {
  const wall = useRef<HTMLDivElement>(null);
  const id = useId();
  const [pick, setPick] = useState<ColourSwatch>(PAINT[1]);
  return (
    <div className="flex w-80 flex-col gap-3">
      <div ref={wall} className="gk-colour-swatches-target h-36 overflow-hidden rounded-2xl border border-line" style={{ ["--gk-colour-swatches-from" as string]: PAINT[1].color }}>
        <div className="absolute inset-x-0 bottom-0 h-7 bg-[#d6cfc4]" />
        <div className="absolute bottom-7 left-6 h-14 w-10 rounded-t-full bg-white/50" />
        <div className="absolute bottom-7 right-8 h-7 w-24 rounded-t-lg bg-[#8a6f55]" />
        <div className="absolute right-12 top-6 h-12 w-16 rounded-sm border-4 border-[#f5f1ea] bg-[#cfd8dc]" />
      </div>
      <div className="flex items-baseline justify-between">
        <span id={id} className="text-sm font-medium">Wall colour</span>
        <span className="font-mono text-xs text-muted">{pick.label} · {pick.color}</span>
      </div>
      <ColourSwatches aria-labelledby={id} options={PAINT} value={pick.value} onValueChange={(_, s) => setPick(s)} pourInto={wall} pourAt={[0.4, 0.4]} />
    </div>
  );
}

/* without a target: a plain row of swatches; sold-out colours are struck through */
const SCARF: ColourSwatch[] = [
  { value: "cream", label: "Cream", color: "#efe6d2" },
  { value: "rust", label: "Rust (sold out)", color: "#b4542f", disabled: true },
  { value: "forest", label: "Forest", color: "#2f5d46" },
  { value: "plum", label: "Plum (sold out)", color: "#6b3a5b", disabled: true },
  { value: "charcoal", label: "Charcoal", color: "#36393f" },
];
function Plain() {
  const id = useId();
  return (
    <div className="flex w-72 flex-col gap-1.5">
      <span id={id} className="text-sm text-muted">Wool scarf · colour</span>
      <ColourSwatches aria-labelledby={id} options={SCARF} defaultValue="forest" />
      <span className="text-xs text-muted">Rust and Plum are sold out.</span>
    </div>
  );
}

export function Demos() {
  return (
    <DemoStage tall scenes={[
      { name: "Tee", note: "Pick a colour: it pours out of the swatch into the shirt and splashes over it. Drag the shirt to turn it.", demo: <Tee /> },
      { name: "Cover", note: "A profile's cover: the banner floods behind the avatar. The arrow keys pour as they pick.", demo: <Cover /> },
      { name: "Note", note: "A sticky note fills from where the drop lands.", demo: <Note /> },
      { name: "Room", note: "A wall colour floods in behind the furniture.", demo: <Room /> },
      { name: "Plain", note: "Without a target it's a plain row of swatches; sold-out colours are struck through and skipped.", demo: <Plain /> },
    ]} />
  );
}
