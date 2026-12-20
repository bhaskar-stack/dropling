import type { DocsEntry } from "./types";

export const badgeEntry: DocsEntry = {
  slug: "badge",
  title: "Badge",
  category: "Feedback and overlays",
  relationships: ["Origin"],
  summary: "A count that grows out of its icon, so a new count is noticed without anything else moving.",
  whenToUse: [
    "How many of something are waiting on a control: unread messages on a tab.",
    "A dot, for a state rather than a number: someone online, out of the bottom of their face.",
  ],
  notFor: "Status labels or tags with words in them (use a chip), or the only place a count is said: put it in the control's name too.",
  props: [
    { name: "count", type: "number", default: "0", description: "How many; 0 or less and the icon takes the badge back." },
    { name: "dot", type: "boolean", default: "false", description: "A dot instead of a number." },
    { name: "max", type: "number", default: "99", description: "Past this it reads \"99+\"." },
    { name: "placement", type: "\"top-end\" | \"top-start\" | \"bottom-end\" | \"bottom-start\"", default: "\"top-end\"", description: "Which corner of its child it sits on." },
    { name: "inset", type: "number", default: "3", description: "How far in from that corner its middle sits, in px." },
    { name: "children", type: "ReactNode", description: "What it counts for: an icon, an avatar." },
    { name: "--gk-badge-color", type: "CSS colour", default: "the accent", description: "A colour of its own where the badge means one thing whatever the accent, as online green on a presence dot; keep it 3:1 against what's behind it." },
  ],
  keyboard: [],
  accessibility: [
    "The badge is drawn only (aria-hidden): the count belongs in the name of the control it's on, as \"Inbox, 3 unread\", so it's heard where it matters.",
    "Its number is the accent's contrast on the accent, past 4.5:1 in both themes, at 11px semibold with tabular figures so it doesn't jitter as it counts.",
    "A dot carries no number; say what it means in the control's name too (\"Kofi, online\").",
  ],
  reducedMotion: "The badge appears, changes and goes in place, without budding, popping or stretching.",
  clip:
    "5 s on a phone's tab bar: two messages arrive and a badge buds out of Chats on a neck of goo, popping 1, 2; an alert buds onto Alerts. " +
    "A tap on Chats and its badge slides back into the icon.",
  files: [
    "components/badge/badge.tsx",
    "components/badge/badge.css",
    "engines/badge.js",
    "core/spring.js",
    "core/filter.js",
    "core/neck.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
