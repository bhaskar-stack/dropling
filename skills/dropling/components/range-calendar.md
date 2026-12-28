# Range Calendar

The days in a range fuse into one band as you go, wrapping from one week to the next.

```bash
npx shadcn@latest add https://dropling.live/r/range-calendar.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { RangeCalendar } from "@/dropling/components/range-calendar/range-calendar";

export function Stay() {
  const [stay, setStay] = useState<{ start: Date; end: Date } | null>(null);
  return <RangeCalendar aria-label="Your stay" min={new Date()} value={stay} onValueChange={setStay} />;
}
```

## When to use

- Picking a span of days where the calendar is the main thing on screen: booking leave, a report's period, a stay.
- When seeing the month the whole time helps: weekends, closed days, what's free.

**Not for:** A range in a form among other fields (use Date Picker with mode="range", which folds into a field), or one date.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `value` | `{ start: Date; end: Date } \| null` | – | Controlled: the span. Pair it with onValueChange. |
| `defaultValue` | `{ start: Date; end: Date } \| null` | – | Starting span when uncontrolled. |
| `onValueChange` | `(value: { start: Date; end: Date }) => void` | – | Once both ends are picked; start is always the earlier. |
| `min / max` | `Date` | – | The first and last days that can be picked; the month buttons stop there. |
| `isDateUnavailable` | `(date: Date) => boolean` | – | Days that can't be picked, such as closed days. |
| `weekStartsOn` | `0–6` | `1` | The first column: 1 is Monday, 0 Sunday. |
| `locale` | `string` | `"en-GB"` | The month and weekday names, and the order of the dates. |
| `disabled` | `boolean` | `false` | Shows the span; can't be changed. |
| `name` | `string` | – | Sends the span with a form, as start/end in YYYY-MM-DD. |
| `aria-label / aria-labelledby` | `string` | – | Names the calendar. |

## Keyboard

- **Tab:** The month buttons, then the days (one stop), then on through the page.
- **← → ↑ ↓:** The day before or after, or the same day a week before or after; past the month's edge, the grid slides to the next.
- **Home / End:** The first or last day of the week.
- **Page Up / Page Down:** The same day a month before or after. With Shift, a year.
- **Enter / Space:** The first is the start, and the band follows the keys; the second is the end.
- **Escape:** Let go of a half-picked span; the one before comes back.

## Accessibility

- A group named by its label (or its month); the month is announced politely as it changes.
- The days are a grid; each day is a gridcell named by its full date, with aria-selected on every day of the span, aria-current="date" on today and aria-disabled on any that can't be picked.
- Focus is a tint on the day, never a ring.

## Reduced motion

The band and the ends are simply there; the months change without sliding.
