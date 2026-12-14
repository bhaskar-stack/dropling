import type { DocsEntry } from "./types";

export const dialEntry: DocsEntry = {
  slug: "dial",
  title: "Dial",
  category: "Inputs",
  relationships: ["Letting go"],
  summary: "The marker clings to its stop as you turn, then lets go on a neck and snaps to the next.",
  whenToUse: [
    "A handful of settings with an order, picked by turning: an oven's modes and temperature, a timer's minutes, a thermostat.",
    "Where the control should feel physical, each stop a click: put a knob on the face and it turns with the marker.",
    "A value something else moves too: a timer running down lets go of each stop by itself.",
  ],
  notFor: "A free number with no stops (use Goo Slider), or choices with no order (use Radio Group or Segmented Control).",
  props: [
    { name: "stops", type: "{ value: string; label: string; icon?: ReactNode }[]", description: "The stops, in order round the dial. Two or more. The label is read out; an icon shows round the dial in its place." },
    { name: "value", type: "string", description: "Controlled stop, by its value. Pair it with onValueChange." },
    { name: "defaultValue", type: "string", default: "the first stop", description: "Starting stop when uncontrolled." },
    { name: "onValueChange", type: "(value: string, stop) => void", description: "Every new stop, by turning, tapping or keys." },
    { name: "sweep", type: "number", default: "270", description: "Degrees the stops spread over, centred on the top." },
    { name: "fill", type: "boolean", default: "true", description: "Fill the groove from the first stop up to the marker. Leave it on for amounts (a timer, a speed); turn it off for modes, where further round isn't more." },
    { name: "fillFrom", type: "string", default: "the first stop", description: "The stop the fill starts from: the middle one for a dial that goes both ways (a mixer's ±dB)." },
    { name: "showLabels", type: "boolean | (stop, index) => boolean", default: "true", description: "Show the stops' labels round the dial: all, none, or the ones this picks (just the ends and the middle of thirteen)." },
    { name: "children", type: "ReactNode | (stop) => ReactNode", default: "the stop's label", description: "What sits in the middle of the face. Give an element the class gk-dial-knob and it turns with the marker (it rotates by --gk-dial-turn)." },
    { name: "getValueText", type: "(stop) => string", default: "the label", description: "What's read out for a stop (\"15 minutes\")." },
    { name: "name", type: "string", description: "Submits the stop's value with a form." },
    { name: "disabled", type: "boolean", default: "false", description: "Can't be turned or focused." },
    { name: "aria-label", type: "string", description: "Names the dial, unless aria-labelledby points at a visible label." },
  ],
  keyboard: [
    { keys: "Tab", action: "Move focus to the dial. It's one stop." },
    { keys: "→ ↑ / ← ↓", action: "The next or the previous stop. Stops at the ends." },
    { keys: "Page Up / Page Down", action: "Two stops at a time." },
    { keys: "Home / End", action: "The first or the last stop." },
  ],
  accessibility: [
    "It's a slider: role=\"slider\" on the face, with the stop's number as aria-valuenow and its label (or getValueText) as aria-valuetext.",
    "Name it with aria-label or aria-labelledby (\"Fan speed\").",
    "The labels round the dial are for pointers and are hidden from screen readers; the slider reads out the stop.",
    "Pressing anywhere on the dial picks the nearest stop and focuses the slider; the turn follows the pointer round, captured, so it can leave the dial.",
    "The marker and its groove are aria-hidden.",
  ],
  reducedMotion: "The marker and its fill move straight to the stop, with no pull, neck or squash.",
  clip:
    "8 s loop on the oven panel: the mode knob is turned, its grip turning with the glowing marker, which clings to Fan bake, " +
    "stretches out of it, then lets go and snaps to Top and bottom; a tap on 250° sends the temperature round its channel.",
  files: [
    "components/dial/dial.tsx",
    "components/dial/dial.css",
    "engines/dial.js",
    "core/spring.js",
    "core/filter.js",
    "core/lifecycle.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
