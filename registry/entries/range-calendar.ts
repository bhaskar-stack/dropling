import type { DocsEntry } from "./types";

export const rangeCalendarEntry: DocsEntry = {
  slug: "range-calendar",
  title: "Range Calendar",
  category: "Selection",
  relationships: ["Belonging"],
  summary: "The days in a range fuse into one band as you go, wrapping from one week to the next.",
  whenToUse: [
    "Picking a span of days where the calendar is the main thing on screen: booking leave, a report's period, a stay.",
    "When seeing the month the whole time helps: weekends, closed days, what's free.",
  ],
  notFor: "A range in a form among other fields (use Date Picker with mode=\"range\", which folds into a field), or one date.",
  props: [
    { name: "value", type: "{ start: Date; end: Date } | null", description: "Controlled: the span. Pair it with onValueChange." },
    { name: "defaultValue", type: "{ start: Date; end: Date } | null", description: "Starting span when uncontrolled." },
    { name: "onValueChange", type: "(value: { start: Date; end: Date }) => void", description: "Once both ends are picked; start is always the earlier." },
    { name: "min / max", type: "Date", description: "The first and last days that can be picked; the month buttons stop there." },
    { name: "isDateUnavailable", type: "(date: Date) => boolean", description: "Days that can't be picked, such as closed days." },
    { name: "weekStartsOn", type: "0–6", default: "1", description: "The first column: 1 is Monday, 0 Sunday." },
    { name: "locale", type: "string", default: "\"en-GB\"", description: "The month and weekday names, and the order of the dates." },
    { name: "disabled", type: "boolean", default: "false", description: "Shows the span; can't be changed." },
    { name: "name", type: "string", description: "Sends the span with a form, as start/end in YYYY-MM-DD." },
    { name: "aria-label / aria-labelledby", type: "string", description: "Names the calendar." },
  ],
  keyboard: [
    { keys: "Tab", action: "The month buttons, then the days (one stop), then on through the page." },
    { keys: "← → ↑ ↓", action: "The day before or after, or the same day a week before or after; past the month's edge, the grid slides to the next." },
    { keys: "Home / End", action: "The first or last day of the week." },
    { keys: "Page Up / Page Down", action: "The same day a month before or after. With Shift, a year." },
    { keys: "Enter / Space", action: "The first is the start, and the band follows the keys; the second is the end." },
    { keys: "Escape", action: "Let go of a half-picked span; the one before comes back." },
  ],
  accessibility: [
    "A group named by its label (or its month); the month is announced politely as it changes.",
    "The days are a grid; each day is a gridcell named by its full date, with aria-selected on every day of the span, aria-current=\"date\" on today and aria-disabled on any that can't be picked.",
    "Focus is a tint on the day, never a ring.",
  ],
  reducedMotion: "The band and the ends are simply there; the months change without sliding.",
  clip: "5 s loop: a start is pressed and the band follows the pointer along a week, melts out of its end and buds into the next; the end is pressed.",
};
