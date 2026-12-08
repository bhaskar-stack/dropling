import type { DocsEntry } from "./types";

export const switchEntry: DocsEntry = {
  slug: "switch",
  title: "Switch",
  category: "Inputs",
  relationships: ["Letting go"],
  summary: "The knob stretches across, pinches off one side and lands on the other.",
  description:
    "Flip it and the knob springs to the other side, but a share of it stays behind and melts back. " +
    "For a moment the two are one stretched blob; then a waist forms, thins and pinches off, and the knob lands with a small squash. " +
    "It reads as the knob leaving one side for the other, not just sliding.",
  props: [
    { name: "checked", type: "boolean", description: "Controlled state. Pair it with onCheckedChange." },
    { name: "defaultChecked", type: "boolean", default: "false", description: "Starting state when uncontrolled." },
    { name: "onCheckedChange", type: "(checked: boolean) => void", description: "Every flip, by pointer or key." },
    { name: "disabled", type: "boolean", default: "false", description: "Not focusable and can't be flipped." },
    { name: "size", type: "\"sm\" | \"md\"", default: "\"md\"", description: "md (52 × 30) beside a label with a hint under it; sm (about 35 × 20) beside a single line of text." },
    { name: "name", type: "string", description: "Submits value with a form while it's on, like a checkbox." },
    { name: "value", type: "string", default: "\"on\"", description: "What's submitted under name." },
    { name: "id", type: "string", description: "For a <label htmlFor> elsewhere on the page." },
  ],
  keyboard: [
    { keys: "Space / Enter", action: "Flip it." },
    { keys: "Tab", action: "Move focus to it, or past it." },
  ],
  accessibility: [
    "It's a native <button> with role=\"switch\" and aria-checked, so screen readers announce it as a switch that's on or off.",
    "Name it with a <label htmlFor> pointing at its id, or with aria-label or aria-labelledby.",
    "The knob is drawn in an aria-hidden layer; the state is announced through the button itself.",
    "The focus ring shows only for keyboard focus (:focus-visible).",
  ],
  reducedMotion:
    "The knob moves straight to its new side, with no stretch, pinch or squash. The track still changes colour, without fading.",
  clip:
    "6 s loop on a settings list: flip Notifications on (stretch, pinch, squash, the track turns rose), then Auto-save, " +
    "then flip Notifications back off mid-way through its move so it turns around.",
  files: [
    "components/switch/switch.tsx",
    "components/switch/switch.css",
    "engines/switch.js",
    "core/spring.js",
    "core/filter.js",
    "core/neck.js",
    "core/lifecycle.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
