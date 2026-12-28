# Select

One choice from a list that opens out of its trigger; your pick goes back into it, so you see it was taken.

```bash
npx shadcn@latest add https://dropling.live/r/select.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { Select } from "@/dropling/components/select/select";

export function Country() {
  const [country, setCountry] = useState<string | null>(null);
  return (
    <Select
      aria-label="Country"
      placeholder="Choose a country"
      options={[{ value: "pt", label: "Portugal" }, { value: "es", label: "Spain" }, { value: "fr", label: "France" }]}
      value={country}
      onValueChange={setCountry}
    />
  );
}
```

## When to use

- Picking one option from a list too long to show at once.
- Forms, filters and sort orders.

**Not for:** Two to five options: show them all with Segmented Control or Radio Group.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `options` | `{ value: string; label: string; disabled?: boolean }[]` | – | The choices, in order. Disabled ones are shown but skipped. |
| `value` | `string \| null` | – | Controlled value. Pair it with onValueChange; null for nothing chosen. |
| `defaultValue` | `string` | – | Starting value when uncontrolled. |
| `onValueChange` | `(value: string) => void` | – | Every new pick, by pointer or key. |
| `placeholder` | `string` | `"Choose…"` | Shown while nothing is chosen. |
| `disabled` | `boolean` | `false` | Can't be opened or focused. |
| `name` | `string` | – | Submits the value with a form. |
| `id` | `string` | – | On the trigger, for a <label htmlFor> elsewhere. |
| `aria-label / aria-labelledby` | `string` | – | Names the field, and its list. |

## Keyboard

- **Enter / Space / ↓ / ↑:** Open, on the chosen option (or the first). Open: Enter or Space picks the one you're on.
- **↓ ↑:** Move to the next or previous option, skipping disabled ones.
- **Home / End:** The first or last option (and open, if closed).
- **Page Up / Page Down:** Ten options up or down.
- **Letters:** Jump to the next option that starts with what you type.
- **Alt + ↑:** Pick the one you're on and close.
- **Escape:** Close without changing the value.
- **Tab:** Pick the one you're on, close, and move on.

## Accessibility

- It's a select-only combobox, as the WAI-ARIA pattern describes: a <button role="combobox"> with aria-expanded, aria-controls and aria-haspopup="listbox".
- Focus stays on the trigger while the list is open; aria-activedescendant points at the option you're on, and the list scrolls to keep it in view.
- The list is role="listbox" with role="option" children, aria-selected on the chosen one and aria-disabled on any that can't be picked. It's hidden while closed.
- Name it with aria-labelledby pointing at a visible label (the list is named the same way), or with aria-label.
- The surfaces and the ink are drawn in aria-hidden layers; all the text is real.

## Reduced motion

The menu appears and goes at once, with no drip, neck, wobble or stagger; the ink moves straight to the option you're on, a pick isn't carried up into the trigger, and the value changes without melting.
