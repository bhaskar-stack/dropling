# Segmented Control

A few options side by side, one chosen: the selection travels across, so you see where it went.

```bash
npx shadcn@latest add https://dropling.live/r/segmented-control.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { SegmentedControl } from "@/dropling/components/segmented-control/segmented-control";

export function ViewPicker() {
  const [view, setView] = useState("week");
  return (
    <SegmentedControl
      aria-label="Calendar view"
      options={[{ value: "day", label: "Day" }, { value: "week", label: "Week" }, { value: "month", label: "Month" }]}
      value={view}
      onValueChange={setView}
    />
  );
}
```

## When to use

- Switching between two to five views or modes of the same thing.
- Short labels that fit on one row.

**Not for:** Moving between pages or sections: use Tabs.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `options` | `{ value: string; label: ReactNode; disabled?: boolean; "aria-label"?: string }[]` | – | The choices, in order. Give an aria-label when the label is an icon. |
| `value` | `string` | – | Controlled value. Pair it with onValueChange. |
| `defaultValue` | `string` | `the first option that's on` | Starting value when uncontrolled. |
| `onValueChange` | `(value: string) => void` | – | Every new choice, by pointer or key. |
| `name` | `string` | – | Submits the value with a form. |
| `disabled` | `boolean` | `false` | Turns every option off. |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | A row, or a stacked column; the capsule travels, stretches and lets go along whichever way they run. |
| `aria-label / aria-labelledby` | `string` | – | Names the group. |

## Keyboard

- **Tab:** Move focus to the chosen option, or past the group. The group is one stop.
- **← → ↑ ↓:** Choose the next or previous option, skipping ones that are off. Wraps at the ends.
- **Home / End:** Choose the first or last option that's on.

## Accessibility

- It's a radio group: role="radiogroup" with a <button role="radio"> per option and aria-checked on the chosen one, so screen readers announce it as one of n.
- Name the group with aria-label or aria-labelledby; options whose label is an icon need their own aria-label.
- Only the chosen option is in the tab order (a roving tabindex); the arrows choose as they move, the way native radios do.
- The capsule is drawn in an aria-hidden layer behind the labels; the choice is announced through the options themselves.
- Keyboard focus (only :focus-visible) is the kit's focus bead (a drop of ink hanging from it, stretching to the next on a neck), never a ring.

## Reduced motion

The capsule moves straight to the new option, with no stretch, pinch or squash, and the labels change colour without fading.
