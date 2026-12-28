# Date Picker

A date or a range, picked in a calendar that opens out of its field; a range reads as one band across the weeks.

```bash
npx shadcn@latest add https://dropling.live/r/date-picker.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { DatePicker } from "@/dropling/components/date-picker/date-picker";

export function Appointment() {
  const [day, setDay] = useState<Date | null>(null);
  return (
    <DatePicker
      aria-label="Appointment day"
      value={day}
      onValueChange={setDay}
      isDateUnavailable={(date) => date.getDay() === 0}
    />
  );
}

/* mode="range" picks a start and an end, and changes the value's type to match */
export function Stay() {
  const [stay, setStay] = useState<{ start: Date; end: Date } | null>(null);
  return <DatePicker mode="range" aria-label="Your stay" value={stay} onValueChange={setStay} />;
}
```

## When to use

- One date: a table booking, a due date, a date of birth.
- A range, with mode="range": a stay, a trip, a report's period.
- When the days around it matter, so seeing the month helps: weekends, closed days, what's free.

**Not for:** A date people know by heart and would rather type, or a range that should stay on the page (Range Calendar).

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `mode` | `"single" \| "range"` | `"single"` | One date, or a range: the first press is the start, the second the end (either way round). Picking one day twice gives a range that starts and ends on it, so check for that where a stay needs a night. |
| `value` | `Date \| null · { start: Date; end: Date } \| null` | – | Controlled value (a range in range mode). Pair it with onValueChange; null for none. |
| `defaultValue` | `Date \| null · { start: Date; end: Date } \| null` | `null` | Starting value when uncontrolled. |
| `onValueChange` | `(value: Date) => void · (value: { start: Date; end: Date }) => void` | – | Every new pick, by pointer or key; a range once both ends are picked. Dates are at local midnight. |
| `min / max` | `Date` | – | The earliest and latest days that can be picked. The month buttons stop there. |
| `isDateUnavailable` | `(date: Date) => boolean` | – | Days that can't be picked inside min and max: booked out, closed on Mondays. They can still be reached with the keys. |
| `weekStartsOn` | `0 \| 1` | `1` | 1 starts the weeks on Monday, 0 on Sunday. |
| `locale` | `string` | `"en-GB"` | For the month, weekday and date names. |
| `placeholder` | `string` | `"Pick a date" · "Pick dates"` | Shown while nothing is chosen. |
| `disabled` | `boolean` | `false` | Can't be opened or focused. |
| `name` | `string` | – | Submits the date with a form, as YYYY-MM-DD (a range as YYYY-MM-DD/YYYY-MM-DD). |
| `aria-label / aria-labelledby` | `string` | – | Names the field. The date is added to the name. |

## Keyboard

- **Enter / Space / ↓:** Open the calendar, with focus on your day (or today).
- **← → ↑ ↓:** The day before or after, or the same day a week before or after; past the month's edge, the grid slides to the next.
- **Home / End:** The first or last day of the week.
- **Page Up / Page Down:** The same day a month before or after. With Shift, a year.
- **Enter / Space:** Pick the day you're on. A range: the first is the start, and the band follows the keys to the end.
- **Tab:** Around the calendar: the month buttons, then the days.
- **Escape:** Close without changing the date (a range left without its end goes back to what it was); focus goes back to the field.

## Accessibility

- The field is a button with aria-haspopup="dialog" and aria-expanded; its name carries the date, so it's read with the label.
- The calendar is a dialog named by its month, which is announced politely as it changes. The days are a grid; each day is a gridcell named by its full date, with aria-selected on yours (every day of a range), aria-current="date" on today and aria-disabled on any that can't be picked.
- Focus moves into the grid onto your day as it opens, with one day in the tab order, and goes back to the field when you pick or press Escape.
- The days the keys and the pointer are on are tinted, never ringed; your day is the accent ink with its number in the accent's contrast colour.
- The surfaces and the ink are drawn in aria-hidden layers; all the text is real. The days are only rendered once it's opened, so the server never guesses what today is.

## Reduced motion

The calendar is simply there and simply gone, the ink moves to your day and a range's band to its days at once, the months change without sliding, and the date changes without melting.
