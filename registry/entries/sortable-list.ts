import type { DocsEntry } from "./types";

export const sortableListEntry: DocsEntry = {
  slug: "sortable-list",
  title: "Sortable List",
  category: "Drag and drop",
  relationships: ["Attraction"],
  summary: "Reorder by dragging: the rest make room as you carry an item, so you see where it will land.",
  whenToUse: [
    "Putting a short list in order: a route's stops, a ranking, steps, priorities.",
    "When the order is the point, and people need to see it while they change it.",
  ],
  notFor: "Sorting into groups (use Chip Group), or filing things away (use Drop Target).",
  props: [
    { name: "value", type: "{ id: string; name: string; content?: ReactNode }[]", description: "Controlled: the rows in order. Pair it with onValueChange. name is read out." },
    { name: "defaultValue", type: "same as value", description: "Starting rows when uncontrolled." },
    { name: "onValueChange", type: "(value) => void", description: "Every move: the rows in their new order." },
    { name: "disabled", type: "boolean", default: "false", description: "Shows the order; can't be changed." },
    { name: "aria-label / aria-labelledby", type: "string", description: "Names the list." },
  ],
  keyboard: [
    { keys: "Tab", action: "Into the list: one stop." },
    { keys: "↑ ↓ / Home / End", action: "Walk the rows." },
    { keys: "Space / Enter", action: "Pick the row up, or put it down." },
    { keys: "↑ ↓ / Home / End (picked up)", action: "Move it up or down, or to the top or bottom." },
    { keys: "Escape (picked up)", action: "Put it back where it was." },
  ],
  accessibility: [
    "A list of buttons, each named with its place (\"Sintra, 4 of 5\"), described with how to move it, aria-pressed while picked up.",
    "Every pick up, move and put down is announced with the new place.",
    "Keyboard focus is the kit's focus bead and turns the grip to the accent, never a ring; a row picked up rises a little.",
  ],
  reducedMotion: "Rows are simply in their new order; no glide, lean or neck.",
  clip: "5 s loop: a stop is carried down the list, the rows glide aside and the two either side of the gap lean in and bridge to it; it's let go and the gap closes behind it.",
  files: [
    "components/sortable-list/sortable-list.tsx",
    "components/sortable-list/sortable-list.css",
    "engines/sortable-list.js",
    "core/reach.js",
    "core/roving.js",
    "core/spring.js",
    "core/filter.js",
    "core/neck.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
