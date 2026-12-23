"use client";

/* What a character is doing, for the Mascot and Persona playgrounds: every state with a dot in the colour the
   character wears for it, stacked up in the stage's corner so the figure has the middle to itself. On a phone
   there's no corner to spare, so it lies in a row above instead, and scrolls. */

import { useEffect, useState } from "react";
import type { MascotState } from "../../../components/mascot/mascot";
import { SegmentedControl } from "../../../components/segmented-control/segmented-control";

const STATES: [MascotState, string][] = [
  ["idle", "Idle"], ["listening", "Listening"], ["thinking", "Thinking"], ["speaking", "Speaking"], ["done", "Done"], ["error", "Error"], ["sleeping", "Sleeping"],
];

/** who: whose colours the dots take (--gk-mascot-idle, --gk-persona-idle). */
export function StatePicker({ who, value, onChange }: { who: "mascot" | "persona"; value: MascotState; onChange: (v: MascotState) => void }) {
  const [wide, setWide] = useState(true);
  useEffect(() => {
    const q = matchMedia("(min-width: 640px)");
    const on = () => setWide(q.matches);
    on();
    q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, []);
  return (
    /* sized in globals.css (.demo-states): the component's own styles sit outside the utility layer */
    <div className="demo-states max-w-full overflow-x-auto rounded-2xl sm:absolute sm:top-3 sm:left-3 sm:overflow-visible sm:rounded-none">
      <SegmentedControl aria-label="State" value={value} onValueChange={(v) => onChange(v as MascotState)} orientation={wide ? "vertical" : "horizontal"}
        options={STATES.map(([state, name]) => ({
          value: state, "aria-label": name,
          label: (
            <span className="flex items-center gap-2">
              <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: `var(--gk-${who}-${state})` }} />
              {name}
            </span>
          ),
        }))} />
    </div>
  );
}
