import type { DocsEntry } from "./types";

export const toggleGroupEntry: DocsEntry = {
  slug: "toggle-group",
  title: "Toggle Group",
  category: "Selection",
  relationships: ["Belonging"],
  summary: "Neighbouring picks fuse into one band, like Monday to Wednesday in a week.",
  whenToUse: [
    "Picking any number of a few short options that sit in a row: days of the week, text styles, filters.",
    "When which ones sit together matters, so seeing a run as one helps.",
  ],
  notFor: "Exactly one of a few (use Segmented Control), or a long list (use Checkbox List).",
  props: [
    { name: "items", type: "{ value: string; label: ReactNode; ariaLabel?: string; disabled?: boolean }[]", description: "The buttons, in order. Give a letter or an icon an ariaLabel." },
    { name: "value", type: "string[]", description: "Controlled: the values that are on. Pair it with onValueChange." },
    { name: "defaultValue", type: "string[]", default: "[]", description: "Starting values when uncontrolled." },
    { name: "onValueChange", type: "(value: string[]) => void", description: "Every change, in the items' order." },
    { name: "orientation", type: "\"horizontal\" | \"vertical\"", default: "\"horizontal\"", description: "A row, or a column of full-width rows; the arrows follow." },
    { name: "disabled", type: "boolean", default: "false", description: "Shows what's on; can't be changed." },
    { name: "aria-label / aria-labelledby", type: "string", description: "Names the group." },
  ],
  keyboard: [
    { keys: "Tab", action: "Into the row, on the last button you were on, and out again." },
    { keys: "← → / Home / End", action: "Move along the row (↑ ↓ in a column), skipping disabled buttons." },
    { keys: "Space / Enter", action: "Press or release the button you're on." },
  ],
  accessibility: [
    "A role=\"group\" of real buttons with aria-pressed; the row is one Tab stop, with roving focus inside.",
    "Keyboard focus is the kit's focus bead (a drop of ink hanging from it, stretching to the next on a neck), never a ring.",
    "The ink is drawn in an aria-hidden layer; the buttons and their labels are real.",
  ],
  reducedMotion: "Pressed buttons and the bands between them are simply there, with no pop or pinch.",
  clip: "5 s loop on the alarm: Thursday is pressed and the band from Monday runs through it to Friday; Wednesday is released and the band pinches in two.",
  files: [
    "components/toggle-group/toggle-group.tsx",
    "components/toggle-group/toggle-group.css",
    "engines/checkbox-list.js",
    "core/roving.js",
    "core/spring.js",
    "core/filter.js",
    "core/neck.js",
    "core/lifecycle.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
