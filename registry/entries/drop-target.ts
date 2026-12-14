import type { DocsEntry } from "./types";

export const dropTargetEntry: DocsEntry = {
  slug: "drop-target",
  title: "Drop Target",
  category: "Drag and drop",
  relationships: ["Attraction", "Commitment"],
  summary: "Targets reach for what you carry, and swallow it on drop.",
  whenToUse: [
    "Filing things into a few places: emails into folders, photos into albums, tasks onto people.",
    "When the places stay put and the things go into them, rather than being reordered.",
  ],
  notFor: "Reordering a list (use Sortable List), sorting into groups you can see the contents of (use Chip Group), or files from the computer (use File Upload).",
  props: [
    { name: "items", type: "{ id: string; name: string; label: ReactNode; description?: ReactNode }[]", description: "What can be carried. name is read out." },
    { name: "targets", type: "{ id: string; label: string; icon?: ReactNode; count?: number }[]", description: "Where it can go. A count pops when it changes." },
    { name: "onDrop", type: "(item: string, target: string) => void", description: "After the swallow: take the item out of items (and bump the count)." },
    { name: "empty", type: "ReactNode", default: "\"All sorted\"", description: "Shown when no items are left." },
    { name: "disabled", type: "boolean", default: "false", description: "Nothing can be carried." },
    { name: "aria-label", type: "string", description: "Names the whole." },
  ],
  keyboard: [
    { keys: "Tab", action: "Into the items: one stop." },
    { keys: "↑ ↓ / Home / End", action: "Walk the items." },
    { keys: "Space / Enter", action: "Pick the item up (the first target reaches for it), or drop it on the target reaching." },
    { keys: "← → ↑ ↓ (picked up)", action: "Pass the reach to the next or previous target." },
    { keys: "Escape (picked up)", action: "Put it back." },
  ],
  accessibility: [
    "The items are buttons described with how to carry them, aria-pressed while picked up; the targets are a list.",
    "Every pick up, aim and drop is announced (\"Invoice #4821 dropped in Archive.\").",
    "The target being aimed at takes the accent; keyboard focus is the kit's focus bead (a drop of ink hanging from it, stretching to the next on a neck), never a ring.",
  ],
  reducedMotion: "No arm and no wobble; a dropped item is simply gone and the count changes.",
  clip: "5 s loop: an email is carried up, the three places reach for it, it's pulled toward Trash and away (the arm snaps), then let go on Archive, which swallows it and its count pops.",
  files: [
    "components/drop-target/drop-target.tsx",
    "components/drop-target/drop-target.css",
    "engines/drop-target.js",
    "core/reach.js",
    "core/roving.js",
    "core/spring.js",
    "core/filter.js",
    "core/neck.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
