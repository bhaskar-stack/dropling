"use client";

/* Live demos for the Orbs, a page each. Every page opens on its states to pick from, then the orb where it
   belongs: Swarm reading through a pile of sources; Taffy on a call, running through a real exchange and
   failing once; Spike taking dictation, where you start and stop it; Urchin warming a room,
   when the heating doesn't answer at first; Shell looking for a file, coming apart to search; Huddle
   finding an evening for five friends; Glaze in a kitchen; Knot untangling a bill; Bead small, as the agent's avatar in a chat; Lava in a meeting, pooling toward whoever's talking. */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { File02Icon, Invoice01Icon, Mic01Icon, StopIcon, TemperatureIcon, Timer02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Orb, type OrbMaterial, type OrbState } from "../../../components/orb/orb";
import { Blob } from "../../../components/blob/blob";
import { SegmentedControl } from "../../../components/segmented-control/segmented-control";
import { Select } from "../../../components/select/select";
import { DemoStage } from "../_shell/demo-stage";
import { DemoFrame } from "../_shell/demo-frame";

/* a voice, made up: syllables in phrases, with breaths between */
function voice() {
  return () => {
    const t = performance.now() / 1000;
    if (Math.sin(t * 0.9) < -0.7) return 0;                       // a breath
    const syllable = Math.max(0, Math.sin(t * 9.3)) ** 0.6;
    const phrase = 0.55 + 0.45 * Math.sin(t * 1.7);
    return Math.min(1, syllable * phrase * (0.85 + 0.15 * Math.sin(t * 23)));
  };
}

/* ---- one orb, through its states ---- */

const STATES: OrbState[] = ["listening", "thinking", "searching", "speaking", "done", "error"];
const name = (s: string) => s[0].toUpperCase() + s.slice(1);
const OPTIONS = STATES.map((s) => ({ value: s, label: name(s) }));
function States({ material }: { material: OrbMaterial }) {
  const [state, setState] = useState<OrbState>("listening");
  const [level] = useState(voice);
  const talking = state === "listening" || state === "speaking";
  return (
    <DemoFrame heading="Assistant" status={name(state)} className="w-full max-w-[600px]">
      <div className="grid place-items-center py-6"><Orb material={material} state={state} level={talking ? level : 0} size={180} /></div>
      {/* six states don't fit side by side on a phone, so there it's a Select */}
      <div className="hidden justify-center sm:flex">
        <SegmentedControl aria-label="State" value={state} onValueChange={(v) => setState(v as OrbState)} options={OPTIONS} />
      </div>
      <div className="sm:hidden"><Select aria-label="State" value={state} onValueChange={(v) => setState(v as OrbState)} options={OPTIONS} /></div>
    </DemoFrame>
  );
}

/* ---- a call: a real exchange, on a loop ---- */

type Beat = { state: OrbState; ms: number; who?: "You" | "Assistant"; said?: string };
const CALL: Beat[] = [
  { state: "listening", ms: 2800, who: "You", said: "Find us a table for two tonight, near Alfama." },
  { state: "thinking", ms: 1300 },
  { state: "searching", ms: 2300, who: "Assistant", said: "Looking at places near Alfama…" },
  { state: "speaking", ms: 3200, who: "Assistant", said: "Tasca do Chico has a table at 8. Shall I book it?" },
  { state: "listening", ms: 1700, who: "You", said: "Yes, book it." },
  { state: "thinking", ms: 1100 },
  { state: "error", ms: 2200, who: "Assistant", said: "Their line's busy. Trying again." },
  { state: "thinking", ms: 1300 },
  { state: "done", ms: 2600, who: "Assistant", said: "Booked: Tasca do Chico, 8 PM, for two." },
];
function Call({ size = 160 }: { size?: number }) {
  const [at, setAt] = useState(0);
  const beat = CALL[at];
  const [level] = useState(voice);
  const talking = beat.state === "listening" || beat.state === "speaking";
  useEffect(() => {
    const id = setTimeout(() => setAt((i) => (i + 1) % CALL.length), beat.ms);
    return () => clearTimeout(id);
  }, [at, beat.ms]);
  // the line under it keeps the last thing said while it thinks, so the caption doesn't blink
  const said = CALL.slice(0, at + 1).reverse().find((b) => b.said) ?? CALL[0];
  return (
    <DemoFrame heading="Call with Assistant" status={name(beat.state)} className="w-full max-w-[440px]">
      <div className="flex flex-col items-center gap-5 py-4">
        <Orb material="taffy" state={beat.state} level={talking ? level : 0} toward="down" size={size} />
        <p className="min-h-[44px] max-w-[320px] text-center text-sm leading-snug" aria-live="polite">
          <span className="block text-[11px] font-medium tracking-[.06em] text-muted uppercase">{said.who}</span>
          {said.said}
        </p>
      </div>
    </DemoFrame>
  );
}

