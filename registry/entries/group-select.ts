import type { DocsEntry } from "./types";

export const groupSelectEntry: DocsEntry = {
  slug: "group-select",
  title: "Group Select",
  category: "Selection",
  relationships: ["Belonging", "Growth"],
  summary: "Seats or slots side by side join on a neck and move as one; a seat buds on or melts off as the group changes size.",
  whenToUse: [
    "Choosing several neighbouring places at once: seats for a party, half-hours for a meeting, nights in a row.",
    "When they have to stay together, so moving one moves them all.",
  ],
  notFor: "Picks that needn't sit together (use Toggle Group or Checkbox List), or a span of days (use Range Calendar).",
  props: [
    { name: "rows", type: "({ id: string; label: string; name?: string; disabled?: boolean } | null)[][]", description: "The seats, row by row; null is a gap such as an aisle. disabled is taken; name is read out." },
    { name: "rowLabels", type: "string[]", description: "Shown at the start of each row." },
    { name: "size", type: "number", description: "How many go together. Change it (with a Stepper, say) and a seat buds or melts." },
    { name: "value", type: "string | null", description: "Controlled: the seat the group starts from. Pair it with onValueChange." },
    { name: "defaultValue", type: "string | null", description: "Starting seat when uncontrolled." },
    { name: "onValueChange", type: "(anchor: string, seats: string[]) => void", description: "Every change: where it starts, and every seat in it." },
    { name: "disabled", type: "boolean", default: "false", description: "Shows what's chosen; can't be changed." },
    { name: "aria-label", type: "string", description: "Names the seats." },
  ],
  keyboard: [
    { keys: "Tab", action: "Onto the group's first seat: one stop." },
    { keys: "← →", action: "Move the group along the row, skipping seats that are taken." },
    { keys: "↑ ↓", action: "Move it to the nearest place it fits in the row above or below." },
    { keys: "Enter / Space", action: "On any seat: move the group there." },
  ],
  accessibility: [
    "A group of buttons, aria-pressed on the chosen seats; each is named (\"Row E, seat 4\") and taken seats are disabled.",
    "Every move is announced (\"Row E, seat 4 to Row E, seat 6.\"), and so is a place the group doesn't fit.",
    "Keyboard focus is the kit's focus bead (a drop of ink hanging from it, stretching to the next on a neck), never a ring.",
  ],
  reducedMotion: "The group is simply in its new place; seats appear and go without budding or melting.",
  clip: "5 s loop: a party of three glides along a cinema row as one, a fourth seat buds onto its end, and one melts off again.",
  files: [
    "components/group-select/group-select.tsx",
    "components/group-select/group-select.css",
    "engines/group-select.js",
    "core/spring.js",
    "core/filter.js",
    "core/neck.js",
    "core/lifecycle.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
