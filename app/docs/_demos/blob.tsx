"use client";

/* Live demos for Blob: a family that watches you, avatars in a thread, an
   empty state, and a name field that turns whatever you type into its Blob. */

import { useState } from "react";
import { Blob } from "../../../components/blob/blob";
import { DemoStage } from "../_shell/demo-stage";

/* a family from a list of names: nobody drew any of them */
const FAMILY = ["Ada", "Pip", "Max", "Quin", "Jo", "Uma"];
function Family() {
  return (
    <div className="flex items-end gap-3" role="group" aria-label="A family of Blobs">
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
      { name: "Family", note: "Six names, six Blobs. Move the pointer around: the eyes look first, then the bodies lean after.", demo: <Family /> },
      { name: "Thread", note: "32px avatars beside comments. The names are written out, so the Blobs are decoration.", demo: <Thread /> },
      { name: "Empty", note: "One big Blob keeps an empty inbox company.", demo: <Empty /> },
      { name: "Name it", note: "Type a name: the Blob morphs into that name's, lobes budding and melting as you go.", demo: <NameIt /> },
    ]} />
  );
}
