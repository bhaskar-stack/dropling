# Radio Group

One choice from a few: the dot moves from the old choice to the new, so you see what changed.

```bash
npx shadcn@latest add https://dropling.live/r/radio-group.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { RadioGroup } from "@/dropling/components/radio-group/radio-group";

export function Delivery() {
  const [speed, setSpeed] = useState("standard");
  return (
    <RadioGroup
      aria-label="Delivery"
      name="delivery"
      value={speed}
      onValueChange={setSpeed}
      options={[
        { value: "standard", label: "Standard", description: "3 to 5 days, free" },
        { value: "express", label: "Express", description: "Tomorrow, £6" },
      ]}
    />
  );
}
```

## When to use

- One choice from a few options that each need a line of detail: shipping, plans.
- Forms, where every option should stay in view.

**Not for:** Long lists: use Select.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `options` | `{ value: string; label: ReactNode; description?: ReactNode; disabled?: boolean }[]` | – | The choices, in order. A description adds a quieter second line. |
| `value` | `string \| null` | – | Controlled value; null for no choice yet. Pair it with onValueChange. |
| `defaultValue` | `string` | – | Starting value when uncontrolled. Leave it out to start with nothing chosen. |
| `onValueChange` | `(value: string) => void` | – | Every new choice, by pointer or key. |
| `orientation` | `"vertical" \| "horizontal"` | `"vertical"` | A column of options, or a row that wraps. |
| `name` | `string` | – | Submits the value with a form. |
| `required` | `boolean` | `false` | Marks the group as needing a choice (aria-required). |
| `disabled` | `boolean` | `false` | Turns every option off. |
| `aria-label / aria-labelledby` | `string` | – | Names the group. |

## Keyboard

- **Tab:** Move focus to the chosen option (or the first one, if none is chosen), or past the group. The group is one stop.
- **← → ↑ ↓:** Choose the next or previous option, skipping ones that are off. Wraps at the ends.
- **Home / End:** Choose the first or last option that's on.
- **Space / Enter:** Choose the focused option, when nothing is chosen yet.

## Accessibility

- It's a radio group: role="radiogroup" with a <button role="radio"> per option and aria-checked on the chosen one, so screen readers announce it as one of n.
- Each option is named by its label and described by its description (aria-labelledby and aria-describedby), so the second line is read as a hint, not part of the name.
- Name the group with aria-label or aria-labelledby.
- Only one option is in the tab order (a roving tabindex); the arrows choose as they move, the way native radios do.
- The rings and the dot are aria-hidden; the choice is announced through the options themselves. Keyboard focus is the kit's focus bead (a drop of ink beside the row, stretching to the next on a neck), never a ring.

## Reduced motion

The dot appears in the new ring at once, with no neck, melt or squash, and the first pick shows the dot without budding.
