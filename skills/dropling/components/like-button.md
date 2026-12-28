# Like Button

A heart that throws your like into the total, so you see the number go up because of you.

```bash
npx shadcn@latest add https://dropling.live/r/like-button.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { LikeButton } from "@/dropling/components/like-button/like-button";

/* count is everyone else's; yours is added to it */
export function PhotoLikes({ others }: { others: number }) {
  const [liked, setLiked] = useState(false);
  return <LikeButton aria-label="Like this photo" count={others} liked={liked} onLikedChange={setLiked} />;
}
```

## When to use

- Liking a post, a photo, a comment or a song, with or without a count.
- Saving something as a favourite, when a heart is how your app says it.

**Not for:** Picking one of several reactions (use Reaction Picker), a score (use Rating), or a setting (use Switch).

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `liked` | `boolean` | – | Whether you like it, controlled. Pair it with onLikedChange. |
| `defaultLiked` | `boolean` | `false` | Whether you like it to start with, when uncontrolled. |
| `onLikedChange` | `(liked: boolean) => void` | – | Called as soon as it's pressed, before the number on screen changes. |
| `count` | `number` | – | Everyone else's likes. The number shows it with yours added. Leave it out for a heart on its own. |
| `format` | `(total: number) => string` | `1,234` | How the number is written, for "1.2K" and the like. It's read out in full either way. |
| `size` | `number` | `22` | The heart's width in px. The number is sized to match, and the button is never smaller than 36px. |
| `sparkles` | `"none" \| "few" \| "many"` | `by size` | How much it sparkles when you like. By size: none under 20px, where a list of them would be busy, a few up to 64px, and more, finer ones above that. |
| `disabled` | `boolean` | `false` | Shows the heart and the count, but can't be pressed or focused. |
| `aria-label` | `string` | `"Like"` | Names what's being liked ("Like Jonas's photo"). The count is added to it. |

## Keyboard

- **Enter / Space:** Like it, or take the like back.

## Accessibility

- A button with aria-pressed, so it's read as pressed or not, and its name stays the same.
- The count is part of the name ("Like Jonas's photo, 666 likes") and is right the moment you press, without waiting for the drop.
- Liked is a solid heart and not liked is a hollow one, so it doesn't rest on colour.
- Keyboard focus is a soft tint behind the button, in place of the kit's usual focus drop, which would look like a second like.
- The heart, its face, the drop and the sparkles are aria-hidden and take no pointer events.

## Reduced motion

The heart is filled or hollow at once and the number changes with it: no face, no drop and no sparkles.
