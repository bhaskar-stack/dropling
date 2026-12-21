"use client";

/* Live demos for Dial, each a different way a dial gets used: an oven's two
   knobs (one picks a mode, one an amount), a rest timer you wind round and let
   go of, a thermostat whose room catches up with what's set, and a mixer of
   small dials that go both ways from a firm middle. */

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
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
          { id: "mode", label: "Mode", dial: <Dial aria-label="Oven mode" stops={MODES} value={mode} onValueChange={setMode} fill={false} cap={false}>{knob}</Dial> },
          { id: "temp", label: "Temp", dial: <Dial aria-label="Oven temperature" stops={TEMPS} value={temp} onValueChange={setTemp}
            getValueText={(s) => `${s.value} degrees`} showLabels={(_, i) => i % 2 === 0} cap={false}>{knob}</Dial> },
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

/* the reading under a dial, as on a kitchen timer: a pill */
function Readout({ children }: { children: ReactNode }) {
  return <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-fg/[0.06] px-3 font-mono text-[13px] tabular-nums" aria-hidden="true">{children}</span>;
}

/* the time left on flip cards, as on a departures board: a changing card's top half falls forward, shading
   as it tips, then the new bottom half drops into place with a small slap; where several change at once
   (1:00 → 0:59) they go one after another from the right. At 0 the board gives a little shake. */
const FLAP_MS = 720, FLAP_STAGGER = 70;
function FlapClock({ text, done }: { text: string; done: boolean }) {
  const board = useRef<HTMLDivElement>(null);
  const shown = useRef<string[]>([]);
  const digits = text.replace(":", "").split("");
  useEffect(() => {
    const cards = [...board.current!.querySelectorAll<HTMLElement>(".flap")];
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let k = 0;
    for (let i = cards.length - 1; i >= 0; i--) {
      const from = shown.current[i], to = digits[i];
      if (from === to) continue;
      shown.current[i] = to;
      const card = cards[i], top = card.querySelector(".flap-top b")!, bottom = card.querySelector(".flap-bottom b")!;
      card.querySelectorAll(".flap-fall, .flap-land").forEach((n) => n.remove());   // a flip still going is overtaken
      if (still || from === undefined) { top.textContent = bottom.textContent = to; continue; }
      bottom.textContent = from;
      setTimeout(() => {
        if (shown.current[i] !== to) return;   // turned on again before this one started
        top.textContent = to;                  // the still top already shows what's coming
        const fall = Object.assign(document.createElement("span"), { className: "flap-half flap-top flap-fall", innerHTML: `<b>${from}</b>` });
        const land = Object.assign(document.createElement("span"), { className: "flap-half flap-bottom flap-land", innerHTML: `<b>${to}</b>` });
        card.append(fall, land);
        void fall.offsetWidth;
        fall.classList.add("go"); land.classList.add("go");
        setTimeout(() => { if (shown.current[i] === to) bottom.textContent = to; fall.remove(); land.remove(); }, FLAP_MS);
      }, (k++) * FLAP_STAGGER);
    }
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps -- digits come from text
  return (
    <div ref={board} className="flaps" data-done={done ? "" : undefined} aria-hidden="true">
      {digits.map((_, i) => (
        <span key={i} className="contents">
          {i === digits.length - 2 && <span className="flaps-colon"><i /><i /></span>}
          <span className="flap"><span className="flap-half flap-top"><b /></span><span className="flap-half flap-bottom"><b /></span></span>
        </span>
      ))}
    </div>
  );
}

/* ---- a rest timer: wind it round, let go, and it runs itself back down to 0 ---- */

/* a full ring of seconds from the top, every fifth one firmer, so it winds like a kitchen timer's knob */
const SECONDS: DialStop[] = Array.from({ length: 61 }, (_, i) => ({ value: String(i), label: String(i), firm: i % 5 === 0 }));
const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const START_AFTER_KEYS_MS = 900;   // set by keys: it starts once they stop
function Timer() {
  const heading = useId();
  const [secs, setSecs] = useState(0);
  const [run, setRun] = useState<{ from: number; t0: number } | null>(null);
  const [left, setLeft] = useState<number | undefined>(undefined);
  const [done, setDone] = useState(false);
  const held = useRef(false);
  const keys = useRef(0);
  const go = (from: number) => { clearTimeout(keys.current); if (from > 0) setRun({ from, t0: performance.now() }); };
  useEffect(() => {
    if (!run) return;
    let raf = 0;
    const tick = () => {
      const l = run.from - (performance.now() - run.t0) / 1000;
      if (l <= 0) { setRun(null); setLeft(undefined); setSecs(0); setDone(true); return; }
      setLeft(l);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run]);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(false), 1600);
    return () => clearTimeout(t);
  }, [done]);
  useEffect(() => () => clearTimeout(keys.current), []);
  const set = (v: string) => {
    setRun(null); setLeft(undefined); setDone(false); setSecs(Number(v));
    clearTimeout(keys.current);
    if (!held.current) keys.current = window.setTimeout(() => go(Number(v)), START_AFTER_KEYS_MS);
  };
  const shown = left !== undefined ? Math.ceil(left) : secs;
  return (
    <div className="flex flex-col items-center gap-3"
      onPointerDownCapture={() => { held.current = true; }} onPointerUpCapture={() => { held.current = false; }}>
      <span id={heading} className="text-sm font-semibold">Rest</span>
      <Dial aria-labelledby={heading} stops={SECONDS} sweep={360} start={0} value={String(shown)} position={left}
        onValueChange={set} onCommit={(v) => { held.current = false; go(Number(v)); }}
        showLabels={(_, i) => i % 15 === 0 && i < 60} getValueText={(s) => `${s.value} seconds`} />
      <FlapClock text={clock(shown)} done={done} />
    </div>
  );
}