/* ---- chat: the agent's avatar in a chat, thinking, then speaking as its reply streams in ---- */

const REPLY = "Three things ship Thursday: the new checkout, offline mode, and the redesigned settings. Release notes are drafted; the post goes out at 10.";
function Chat() {
  const [phase, setPhase] = useState<"thinking" | "speaking" | "done">("thinking");
  const [shown, setShown] = useState(0);
  const words = REPLY.split(" ");
  const typing = useRef(false);
  useEffect(() => { typing.current = phase === "speaking"; }, [phase]);
  // its level is the reply arriving: a word's worth of sound as each lands
  const lastWord = useRef(0);
  const [level] = useState(() => () => (typing.current ? Math.max(0, 1 - (performance.now() - lastWord.current) / 160) : 0));
  useEffect(() => {
    if (phase === "thinking") { const id = setTimeout(() => { setShown(0); setPhase("speaking"); }, 1800); return () => clearTimeout(id); }
    if (phase === "done") { const id = setTimeout(() => { setShown(0); setPhase("thinking"); }, 3400); return () => clearTimeout(id); }
    if (shown >= words.length) { const id = setTimeout(() => setPhase("done"), 250); return () => clearTimeout(id); }
    const id = setTimeout(() => { lastWord.current = performance.now(); setShown((n) => n + 1); }, 70 + (words[shown].length > 6 ? 60 : 20));
    return () => clearTimeout(id);
  }, [phase, shown, words]);
  const bubble = "rounded-2xl px-3 py-2 text-sm leading-snug";
  return (
    <DemoFrame heading="Assistant" status={phase === "thinking" ? "Thinking" : phase === "speaking" ? "Writing" : "Online"} className="w-full max-w-[440px]">
      <div className="flex flex-col gap-3">
        <div className={`${bubble} max-w-[80%] self-end`} style={{ background: "var(--gk-color-accent)", color: "var(--gk-color-accent-contrast)" }}>
          What&apos;s shipping this week?
        </div>
        <div className="flex items-end gap-2">
          <Orb material="bead" state={phase} level={level} size={44} />
          <div className={`${bubble} min-h-[36px] max-w-[80%] bg-bg`}>
            {phase === "thinking" ? <span className="text-muted">Checking the launch board…</span> : words.slice(0, shown).join(" ")}
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}

/* ---- finding a file: it looks in one place, comes up empty, and tries the next ---- */

type Step = { state: OrbState; ms: number; line: string };
const FIND: Step[] = [
  { state: "listening", ms: 2400, line: "“Where's the lease we signed in March?”" },
  { state: "searching", ms: 2600, line: "Looking in Documents" },
  { state: "error", ms: 2200, line: "Not in Documents" },
  { state: "searching", ms: 2800, line: "Looking in Mail" },
  { state: "done", ms: 3600, line: "In Mail, from the letting agent" },
];
function Find() {
  const [at, setAt] = useState(0);
  const [level] = useState(voice);
  const step = FIND[at], found = step.state === "done";
  useEffect(() => {
    const id = setTimeout(() => setAt((i) => (i + 1) % FIND.length), step.ms);
    return () => clearTimeout(id);
  }, [at, step.ms]);
  return (
    <DemoFrame heading="Find a file" status={step.state === "error" ? "Not found" : found ? "Found" : name(step.state)} className="w-full max-w-[440px]">
      <div className="flex flex-col items-center gap-4 py-4">
        <Orb material="shell" state={step.state} level={step.state === "listening" ? level : 0} size={160} />
        <p className="text-center text-sm" aria-live="polite">{step.line}</p>
        <div className={`flex w-full max-w-[300px] items-center gap-3 rounded-xl bg-bg px-3 py-2.5 transition-opacity duration-300 ${found ? "opacity-100" : "opacity-0"}`} aria-hidden={!found}>
          <HugeiconsIcon icon={File02Icon} size={20} aria-hidden="true" />
          <span className="flex min-w-0 flex-col text-sm leading-snug">
            <span className="truncate font-medium">Lease, signed.pdf</span>
            <span className="text-muted">14 March, 2.1 MB</span>
          </span>
        </div>
      </div>
    </DemoFrame>
  );
}

/* ---- the heating: it can't see the thing it's working, so when nothing answers it hangs, and tries again ---- */

type Try = { state: OrbState; ms: number; line: string };
const WARM: Try[] = [
  { state: "listening", ms: 2600, line: "“Can you warm it up in here?”" },
  { state: "searching", ms: 2400, line: "Finding the heating" },
  { state: "error", ms: 3400, line: "The heating isn't answering" },
  { state: "thinking", ms: 2400, line: "Restarting its hub" },
  { state: "speaking", ms: 2600, line: "It's on. 21° in half an hour." },
  { state: "done", ms: 3000, line: "Heating on until 11 PM" },
];
function Warm() {
  const [at, setAt] = useState(0);
  const [level] = useState(voice);
  const step = WARM[at], on = at > 3;
  useEffect(() => {
    const id = setTimeout(() => setAt((i) => (i + 1) % WARM.length), step.ms);
    return () => clearTimeout(id);
  }, [at, step.ms]);
  return (
    <DemoFrame heading="Living room" status={step.state === "error" ? "No answer" : name(step.state)} className="w-full max-w-[440px]">
      <div className="flex flex-col items-center gap-4 py-4">
        <Orb material="urchin" state={step.state} level={step.state === "listening" || step.state === "speaking" ? level : 0} size={168} />
        <p className="min-h-[20px] text-center text-sm" aria-live="polite">{step.line}</p>
        <Tile icon={TemperatureIcon} label="Heating" value={on ? "17°, going up to 21°" : "17°, off"} />
      </div>
    </DemoFrame>
  );
}

/* ---- a meeting: it takes the notes, and turns to whoever's talking ---- */

type Turn = { state: OrbState; ms: number; from?: "Ada" | "Max"; line: string };
const MEETING: Turn[] = [
  { state: "listening", ms: 2400, from: "Ada", line: "Checkout's ready. Can we ship Thursday?" },
  { state: "listening", ms: 2200, from: "Max", line: "Yes, if the refund copy is signed off." },
  { state: "listening", ms: 1900, from: "Ada", line: "I'll get that done tomorrow." },
  { state: "thinking", ms: 1900, line: "Writing the notes" },
  { state: "speaking", ms: 3000, line: "You're shipping Thursday. Ada signs off the refund copy tomorrow." },
  { state: "done", ms: 2400, line: "Notes sent to you both" },
];
function Meeting() {
  const [at, setAt] = useState(0);
  const [level] = useState(voice);
  const turn = MEETING[at];
  useEffect(() => {
    const id = setTimeout(() => setAt((i) => (i + 1) % MEETING.length), turn.ms);
    return () => clearTimeout(id);
  }, [at, turn.ms]);
  const person = (name: "Ada" | "Max") => (
    <span className={`flex flex-col items-center gap-1.5 text-sm ${turn.from === name ? "font-medium" : "text-muted"}`}>
      <Blob seed={name} size={44} />{name}
    </span>
  );
  return (
    <DemoFrame heading="Launch meeting" status={turn.from ? `${turn.from} talking` : name(turn.state)} className="w-full max-w-[440px]">
      <div className="flex flex-col items-center gap-5 py-4">
        <div className="flex w-full items-center justify-around">
          {person("Ada")}
          <Orb material="lava" name="Notetaker" state={turn.state} toward={turn.from === "Max" ? "right" : "left"}
            level={turn.state === "listening" || turn.state === "speaking" ? level : 0} size={140} />
          {person("Max")}
        </div>
        <p className="min-h-[40px] max-w-[300px] text-center text-sm leading-snug" aria-live="polite">{turn.line}</p>
      </div>
    </DemoFrame>
  );
}

/* ---- research: the flock races along lines as it reads, and settles on an answer ---- */

type Look = { state: OrbState; ms: number; line: string };
const SOURCES = 46;
const RESEARCH: Look[] = [
  { state: "thinking", ms: 2000, line: "Working out where to look" },
  { state: "searching", ms: 3400, line: "Reading" },
  { state: "thinking", ms: 2200, line: "Comparing what they say" },
  { state: "speaking", ms: 3400, line: "The first week of April. 31 of 46 sources put the peak between the 1st and the 8th." },
  { state: "done", ms: 2600, line: "Saved to your Kyoto trip" },
];
function Research() {
  const [at, setAt] = useState(0);
  const [read, setRead] = useState(0);
  const [level] = useState(voice);
  const now = RESEARCH[at], reading = now.state === "searching";
  useEffect(() => {
    const id = setTimeout(() => { if (at === RESEARCH.length - 1) setRead(0); setAt((i) => (i + 1) % RESEARCH.length); }, now.ms);
    return () => clearTimeout(id);
  }, [at, now.ms]);
  useEffect(() => {
    if (!reading) return;
    const id = setInterval(() => setRead((n) => Math.min(SOURCES, n + 1)), 66);
    return () => clearInterval(id);
  }, [reading]);
  return (
    <DemoFrame heading="When does the blossom peak in Kyoto?" status={name(now.state)} className="w-full max-w-[440px]">
      <div className="flex flex-col items-center gap-4 py-4">
        <Orb material="swarm" state={now.state} level={now.state === "speaking" ? level : 0} size={168} />
        <p className="min-h-[60px] max-w-[300px] text-center text-sm leading-snug">
          {reading ? <span className="tabular-nums">Reading {read} of {SOURCES} sources</span> : now.line}
        </p>
      </div>
    </DemoFrame>
  );
}

/* ---- dictation: you start it and stop it. Stopped before a word, it didn't catch anything ---- */

const NOTE = "Pick up the lemons, call Ana about Saturday, and book the train for nine.".split(" ");
type Dictating = "ready" | "listening" | "thinking" | "done" | "error";
const DICTATING: Record<Dictating, string> = { ready: "Ready", listening: "Listening", thinking: "Tidying up", done: "Saved", error: "Didn't catch that" };
function Dictate({ auto = false }: { auto?: boolean }) {
  const [phase, setPhase] = useState<Dictating>("ready");
  const [heard, setHeard] = useState(0);
  const on = phase === "listening";
  // its level is the words landing: each one a sound that falls away, longer for a longer word
  const word = useRef({ at: 0, long: 1 });
  const [level] = useState(() => () => Math.max(0, 1 - (performance.now() - word.current.at) / (150 + 45 * word.current.long)));
  const start = () => { setHeard(0); setPhase("listening"); };
  const stop = () => setPhase(heard ? "thinking" : "error");
  useEffect(() => {
    if (on && heard < NOTE.length) {
      const id = setTimeout(() => { word.current = { at: performance.now(), long: NOTE[heard].length }; setHeard((n) => n + 1); }, heard ? 190 + NOTE[heard - 1].length * 32 + (/[,.]/.test(NOTE[heard - 1]) ? 380 : 0) : 900);
      return () => clearTimeout(id);
    }
    const next: Partial<Record<Dictating, [Dictating, number]>> = { listening: ["thinking", 900], thinking: ["done", 1700], error: ["ready", 2600], ...(auto ? { ready: ["listening", 1500], done: ["ready", 2800] } : {}) };
    const to = next[phase];
    if (!to) return;
    const id = setTimeout(() => { if (to[0] === "listening" || to[0] === "ready") setHeard(0); setPhase(to[0]); }, to[1]);
    return () => clearTimeout(id);
  }, [auto, phase, on, heard]);
  return (
    <DemoFrame heading="Note to self" status={DICTATING[phase]} className="w-full max-w-[440px]">
      <div className="flex flex-col items-center gap-4 py-4">
        {/* between notes it rests as it does when one's done */}
        <Orb material="spike" state={phase === "ready" ? "done" : phase} labels={phase === "ready" ? { done: "ready" } : undefined} level={on ? level : 0} size={168} />
        <p className="min-h-[60px] w-full max-w-[320px] text-center text-sm leading-snug">
          {heard ? NOTE.slice(0, heard).join(" ") : <span className="text-muted">{phase === "error" ? "Nothing said yet. Try again?" : on ? "Say something…" : "Your note will appear here."}</span>}
        </p>
        {!auto && (
          <button type="button" onClick={on ? stop : start} disabled={phase === "thinking"}
            className="flex min-h-[40px] items-center gap-2 rounded-xl px-4 text-sm font-medium transition-opacity disabled:opacity-50"
            style={{ background: "var(--gk-color-accent)", color: "var(--gk-color-accent-contrast)" }}>
            <HugeiconsIcon icon={on ? StopIcon : Mic01Icon} size={18} aria-hidden="true" />
            {on ? "Stop" : phase === "done" ? "New note" : "Start"}
          </button>
        )}
      </div>
    </DemoFrame>
  );
}

/* ---- three short stories, each on a loop ---- */

type Line = { state: OrbState; ms: number; line: string; status?: string };
function useStory<T extends Line>(story: T[]) {
  const [at, setAt] = useState(0);
  const [level] = useState(voice);
  const now = story[at];
  useEffect(() => {
    const id = setTimeout(() => setAt((i) => (i + 1) % story.length), now.ms);
    return () => clearTimeout(id);
  }, [at, now.ms, story.length]);
  return { now, level: now.state === "listening" || now.state === "speaking" ? level : 0, status: now.status ?? name(now.state) };
}

/* an evening for five: the segment that falls away is the friend who can't come */
const FRIENDS = ["Ada", "Max", "Ines", "Tom", "Noor"];
const EVENING: (Line & { out?: string })[] = [
  { state: "listening", ms: 2600, line: "“Find an evening for the five of us.”" },
  { state: "thinking", ms: 3000, line: "Comparing five calendars" },
  { state: "error", ms: 3200, line: "Ines can't do Friday", status: "Friday", out: "Ines" },
  { state: "searching", ms: 2800, line: "Trying the weekend" },
  { state: "done", ms: 3200, line: "Saturday at 8. Everyone's free", status: "Saturday" },
];
function Evening() {
  const { now, level, status } = useStory(EVENING);
  return (
    <DemoFrame heading="Dinner" status={status} className="w-full max-w-[440px]">
      <div className="flex flex-col items-center gap-4 py-4">
        <Orb material="huddle" state={now.state} level={level} size={168} />
        <p className="min-h-[20px] text-center text-sm" aria-live="polite">{now.line}</p>
        <div className="flex gap-3">
          {FRIENDS.map((f) => (
            <span key={f} className={`flex flex-col items-center gap-1 text-xs text-muted transition-opacity duration-300 ${now.out === f ? "opacity-40" : ""}`}>
              <Blob seed={f} size={36} />{f}
            </span>
          ))}
        </div>
      </div>
    </DemoFrame>
  );
}

/* in a kitchen, with your hands full */
const KITCHEN: Line[] = [
  { state: "listening", ms: 2600, line: "“My caramel's gone grainy. Help!”" },
  { state: "thinking", ms: 2600, line: "Working out a fix" },
  { state: "speaking", ms: 3600, line: "Add water, then warm it slowly." },
  { state: "done", ms: 4200, line: "I'll tell you when it's ready", status: "Timer on" },
];
function Kitchen() {
  const { now, level, status } = useStory(KITCHEN);
  const on = now.state === "done";
  return (
    <DemoFrame heading="Kitchen" status={status} className="w-full max-w-[440px]">
      <div className="flex flex-col items-center gap-4 py-4">
        <Orb material="glaze" state={now.state} level={level} size={168} />
        <p className="min-h-[20px] text-center text-sm" aria-live="polite">{now.line}</p>
        <Tile icon={Timer02Icon} label="Timer" value={on ? <Countdown from={240} /> : "Off"} />
      </div>
    </DemoFrame>
  );
}
function Countdown({ from }: { from: number }) {
  const [left, setLeft] = useState(from);
  useEffect(() => { const id = setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000); return () => clearInterval(id); }, []);
  return <>{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</>;
}

/* a bill to untangle */
const BILL: Line[] = [
  { state: "listening", ms: 2600, line: "“Why did I pay twice in March?”" },
  { state: "searching", ms: 2800, line: "Reading your last six invoices" },
  { state: "thinking", ms: 3000, line: "Working out what happened" },
  { state: "speaking", ms: 3600, line: "Your old card and new one both paid." },
  { state: "done", ms: 3200, line: "You'll have it back by Monday", status: "Refunded" },
];
function Bill() {
  const { now, level, status } = useStory(BILL);
  return (
    <DemoFrame heading="Billing" status={status} className="w-full max-w-[440px]">
      <div className="flex flex-col items-center gap-4 py-4">
        <Orb material="knot" state={now.state} level={level} size={168} />
        <p className="min-h-[20px] text-center text-sm" aria-live="polite">{now.line}</p>
        <Tile icon={Invoice01Icon} label="March" value={now.state === "done" ? "$24 on its way back" : "$24, paid twice"} />
      </div>
    </DemoFrame>
  );
}
function Tile({ icon, label, value }: { icon: typeof Timer02Icon; label: string; value: ReactNode }) {
  return (
    <div className="flex w-full max-w-[300px] items-center gap-3 rounded-xl bg-bg px-3 py-2.5 text-sm">
      <HugeiconsIcon icon={icon} size={20} aria-hidden="true" />
      <span className="font-medium">{label}</span>
      <span className="ml-auto text-muted tabular-nums">{value}</span>
    </div>
  );
}

/* ---- the pages ---- */

export function SwarmHero() { return <Research />; }
export function TaffyHero() { return <Call size={140} />; }
export function SpikeHero() { return <Dictate auto />; }
export function UrchinHero() { return <Warm />; }
export function ShellHero() { return <Find />; }
export function BeadHero() { return <Chat />; }
export function LavaHero() { return <Meeting />; }
export function HuddleHero() { return <Evening />; }
export function GlazeHero() { return <Kitchen />; }
export function KnotHero() { return <Bill />; }

export function SwarmDemos() {
  return <DemoStage tall scenes={[{ name: "States", demo: <States material="swarm" /> }, { name: "Research", demo: <Research /> }]} />;
}
export function TaffyDemos() {
  return <DemoStage tall scenes={[{ name: "States", demo: <States material="taffy" /> }, { name: "Call", demo: <Call /> }]} />;
}
export function SpikeDemos() {
  return <DemoStage tall scenes={[{ name: "States", demo: <States material="spike" /> }, { name: "Dictation", demo: <Dictate /> }]} />;
}
export function UrchinDemos() {
  return <DemoStage tall scenes={[{ name: "States", demo: <States material="urchin" /> }, { name: "Heating", demo: <Warm /> }]} />;
}
export function ShellDemos() {
  return <DemoStage tall scenes={[{ name: "States", demo: <States material="shell" /> }, { name: "Find", demo: <Find /> }]} />;
}
export function BeadDemos() {
  return <DemoStage tall scenes={[{ name: "States", demo: <States material="bead" /> }, { name: "Chat", demo: <Chat /> }]} />;
}
export function LavaDemos() {
  return <DemoStage tall scenes={[{ name: "States", demo: <States material="lava" /> }, { name: "Meeting", demo: <Meeting /> }]} />;
}
export function HuddleDemos() {
  return <DemoStage tall scenes={[{ name: "States", demo: <States material="huddle" /> }, { name: "Dinner", demo: <Evening /> }]} />;
}
export function GlazeDemos() {
  return <DemoStage tall scenes={[{ name: "States", demo: <States material="glaze" /> }, { name: "Kitchen", demo: <Kitchen /> }]} />;
}
export function KnotDemos() {
  return <DemoStage tall scenes={[{ name: "States", demo: <States material="knot" /> }, { name: "Billing", demo: <Bill /> }]} />;
}
