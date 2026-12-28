# Rating

A star score where one star travels to the value, so the score reads as a single move.

```bash
npx shadcn@latest add https://dropling.live/r/rating.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { Rating } from "@/dropling/components/rating/rating";

export function RateStay() {
  const [stars, setStars] = useState(0);
  return <Rating aria-label="Rate your stay" value={stars} onValueChange={setStars} clearable />;
}
```

## When to use

- Giving a score out of five: reviews, feedback, a quick reaction.

**Not for:** Showing an average nobody can change: show the number.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `value` | `number` | – | Controlled score, 0 for none. Pair it with onValueChange. |
| `defaultValue` | `number` | `0` | Starting score when uncontrolled. |
| `max` | `number` | `5` | How many stars. |
| `onValueChange` | `(value: number) => void` | – | Every new score, by pointer or key. |
| `clearable` | `boolean` | `false` | Pressing the chosen star again clears the score to 0. |
| `getLabel` | `(value: number, max: number) => string` | `"3 stars"` | Each star's accessible name. |
| `name` | `string` | – | Submits the score with a form. |
| `disabled` | `boolean` | `false` | Turns every star off. |
| `aria-label / aria-labelledby` | `string` | – | Names the rating. |

## Keyboard

- **Tab:** Move focus to the chosen star (or the first, with no score yet), or past the stars. The row is one stop.
- **← → ↑ ↓:** Choose a star lower or higher. Wraps at the ends; with no score yet, the first arrow picks one star.
- **Home / End:** Choose the lowest or highest score.
- **Space / Enter:** Choose the focused star, or clear it if it's chosen and the rating is clearable.

## Accessibility

- It's a radio group: role="radiogroup" with a <button role="radio"> per star, named "1 star", "2 stars" and so on (getLabel to change it).
- Name the group with aria-label or aria-labelledby ("Rate this recipe").
- Only one star is in the tab order (a roving tabindex); the arrows choose as they move, the way native radios do.
- Hovering previews a score by tinting the outlines, for mouse pointers only; touch and keys never show a preview that isn't the score.
- The fill is aria-hidden; the score is announced through the stars themselves.

## Reduced motion

The star moves straight to the new score and the stars fill or empty at once, with no stretch, neck or pops.
