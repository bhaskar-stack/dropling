# Chip Group

Chips grouped by kind; drag one onto another group to move it there.

```bash
npx shadcn@latest add https://dropling.live/r/chip-group.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { ChipGroup, type ChipSet } from "@/dropling/components/chip-group/chip-group";

export function Tables() {
  const [sets, setSets] = useState<ChipSet[]>([
    { id: "window", label: "Window table", chips: [{ id: "ana", label: "Ana" }, { id: "tom", label: "Tom" }] },
    { id: "garden", label: "Garden table", chips: [{ id: "mei", label: "Mei" }] },
  ]);
  return <ChipGroup aria-label="Seating" value={sets} onValueChange={setSets} />;
}
```

## When to use

- Sorting a few things into a few kinds: guests by their answer, tickets by state, people into teams.
- When which kind each one is in matters more than the order inside it.

**Not for:** Tags typed into a field (use Tag Input), or a long list sorted in order (use Sortable List).

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `value` | `{ id: string; label: string; chips: { id: string; label: string }[]; color?: string }[]` | – | Controlled: the groups and their chips. Pair it with onValueChange. color is a group's ink. |
| `defaultValue` | `same as value` | – | Starting groups when uncontrolled. |
| `onValueChange` | `(value) => void` | – | Every move: the groups as they now are. |
| `disabled` | `boolean` | `false` | Shows the groups; can't be changed. |
| `aria-label` | `string` | – | Names the whole. |

## Keyboard

- **Tab:** From group to group: one stop each.
- **← → / Home / End:** Walk the chips in a group.
- **Space / Enter:** Pick the chip up, or put it down.
- **← → (picked up):** Move it along its group.
- **↑ ↓ (picked up):** Move it to the end of the group before or after.
- **Escape (picked up):** Put it back where it was.

## Accessibility

- Each group is a role="group" named by its label; the chips are buttons, described with how to move them, aria-pressed while picked up.
- Every pick up, move and put down is announced with where the chip now is ("Ana moved. Maybe, 1 of 3.").
- Keyboard focus is the kit's focus bead (a drop of ink hanging from it, stretching to the next on a neck), never a ring; a chip picked up rises a little.

## Reduced motion

Chips are simply in their new place; the necks are there or not, with no stretch or growth.
