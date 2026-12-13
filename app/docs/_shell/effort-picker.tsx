"use client";

/* How hard a character is working, for the Mascot and Persona playgrounds: four steps, each with a little
   level meter, stacked up in the stage's corner. On a phone there's no corner to spare, so it lies in a row
   above instead. */

import { useEffect, useState } from "react";
import { SegmentedControl } from "../../../components/segmented-control/segmented-control";

/* a little level meter: n of four bars lit, rising left to right like a signal */
const Level = ({ n }: { n: number }) => (
  <svg viewBox="0 0 13 10" aria-hidden="true" className="h-2.5 w-[13px] shrink-0">
    {[0, 1, 2, 3].map((i) => (
      <rect key={i} x={i * 3.5} y={7 - i * 2.3} width="2.2" height={3 + i * 2.3} rx="1" fill="currentColor" opacity={i < n ? 1 : 0.28} />
    ))}
  </svg>
);

/* in steps: easier to read and to pick than a number */
const EFFORT = [["0.15", "Low"], ["0.5", "Medium"], ["0.8", "High"], ["1", "Max"]].map(([value, name], i) => ({
  value, "aria-label": name,
  label: <span className="flex items-center gap-2"><Level n={i + 1} />{name}</span>,
}));

export function EffortPicker({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
  const [wide, setWide] = useState(true);
  useEffect(() => {
    const q = matchMedia("(min-width: 640px)");
    const on = () => setWide(q.matches);
    on();
    q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, []);
  return (
    /* sized in globals.css (.demo-effort): the component's own styles sit outside the utility layer */
    <div className="demo-effort mb-3 flex flex-col items-start gap-1.5 sm:absolute sm:top-4 sm:left-4 sm:mb-0">
      <span id={id} className="pl-[13px] text-xs font-medium text-muted">Effort</span>
      <SegmentedControl aria-labelledby={id} value={value} onValueChange={onChange} options={EFFORT}
        orientation={wide ? "vertical" : "horizontal"} />
    </div>
  );
}
