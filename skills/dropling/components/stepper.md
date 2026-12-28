# Stepper

A count you change by one, where each unit is visibly added or taken away instead of a number ticking over.

```bash
npx shadcn@latest add https://dropling.live/r/stepper.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { Stepper } from "@/dropling/components/stepper/stepper";

export function Guests() {
  const [guests, setGuests] = useState(2);
  return (
    <Stepper aria-label="Guests" min={1} max={8} value={guests} onValueChange={setGuests} getAriaValueText={(n) => `${n} ${n === 1 ? "guest" : "guests"}`} />
  );
}
```

## When to use

- Small counts changed one at a time: quantity, guests, seats.
- When the limits should be felt, not just greyed out.

**Not for:** Large or exact numbers: let people type them.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `value` | `number` | – | Controlled value. Pair it with onValueChange. |
| `defaultValue` | `number` | `min` | Starting value when uncontrolled. |
| `min` | `number` | `0` | The lowest value. |
| `max` | `number` | `10` | The highest value. |
| `step` | `number` | `1` | How much one press changes the value. |
| `onValueChange` | `(value: number) => void` | – | Every change, by button, hold or key. |
| `formatValue` | `(value: number) => ReactNode` | – | What the pill shows. Defaults to the number. |
| `getAriaValueText` | `(value: number) => string` | – | The spoken value, when the number alone isn't enough ("4 guests"). |
| `units` | `boolean` | `max <= 12` | Show the strip of units, one per count. |
| `unitLayout` | `"row" \| "pairs" \| "ring"` | `"row"` | How the units sit: a row, in twos, or round a table, a seat each. |
| `unitIcon` | `ReactNode` | – | A small picture on each unit (SVG content in a 16 × 16 box), so it reads as what it counts. It fades in once the unit has budded, and stays out of the goo. |
| `showSlots` | `boolean` | `false` | Show every place up to max, faintly, so the count reads against what it could be. |
| `disabled` | `boolean` | `false` | Turns the buttons and the keys off. |
| `name` | `string` | – | Submits the value with a form. |
| `aria-label / aria-labelledby` | `string` | – | Names the stepper. |

## Keyboard

- **Tab:** Move focus to the number. The buttons are for the pointer, so the stepper is one stop.
- **↑ → / ↓ ←:** Step up or down. At a limit the strip bumps.
- **Page Up / Page Down:** Step by a tenth of the range (at least one step).
- **Home / End:** Go to the lowest or highest value.

## Accessibility

- The number is a role="spinbutton" with aria-valuenow, aria-valuemin and aria-valuemax; use getAriaValueText for units ("4 guests").
- Name it with aria-label or aria-labelledby.
- The minus and plus buttons have labels (Decrease, Increase) and stay out of the tab order, as in the spin button pattern; they can still be activated by assistive tech.
- At a limit the button is marked aria-disabled but stays pressable, so a press there plays the bump instead of doing nothing silently.
- Hold a button and it repeats after a short wait.
- The strip of units is aria-hidden; the value is announced through the spin button.

## Reduced motion

Units appear and go at once, all together on a bigger step, and the strip doesn't bump at a limit.
