import type { DocsEntry } from "./types";

export const radioGroup: DocsEntry = {
  slug: "radio-group",
  title: "Radio Group",
  category: "Selection",
  relationships: ["Letting go"],
  summary: "The dot travels on a neck from the old choice to the new.",
  description:
    "Pick another option and the dot springs out of its ring towards the new one, but a share of it stays behind and melts back. " +
    "For a moment the two are joined by a neck, so the dot reads as travelling from one choice to the next on a string of goo; " +
    "then the neck thins and pinches off, and the dot lands in its new ring with a small squash. " +
    "With nothing chosen there's no dot: the first pick buds one in its ring, and clearing the choice melts it away.",
  props: [
    { name: "options", type: "{ value: string; label: ReactNode; description?: ReactNode; disabled?: boolean }[]", description: "The choices, in order. A description adds a quieter second line." },
    { name: "value", type: "string | null", description: "Controlled value; null for no choice yet. Pair it with onValueChange." },
    { name: "defaultValue", type: "string", description: "Starting value when uncontrolled. Leave it out to start with nothing chosen." },
    { name: "onValueChange", type: "(value: string) => void", description: "Every new choice, by pointer or key." },
    { name: "orientation", type: "\"vertical\" | \"horizontal\"", default: "\"vertical\"", description: "A column of options, or a row that wraps." },
    { name: "name", type: "string", description: "Submits the value with a form." },
    { name: "required", type: "boolean", default: "false", description: "Marks the group as needing a choice (aria-required)." },
    { name: "disabled", type: "boolean", default: "false", description: "Turns every option off." },
    { name: "aria-label", type: "string", description: "Names the group, unless aria-labelledby points at a visible label." },
  ],
  keyboard: [
    { keys: "Tab", action: "Move focus to the chosen option (or the first one, if none is chosen), or past the group. The group is one stop." },
    { keys: "← → ↑ ↓", action: "Choose the next or previous option, skipping ones that are off. Wraps at the ends." },
    { keys: "Home / End", action: "Choose the first or last option that's on." },
    { keys: "Space / Enter", action: "Choose the focused option, when nothing is chosen yet." },
  ],
  accessibility: [
    "It's a radio group: role=\"radiogroup\" with a <button role=\"radio\"> per option and aria-checked on the chosen one, so screen readers announce it as one of n.",
    "Each option is named by its label and described by its description (aria-labelledby and aria-describedby), so the second line is read as a hint, not part of the name.",
    "Name the group with aria-label or aria-labelledby.",
    "Only one option is in the tab order (a roving tabindex); the arrows choose as they move, the way native radios do.",
    "The rings and the dot are aria-hidden; the choice is announced through the options themselves. The focus ring is on the ring, for keyboard focus only.",
  ],
  reducedMotion:
    "The dot appears in the new ring at once, with no neck, melt or squash, and the first pick shows the dot without budding.",
  clip:
    "6 s loop on a checkout's shipping options: Standard to Express (the dot leaves on a neck that pinches off), " +
    "then Express to Overnight to Standard in one long pull, then clear and pick again so the dot buds in.",
  files: [
    "components/radio-group/radio-group.tsx",
    "components/radio-group/radio-group.css",
    "engines/radio-group.js",
    "core/spring.js",
    "core/filter.js",
    "core/neck.js",
    "core/lifecycle.js",
    "core/mount.js",
    "core/roving.js",
    "theme/tokens.css",
  ],
};
