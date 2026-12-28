# Checkbox List

Ticked neighbours fuse into one ribbon. Untick one and it pinches in two.

```bash
npx shadcn@latest add https://dropling.live/r/checkbox-list.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { CheckboxList } from "@/dropling/components/checkbox-list/checkbox-list";

export function Packing() {
  const [packed, setPacked] = useState<string[]>(["passport"]);
  return (
    <CheckboxList
      aria-label="Packing list"
      selectAll="Everything"
      options={[
        { value: "passport", label: "Passport" },
        { value: "charger", label: "Charger" },
        { value: "raincoat", label: "Raincoat", description: "Rain on Tuesday" },
      ]}
      value={packed}
      onValueChange={setPacked}
    />
  );
}
```

## When to use

- Picking several from a short list: notification types, filters, toppings.
- When the ticked options form a set you want people to see at a glance.

**Not for:** One choice from many: use Radio Group. Long lists: add search or use a multi-select.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `options` | `{ value: string; label: ReactNode; description?: ReactNode; disabled?: boolean }[]` | – | The options, in order. A description adds a quieter second line. |
| `value` | `string[]` | – | Controlled value: the ticked options. Pair it with onValueChange. |
| `defaultValue` | `string[]` | `[]` | Starting value when uncontrolled. |
| `onValueChange` | `(value: string[]) => void` | – | Every change, in the options' own order. |
| `selectAll` | `boolean \| ReactNode` | – | A row on top that ticks or clears every option at once, ticked, clear or mixed; true labels it "Select all". Options that are off keep what they had. |
| `name` | `string` | – | Submits each ticked value under this name with a form. |
| `disabled` | `boolean` | `false` | Turns every option off. |
| `aria-label / aria-labelledby` | `string` | – | Names the list. |

## Keyboard

- **Tab / Shift+Tab:** Move between the options; each is a stop, as checkboxes are.
- **Space:** Tick or untick the focused option. On select all, tick the rest or clear them all.

## Accessibility

- Each option is a <button role="checkbox"> with aria-checked, labelled by its label and described by its description.
- Select all is aria-checked="mixed" when some are ticked, and points at the options it controls with aria-controls.
- The list is a role="group"; name it with aria-label or aria-labelledby.
- Enter does nothing on an option, as on a native checkbox, so it can't untick something by accident while submitting.
- The ink is aria-hidden; the state is each option's aria-checked.

## Reduced motion

Boxes fill and empty at once, the ribbon joins and parts at once, and select all fills every box together.
