# Reaction Picker

Quick reactions from one button; your pick replaces the old one, with no menu to close.

```bash
npx shadcn@latest add https://dropling.live/r/reaction-picker.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { ReactionPicker } from "@/dropling/components/reaction-picker/reaction-picker";

/* count is everyone else's; yours is added to it */
export function PostReactions({ others }: { others: number }) {
  const [mine, setMine] = useState<string | null>(null);
  return <ReactionPicker count={others} value={mine} onValueChange={setMine} />;
}
```

## When to use

- Reacting to a message, a post or a comment with one of a few emoji.
- A team's own quick responses on an update: ship it, looking, done.

**Not for:** Choosing from many emoji (use a full emoji picker), or a score (use Rating).

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `reactions` | `{ value: string; label: string; emoji: ReactNode }[]` | `Like, Love, Haha, Wow, Sad, Thanks` | The row, in order. The label is read out and shown over the one you're on. Five or six fit a phone. |
| `value` | `string \| null` | – | Your reaction, controlled: a reaction's value, or null for none. Pair it with onValueChange. |
| `defaultValue` | `string \| null` | `null` | Your reaction to start with, when uncontrolled. |
| `onValueChange` | `(value: string \| null) => void` | – | Every change to your reaction: a new one, or null when you pick yours again to take it back. |
| `count` | `number` | `0` | Everyone else's reactions. The button shows it with yours added. |
| `disabled` | `boolean` | `false` | Shows the count, but can't be opened or focused. |
| `aria-label` | `string` | `"React"` | Names the button by what's being reacted to ("React to Maya's message"). Your reaction and the count are added to it. |

## Keyboard

- **Enter / Space:** Open the row (or close it). Open: pick the reaction you're on.
- **↑ / ↓:** Open the row, on your reaction or the first.
- **← →:** The previous or next reaction.
- **Home / End:** The first or last reaction.
- **Esc:** Close without picking.

## Accessibility

- The button keeps focus while the row is open and points at the reaction you're on with aria-activedescendant; the row is a horizontal listbox, and yours is aria-selected.
- The button's name says what it's for, your reaction and the count ("React to Maya's message, your reaction: Love, 4 reactions"); the emoji themselves are hidden, and each reaction is read by its label.
- Resting the mouse on the button opens the row too, but nothing needs hover: a press opens it, on touch as well.
- The goo surface is aria-hidden and takes no pointer events.

## Reduced motion

The row is simply there, the reaction you're on is a little bigger without lifting, and a pick changes the button at once, with no toss, bounce or gather.
