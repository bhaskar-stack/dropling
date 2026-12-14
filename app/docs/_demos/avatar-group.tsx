"use client";

/* Live demos for Avatar Group: a team that fans out when you point at it, a
   waitlist whose newest face slides in as the oldest is swallowed into the
   count, who's editing a doc (faces you can pick to follow), who's viewing as
   people come and go, and a big group folded into "+N" that pours out. The
   faces are Blobs, made from the names. */

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AvatarGroup } from "../../../components/avatar-group/avatar-group";
import { DemoStage } from "../_shell/demo-stage";
import { DemoFrame } from "../_shell/demo-frame";

const TEAM = ["Ada", "Pip", "Max", "Quin", "Jo"].map((name) => ({ name }));

/* the hero: a stack of five, one body until you point at it */
export function Hero() {
  return <AvatarGroup people={TEAM} size={44} />;
}

/* something that changes on its own every few seconds, with a way to pause it (WCAG 2.2.2) */
function useTicker(tick: () => void, ms: number) {
  const [paused, setPaused] = useState(false);
  const fn = useRef(tick);
  useEffect(() => { fn.current = tick; });
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => fn.current(), ms);
    return () => clearInterval(t);
  }, [paused, ms]);
  return (
    <button type="button" onClick={() => setPaused((p) => !p)} className="h-8 rounded-lg border border-[color:var(--gk-color-edge)] px-3 text-sm hover:bg-fg/5">
      {paused ? "Resume" : "Pause"}
    </button>
  );
}

/* a waitlist: the newest face slides in at the front, and the one it pushes off the end is swallowed into the count */
const SIGNUPS = ["Ines", "Theo", "Mina", "Ravi", "Lena", "Omar", "Yuki", "Bram", "Cleo", "Dev", "Esme", "Femi", "Gus", "Hana", "Ivan", "Juno"];
function Waitlist() {
  const [people, setPeople] = useState(SIGNUPS.slice(0, 9).map((name) => ({ name })));
  const next = useRef(9);
  const [email, setEmail] = useState("");
  const [joined, setJoined] = useState(false);
  const pause = useTicker(() => {
    if (next.current >= SIGNUPS.length) return;
    const name = SIGNUPS[next.current++];
    setPeople((p) => [{ name }, ...p]);
  }, 3200);
  function join(e: FormEvent) {
    e.preventDefault();
    if (joined || !/^\S+@\S+\.\S+$/.test(email)) return;
    setJoined(true);
    setPeople((p) => [{ name: email.trim().toLowerCase() }, ...p]);
  }
  return (
    <DemoFrame heading="Waitlist" status={`${people.length} joined today`} className="w-[22rem]">
      <form onSubmit={join} className="flex gap-2">
        <label className="sr-only" htmlFor="gk-demo-waitlist-email">Email</label>
        <input id="gk-demo-waitlist-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} disabled={joined}
          onChange={(e) => setEmail(e.target.value)}
          className="h-10 min-w-0 flex-1 rounded-xl border border-[color:var(--gk-color-edge)] bg-bg px-3 text-sm outline-none placeholder:text-muted focus-visible:border-fg disabled:opacity-60" />
        <button type="submit" disabled={joined} className="h-10 rounded-xl bg-fg px-4 text-sm font-medium text-bg disabled:opacity-60">
          {joined ? "You're in" : "Join waitlist"}
        </button>
      </form>
      <div className="flex items-center justify-between gap-3">
        <AvatarGroup people={people} max={5} expandable={false} label={`${people.length} joined today`} />
        {pause}
      </div>
      <p className="text-sm text-muted" aria-live="polite">{joined ? "You're on the list. Your face is at the front." : "Add your email to join."}</p>
    </DemoFrame>
  );
}

/* who's editing: pick a face to follow their cursor */
const EDITING = ["Fen", "Rae", "Hal"].map((name) => ({ name }));
function Editing() {
  const [follow, setFollow] = useState<number | null>(null);
  return (
    <DemoFrame heading="Q1 roadmap" status={`${EDITING.length} editing`} className="w-80">
      <AvatarGroup people={EDITING} label="Editing now" onSelect={(i) => setFollow(i === follow ? null : i)} />
      <p className="text-sm text-muted" aria-live="polite">
        {follow === null ? "Pick a face to follow their cursor." : <>Following <span className="font-medium text-fg">{EDITING[follow].name}</span>. Pick them again to stop.</>}
      </p>
    </DemoFrame>
  );
}

/* who's viewing, live: people drop in and out every couple of seconds, budding in at the end (wrapping onto a second
   row past four) and melting out where they were */
const POOL = ["Ada", "Pip", "Max", "Quin", "Jo", "Uma", "Kai", "Sol"];
function Live() {
  const [here, setHere] = useState(["Ada", "Pip", "Max", "Quin", "Jo"]);
  const [news, setNews] = useState("Watching for changes");
  const now = useRef(here);
  const pause = useTicker(() => {
    const h = now.current, away = POOL.filter((n) => !h.includes(n));
    const join = (h.length < 4 || (h.length < 7 && Math.random() < 0.55)) && away.length > 0;
    const who = join ? away[Math.floor(Math.random() * away.length)] : h[Math.floor(Math.random() * h.length)];
    now.current = join ? [...h, who] : h.filter((n) => n !== who);
    setHere(now.current);
    setNews(`${who} ${join ? "joined" : "left"}`);
  }, 2200);
  return (
    <DemoFrame heading="Design review" status={`${here.length} viewing`} className="w-80">
      <AvatarGroup people={here.map((name) => ({ name }))} rowSize={4} label={`Viewing now: ${here.join(", ")}`} />
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-muted">{news}</span>
        {pause}
      </div>
    </DemoFrame>
  );
}

/* a big group: four faces and the rest folded into "+N"; press it and they pour out of it onto a second row */
const GUESTS = ["Uma", "Bea", "Kai", "Lou", "Noor", "Sol", "Ivo", "Tess", "Wren"].map((name) => ({ name }));
function Guests() {
  return (
    <DemoFrame heading="Supper club" status={`${GUESTS.length} going`} className="w-80">
      <AvatarGroup people={GUESTS} max={4} />
    </DemoFrame>
  );
}

export function Demos() {
  return (
    <DemoStage scenes={[
      { name: "Team", note: "Point at the stack: the faces fan out on necks, and the one you're on lifts out with its name.", demo: <AvatarGroup people={TEAM} size={44} /> },
      { name: "Waitlist", note: "Someone joins: their face slides in at the front, and the one pushed off the end is swallowed into the count. Add your own email too.", demo: <Waitlist /> },
      { name: "Editing", note: "Each face is a button: Tab in, walk with the arrow keys, Enter to follow.", demo: <Editing /> },
      { name: "Live", note: "People drop in and out: a face buds out of the end of the stack as someone joins, and melts into its neighbour as they leave.", demo: <Live /> },
      { name: "Guests", note: "Past four, the rest fold into \"+5\". Press it and they pour out onto a second row, bouncing into place; press again and they drain back in.", demo: <Guests /> },
    ]} />
  );
}
