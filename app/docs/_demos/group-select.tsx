"use client";

/* Live demos for Group Select: cinema seats for a party, a meeting's slots
   in a day, and a disabled one. */

import { useState } from "react";
import { GroupSelect, type Seat } from "../../../components/group-select/group-select";
import { Stepper } from "../../../components/stepper/stepper";
import { DemoStage } from "../_shell/demo-stage";

const ROWS = ["D", "E", "F"];
const TAKEN = new Set(["D3", "D4", "E8", "E9", "F1", "F2", "F7"]);
/* three rows of ten with an aisle after the fifth seat */
const seats = ROWS.map((r) => Array.from({ length: 11 }, (_, i): Seat | null => {
  if (i === 5) return null;
  const n = i < 5 ? i + 1 : i;
  const id = `${r}${n}`;
  return { id, label: String(n), name: `Row ${r}, seat ${n}`, disabled: TAKEN.has(id) };
}));

function Cinema() {
  const [size, setSize] = useState(3);
  const [picked, setPicked] = useState<string[]>([]);
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="h-1 w-56 rounded-full bg-current opacity-15" aria-hidden="true" />
      <GroupSelect aria-label="Seats" rows={seats} rowLabels={ROWS} size={size} defaultValue="E4" onValueChange={(_, s) => setPicked(s)} />
      <div className="flex items-center gap-3">
        <Stepper aria-label="Party size" value={size} onValueChange={setSize} min={1} max={6} />
        <span className="text-xs text-muted">{picked.length ? `${picked[0]}–${picked[picked.length - 1].replace(/^\D+/, "")} · €${picked.length * 11}` : "Doesn't fit there"}</span>
      </div>
    </div>
  );
}

const BUSY = new Set(["10:00", "10:30", "13:00", "15:30"]);
const SLOTS = [["09:00", "09:30", "10:00", "10:30", "11:00", "11:30"], ["13:00", "13:30", "14:00", "14:30", "15:00", "15:30"]]
  .map((row) => row.map((t) => ({ id: t, label: t, disabled: BUSY.has(t) })));
function Meeting() {
  const [size, setSize] = useState(2);
  return (
    <div className="flex flex-col items-start gap-4">
      <GroupSelect aria-label="Meeting time" rows={SLOTS} rowLabels={["AM", "PM"]} size={size} defaultValue="11:00" className="[--gk-group-select-seat:44px]" />
      <div className="flex items-center gap-3">
        <Stepper aria-label="Half hours" value={size} onValueChange={setSize} min={1} max={4} />
        <span className="text-xs text-muted">{size * 30} minutes</span>
      </div>
    </div>
  );
}

export function Hero() {
  return <Cinema />;
}

export function Demos() {
  return (
    <DemoStage tall scenes={[
      { name: "Cinema", note: "Press a seat and the whole party glides there as one. Change the size and a seat buds onto the block, or melts off its end.", demo: <Cinema /> },
      { name: "Meeting", note: "Time slots; the arrows move the block along, skipping busy ones, and ↑ ↓ to the afternoon.", demo: <Meeting /> },
      { name: "Disabled", note: "Shows what's chosen; can't be changed.", demo: <GroupSelect aria-label="Seats" rows={seats.slice(0, 2)} rowLabels={ROWS} size={2} defaultValue="D6" disabled /> },
    ]} />
  );
}
