import type { DocsEntry } from "./types";

export const stepperEntry: DocsEntry = {
  slug: "stepper",
  title: "Stepper",
  category: "Inputs",
  relationships: ["Growth", "Removal"],
  summary: "Each unit buds out of the last and fuses in; minus melts one back.",
  description:
    "Beside the number sits a strip of units, one per count, fused by the goo into one bar. " +
    "Step up and a new unit buds out of the last: a small drop on the end that slides out into its place and swells, fusing into the bar. " +
    "Step down and the last unit slides back into its neighbour and shrinks into it. A bigger step brings its units out one after another. " +
    "Push past a limit and the end of the bar bumps out and springs back, so the stop is felt, not just greyed out.",
  props: [
    { name: "value", type: "number", description: "Controlled value. Pair it with onValueChange." },
    { name: "defaultValue", type: "number", default: "min", description: "Starting value when uncontrolled." },
    { name: "min", type: "number", default: "0", description: "The lowest value." },
    { name: "max", type: "number", default: "10", description: "The highest value." },
    { name: "step", type: "number", default: "1", description: "How much one press changes the value." },
    { name: "onValueChange", type: "(value: number) => void", description: "Every change, by button, hold or key." },
    { name: "formatValue", type: "(value: number) => ReactNode", description: "What the pill shows. Defaults to the number." },
    { name: "getAriaValueText", type: "(value: number) => string", description: "The spoken value, when the number alone isn't enough (\"4 guests\")." },
    { name: "units", type: "boolean", default: "max <= 12", description: "Show the strip of units, one per count." },
    { name: "unitLayout", type: '"row" | "pairs" | "ring"', default: '"row"', description: "How the units sit: a row, in twos, or round a table, a seat each." },
    { name: "unitIcon", type: "ReactNode", description: "A small picture on each unit (SVG content in a 16 × 16 box), so it reads as what it counts. It fades in once the unit has budded, and stays out of the goo." },
    { name: "showSlots", type: "boolean", default: "false", description: "Show every place up to max, faintly, so the count reads against what it could be." },
    { name: "disabled", type: "boolean", default: "false", description: "Turns the buttons and the keys off." },
    { name: "name", type: "string", description: "Submits the value with a form." },
    { name: "aria-label", type: "string", description: "Names the stepper, unless aria-labelledby points at a visible label." },
  ],
  keyboard: [
    { keys: "Tab", action: "Move focus to the number. The buttons are for the pointer, so the stepper is one stop." },
    { keys: "↑ → / ↓ ←", action: "Step up or down. At a limit the strip bumps." },
    { keys: "Page Up / Page Down", action: "Step by a tenth of the range (at least one step)." },
    { keys: "Home / End", action: "Go to the lowest or highest value." },
  ],
  accessibility: [
    "The number is a role=\"spinbutton\" with aria-valuenow, aria-valuemin and aria-valuemax; use getAriaValueText for units (\"4 guests\").",
    "Name it with aria-label or aria-labelledby.",
    "The minus and plus buttons have labels (Decrease, Increase) and stay out of the tab order, as in the spin button pattern; they can still be activated by assistive tech.",
    "At a limit the button is marked aria-disabled but stays pressable, so a press there plays the bump instead of doing nothing silently.",
    "Hold a button and it repeats after a short wait.",
    "The strip of units is aria-hidden; the value is announced through the spin button.",
  ],
  reducedMotion:
    "Units appear and go at once, all together on a bigger step, and the strip doesn't bump at a limit.",
  clip:
    "6 s loop on a table booking: 2 to 5 guests a press at a time (each unit buds off the last and fuses in), " +
    "a press at the limit (the bar bumps), then back down to 3 as units melt into their neighbours.",
  files: [
    "components/stepper/stepper.tsx",
    "components/stepper/stepper.css",
    "engines/stepper.js",
    "core/spring.js",
    "core/filter.js",
    "core/lifecycle.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
