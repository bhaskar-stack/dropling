import type { DocsEntry } from "./types";

export const gooSlider: DocsEntry = {
  slug: "goo-slider",
  title: "Goo Slider",
  category: "Inputs",
  relationships: ["Origin"],
  summary: "The value grows out of the thumb, so you see where it comes from.",
  description:
    "Press and the reading rises out of the thumb on a gooey neck, in the same ink, trailing it a little as you drag. " +
    "Magnetic stops pull the thumb onto common values, with a squash as it lands. Let go and the bubble sinks back into the thumb, " +
    "or, with detach, the neck pinches off and the bubble floats away toward wherever the value is used.",
  props: [
    { name: "value", type: "number", description: "Controlled value. Pair it with onValueChange." },
    { name: "defaultValue", type: "number", default: "min", description: "Starting value when uncontrolled." },
    { name: "min", type: "number", default: "0", description: "The lowest value." },
    { name: "max", type: "number", default: "100", description: "The highest value." },
    { name: "step", type: "number", default: "1", description: "Values snap to this. Arrows move by one step, Page Up and Page Down by ten." },
    { name: "onValueChange", type: "(value: number) => void", description: "Every time the stepped value changes, while dragging or by key." },
    { name: "onValueCommit", type: "(value: number) => void", description: "When a value is let go, or set by a key." },
    { name: "formatValue", type: "(value: number) => ReactNode", description: "What the bubble shows. Defaults to the number." },
    { name: "getAriaValueText", type: "(value: number) => string", description: "What a screen reader says, when the number alone isn't enough." },
    { name: "stops", type: "number[]", description: "Magnetic values: they pull the thumb onto them, with a squash as it lands." },
    { name: "marks", type: "{ value, label?, major? }[]", description: "Ticks under the track, with optional labels." },
    { name: "segments", type: "number[]", description: "Values where the track breaks into chapters." },
    { name: "detach", type: "boolean", default: "false", description: "On release, the bubble pinches off and floats away instead of sinking back." },
    { name: "onDetach", type: "() => void", description: "The detached bubble is gone. Show the value arriving where it's used." },
    { name: "disabled", type: "boolean", default: "false", description: "Not focusable; no bubble." },
    { name: "name", type: "string", description: "Submits the value with a form." },
  ],
  keyboard: [
    { keys: "← ↓ / → ↑", action: "One step down / up. The bubble rises while keys are pressed." },
    { keys: "Page Down / Page Up", action: "Ten steps down / up." },
    { keys: "Home / End", action: "To the minimum / maximum." },
  ],
  accessibility: [
    "The root is a focusable element with role=\"slider\", aria-valuemin, aria-valuemax and aria-valuenow, plus aria-valuetext from getAriaValueText.",
    "Give it a name with aria-label or aria-labelledby.",
    "The goo layer, the bubble label and the ruler are aria-hidden. The value is announced through the slider itself.",
    "The focus ring shows only for keyboard focus (:focus-visible).",
  ],
  reducedMotion:
    "The thumb and bubble move straight to their places, with no trailing, squash or float-away. " +
    "The bubble still appears while you drag or press keys, so the value stays visible.",
  clip:
    "8 s loop on a checkout tip: drag from 15% to 22%, glide back onto the 20% stop (squash), let go. " +
    "The bubble pinches off and floats up into the total, which bumps. Then 10% → 25%.",
  files: [
    "components/goo-slider/goo-slider.tsx",
    "components/goo-slider/goo-slider.css",
    "engines/goo-slider.js",
    "core/spring.js",
    "core/filter.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
