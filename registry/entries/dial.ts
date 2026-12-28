import type { DocsEntry } from "./types";

export const dialEntry: DocsEntry = {
  slug: "dial",
  title: "Dial",
  category: "Inputs",
  relationships: ["Letting go"],
  summary: "A stepped dial: each stop holds until you turn past it, so you feel every step.",
  whenToUse: [
    "A handful of settings with an order, picked by turning: an oven’s modes and temperature, a timer’s minutes, a thermostat.",
    "Where the control should feel physical, each stop a click: put a knob on the face and it turns with the marker.",
    "A value something else moves too: a timer you wind round and let go of runs itself back down (position), a room catches up with its thermostat (ghost).",
  ],
  notFor: "A free number with no stops (use Slider), or choices with no order (use Radio Group or Segmented Control).",
  props: [
    { name: "stops", type: "{ value: string; label: string; icon?: ReactNode; firm?: boolean }[]", description: "The stops, in order round the dial. Two or more. The label is read out; an icon shows round the dial in its place. A firm stop holds on harder (you turn further before it lets go) and has a bigger pip: every fifth minute of a timer, a mixer’s 0." },
    { name: "value", type: "string", description: "Controlled stop, by its value. Pair it with onValueChange." },
    { name: "defaultValue", type: "string", default: "the first stop", description: "Starting stop when uncontrolled." },
    { name: "onValueChange", type: "(value: string, stop) => void", description: "Every new stop, by turning, tapping or keys." },
    { name: "sweep", type: "number", default: "270", description: "Degrees the stops spread over, centred on the top." },
    { name: "start", type: "number", default: "-sweep / 2", description: "Where the first stop sits, in degrees clockwise from the top, if not centred. 0 with a sweep of 360 is a full ring from the top that winds like a timer’s knob: turned past its last stop, it strains against it rather than jumping to the first." },
    { name: "onCommit", type: "(value: string) => void", description: "A turn ended: the pointer let go. A timer starts here." },
    { name: "position", type: "number", description: "A place between stops to show instead of the value (12.5 is half way from 12 to 13): a timer running down. The marker glides there clinging to nothing, and lands on the value with a bounce once this goes back to undefined." },
    { name: "cap", type: "boolean", default: "true", description: "A knob in the middle, standing up out of a well: a ridged edge and a pointer that turns with the marker. Nothing sits on it unless you pass children. Turn it off to draw your own knob (give it the class dl-dial-knob and it turns too)." },
    { name: "ghost", type: "number", description: "Where things are now, as a place between stops: a room’s temperature. A hollow bead of its own, with drops running along the groove from it into the marker while they’re apart." },
    { name: "fill", type: "boolean", default: "true", description: "Fill the groove from the first stop up to the marker. Leave it on for amounts (a timer, a speed); turn it off for modes, where further round isn’t more." },
    { name: "fillFrom", type: "string", default: "the first stop", description: "The stop the fill starts from: the middle one for a dial that goes both ways (a mixer’s ±dB)." },
    { name: "showLabels", type: "boolean | (stop, index) => boolean", default: "true", description: "Show the stops’ labels round the dial: all, none, or the ones this picks (just the ends and the middle of thirteen)." },
    { name: "children", type: "ReactNode | (stop) => ReactNode", default: "the stop’s label", description: "What sits in the middle of the face. Give an element the class dl-dial-knob and it turns with the marker (it rotates by --dl-dial-turn)." },
    { name: "getValueText", type: "(stop) => string", default: "the label", description: "What’s read out for a stop (\"15 minutes\")." },
    { name: "name", type: "string", description: "Submits the stop’s value with a form." },
    { name: "disabled", type: "boolean", default: "false", description: "Can’t be turned or focused." },
    { name: "aria-label / aria-labelledby", type: "string", description: "Names the dial." },
  ],
  keyboard: [
    { keys: "Tab", action: "Move focus to the dial. It’s one stop." },
    { keys: "→ ↑ / ← ↓", action: "The next or the previous stop. Stops at the ends." },
    { keys: "Page Up / Page Down", action: "Two stops at a time." },
    { keys: "Home / End", action: "The first or the last stop." },
  ],
  accessibility: [
    "It’s a slider: role=\"slider\" on the face, with the stop’s number as aria-valuenow and its label (or getValueText) as aria-valuetext.",
    "Name it with aria-label or aria-labelledby (\"Fan speed\").",
    "The labels round the dial are for pointers and are hidden from screen readers; the slider reads out the stop.",
    "Pressing anywhere on the dial picks the nearest stop and focuses the slider; the turn follows the pointer round, captured, so it can leave the dial.",
    "The marker and its groove are aria-hidden.",
  ],
  reducedMotion: "The marker and its fill move straight to the stop, with no pull, neck or squash; a running timer’s marker follows the time with no spring and lands without a bounce, and no drops run from the ghost.",
  clip:
    "8 s loop on the oven panel: the mode knob is turned, its grip turning with the glowing marker, which clings to Fan bake, " +
    "stretches out of it, then lets go and snaps to Top and bottom; a tap on 250° sends the temperature round its channel.",
};
