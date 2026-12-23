"use client";

/* Live demos for Blob: a family that watches you, avatars in a thread, a
   team where someone away has their back to you, an empty state, and a name field that turns whatever you type into its Blob. */

import { useState } from "react";
import { Blob } from "../../../components/blob/blob";
import { SegmentedControl } from "../../../components/segmented-control/segmented-control";
import { DemoFrame } from "../_shell/demo-frame";
import { DemoStage } from "../_shell/demo-stage";

/* a family from a list of names: nobody drew any of them */
const FAMILY = ["Ada", "Pip", "Max", "Quin", "Jo", "Uma"];
function Family() {
  return (
    <div className="flex flex-wrap items-end justify-center gap-3" role="group" aria-label="A family of Blobs">
      {FAMILY.map((n) => <Blob key={n} seed={n} size={60} label={`${n}'s Blob`} />)}
    </div>
  );
}

/* the hero: the family, watching the pointer */
export function Hero() {
  return <Family />;
}

/* avatars in a comment thread: the name is written out, so the Blob beside it is decoration */
const THREAD = [
  { who: "Fen", when: "9:41", text: "Pushed the new onboarding copy. Shorter by a third." },
  { who: "Rae", when: "9:44", text: "Reads much better. Can we lose the second step too?" },
  { who: "Hal", when: "9:52", text: "Merged it. Second step is gone." },
];
function Thread() {
  return (
    <ul className="flex w-80 flex-col gap-4">
      {THREAD.map((c) => (
        <li key={c.when} className="flex gap-3">
          <Blob seed={c.who} size={32} />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="text-sm"><span className="font-semibold">{c.who}</span> <span className="text-xs text-muted">{c.when}</span></span>
            <span className="text-sm text-muted">{c.text}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/* who's around: set yourself away and your Blob turns its back, tail and all; Hal already has */
const MATES = [{ who: "Rae", note: "Design" }, { who: "Hal", note: "Back at 2:30", away: true }];
function Around() {
  const [mine, setMine] = useState("here");
  const team = [{ who: "Wren", note: mine === "here" ? "You" : "You, away", away: mine === "away" }, ...MATES];
  return (
    <DemoFrame heading="Team" status={`${team.filter((m) => !m.away).length} of ${team.length} here`} className="w-80">
      <ul className="flex flex-col gap-3">
        {team.map((m) => (
          <li key={m.who} className="flex items-center gap-3">
            <Blob seed={m.who} size={44} facing={m.away ? "away" : "front"} />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-sm font-semibold">{m.who}</span>
              <span className="text-sm text-muted">{m.note}</span>
            </span>
            {m.who === "Wren" && (
              <SegmentedControl aria-label="Your status" value={mine} onValueChange={setMine}
                options={[{ value: "here", label: "Here" }, { value: "away", label: "Away" }]} />
            )}
          </li>
        ))}
      </ul>
    </DemoFrame>
  );
}

/* an empty state: one big Blob keeps the space company while there's nothing in it */
function Empty() {
  return (
    <div className="flex w-72 flex-col items-center gap-3 text-center">
      <Blob seed="inbox" size={112} />
      <span className="font-semibold">No messages yet</span>
      <span className="text-sm text-muted">When someone writes to you, it shows up here.</span>
    </div>
  );
}

/* type a name and the Blob becomes that name's: lobes bud and melt as the letters change */
function NameIt() {
  const [name, setName] = useState("Wren");
  const seed = name.trim() || "?";
  return (
    <div className="flex w-72 flex-col items-center gap-4">
      <Blob seed={seed} size={112} label={`The Blob for ${seed}`} />
      <label className="flex w-full flex-col gap-1.5 text-sm">
        <span className="text-muted">Name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} spellCheck={false} autoComplete="off"
          className="rounded-lg border border-line bg-surface px-3 py-2 text-base outline-none focus-visible:border-fg/40" />
      </label>
    </div>
  );
}

export function Demos() {
  return (
    <DemoStage scenes={[
      { name: "Family", demo: <Family /> },
      { name: "Thread", demo: <Thread /> },
      { name: "Status", demo: <Around /> },
      { name: "Empty", demo: <Empty /> },
      { name: "Name it", demo: <NameIt /> },
    ]} />
  );
}
