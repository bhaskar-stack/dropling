"use client";

/* Persona's demo: one playground. Pick a state from the row along the bottom
   and how hard it's working from the corner; idle it's a lone head, and any
   other state brings its body out. */

import { useState } from "react";
import { Persona, type PersonaState } from "../../../components/persona/persona";
import { SegmentedControl } from "../../../components/segmented-control/segmented-control";
import { DemoStage } from "../_shell/demo-stage";
import { EffortPicker } from "../_shell/effort-picker";

const STATES: PersonaState[] = ["idle", "listening", "thinking", "speaking", "done", "error", "sleeping"];
const NAMES: Record<PersonaState, string> = {
  idle: "Idle", listening: "Listening", thinking: "Thinking", speaking: "Speaking", done: "Done", error: "Error", sleeping: "Sleeping",
};

/* a state's name with a dot in its brightest colour, the one the Persona glows: the same picker as Mascot's */
const Dot = ({ state }: { state: PersonaState }) => (
  <span className="inline-flex items-center gap-1.5">
    <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: `var(--gk-persona-${state})` }} />
    {NAMES[state]}
  </span>
);

/* the playground: the Persona up top, the states along the stage's bottom (picked as on Mascot), and how hard
   it's working stacked in the corner */
function Playground() {
  const [state, setState] = useState<PersonaState>("idle");
  const [effort, setEffort] = useState("0.5");
  return (
    <div className="flex h-full max-w-full flex-col items-center justify-between">
      <EffortPicker id="persona-effort" value={effort} onChange={setEffort} />
      <Persona state={state} intensity={+effort} size={320} />
      <div className="demo-states max-w-full overflow-x-auto">
        <SegmentedControl aria-label="State" value={state} onValueChange={(v) => setState(v as PersonaState)}
          options={STATES.map((s) => ({ value: s, label: <Dot state={s} />, "aria-label": NAMES[s] }))} />
      </div>
    </div>
  );
}

export function Hero() {
  return <Playground />;
}

export function Demos() {
  return (
    <DemoStage tall scenes={[
      { name: "Playground", note: "Idle, it's a lone head; any other state brings its body out. Poke it to startle it.", demo: <Playground /> },
    ]} />
  );
}
