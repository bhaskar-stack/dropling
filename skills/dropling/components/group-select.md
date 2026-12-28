# Group Select

Pick seats or slots that must stay together: they move as one, and the group grows or shrinks a seat at a time.

```bash
npx shadcn@latest add https://dropling.live/r/group-select.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { GroupSelect } from "@/dropling/components/group-select/group-select";

/* null leaves a gap, such as an aisle */
const ROWS = ["A", "B", "C"].map((row) => [1, 2, null, 3, 4].map((n) => (n ? { id: `${row}${n}`, label: `${row}${n}`, disabled: row === "A" && n === 1 } : null)));

export function Seats() {
  const [picked, setPicked] = useState<string[]>([]);
  return (
    <>
      <GroupSelect aria-label="Pick two seats together" rows={ROWS} rowLabels={["A", "B", "C"]} size={2} onValueChange={(_, seats) => setPicked(seats)} />
      <p>{picked.length ? picked.join(" and ") : "No seats yet"}</p>
    </>
  );
}
```

## When to use

- Choosing several neighbouring places at once: seats for a party, half-hours for a meeting, nights in a row.
- When they have to stay together, so moving one moves them all.

**Not for:** Picks that needn't sit together (use Toggle Group or Checkbox List), or a span of days (use Range Calendar).

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `rows` | `({ id: string; label: string; name?: string; disabled?: boolean } \| null)[][]` | – | The seats, row by row; null is a gap such as an aisle. disabled is taken; name is read out. |
| `rowLabels` | `string[]` | – | Shown at the start of each row. |
| `size` | `number` | – | How many go together. Change it (with a Stepper, say) and a seat buds or melts. |
| `value` | `string \| null` | – | Controlled: the seat the group starts from. Pair it with onValueChange. |
| `defaultValue` | `string \| null` | – | Starting seat when uncontrolled. |
| `onValueChange` | `(anchor: string, seats: string[]) => void` | – | Every change: where it starts, and every seat in it. |
| `disabled` | `boolean` | `false` | Shows what's chosen; can't be changed. |
| `aria-label` | `string` | – | Names the seats. |

## Keyboard

- **Tab:** Onto the group's first seat: one stop.
- **← →:** Move the group along the row, skipping seats that are taken.
- **↑ ↓:** Move it to the nearest place it fits in the row above or below.
- **Enter / Space:** On any seat: move the group there.

## Accessibility

- A group of buttons, aria-pressed on the chosen seats; each is named ("Row E, seat 4") and taken seats are disabled.
- Every move is announced ("Row E, seat 4 to Row E, seat 6."), and so is a place the group doesn't fit.
- Keyboard focus is the kit's focus bead (a drop of ink hanging from it, stretching to the next on a neck), never a ring.

## Reduced motion

The group is simply in its new place; seats appear and go without budding or melting.