/* ---- a thermostat: the room's temperature is a hollow bead of its own, and warmth runs from it to what's set ---- */

function Thermostat() {
  const heading = useId();
  const [set, setSet] = useState("23");
  const [room, setRoom] = useState(20.4);
  /* the room creeps towards what's set, a tenth of a degree at a time */
  useEffect(() => {
    const id = setInterval(() => setRoom((r) => {
      const d = Number(set) - r;
      return Math.abs(d) < 0.05 ? Number(set) : Math.round((r + Math.sign(d) * Math.min(Math.abs(d), 0.1)) * 10) / 10;
    }), 400);
    return () => clearInterval(id);
  }, [set]);
  /* blue while it cools, orange while it heats, neutral once it holds: by how far it has to go */
  const d = Number(set) - room;
  const ink = d < -0.05 ? `color-mix(in oklab, #8b9099, #3b82f6 ${Math.round(Math.min(1, -d / 4) * 100)}%)`
    : d > 0.05 ? `color-mix(in oklab, #8b9099, #f97316 ${Math.round(Math.min(1, d / 4) * 100)}%)` : "#8b9099";
  const state = d > 0.05 ? "Heating" : d < -0.05 ? "Cooling" : "Holding";
  return (
    <div className="flex flex-col items-center gap-3">
      <span id={heading} className="text-sm font-semibold">Living room</span>
      <Dial aria-labelledby={heading} value={set} onValueChange={setSet} ghost={room - 16}
        stops={Array.from({ length: 13 }, (_, i) => ({ value: String(16 + i), label: `${16 + i}°` }))}
        showLabels={(_, i) => i === 0 || i === 6 || i === 12} getValueText={(s) => `${s.value} degrees, room at ${room.toFixed(1)}`}
        style={{ "--gk-dial-ink": ink } as CSSProperties} />
      <Readout><span className="font-semibold">{set}°</span><span className="text-muted">{state === "Holding" ? "Holding" : `${state} · ${room.toFixed(1)}° now`}</span></Readout>
    </div>
  );
}

/* ---- a mixer: three small dials that go both ways from the middle, no labels round them ---- */

/* 0 is firm: it holds on a little harder, so flat is easy to find by feel */
const DB: DialStop[] = [-6, -4, -2, 0, 2, 4, 6].map((d) => ({ value: String(d), label: d > 0 ? `+${d}` : d < 0 ? `−${-d}` : "0", firm: d === 0 }));
function Mixer() {
  const [db, setDb] = useState(["2", "0", "-2"]);
  return (
    <div className="mixer">
      {["Bass", "Mid", "Treble"].map((band, i) => (
        <div key={band} className="flex flex-col items-center gap-1">
          <Dial aria-label={band} stops={DB} value={db[i]} onValueChange={(v) => setDb((d) => d.map((x, k) => (k === i ? v : x)))}
            fillFrom="0" showLabels={false} getValueText={(s) => `${s.label} decibels`} />
          <span className="text-xs font-medium uppercase tracking-wider text-muted" aria-hidden="true">
            {band} <span className="font-mono text-fg">{DB.find((d) => d.value === db[i])!.label}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

export function Demos() {
  return (
    <DemoStage tall scenes={[
      { name: "Oven", demo: <Oven /> },
      { name: "Timer", demo: <Timer /> },
      { name: "Thermostat", demo: <Thermostat /> },
      { name: "Mixer", demo: <Mixer /> },
      { name: "Disabled", demo: <Dial aria-label="Fan speed" stops={["Off", "1", "2", "3"].map((l) => ({ value: l, label: l }))} defaultValue="2" disabled /> },
    ]} />
  );
}
