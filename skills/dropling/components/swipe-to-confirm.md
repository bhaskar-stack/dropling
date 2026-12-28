# Swipe to Confirm

For an action that shouldn't happen by accident: drag the thumb all the way to confirm.

```bash
npx shadcn@latest add https://dropling.live/r/swipe-to-confirm.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { SwipeToConfirm } from "@/dropling/components/swipe-to-confirm/swipe-to-confirm";

export function PlaceOrder({ onOrder }: { onOrder: () => void }) {
  const [placed, setPlaced] = useState(false);
  return (
    <SwipeToConfirm
      label="Swipe to order"
      confirmedLabel="Order placed"
      confirmed={placed}
      onConfirm={() => { setPlaced(true); onOrder(); }}
    />
  );
}
```

## When to use

- Actions that should take deliberate effort: paying, deleting, sending.
- Touch screens, where a stray tap is easy.

**Not for:** Everyday actions: a button is quicker.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `label` | `string` | `"Swipe to confirm"` | What the track says: the action ("Swipe to pay €24.90"). It's the button's accessible name. |
| `confirmedLabel` | `string` | `"Confirmed"` | What it says once confirmed ("Paid"). It's announced too, so a toast saying the same would be heard twice. |
| `confirmed` | `boolean` | – | Controlled state. Pair it with onConfirm; set it back to false to undo. |
| `defaultConfirmed` | `boolean` | `false` | Starting state when uncontrolled. |
| `onConfirm` | `() => void` | – | Called once, the moment it's confirmed, by any of the three ways in. |
| `disabled` | `boolean` | `false` | Not focusable, and can't be swiped. |
| `id` | `string` | – | On the track's button. |
| `aria-describedby` | `string` | – | Points at more context ("Charged to the card ending 4242"), added to the built-in hint. |

## Keyboard

- **Tab:** Move focus to the track, or past it.
- **Enter / Space:** Confirm: the thumb is carried across and swallowed.

## Accessibility

- The track is a native <button> named by its visible label, with a hint ("Drag to the end, press and hold, or press Enter") as its description.
- Dragging isn't the only way in: pressing and holding anywhere on the track carries the thumb across by itself, and Enter, Space or assistive tech's click confirm straight away.
- A plain tap only nudges the thumb, so a stray tap can't commit.
- Once confirmed the button stays focusable with aria-disabled, its name becomes the confirmed label, and a status region announces it.
- The thumb, the end and the icons are drawn in an aria-hidden layer.

## Reduced motion

The thumb still follows a drag, but it goes home, and is taken in, without springing: no arm, stretch, swallow or pop. The labels swap without fading.
