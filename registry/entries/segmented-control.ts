import type { DocsEntry } from "./types";

export const segmentedControl: DocsEntry = {
  slug: "segmented-control",
  title: "Segmented Control",
  category: "Selection",
  relationships: ["Letting go"],
  summary: "The capsule stretches to the new option, snaps off the old one and lands with a squash.",
  description:
    "Pick another option and the capsule springs over to it, but a share of it stays behind on the old one and melts back. " +
    "For a moment the two are one stretched blob; then a waist forms, thins and pinches off, and the capsule lands with a small squash. " +
    "The further it goes, the longer the stretch, so the choice reads as leaving one option for another, not a highlight sliding along.",
  props: [
    { name: "options", type: "{ value: string; label: ReactNode; disabled?: boolean; \"aria-label\"?: string }[]", description: "The choices, in order. Give an aria-label when the label is an icon." },
    { name: "value", type: "string", description: "Controlled value. Pair it with onValueChange." },
    { name: "defaultValue", type: "string", default: "the first option that's on", description: "Starting value when uncontrolled." },
    { name: "onValueChange", type: "(value: string) => void", description: "Every new choice, by pointer or key." },
    { name: "name", type: "string", description: "Submits the value with a form." },
    { name: "disabled", type: "boolean", default: "false", description: "Turns every option off." },
    { name: "orientation", type: "\"horizontal\" | \"vertical\"", default: "\"horizontal\"", description: "A row, or a stacked column; the capsule travels, stretches and lets go along whichever way they run." },
    { name: "aria-label", type: "string", description: "Names the group, unless aria-labelledby points at a visible label." },
  ],
  keyboard: [
    { keys: "Tab", action: "Move focus to the chosen option, or past the group. The group is one stop." },
    { keys: "← → ↑ ↓", action: "Choose the next or previous option, skipping ones that are off. Wraps at the ends." },
    { keys: "Home / End", action: "Choose the first or last option that's on." },
  ],
  accessibility: [
    "It's a radio group: role=\"radiogroup\" with a <button role=\"radio\"> per option and aria-checked on the chosen one, so screen readers announce it as one of n.",
    "Name the group with aria-label or aria-labelledby; options whose label is an icon need their own aria-label.",
    "Only the chosen option is in the tab order (a roving tabindex); the arrows choose as they move, the way native radios do.",
    "The capsule is drawn in an aria-hidden layer behind the labels; the choice is announced through the options themselves.",
    "The focus ring shows only for keyboard focus (:focus-visible).",
  ],
  reducedMotion:
    "The capsule moves straight to the new option, with no stretch, pinch or squash, and the labels change colour without fading.",
  clip:
    "6 s loop on a pricing card: Monthly to Yearly (stretch, pinch, squash, the price changes), then Day to Year on a calendar " +
    "for the long stretch, then a quick Yearly, Monthly, Yearly so it turns around mid-way.",
  files: [
    "components/segmented-control/segmented-control.tsx",
    "components/segmented-control/segmented-control.css",
    "engines/segmented-control.js",
    "core/spring.js",
    "core/filter.js",
    "core/neck.js",
    "core/lifecycle.js",
    "core/mount.js",
    "core/roving.js",
    "theme/tokens.css",
  ],
};
