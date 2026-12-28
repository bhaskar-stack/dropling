# Sortable List

Reorder by dragging: the rest make room as you carry an item, so you see where it will land.

```bash
npx shadcn@latest add https://dropling.live/r/sortable-list.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { SortableList, type SortableItem } from "@/dropling/components/sortable-list/sortable-list";

/* name is what's read out; content is what's shown, if it's more than the name */
export function Stops() {
  const [stops, setStops] = useState<SortableItem[]>([
    { id: "cafe", name: "Coffee" },
    { id: "museum", name: "Museum" },
    { id: "lunch", name: "Lunch by the river" },
  ]);
  return <SortableList aria-label="Today's stops" value={stops} onValueChange={setStops} />;
}
```

## When to use

- Putting a short list in order: a route's stops, a ranking, steps, priorities.
- When the order is the point, and people need to see it while they change it.

**Not for:** Sorting into groups (use Chip Group), or filing things away (use Drop Target).

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `value` | `{ id: string; name: string; content?: ReactNode }[]` | – | Controlled: the rows in order. Pair it with onValueChange. name is read out. |
| `defaultValue` | `same as value` | – | Starting rows when uncontrolled. |
| `onValueChange` | `(value) => void` | – | Every move: the rows in their new order. |
| `disabled` | `boolean` | `false` | Shows the order; can't be changed. |
| `aria-label / aria-labelledby` | `string` | – | Names the list. |

## Keyboard

- **Tab:** Into the list: one stop.
- **↑ ↓ / Home / End:** Walk the rows.
- **Space / Enter:** Pick the row up, or put it down.
- **↑ ↓ / Home / End (picked up):** Move it up or down, or to the top or bottom.
- **Escape (picked up):** Put it back where it was.

## Accessibility

- A list of buttons, each named with its place ("Sintra, 4 of 5"), described with how to move it, aria-pressed while picked up.
- Every pick up, move and put down is announced with the new place.
- Keyboard focus is the kit's focus bead and turns the grip to the accent, never a ring; a row picked up rises a little.

## Reduced motion

Rows are simply in their new order; no glide, lean or neck.
