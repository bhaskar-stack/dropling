"use client";

/* Live demos for Dial, each a different way a dial gets used: an oven's two
   knobs (one picks a mode, one an amount), a kitchen timer that runs itself
   back down, a thermostat with many fine stops, and a mixer of small dials
   that go both ways from the middle. */

import { useEffect, useId, useState, type CSSProperties } from "react";
import { Dial, type DialStop } from "../../../components/dial/dial";
import { DemoStage } from "../_shell/demo-stage";
import "./dial.css";

/* ---- the oven: a stainless panel, a display, and two steel knobs that turn with the marker ---- */

const ICON = { width: 16, height: 16, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const MODES: DialStop[] = [
  { value: "off", label: "Off", icon: <svg {...ICON}><circle cx="8" cy="8" r="3.2" /></svg> },
  { value: "light", label: "Light", icon: <svg {...ICON}><circle cx="8" cy="7" r="3" /><path d="M6.6 12h2.8M7 14h2" /></svg> },
  { value: "fan", label: "Fan bake", icon: <svg {...ICON}><rect x="1.5" y="1.5" width="13" height="13" rx="2" /><circle cx="8" cy="8" r=".8" /><path d="M8 7.2c0-2.4 2.6-2.6 2.6-.6M8.8 8c2.4 0 2.6 2.6.6 2.6M8 8.8c0 2.4-2.6 2.6-2.6.6M7.2 8c-2.4 0-2.6-2.6-.6-2.6" /></svg> },
  { value: "conventional", label: "Top and bottom", icon: <svg {...ICON}><rect x="1.5" y="1.5" width="13" height="13" rx="2" /><path d="M4 4.5h8M4 11.5h8" /></svg> },
  { value: "grill", label: "Grill", icon: <svg {...ICON}><rect x="1.5" y="1.5" width="13" height="13" rx="2" /><path d="M4 5l1.3-1.2L6.7 5 8 3.8 9.3 5l1.4-1.2L12 5" /></svg> },
  { value: "defrost", label: "Defrost", icon: <svg {...ICON}><path d="M8 2v12M2.8 5l10.4 6M2.8 11l10.4-6M6.5 2.8 8 4.2l1.5-1.4M6.5 13.2 8 11.8l1.5 1.4" /></svg> },
];
const TEMPS: DialStop[] = Array.from({ length: 9 }, (_, i) => { const c = 50 + i * 25; return { value: String(c), label: `${c}°` }; });

function Oven() {
  const [mode, setMode] = useState("fan");
  const [temp, setTemp] = useState("175");
  const on = mode !== "off" && mode !== "light";
  const name = MODES.find((m) => m.value === mode)!.label;
  return (
    <div className="oven">
      <div className="oven-display" aria-live="polite">
        <span className="oven-heat" data-on={on ? "" : undefined} aria-hidden="true" />
        <span className="oven-mode">{mode === "off" ? "Off" : name}</span>
        <span className="oven-temp">{on ? `${temp}°C` : "– – –"}</span>
      </div>
      <div className="oven-knobs">
        {[
          { id: "mode", label: "Mode", dial: <Dial aria-label="Oven mode" stops={MODES} value={mode} onValueChange={setMode} fill={false}>{knob}</Dial> },
          { id: "temp", label: "Temp", dial: <Dial aria-label="Oven temperature" stops={TEMPS} value={temp} onValueChange={setTemp}
            getValueText={(s) => `${s.value} degrees`} showLabels={(_, i) => i % 2 === 0}>{knob}</Dial> },
        ].map((k) => (
          <div key={k.id} className="oven-knob-cell">{k.dial}<span className="oven-caption">{k.label}</span></div>
        ))}
      </div>
    </div>
  );
}
/* the knob on the face: its grip turns with the marker, the light on the steel stays put */
const knob = () => <span className="oven-grip gk-dial-knob" aria-hidden="true"><span /></span>;

/* the hero: the oven */
export function Hero() {
  return <Oven />;
}

/* ---- a kitchen timer: set it, start it, and it lets go of each stop on its own as the time runs down ---- */

const MINUTES = [0, 5, 10, 15, 20, 30, 45, 60];
const MINUTE_MS = 1000;   // the demo runs a minute a second
function Timer() {
  const heading = useId();
  const [minutes, setMinutes] = useState(15);
  const [run, setRun] = useState<{ from: number; t0: number } | null>(null);
  const [left, setLeft] = useState(15);
  useEffect(() => {
    if (!run) return;
    const id = setInterval(() => {
      const l = Math.max(0, run.from - (Date.now() - run.t0) / MINUTE_MS);
      setLeft(l);
      if (l <= 0) { setRun(null); setMinutes(0); }
    }, 50);
    return () => clearInterval(id);
  }, [run]);
  /* while it runs, the dial shows the stop the time left is still within */
  const shown = run ? (MINUTES.find((m) => m >= left - 1e-6) ?? 0) : minutes;
  const set = (v: string) => { const m = Number(v); setMinutes(m); setLeft(m); if (run) setRun(m ? { from: m, t0: Date.now() } : null); };
  return (
    <div className="flex flex-col items-center gap-3">
      <span id={heading} className="text-sm font-semibold">Timer</span>
      <Dial aria-labelledby={heading} value={String(shown)} onValueChange={set}
        stops={MINUTES.map((m) => ({ value: String(m), label: String(m) }))} getValueText={(s) => `${s.label} minutes`}>
        {run ? <>{Math.ceil(left)}<span className="block text-xs font-normal text-muted">min left</span></>
          : minutes ? <>{minutes}<span className="block text-xs font-normal text-muted">min</span></> : <span className="text-muted">Off</span>}
      </Dial>
      <button type="button" disabled={!minutes} onClick={() => setRun(run ? null : { from: minutes, t0: Date.now() })}
        className="h-8 rounded-full bg-fg px-4 text-sm font-medium text-bg disabled:opacity-40">{run ? "Stop" : "Start"}</button>
    </div>
  );
}

/* ---- a thermostat: thirteen fine stops, labelled only at the ends and the middle, its ink cool to warm ---- */

const ROOM = 21;
function Thermostat() {
  const heading = useId();
  const [set, setSet] = useState("21");
  /* blue below the room's temperature, neutral at it, orange above: a share of the way to either end */
  const d = Number(set) - ROOM;
  const ink = d < 0 ? `color-mix(in oklab, #8b9099, #3b82f6 ${Math.round((-d / 5) * 100)}%)`
    : `color-mix(in oklab, #8b9099, #f97316 ${Math.round((d / 7) * 100)}%)`;
  const state = Number(set) > ROOM ? "Heating" : Number(set) < ROOM ? "Cooling" : "Holding";
  return (
    <div className="flex flex-col items-center gap-3">
      <span id={heading} className="text-sm font-semibold">Living room</span>
      <Dial aria-labelledby={heading} value={set} onValueChange={setSet}
        stops={Array.from({ length: 13 }, (_, i) => ({ value: String(16 + i), label: `${16 + i}°` }))}
        showLabels={(_, i) => i === 0 || i === 6 || i === 12} getValueText={(s) => `${s.value} degrees`}
        style={{ "--gk-dial-ink": ink } as CSSProperties}>
        <>{set}°<span className="block text-xs font-normal text-muted">{state}</span></>
      </Dial>
    </div>
  );
}

/* ---- a mixer: three small dials that go both ways from the middle, no labels round them ---- */

const DB: DialStop[] = [-6, -4, -2, 0, 2, 4, 6].map((d) => ({ value: String(d), label: d > 0 ? `+${d}` : d < 0 ? `−${-d}` : "0" }));
function Mixer() {
  return (
    <div className="mixer">
      {["Bass", "Mid", "Treble"].map((band, i) => (
        <div key={band} className="flex flex-col items-center gap-1">
          <Dial aria-label={band} stops={DB} defaultValue={["2", "0", "-2"][i]} fillFrom="0" showLabels={false}
            getValueText={(s) => `${s.label} decibels`} />
          <span className="text-xs font-medium uppercase tracking-wider text-muted">{band}</span>
        </div>
      ))}
    </div>
  );
}

export function Demos() {
  return (
    <DemoStage tall scenes={[
      { name: "Oven", note: "Two steel knobs that turn with the marker: one picks a mode (no fill: further round isn't more), one a temperature. Drag a knob round, or tap an icon.", demo: <Oven /> },
      { name: "Timer", note: "Set it and press Start (the demo runs a minute a second): the dial lets go of each stop by itself as the time runs down.", demo: <Timer /> },
      { name: "Thermostat", note: "Thirteen fine stops, labelled at the ends and the middle; the ink runs cool to warm.", demo: <Thermostat /> },
      { name: "Mixer", note: "Small dials that fill both ways from the middle (fillFrom), with no labels round them.", demo: <Mixer /> },
      { name: "Disabled", note: "Shows the setting; can't be turned or focused.", demo: <Dial aria-label="Fan speed" stops={["Off", "1", "2", "3"].map((l) => ({ value: l, label: l }))} defaultValue="2" disabled /> },
    ]} />
  );
}
