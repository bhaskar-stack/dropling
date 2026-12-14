import type { DocsEntry } from "./types";

export const chipGroupEntry: DocsEntry = {
  slug: "chip-group",
  title: "Chip Group",
  category: "Selection",
  relationships: ["Belonging"],
  summary: "Chips of a kind join. Pull one out and its neck snaps; drop it on another group and it's swallowed.",
  whenToUse: [
    "Sorting a few things into a few kinds: guests by their answer, tickets by state, people into teams.",
    "When which kind each one is in matters more than the order inside it.",
  ],
  notFor: "Tags typed into a field (use Tag Input), or a long list sorted in order (use Sortable List).",
  props: [
    { name: "value", type: "{ id: string; label: string; chips: { id: string; label: string }[]; color?: string }[]", description: "Controlled: the groups and their chips. Pair it with onValueChange. color is a group's ink." },
    { name: "defaultValue", type: "same as value", description: "Starting groups when uncontrolled." },
    { name: "onValueChange", type: "(value) => void", description: "Every move: the groups as they now are." },
    { name: "disabled", type: "boolean", default: "false", description: "Shows the groups; can't be changed." },
    { name: "aria-label", type: "string", description: "Names the whole." },
  ],
  keyboard: [
    { keys: "Tab", action: "From group to group: one stop each." },
    { keys: "← → / Home / End", action: "Walk the chips in a group." },
    { keys: "Space / Enter", action: "Pick the chip up, or put it down." },
    { keys: "← → (picked up)", action: "Move it along its group." },
    { keys: "↑ ↓ (picked up)", action: "Move it to the end of the group before or after." },
    { keys: "Escape (picked up)", action: "Put it back where it was." },
  ],
  accessibility: [
    "Each group is a role=\"group\" named by its label; the chips are buttons, described with how to move them, aria-pressed while picked up.",
    "Every pick up, move and put down is announced with where the chip now is (\"Ana moved. Maybe, 1 of 3.\").",
    "Keyboard focus is the kit's focus bead (a drop of ink hanging from it, stretching to the next on a neck), never a ring; a chip picked up rises a little.",
  ],
  reducedMotion: "Chips are simply in their new place; the necks are there or not, with no stretch or growth.",
  clip: "5 s loop: a guest is dragged out of Going, its necks stretch and snap, and Maybe swallows it as the necks grow out to meet it.",
  files: [
    "components/chip-group/chip-group.tsx",
    "components/chip-group/chip-group.css",
    "engines/chip-group.js",
    "core/roving.js",
    "core/spring.js",
    "core/filter.js",
    "core/neck.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
