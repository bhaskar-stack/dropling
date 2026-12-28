# Drop Target

Drag and drop where targets show they can take the item before you let go.

```bash
npx shadcn@latest add https://dropling.live/r/drop-target.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { DropTarget } from "@/dropling/components/drop-target/drop-target";

const FILES = [
  { id: "lease", name: "Lease.pdf", label: "Lease.pdf" },
  { id: "harbour", name: "Harbour.jpg", label: "Harbour.jpg" },
];

export function Sorter() {
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const count = (folder: string) => Object.values(placed).filter((f) => f === folder).length;
  return (
    <DropTarget
      aria-label="Sort your files"
      items={FILES.filter((f) => !placed[f.id])}
      targets={[
        { id: "home", label: "Home", count: count("home") },
        { id: "photos", label: "Photos", count: count("photos") },
      ]}
      onDrop={(item, target) => setPlaced((all) => ({ ...all, [item]: target }))}
    />
  );
}
```

## When to use

- Filing things into a few places: emails into folders, photos into albums, tasks onto people.
- When the places stay put and the things go into them, rather than being reordered.

**Not for:** Reordering a list (use Sortable List), sorting into groups you can see the contents of (use Chip Group), or files from the computer (use File Upload).

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `items` | `{ id: string; name: string; label: ReactNode; description?: ReactNode }[]` | – | What can be carried. name is read out. |
| `targets` | `{ id: string; label: string; icon?: ReactNode; count?: number }[]` | – | Where it can go. A count pops when it changes. |
| `onDrop` | `(item: string, target: string) => void` | – | After the swallow: take the item out of items (and bump the count). |
| `layout` | `"list" \| "grid"` | `"list"` | Rows, or a grid of square tiles such as photos. |
| `heading` | `ReactNode` | – | A title over the items; with it, the items sit in a frame. |
| `status` | `ReactNode` | – | A short status across from the heading, such as "4 to sort". |
| `empty` | `ReactNode` | `"All sorted"` | Shown when no items are left. |
| `disabled` | `boolean` | `false` | Nothing can be carried. |
| `aria-label` | `string` | – | Names the whole. |

## Keyboard

- **Tab:** Into the items: one stop.
- **↑ ↓ / Home / End:** Walk the items.
- **Space / Enter:** Pick the item up (the first target reaches for it), or drop it on the target reaching.
- **← → ↑ ↓ (picked up):** Pass the reach to the next or previous target.
- **Escape (picked up):** Put it back.

## Accessibility

- The items are buttons named by their name, then described by their second line and how to carry them; aria-pressed while picked up; the targets are a list.
- Every pick up, aim and drop is announced ("Invoice #4821 dropped in Archive.").
- The target being aimed at takes the accent; keyboard focus is the kit's focus bead (a drop of ink hanging from it, stretching to the next on a neck), never a ring.

## Reduced motion

No arm and no wobble; a dropped item is simply gone and the count changes.
