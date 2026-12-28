# Toggle Group

Neighbouring picks fuse into one band, like Monday to Wednesday in a week.

```bash
npx shadcn@latest add https://dropling.live/r/toggle-group.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { ToggleGroup } from "@/dropling/components/toggle-group/toggle-group";

export function RepeatDays() {
  const [days, setDays] = useState<string[]>(["mon", "tue"]);
  return (
    <ToggleGroup
      aria-label="Repeat on"
      items={[
        { value: "mon", label: "M", ariaLabel: "Monday" },
        { value: "tue", label: "T", ariaLabel: "Tuesday" },
        { value: "wed", label: "W", ariaLabel: "Wednesday" },
      ]}
      value={days}
      onValueChange={setDays}
    />
  );
}
```

## When to use

- Picking any number of a few short options that sit in a row: days of the week, text styles, filters.
- When which ones sit together matters, so seeing a run as one helps.

**Not for:** Exactly one of a few (use Segmented Control), or a long list (use Checkbox List).

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `items` | `{ value: string; label: ReactNode; ariaLabel?: string; disabled?: boolean }[]` | – | The buttons, in order. Give a letter or an icon an ariaLabel. |
| `value` | `string[]` | – | Controlled: the values that are on. Pair it with onValueChange. |
| `defaultValue` | `string[]` | `[]` | Starting values when uncontrolled. |
| `onValueChange` | `(value: string[]) => void` | – | Every change, in the items' order. |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | A row, or a column of full-width rows; the arrows follow. |
| `disabled` | `boolean` | `false` | Shows what's on; can't be changed. |
| `aria-label / aria-labelledby` | `string` | – | Names the group. |

## Keyboard

- **Tab:** Into the row, on the last button you were on, and out again.
- **← → / Home / End:** Move along the row (↑ ↓ in a column), skipping disabled buttons.
- **Space / Enter:** Press or release the button you're on.

## Accessibility

- A role="group" of real buttons with aria-pressed; the row is one Tab stop, with roving focus inside.
- Keyboard focus is the kit's focus bead (a drop of ink hanging from it, stretching to the next on a neck), never a ring.
- The ink is drawn in an aria-hidden layer; the buttons and their labels are real.

## Reduced motion

Pressed buttons and the bands between them are simply there, with no pop or pinch.
