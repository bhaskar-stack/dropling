# Switch

On or off, with the change carried by the knob's move instead of a colour flip.

```bash
npx shadcn@latest add https://dropling.live/r/switch.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { Switch } from "@/dropling/components/switch/switch";

export function Wifi() {
  const [on, setOn] = useState(true);
  return (
    <label>
      Wi-Fi <Switch checked={on} onCheckedChange={setOn} />
    </label>
  );
}
```

## When to use

- On and off settings that take effect straight away.
- Preferences and feature toggles in a settings list.

**Not for:** Choices that wait for a Save button: use a checkbox (a Checkbox List with one option).

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `checked` | `boolean` | – | Controlled state. Pair it with onCheckedChange. |
| `defaultChecked` | `boolean` | `false` | Starting state when uncontrolled. |
| `onCheckedChange` | `(checked: boolean) => void` | – | Every flip, by pointer or key. |
| `disabled` | `boolean` | `false` | Not focusable and can't be flipped. |
| `size` | `"sm" \| "md"` | `"md"` | md (52 × 30) beside a label with a hint under it; sm (about 35 × 20) beside a single line of text. |
| `name` | `string` | – | Submits value with a form while it's on, like a checkbox. |
| `value` | `string` | `"on"` | What's submitted under name. |
| `id` | `string` | – | For a <label htmlFor> elsewhere on the page. |
| `aria-label / aria-labelledby` | `string` | – | Names the switch. A <label> around it, or pointing at its id, works too. |

## Keyboard

- **Space / Enter:** Flip it.
- **Tab:** Move focus to it, or past it.

## Accessibility

- It's a native <button> with role="switch" and aria-checked, so screen readers announce it as a switch that's on or off.
- Name it with a <label htmlFor> pointing at its id, or with aria-label or aria-labelledby.
- The knob is drawn in an aria-hidden layer; the state is announced through the button itself.
- Keyboard focus (only :focus-visible) deepens the track and shows kit's focus bead (a drop of ink hanging from it, stretching to the next on a neck), never a ring.

## Reduced motion

The knob moves straight to its new side, with no stretch, pinch or squash. The track still changes colour, without fading.
