# Pagination Dots

Dots for a carousel or onboarding: the current one stretches toward the next, so you see which way you moved.

```bash
npx shadcn@latest add https://dropling.live/r/pagination-dots.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { PaginationDots } from "@/dropling/components/pagination-dots/pagination-dots";

const TIPS = ["Swipe a memo to delete it", "Hold a row to move it", "Pull down to refresh"];

/* pages count from 0 */
export function Tour() {
  const [page, setPage] = useState(0);
  return (
    <>
      <p>{TIPS[page]}</p>
      <PaginationDots aria-label="Tour" count={TIPS.length} value={page} onValueChange={setPage} />
    </>
  );
}
```

## When to use

- Carousels, galleries and onboarding steps.
- Showing where you are in a short sequence.

**Not for:** Many pages: use numbered pagination.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `count` | `number` | – | How many pages. |
| `value` | `number` | – | Controlled page, from 0. Pair it with onValueChange. |
| `defaultValue` | `number` | `0` | Starting page when uncontrolled. |
| `onValueChange` | `(page: number) => void` | – | Every new page, by pointer or key. |
| `getLabel` | `(page: number, count: number) => string` | `"Page 2 of 5"` | Each dot's accessible name. |
| `getControlsId` | `(page: number) => string` | – | The id of the panel each dot shows, for aria-controls. |
| `disabled` | `boolean` | `false` | Turns every dot off. |
| `aria-label / aria-labelledby` | `string` | – | Names the dots. |

## Keyboard

- **Tab:** Move focus to the current page's dot, or past the dots. The row is one stop.
- **← →:** Turn to the previous or next page. Wraps at the ends.
- **Home / End:** Turn to the first or last page.

## Accessibility

- It follows the tabbed carousel pattern: role="tablist" with a <button role="tab"> per page and aria-selected on the current one.
- Each dot is named by getLabel ("Page 2 of 5" by default), and getControlsId links it to its slide; give the slides role="tabpanel".
- Only the current dot is in the tab order (a roving tabindex); the arrows turn the page as they move.
- Each dot's target is 20 × 24, larger than the 8px dot.
- If the pages turn on their own, give people a way to pause, and stop while the carousel is hovered or focused.

## Reduced motion

The ink dot moves straight to the new page, with no stretch, neck or squash.
