# Range Slider

A min and a max on one track; the thumbs join when they meet, so you can't lose one behind the other.

```bash
npx shadcn@latest add https://dropling.live/r/range-slider.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { RangeSlider } from "@/dropling/components/range-slider/range-slider";

export function PriceFilter({ onFilter }: { onFilter: (range: [number, number]) => void }) {
  const [price, setPrice] = useState<[number, number]>([40, 180]);
  return (
    <RangeSlider
      aria-label="Price"
      thumbLabels={["Lowest price", "Highest price"]}
      max={300}
      step={10}
      minGap={20}
      value={price}
      onValueChange={setPrice}
      onValueCommit={onFilter}
      formatValue={(v) => `£${v}`}
      getAriaValueText={(v) => `${v} pounds`}
    />
  );
}
```

## When to use

- Filtering by a range: price, dates, duration.
- When the gap between the two ends matters as much as the ends.

**Not for:** A single value: use Slider.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `value` | `[number, number]` | – | Controlled values, low then high. Pair it with onValueChange. |
| `defaultValue` | `[number, number]` | `[min, max]` | Starting values when uncontrolled. |
| `min` | `number` | `0` | The low end of the track. |
| `max` | `number` | `100` | The high end of the track. |
| `step` | `number` | `1` | Values snap to this; arrows move a thumb by it, Page Up/Down by ten of it. |
| `minGap` | `number` | `0` | The closest the two values may come. 0 lets the thumbs meet. |
| `onValueChange` | `(value: [number, number]) => void` | – | Every time either value changes, while dragging or by key. |
| `onValueCommit` | `(value: [number, number]) => void` | – | When a thumb is let go, or moved by a key. |
| `formatValue` | `(value: number, thumb: 0 \| 1) => ReactNode` | – | What the bubble shows. Defaults to the number. It shows only while the slider's in use, so put the value in text beside it if it has to be read at rest. |
| `getAriaValueText` | `(value: number, thumb: 0 \| 1) => string` | – | The spoken value, when the number alone isn't enough. |
| `thumbLabels` | `[string, string]` | `["Minimum", "Maximum"]` | Names for the two thumbs. |
| `marks` | `{ value: number; label?: ReactNode; major?: boolean }[]` | – | Ticks under the track; the ones inside the range light up. |
| `disabled` | `boolean` | `false` | Takes both thumbs out of the tab order and ignores the pointer. |
| `name` | `string` | – | Submits both values with a form, as two fields of this name. |
| `aria-label / aria-labelledby` | `string` | – | Names the range. |
| `--dl-range-slider-width` | `CSS length` | `300px` | Its width; 100% fills the container. The thumb hangs half its own width past each end. |

## Keyboard

- **Tab:** Move focus to the low thumb, then the high one.
- **← → ↑ ↓:** Move the focused thumb by one step. It stops at the other thumb (or minGap short of it).
- **Page Up / Page Down:** Move the focused thumb by ten steps.
- **Home / End:** Move the focused thumb as far down or up as it can go.

## Accessibility

- The root is a role="group" named by aria-label; each thumb is its own role="slider" with an aria-label (Minimum and Maximum by default).
- Each thumb's aria-valuemin and aria-valuemax follow the other thumb, so a screen reader hears how far it can actually go.
- Pressing the track moves the nearer thumb and focuses it; where both thumbs sit, the direction of the drag picks which one moves.
- The goo, the neck and the bubble are drawn in an aria-hidden layer; values are announced through the thumbs, with getAriaValueText for units.
- Keyboard focus is the kit's focus bead on the focused thumb (a drop of ink hanging from it), never a ring.

## Reduced motion

The thumbs move straight to their values, the neck appears and disappears without growing, stretching or melting, and nothing pops.
