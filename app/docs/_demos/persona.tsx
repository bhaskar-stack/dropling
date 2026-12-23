"use client";

/* Persona's demo: its states in the corner, and who it is along the bottom. Switch either and the same goo grows
   into the next; idle, the two that stand are a lone head, and any other state brings the body out. */

import { useState } from "react";
import { Persona, type PersonaFigure, type PersonaState } from "../../../components/persona/persona";
import { SegmentedControl } from "../../../components/segmented-control/segmented-control";
import { DemoStage } from "../_shell/demo-stage";
import { StatePicker } from "../_shell/state-picker";

const FIGURES = [{ value: "person", label: "Person" }, { value: "mascot", label: "Mascot" }, { value: "portrait", label: "Portrait" }];

function Playground({ figure }: { figure: PersonaFigure }) {
  const [state, setState] = useState<PersonaState>("listening");
  return (
    <div className="flex h-full max-w-full flex-col items-center">
      <StatePicker who="persona" value={state} onChange={setState} />
      <div className="flex flex-1 items-center"><Persona figure={figure} state={state} size={340} colors className="max-w-full max-sm:h-70! max-sm:w-70!" /></div>
    </div>
  );
}

export function Demos() {
  const [figure, setFigure] = useState<PersonaFigure>("person");
  return (
    <DemoStage tall scenes={[{ name: "Playground", demo: <Playground figure={figure} /> }]} foot={
      <SegmentedControl aria-label="Figure" className="demo-stage-scenes" value={figure} onValueChange={(v) => setFigure(v as PersonaFigure)} options={FIGURES} />
    } />
  );
}
