import type { DocsEntry } from "./types";

export const datePickerEntry: DocsEntry = {
  slug: "date-picker",
  title: "Date Picker",
  category: "Inputs",
  relationships: ["Origin", "Letting go", "Commitment"],
  summary: "The calendar drips out of the field; your day's ink stretches across to the one you pick, or a range's band follows you along the weeks, and the calendar is drawn back in with a gulp.",
  whenToUse: [
    "One date: a table booking, a due date, a date of birth.",
    "A range, with mode=\"range\": a stay, a trip, a report's period.",
    "When the days around it matter, so seeing the month helps: weekends, closed days, what's free.",
  ],
  notFor: "A date people know by heart and would rather type, or a range that should stay on the page (Range Calendar).",
  props: [
    { name: "mode", type: "\"single\" | \"range\"", default: "\"single\"", description: "One date, or a range: the first press is the start, the second the end (either way round)." },
    { name: "value", type: "Date | null  ·  { start: Date; end: Date } | null", description: "Controlled value (a range in range mode). Pair it with onValueChange; null for none." },
    { name: "defaultValue", type: "Date | null  ·  { start: Date; end: Date } | null", default: "null", description: "Starting value when uncontrolled." },
    { name: "onValueChange", type: "(value: Date) => void  ·  (value: { start: Date; end: Date }) => void", description: "Every new pick, by pointer or key; a range once both ends are picked. Dates are at local midnight." },
    { name: "min / max", type: "Date", description: "The earliest and latest days that can be picked. The month buttons stop there." },
    { name: "isDateUnavailable", type: "(date: Date) => boolean", description: "Days that can't be picked inside min and max: booked out, closed on Mondays. They can still be reached with the keys." },
    { name: "weekStartsOn", type: "0 | 1", default: "1", description: "1 starts the weeks on Monday, 0 on Sunday." },
    { name: "locale", type: "string", default: "\"en-GB\"", description: "For the month, weekday and date names." },
    { name: "placeholder", type: "string", default: "\"Pick a date\" · \"Pick dates\"", description: "Shown while nothing is chosen." },
    { name: "disabled", type: "boolean", default: "false", description: "Can't be opened or focused." },
    { name: "name", type: "string", description: "Submits the date with a form, as YYYY-MM-DD (a range as YYYY-MM-DD/YYYY-MM-DD)." },
    { name: "aria-label / aria-labelledby", type: "string", description: "Names the field. The date is added to the name." },
  ],
  keyboard: [
    { keys: "Enter / Space / ↓", action: "Open the calendar, with focus on your day (or today)." },
    { keys: "← → ↑ ↓", action: "The day before or after, or the same day a week before or after; past the month's edge, the grid slides to the next." },
    { keys: "Home / End", action: "The first or last day of the week." },
    { keys: "Page Up / Page Down", action: "The same day a month before or after. With Shift, a year." },
    { keys: "Enter / Space", action: "Pick the day you're on. A range: the first is the start, and the band follows the keys to the end." },
    { keys: "Tab", action: "Around the calendar: the month buttons, then the days." },
    { keys: "Escape", action: "Close without changing the date (a range left without its end goes back to what it was); focus goes back to the field." },
  ],
  accessibility: [
    "The field is a button with aria-haspopup=\"dialog\" and aria-expanded; its name carries the date, so it's read with the label.",
    "The calendar is a dialog named by its month, which is announced politely as it changes. The days are a grid; each day is a gridcell named by its full date, with aria-selected on yours (every day of a range), aria-current=\"date\" on today and aria-disabled on any that can't be picked.",
    "Focus moves into the grid onto your day as it opens, with one day in the tab order, and goes back to the field when you pick or press Escape.",
    "The days the keys and the pointer are on are tinted, never ringed; your day is the accent ink with its number in the accent's contrast colour.",
    "The surfaces and the ink are drawn in aria-hidden layers; all the text is real. The days are only rendered once it's opened, so the server never guesses what today is.",
  ],
  reducedMotion: "The calendar is simply there and simply gone, the ink moves to your day and a range's band to its days at once, the months change without sliding, and the date changes without melting.",
  clip:
    "7 s loop on the booking: the field is pressed and the calendar drips out of it and wobbles; the pointer rests on a day, " +
    "the next month slides in, and a Friday is picked: the ink stretches over from the old day and snaps on, " +
    "and the calendar is drawn back up into the field, which gulps it down as the date melts into the new one.",
  files: [
    "components/date-picker/date-picker.tsx",
    "components/date-picker/date-picker.css",
    "engines/date-picker.js",
    "core/spring.js",
    "core/filter.js",
    "core/neck.js",
    "core/lifecycle.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
