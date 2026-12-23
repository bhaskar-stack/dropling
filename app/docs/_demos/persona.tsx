"use client";

/* Persona's demo: one playground, its states in the corner; idle it's a lone
   head, and any other state brings its body out. */

import { useState } from "react";
import { Persona, type PersonaState } from "../../../components/persona/persona";
import { DemoStage } from "../_shell/demo-stage";
import { StatePicker } from "../_shell/state-picker";

function Playground() {
  const [state, setState] = useState<PersonaState>("idle");
  return (
    <div className="flex h-full max-w-full flex-col items-center">
      <StatePicker who="persona" value={state} onChange={setState} />
      <div className="flex flex-1 items-center"><Persona state={state} size={320} /></div>
    </div>
  );
}

export function Demos() {
  return (
    <DemoStage tall scenes={[
      { name: "Playground", demo: <Playground /> },
    ]} />
  );
}
