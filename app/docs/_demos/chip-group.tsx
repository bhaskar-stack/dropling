"use client";

/* Live demos for Chip Group: guests sorted by their answer, a sprint's
   tickets by state, and a disabled one. */

import { ChipGroup, type ChipSet } from "../../../components/chip-group/chip-group";
import { DemoStage } from "../_shell/demo-stage";

const chips = (...names: string[]) => names.map((n) => ({ id: n.toLowerCase().replace(/\W+/g, "-"), label: n }));

const GUESTS: ChipSet[] = [
  { id: "going", label: "Going", chips: chips("Ana", "Bo", "Kemi", "Luca"), color: "color-mix(in srgb, #2fa36b 26%, var(--gk-color-surface))" },
  { id: "maybe", label: "Maybe", chips: chips("Iris", "Noor"), color: "color-mix(in srgb, #d99a1e 26%, var(--gk-color-surface))" },
  { id: "no", label: "Can't come", chips: chips("Theo"), color: "color-mix(in srgb, #8a8a8a 24%, var(--gk-color-surface))" },
];
const SPRINT: ChipSet[] = [
  { id: "todo", label: "To do", chips: chips("Search filters", "Empty states", "Dark mode") },
  { id: "doing", label: "Doing", chips: chips("Checkout") },
  { id: "done", label: "Done", chips: [] },
];

export function Hero() {
  return <ChipGroup aria-label="Guests" defaultValue={GUESTS} className="w-80" />;
}

export function Demos() {
  return (
    <DemoStage tall scenes={[
      { name: "Guests", note: "Drag a guest to another answer: the necks stretch and snap, and the group you drop them on swallows them.", demo: <ChipGroup aria-label="Guests" defaultValue={GUESTS} className="w-80" /> },
      { name: "Sprint", note: "By keyboard: Space picks a chip up, the arrows move it, Space puts it down, Escape puts it back.", demo: <ChipGroup aria-label="Sprint" defaultValue={SPRINT} className="w-80" /> },
      { name: "Disabled", note: "Shows the groups; can't be changed.", demo: <ChipGroup aria-label="Guests" defaultValue={GUESTS} className="w-80" disabled /> },
    ]} />
  );
}
