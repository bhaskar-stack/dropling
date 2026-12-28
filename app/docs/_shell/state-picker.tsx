"use client";

/* What a character is doing, or who it is, for the Mascot, Blob and Persona playgrounds: every choice stacked up in the
   stage's corner so the figure has the middle to itself. On a phone there's no corner to spare, so it lies in a row above
   instead, and scrolls. The css alone lays it down (.demo-states in globals.css), so it's a row from the first paint: a
   script would only do it once the page had started, and the figure under it would jump up the page. */

import type { ReactNode } from "react";
import type { MascotState } from "../../../components/mascot/mascot";
import { SegmentedControl } from "../../../components/segmented-control/segmented-control";

export function CornerPicker<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: [value: T, name: string, mark?: ReactNode][] }) {
  return (
    /* sized in globals.css too: the component's own styles sit outside the utility layer */
    <div className="demo-states max-w-full overflow-x-auto rounded-2xl sm:absolute sm:top-3 sm:left-3 sm:overflow-visible sm:rounded-none">
      <SegmentedControl aria-label={label} value={value} onValueChange={(v) => onChange(v as T)} orientation="vertical"
        options={options.map(([is, name, mark]) => ({ value: is, "aria-label": name, label: mark ? <span className="flex items-center gap-2">{mark}{name}</span> : name }))} />
    </div>
  );
}

const STATES: [MascotState, string][] = [
  ["idle", "Idle"], ["listening", "Listening"], ["thinking", "Thinking"], ["speaking", "Speaking"], ["done", "Done"], ["error", "Error"], ["sleeping", "Sleeping"],
];

/** Every state with a dot in the colour the character wears for it. who: whose colours (--dl-mascot-idle, --dl-persona-idle). */
export function StatePicker({ who, value, onChange }: { who: "mascot" | "persona"; value: MascotState; onChange: (v: MascotState) => void }) {
  return <CornerPicker label="State" value={value} onChange={onChange} options={STATES.map(([state, name]) => [state, name,
    <span key={state} aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: `var(--dl-${who}-${state})` }} />])} />;
}
