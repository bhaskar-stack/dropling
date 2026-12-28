# Slider

The value grows out of the thumb, so you see where it comes from.

```bash
npx shadcn@latest add https://dropling.live/r/slider.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { Slider } from "@/dropling/components/slider/slider";

/* onValueChange runs as it moves; onValueCommit once, when it's let go */
export function Tip({ onSave }: { onSave?: (percent: number) => void }) {
  const [tip, setTip] = useState(15);
  return (
    <Slider
      aria-label="Tip"
      max={30}
      stops={[10, 15, 20]}
      value={tip}
      onValueChange={setTip}
      onValueCommit={onSave}
      formatValue={(v) => `${v}%`}
      getAriaValueText={(v) => `${v} percent`}
    />
  );
}
```

## When to use

- Values you tune by feel while you watch them: volume, price, size.
- A value that's used somewhere else on the page: with detach, it floats off toward it.

**Not for:** Choosing from a few fixed options: use Segmented Control.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `value` | `number` | – | Controlled value. Pair it with onValueChange. |
| `defaultValue` | `number` | `min` | Starting value when uncontrolled. |
| `min` | `number` | `0` | The lowest value. |
| `max` | `number` | `100` | The highest value. |
| `step` | `number` | `1` | Values snap to this. Arrows move by one step, Page Up and Page Down by ten. |
| `onValueChange` | `(value: number) => void` | – | Every time the stepped value changes, while dragging or by key. |
| `onValueCommit` | `(value: number) => void` | – | When a value is let go, or set by a key. |
| `formatValue` | `(value: number) => ReactNode` | – | What the bubble shows. Defaults to the number. It shows only while the slider's in use, so put the value in text beside it if it has to be read at rest. |
| `getAriaValueText` | `(value: number) => string` | – | What a screen reader says, when the number alone isn't enough. |
| `stops` | `number[]` | – | Magnetic values: they pull the thumb onto them, with a squash as it lands. |
| `marks` | `{ value, label?, major? }[]` | – | Ticks under the track, with optional labels. |
| `segments` | `number[]` | – | Values where the track breaks into chapters. |
| `detach` | `boolean` | `false` | On release, the bubble pinches off and floats away instead of sinking back. |
| `onDetach` | `() => void` | – | The detached bubble is gone. Show the value arriving where it's used. |
| `disabled` | `boolean` | `false` | Not focusable; no bubble. |
| `name` | `string` | – | Submits the value with a form. |
| `aria-label / aria-labelledby` | `string` | – | Names the slider. |
| `--dl-slider-width` | `CSS length` | `300px` | Its width; 100% fills the container. The thumb hangs half its own width past each end. |

## Keyboard

- **← ↓ / → ↑:** One step down / up. The bubble rises while keys are pressed.
- **Page Down / Page Up:** Ten steps down / up.
- **Home / End:** To the minimum / maximum.

## Accessibility

- The root is a focusable element with role="slider", aria-valuemin, aria-valuemax and aria-valuenow, plus aria-valuetext from getAriaValueText.
- Give it a name with aria-label or aria-labelledby.
- The goo layer, the bubble label and the ruler are aria-hidden. The value is announced through the slider itself.
- Keyboard focus is the kit's focus bead (a drop of ink hanging from it), never a ring.

## Reduced motion

The thumb and bubble move straight to their places, with no trailing, squash or float-away. The bubble still appears while you drag or press keys, so the value stays visible.
