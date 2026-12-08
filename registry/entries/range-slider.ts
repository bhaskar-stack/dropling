import type { DocsEntry } from "./types";

export const rangeSlider: DocsEntry = {
  slug: "range-slider",
  title: "Range Slider",
  category: "Inputs",
  relationships: ["Belonging", "Letting go"],
  summary: "Two thumbs join on a neck when they're close, and snap apart when pulled.",
  description:
    "Bring the two thumbs near each other and a goo neck grows between them, with a small pop, so the pair reads as one range rather than two dots. " +
    "Pull them apart and the neck stretches thinner the further they go, until it snaps: the last of it melts back and both thumbs pop as they let go of each other. " +
    "They join closer in than they snap, so a range resting near the edge doesn't flicker between the two. " +
    "Hold a thumb and its value rises out of it in a bubble; move to the other thumb and the bubble glides across.",
  props: [
    { name: "value", type: "[number, number]", description: "Controlled values, low then high. Pair it with onValueChange." },
    { name: "defaultValue", type: "[number, number]", default: "[min, max]", description: "Starting values when uncontrolled." },
    { name: "min", type: "number", default: "0", description: "The low end of the track." },
    { name: "max", type: "number", default: "100", description: "The high end of the track." },
    { name: "step", type: "number", default: "1", description: "Values snap to this; arrows move a thumb by it, Page Up/Down by ten of it." },
    { name: "minGap", type: "number", default: "0", description: "The closest the two values may come. 0 lets the thumbs meet." },
    { name: "onValueChange", type: "(value: [number, number]) => void", description: "Every time either value changes, while dragging or by key." },
    { name: "onValueCommit", type: "(value: [number, number]) => void", description: "When a thumb is let go, or moved by a key." },
    { name: "formatValue", type: "(value: number, thumb: 0 | 1) => ReactNode", description: "What the bubble shows. Defaults to the number." },
    { name: "getAriaValueText", type: "(value: number, thumb: 0 | 1) => string", description: "The spoken value, when the number alone isn't enough." },
    { name: "thumbLabels", type: "[string, string]", default: "[\"Minimum\", \"Maximum\"]", description: "Names for the two thumbs." },
    { name: "marks", type: "{ value: number; label?: ReactNode; major?: boolean }[]", description: "Ticks under the track; the ones inside the range light up." },
    { name: "disabled", type: "boolean", default: "false", description: "Takes both thumbs out of the tab order and ignores the pointer." },
    { name: "name", type: "string", description: "Submits both values with a form, as two fields of this name." },
    { name: "aria-label", type: "string", description: "Names the range, unless aria-labelledby points at a visible label." },
  ],
  keyboard: [
    { keys: "Tab", action: "Move focus to the low thumb, then the high one." },
    { keys: "← → ↑ ↓", action: "Move the focused thumb by one step. It stops at the other thumb (or minGap short of it)." },
    { keys: "Page Up / Page Down", action: "Move the focused thumb by ten steps." },
    { keys: "Home / End", action: "Move the focused thumb as far down or up as it can go." },
  ],
  accessibility: [
    "The root is a role=\"group\" named by aria-label; each thumb is its own role=\"slider\" with an aria-label (Minimum and Maximum by default).",
    "Each thumb's aria-valuemin and aria-valuemax follow the other thumb, so a screen reader hears how far it can actually go.",
    "Pressing the track moves the nearer thumb and focuses it; where both thumbs sit, the direction of the drag picks which one moves.",
    "The goo, the neck and the bubble are drawn in an aria-hidden layer; values are announced through the thumbs, with getAriaValueText for units.",
    "The focus ring is on the focused thumb and shows only for keyboard focus.",
  ],
  reducedMotion:
    "The thumbs move straight to their values, the neck appears and disappears without growing, stretching or melting, and nothing pops.",
  clip:
    "6 s loop on a price filter: drag the high thumb down until the neck grows in with a pop, hold it there, " +
    "then pull it away so the neck stretches, thins and snaps; finish with the low thumb sliding up, its bubble gliding over.",
  files: [
    "components/range-slider/range-slider.tsx",
    "components/range-slider/range-slider.css",
    "engines/range-slider.js",
    "core/spring.js",
    "core/filter.js",
    "core/lifecycle.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
