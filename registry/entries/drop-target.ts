import type { DocsEntry } from "./types";

export const dropTargetEntry: DocsEntry = {
  slug: "drop-target",
  title: "Drop Target",
  category: "Drag and drop",
  relationships: ["Attraction", "Commitment"],
  summary: "Drag and drop where targets show they can take the item before you let go.",
  whenToUse: [
    "Filing things into a few places: emails into folders, photos into albums, tasks onto people.",
    "When the places stay put and the things go into them, rather than being reordered.",
  ],
  notFor: "Reordering a list (use Sortable List), sorting into groups you can see the contents of (use Chip Group), or files from the computer (use File Upload).",
  props: [
    { name: "items", type: "{ id: string; name: string; label: ReactNode; description?: ReactNode }[]", description: "What can be carried. name is read out." },
    { name: "targets", type: "{ id: string; label: string; icon?: ReactNode; count?: number }[]", description: "Where it can go. A count pops when it changes." },
    { name: "onDrop", type: "(item: string, target: string) => void", description: "After the swallow: take the item out of items (and bump the count)." },
    { name: "layout", type: "\"list\" | \"grid\"", default: "\"list\"", description: "Rows, or a grid of square tiles such as photos." },
    { name: "heading", type: "ReactNode", description: "A title over the items; with it, the items sit in a frame." },
    { name: "status", type: "ReactNode", description: "A short status across from the heading, such as \"4 to sort\"." },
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
    "The items are buttons named by their name, then described by their second line and how to carry them; aria-pressed while picked up; the targets are a list.",
    "Every pick up, aim and drop is announced (\"Invoice #4821 dropped in Archive.\").",
    "The target being aimed at takes the accent; keyboard focus is the kit’s focus bead (a drop of ink hanging from it, stretching to the next on a neck), never a ring.",
  ],
  reducedMotion: "No arm and no wobble; a dropped item is simply gone and the count changes.",
  clip: "5 s loop: an email is grabbed and crumbles into a drop, the three places reach for it, it’s pulled toward Trash and away (the arm snaps), then let go on Archive, which swallows it and its count pops.",
};
