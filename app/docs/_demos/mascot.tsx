"use client";

/* Live demos for Mascot: pick a state and how hard it's working; an agent
   chat it follows on its own; a voice it talks along to; a sign-in where it
   turns its back while you type your password; every state at once.
   All but the voice wear the state colours, and the pickers use the same ones. */

import { useEffect, useRef, useState } from "react";
import { Mascot, type MascotState } from "../../../components/mascot/mascot";
import { PasswordField } from "../../../components/password-field/password-field";
import { SegmentedControl } from "../../../components/segmented-control/segmented-control";
import { DemoStage } from "../_shell/demo-stage";
import { EffortPicker } from "../_shell/effort-picker";

const STATES: MascotState[] = ["idle", "listening", "thinking", "speaking", "done", "error", "sleeping"];
const NAMES: Record<MascotState, string> = {
  idle: "Idle", listening: "Listening", thinking: "Thinking", speaking: "Speaking", done: "Done", error: "Error", sleeping: "Sleeping",
};

/* a state's name with a dot in its colour, the same one the Mascot wears */
const Dot = ({ state }: { state: MascotState }) => (
  <span className="inline-flex items-center gap-1.5">
    <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: `var(--gk-mascot-${state})` }} />
    {NAMES[state]}
  </span>
);

/* the hero: the Mascot in the middle, its states along the bottom, and how hard it's working stacked in the
   corner, laid out as Persona's is */
function Playground() {
  const [state, setState] = useState<MascotState>("thinking");
  const [effort, setEffort] = useState("0.5");
  return (
    <div className="flex h-full max-w-full flex-col items-center justify-between">
      <EffortPicker id="mascot-effort" value={effort} onChange={setEffort} />
      <div className="flex flex-1 items-center py-6"><Mascot state={state} intensity={+effort} size={144} toward="right" colors /></div>
      {/* seven states are wide: on a narrow screen the row scrolls rather than breaking the pill */}
      <div className="demo-states max-w-full overflow-x-auto">
        <SegmentedControl aria-label="State" value={state} onValueChange={(v) => setState(v as MascotState)}
          options={STATES.map((s) => ({ value: s, label: <Dot state={s} />, "aria-label": NAMES[s] }))} />
      </div>
    </div>
  );
}

export function Hero() {
  return <Playground />;
}

/* an agent chat: it listens as you type, thinks once you send, talks while the reply streams in, then it's done */
const REPLY = "Moved the standup to 10:30 and told the team. Anything else?";
function Chat() {
  const [draft, setDraft] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [phase, setPhase] = useState<"idle" | "thinking" | "speaking" | "done">("idle");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };

  const send = () => {
    if (!draft.trim() || phase === "thinking" || phase === "speaking") return;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setSent(draft.trim());
    setDraft("");
    setReply("");
    setPhase("thinking");
    later(() => {
      setPhase("speaking");
      for (let i = 1; i <= REPLY.length; i++) later(() => setReply(REPLY.slice(0, i)), i * 38);
      later(() => setPhase("done"), REPLY.length * 38 + 200);
      later(() => setPhase("idle"), REPLY.length * 38 + 2600);
    }, 1800);
  };
  const state: MascotState = phase !== "idle" ? phase : draft ? "listening" : "idle";

  return (
    <div className="flex w-80 flex-col gap-4">
      <div className="flex items-end gap-3">
        <Mascot state={state} size={72} intensity={0.6} announce colors />
        <div className="flex min-h-16 flex-1 flex-col justify-end gap-2 text-sm">
          {sent && <p className="self-end rounded-2xl rounded-br-md bg-fg/5 px-3 py-2">{sent}</p>}
          {reply && <p className="rounded-2xl rounded-bl-md border border-line px-3 py-2">{reply}</p>}
        </div>
      </div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ask the assistant…" aria-label="Message"
          className="min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none focus-visible:border-fg/40" />
        <button type="submit" className="rounded-lg bg-fg px-3 py-2 text-sm font-semibold text-surface">Send</button>
      </form>
    </div>
  );
}

/* a voice: its mouth and pops follow the level a voice would give, here made up of a few waves */
function Voice() {
  const [on, setOn] = useState(true);
  const [level, setLevel] = useState(0);
  useEffect(() => {
    if (!on) return;
    let id = 0;
    const tick = (t: number) => {
      const v = 0.5 + 0.32 * Math.sin(t / 90) + 0.22 * Math.sin(t / 47 + 2) + 0.2 * Math.sin(t / 260);
      setLevel(Math.sin(t / 1100) > -0.6 ? Math.max(0, Math.min(1, v)) : 0.05);   // phrases, then a breath
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [on]);
  return (
    <div className="flex flex-col items-center gap-4">
      <Mascot state={on ? "speaking" : "idle"} level={on ? level : undefined} size={128} intensity={0.7} name="Voice assistant" />
      <button type="button" onClick={() => setOn(!on)} aria-pressed={on}
        className="rounded-lg border border-line px-3 py-1.5 text-sm">{on ? "Stop talking" : "Talk"}</button>
    </div>
  );
}

/* signing in: it watches the email go in, then turns its back until you're done with the password */
function SignIn() {
  const [on, setOn] = useState<"email" | "password" | null>(null);
  const [done, setDone] = useState(false);
  return (
    <form className="flex w-full max-w-[22rem] items-center gap-5" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); setDone(true); }}>
      <Mascot size={96} name="Pip" seed="Pip" colors toward="right" state={done ? "done" : on === "email" ? "listening" : "idle"} facing={on === "password" ? "away" : "front"} />
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="text-muted">Email</span>
          <input type="email" defaultValue="wren@example.com" autoComplete="off" onFocus={() => { setOn("email"); setDone(false); }} onBlur={() => setOn(null)}
            className="w-full min-w-0 rounded-lg border border-line bg-surface px-3 py-2 text-base outline-none focus-visible:border-fg/40" />
        </label>
        <div className="flex flex-col gap-1.5 text-sm" onFocus={() => { setOn("password"); setDone(false); }} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOn(null); }}>
          <label htmlFor="mascot-password" className="text-muted">Password</label>
          <PasswordField id="mascot-password" meter={false} autoComplete="current-password" />
        </div>
        <button type="submit" className="rounded-lg bg-fg px-3 py-2 text-sm font-semibold text-surface">Sign in</button>
      </div>
    </form>
  );
}

/* every state side by side */
function All() {
  return (
    <ul className="grid grid-cols-4 gap-x-4 gap-y-5">
      {STATES.map((s) => (
        <li key={s} className="flex flex-col items-center gap-1.5">
          <Mascot state={s} size={64} watch={false} colors />
          <span className="text-xs text-muted"><Dot state={s} /></span>
        </li>
      ))}
    </ul>
  );
}

export function Demos() {
  return (
    <DemoStage scenes={[
      { name: "Playground", demo: <Playground /> },
      { name: "Chat", demo: <Chat /> },
      { name: "Voice", demo: <Voice /> },
      { name: "Sign in", demo: <SignIn /> },
      { name: "All states", demo: <All /> },
    ]} />
  );
}
