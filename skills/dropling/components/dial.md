# Dial

A stepped dial: each stop holds until you turn past it, so you feel every step.

```bash
npx shadcn@latest add https://dropling.live/r/dial.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { Dial } from "@/dropling/components/dial/dial";

/* values are strings: a dial turns through named stops, not a run of numbers */
const HEATS = ["Off", "Low", "Medium", "High"].map((label) => ({ value: label.toLowerCase(), label }));

export function Hob() {
  const [heat, setHeat] = useState("low");
  return <Dial aria-label="Hob heat" stops={HEATS} value={heat} onValueChange={setHeat} />;
}
```

## When to use

- A handful of settings with an order, picked by turning: an oven's modes and temperature, a timer's minutes, a thermostat.
- Where the control should feel physical, each stop a click: put a knob on the face and it turns with the marker.
- A value something else moves too: a timer you wind round and let go of runs itself back down (position), a room catches up with its thermostat (ghost).

**Not for:** A free number with no stops (use Slider), or choices with no order (use Radio Group or Segmented Control).

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `stops` | `{ value: string; label: string; icon?: ReactNode; firm?: boolean }[]` | – | The stops, in order round the dial. Two or more. The label is read out; an icon shows round the dial in its place. A firm stop holds on harder (you turn further before it lets go) and has a bigger pip: every fifth minute of a timer, a mixer's 0. |
| `value` | `string` | – | Controlled stop, by its value. Pair it with onValueChange. |
| `defaultValue` | `string` | `the first stop` | Starting stop when uncontrolled. |
| `onValueChange` | `(value: string, stop) => void` | – | Every new stop, by turning, tapping or keys. |
| `sweep` | `number` | `270` | Degrees the stops spread over, centred on the top. |
| `start` | `number` | `-sweep / 2` | Where the first stop sits, in degrees clockwise from the top, if not centred. 0 with a sweep of 360 is a full ring from the top that winds like a timer's knob: turned past its last stop, it strains against it rather than jumping to the first. |
| `onCommit` | `(value: string) => void` | – | A turn ended: the pointer let go. A timer starts here. |
| `position` | `number` | – | A place between stops to show instead of the value (12.5 is half way from 12 to 13): a timer running down. The marker glides there clinging to nothing, and lands on the value with a bounce once this goes back to undefined. |
| `cap` | `boolean` | `true` | A knob in the middle, standing up out of a well: a ridged edge and a pointer that turns with the marker. Nothing sits on it unless you pass children. Turn it off to draw your own knob (give it the class dl-dial-knob and it turns too). |
| `ghost` | `number` | – | Where things are now, as a place between stops: a room's temperature. A hollow bead of its own, with drops running along the groove from it into the marker while they're apart. |
| `fill` | `boolean` | `true` | Fill the groove from the first stop up to the marker. Leave it on for amounts (a timer, a speed); turn it off for modes, where further round isn't more. |
| `fillFrom` | `string` | `the first stop` | The stop the fill starts from: the middle one for a dial that goes both ways (a mixer's ±dB). |
| `showLabels` | `boolean \| (stop, index) => boolean` | `true` | Show the stops' labels round the dial: all, none, or the ones this picks (just the ends and the middle of thirteen). |
| `children` | `ReactNode \| (stop) => ReactNode` | `the stop's label` | What sits in the middle of the face. Give an element the class dl-dial-knob and it turns with the marker (it rotates by --dl-dial-turn). |
| `getValueText` | `(stop) => string` | `the label` | What's read out for a stop ("15 minutes"). |
| `name` | `string` | – | Submits the stop's value with a form. |
| `disabled` | `boolean` | `false` | Can't be turned or focused. |
| `aria-label / aria-labelledby` | `string` | – | Names the dial. |

## Keyboard

- **Tab:** Move focus to the dial. It's one stop.
- **→ ↑ / ← ↓:** The next or the previous stop. Stops at the ends.
- **Page Up / Page Down:** Two stops at a time.
- **Home / End:** The first or the last stop.

## Accessibility

- It's a slider: role="slider" on the face, with the stop's number as aria-valuenow and its label (or getValueText) as aria-valuetext.
- Name it with aria-label or aria-labelledby ("Fan speed").
- The labels round the dial are for pointers and are hidden from screen readers; the slider reads out the stop.
- Pressing anywhere on the dial picks the nearest stop and focuses the slider; the turn follows the pointer round, captured, so it can leave the dial.
- The marker and its groove are aria-hidden.

## Reduced motion

The marker and its fill move straight to the stop, with no pull, neck or squash; a running timer's marker follows the time with no spring and lands without a bounce, and no drops run from the ghost.
