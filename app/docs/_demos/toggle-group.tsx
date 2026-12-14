"use client";

/* Live demos for Toggle Group: the days an alarm repeats, a text toolbar's
   styles, and what a hotel search must have, plus a disabled one. */

import { useState } from "react";
import { ToggleGroup } from "../../../components/toggle-group/toggle-group";
import { DemoStage } from "../_shell/demo-stage";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
  .map((d) => ({ value: d.slice(0, 3).toLowerCase(), label: d[0], ariaLabel: d }));

/* an alarm: weekdays fuse into one band, the weekend stands apart */
function Alarm() {
  const [days, setDays] = useState(["mon", "tue", "wed", "fri"]);
  return (
    <div className="flex flex-col items-center gap-3">
      <span className="text-3xl font-semibold tabular-nums">6:45</span>
      <ToggleGroup aria-label="Repeat on" items={DAYS} value={days} onValueChange={setDays} />
      <span className="text-xs text-muted">{days.length ? `Repeats on ${days.length} day${days.length > 1 ? "s" : ""}` : "Rings once"}</span>
    </div>
  );
}

const Icon = ({ d }: { d: string }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const STYLES = [
  { value: "bold", label: <Icon d="M4.5 3h4.2a2.5 2.5 0 0 1 0 5H4.5zM4.5 8h5a2.5 2.5 0 0 1 0 5h-5z" />, ariaLabel: "Bold" },
  { value: "italic", label: <Icon d="M7 3h5M4 13h5M9.5 3l-3 10" />, ariaLabel: "Italic" },
  { value: "underline", label: <Icon d="M4.5 3v4.5a3.5 3.5 0 0 0 7 0V3M3.5 13.5h9" />, ariaLabel: "Underline" },
  { value: "strike", label: <Icon d="M3 8h10M11 4.8A3 3 0 0 0 8.2 3.5C6.5 3.5 5.3 4.4 5.3 5.6M5 11.2a3 3 0 0 0 2.8 1.3c1.8 0 3-.9 3-2.2" />, ariaLabel: "Strikethrough" },
  { value: "code", label: <Icon d="M5.5 5 2.5 8l3 3M10.5 5l3 3-3 3" />, ariaLabel: "Code" },
];
/* an editor: square icon buttons in a toolbar strip, styling the words below */
function Toolbar() {
  const [on, setOn] = useState(["bold", "italic"]);
  const css = { fontWeight: on.includes("bold") ? 700 : 400, fontStyle: on.includes("italic") ? "italic" : "normal",
    fontFamily: on.includes("code") ? "ui-monospace, monospace" : undefined,
    textDecoration: [on.includes("underline") && "underline", on.includes("strike") && "line-through"].filter(Boolean).join(" ") || "none" };
  return (
    <div className="w-80 overflow-hidden rounded-2xl border border-black/10 dark:border-white/10">
      <div className="border-b border-black/10 p-2 dark:border-white/10">
        <ToggleGroup aria-label="Text style" items={STYLES} value={on} onValueChange={setOn}
          className="[--gk-toggle-group-radius:8px] [--gk-toggle-group-size:32px] [&_.gk-toggle-group-item]:px-0" style={{ gap: 4 }} />
      </div>
      <p className="p-4 text-sm text-muted">Meet us at the <span className="text-fg" style={css}>old boathouse</span> at noon, and bring a jumper.</p>
    </div>
  );
}

/* delivery: windows down a column; neighbouring ones fuse into one long stretch */
const WINDOWS = ["8 – 10 am", "10 – 12", "12 – 2 pm", "2 – 4 pm", "4 – 6 pm", "6 – 8 pm"];
function Delivery() {
  const [on, setOn] = useState(["10 – 12", "12 – 2 pm", "2 – 4 pm"]);
  const picked = WINDOWS.filter((w) => on.includes(w));
  const runs = WINDOWS.reduce((n, w, i) => n + (on.includes(w) && !on.includes(WINDOWS[i - 1]) ? 1 : 0), 0);
  return (
    <div className="flex w-64 flex-col gap-3">
      <span className="text-sm font-medium">When can we deliver?</span>
      <ToggleGroup aria-label="Delivery windows" orientation="vertical" value={on} onValueChange={setOn}
        items={WINDOWS.map((w) => ({ value: w, label: w, disabled: w === "6 – 8 pm" }))} />
      <span className="text-xs text-muted">{!picked.length ? "Pick at least one window" : runs === 1 ? `Any time ${picked.length * 2} hours` : `${runs} separate stretches`}</span>
    </div>
  );
}

/* included: words of any width, fixed by the room you booked */
const INCLUDED = ["Wi-Fi", "Breakfast", "Parking", "Late checkout"].map((m) => ({ value: m, label: m }));

export function Hero() {
  return <Alarm />;
}

export function Demos() {
  return (
    <DemoStage scenes={[
      { name: "Alarm", note: "Round letters. Press days side by side and they fuse into one band; press one in the middle and the band pinches in two.", demo: <Alarm /> },
      { name: "Toolbar", note: "Square icon buttons, named for screen readers; the band squares off with them. Arrow keys move along; Space presses.", demo: <Toolbar /> },
      { name: "Delivery", note: "A column (orientation=\"vertical\"): windows next to each other fuse into one long stretch. The last one isn't on offer.", demo: <Delivery /> },
      { name: "Disabled", note: "Words of any width; shows what's included, can't be changed.", demo: <ToggleGroup aria-label="Included" items={INCLUDED} defaultValue={["Wi-Fi", "Breakfast", "Parking"]} disabled /> },
    ]} />
  );
}
