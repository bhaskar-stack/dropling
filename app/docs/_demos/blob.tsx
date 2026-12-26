"use client";

/* Live demos for Blob: one, large, to try every shape on; a family that watches you, avatars in a thread, a
   team where someone away has their back to you, an empty state, and a name field
   that turns whatever you type into its Blob; then how small it goes. */

import { useState } from "react";
import { Blob, type BlobShape } from "../../../components/blob/blob";
import { SegmentedControl } from "../../../components/segmented-control/segmented-control";
import { DemoFrame } from "../_shell/demo-frame";
import { DemoStage } from "../_shell/demo-stage";
import { Field } from "../_shell/form";
import { Sizes } from "../_shell/sizes";
import { SoundButton } from "../_shell/sound-button";
import { CornerPicker } from "../_shell/state-picker";

/* the playground: one Blob, large, with every shape it can be in the corner, and its voice */
const SHAPES: BlobShape[] = ["ball", "egg", "square", "tower", "loaf", "triangle", "dome", "hexagon", "diamond", "flower", "star", "heart"];
function Playground() {
  const [shape, setShape] = useState<BlobShape>("flower"), [sound, setSound] = useState(false);
  return (
    <div className="flex h-full max-w-full flex-col items-center">
      <CornerPicker label="Shape" value={shape} onChange={setShape} options={SHAPES.map((s) => [s, s[0].toUpperCase() + s.slice(1)])} />
      <div className="flex flex-1 items-center max-sm:pt-5"><Blob seed="Juno" shape={shape} size={260} label={`A Blob, ${shape}`} sound={sound} /></div>
      <SoundButton on={sound} onChange={setSound} />
    </div>
  );
}

/* a family from a list of names, one of every shape and some with two antennas: nobody drew any of them */
const FAMILY = ["Gus", "Rae", "Uma", "Bea", "Jo", "Vera", "Ada", "Juno", "Kit", "Cleo", "Esme", "Pip"];
function Family() {
  return (
    <div className="flex max-w-[21rem] flex-wrap items-end justify-center gap-x-5 gap-y-4 self-center sm:max-w-[42rem] sm:gap-x-6 sm:gap-y-9" role="group" aria-label="A family of Blobs">
      {FAMILY.map((n) => <Blob key={n} seed={n} size={92} className="max-sm:h-16! max-sm:w-16!" label={`${n}'s Blob`} />)}
    </div>
  );
}

/* avatars in a comment thread: the name is written out, so the Blob beside it is decoration */
const THREAD = [
  { who: "Fen", when: "9:41", text: "Pushed the new onboarding copy. Shorter by a third." },
  { who: "Rae", when: "9:44", text: "Reads much better. Can we lose the second step too?" },
  { who: "Hal", when: "9:52", text: "Merged it. Second step is gone." },
];
function Thread() {
  return (
    <ul className="flex w-80 max-w-full flex-col gap-5 self-center">
      {THREAD.map((c) => (
        <li key={c.when} className="flex gap-3">
          <Blob seed={c.who} size={40} />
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
    <DemoFrame heading="Team" status={`${team.filter((m) => !m.away).length} of ${team.length} here`} className="w-80 max-w-full self-center">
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
    <div className="flex w-72 flex-col items-center gap-3 self-center text-center">
      <Blob seed="inbox" size={144} className="mb-2" />
      <span className="font-semibold">No messages yet</span>
      <span className="text-sm text-muted">When someone writes to you, it shows up here.</span>
    </div>
  );
}

/* type a name and the Blob becomes that name's, growing from one into the next as the letters change */
function NameIt() {
  const [name, setName] = useState("Wren");
  const seed = name.trim() || "?";
  return (
    <div className="flex w-72 flex-col items-center gap-6 self-center">
      <Blob seed={seed} size={190} label={`The Blob for ${seed}`} />
      <Field label="Name" className="w-full">{(id) => <input id={id} value={name} onChange={(e) => setName(e.target.value)} spellCheck={false} autoComplete="off" className="text-field" />}</Field>
    </div>
  );
}

export function Demos() {
  return (
    <>
      <DemoStage tall phone={394} scenes={[
        { name: "Playground", demo: <Playground /> },
        { name: "Family", demo: <Family /> },
        { name: "Thread", demo: <Thread /> },
        { name: "Status", demo: <Around /> },
        { name: "Empty", demo: <Empty /> },
        { name: "Name it", demo: <NameIt /> },
      ]} />
      <Sizes of={[96, 64, 48, 32, 24].map((size, i) => [size, <Blob key={size} seed={FAMILY[i]} size={size} />])} />
    </>
  );
}
