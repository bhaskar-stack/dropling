import type { DocsEntry } from "./types";

export const paginationDots: DocsEntry = {
  slug: "pagination-dots",
  title: "Pagination Dots",
  category: "Navigation",
  relationships: ["Letting go"],
  summary: "The current dot stretches to the next and snaps over.",
  description:
    "Turn the page and the current dot stretches towards the next one: a share of it stays behind and melts back while a neck holds the two together, " +
    "then the neck pinches off and the dot lands with a small squash along the row. " +
    "A page away, the dots are close enough that it reads as one dot stretching over; a jump across the row leaves on a longer neck. " +
    "It's the Radio Group engine with a smaller dot.",
  props: [
    { name: "count", type: "number", description: "How many pages." },
    { name: "value", type: "number", description: "Controlled page, from 0. Pair it with onValueChange." },
    { name: "defaultValue", type: "number", default: "0", description: "Starting page when uncontrolled." },
    { name: "onValueChange", type: "(page: number) => void", description: "Every new page, by pointer or key." },
    { name: "getLabel", type: "(page: number, count: number) => string", default: "\"Page 2 of 5\"", description: "Each dot's accessible name." },
    { name: "getControlsId", type: "(page: number) => string", description: "The id of the panel each dot shows, for aria-controls." },
    { name: "disabled", type: "boolean", default: "false", description: "Turns every dot off." },
    { name: "aria-label", type: "string", description: "Names the dots, unless aria-labelledby points at a visible label." },
  ],
  keyboard: [
    { keys: "Tab", action: "Move focus to the current page's dot, or past the dots. The row is one stop." },
    { keys: "← →", action: "Turn to the previous or next page. Wraps at the ends." },
    { keys: "Home / End", action: "Turn to the first or last page." },
  ],
  accessibility: [
    "It follows the tabbed carousel pattern: role=\"tablist\" with a <button role=\"tab\"> per page and aria-selected on the current one.",
    "Each dot is named by getLabel (\"Page 2 of 5\" by default), and getControlsId links it to its slide; give the slides role=\"tabpanel\".",
    "Only the current dot is in the tab order (a roving tabindex); the arrows turn the page as they move.",
    "Each dot's target is 20 × 24, larger than the 8px dot.",
    "If the pages turn on their own, give people a way to pause, and stop while the carousel is hovered or focused.",
  ],
  reducedMotion: "The ink dot moves straight to the new page, with no stretch, neck or squash.",
  clip:
    "6 s loop on an onboarding card: Next, Next (the dot stretches over a page at a time and snaps), " +
    "then a click on the first dot so it leaves on a long neck back across the row.",
  files: [
    "components/pagination-dots/pagination-dots.tsx",
    "components/pagination-dots/pagination-dots.css",
    "engines/pagination-dots.js",
    "engines/radio-group.js",
    "core/spring.js",
    "core/filter.js",
    "core/neck.js",
    "core/lifecycle.js",
    "core/mount.js",
    "core/roving.js",
    "theme/tokens.css",
  ],
};
