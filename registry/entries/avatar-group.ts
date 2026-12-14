import type { DocsEntry } from "./types";

export const avatarGroupEntry: DocsEntry = {
  slug: "avatar-group",
  title: "Avatar Group",
  category: "Feedback and overlays",
  relationships: ["Belonging"],
  summary: "Stacked faces are one body of goo: they fan out on necks when you point at them, bud in as people join and melt away as they leave.",
  whenToUse: [
    "Who's here: people viewing a doc, members of a channel, guests on an invite.",
    "A small group shown in little space, with the names a hover or a key away.",
  ],
  notFor: "Long member lists: show a list with names written out.",
  props: [
    { name: "people", type: "{ name: string; src?: string }[]", description: "Who's in the group. A face without a photo is the Blob for that name." },
    { name: "size", type: "number", default: "36", description: "Face size in px, rim included. At 36 each face's visible slice is at least 24px wide." },
    { name: "max", type: "number", description: "Most faces to show; the rest fold into a \"+N\" face that lists them. Pressing it pours them out of it, and pressing again drains them back." },
    { name: "rowSize", type: "number", description: "Faces per row; past it they wrap onto the next row, which fuses with the one above. Defaults to one row, or to max + 1 with max." },
    { name: "expandable", type: "boolean", default: "true", description: "Whether \"+N\" opens to pour out everyone it holds. Turn it off when it's only a count, such as a waitlist of thousands." },
    { name: "label", type: "string", description: "Names the group. Defaults to a count with the first names." },
    { name: "anchor", type: "\"auto\" | \"start\" | \"end\" | \"center\"", default: "\"auto\"", description: "Which edge stays put as the faces fan out. Auto grows toward the side with room in the parent, so the group stays in its frame." },
    { name: "onSelect", type: "(index: number) => void", description: "Makes each face a button, called with the person's index." },
  ],
  keyboard: [
    { keys: "Tab", action: "With onSelect, moves into the group (one tab stop) and fans it out. Without it, only the \"+N\" face takes focus, if there is one." },
    { keys: "← → ↑ ↓", action: "Move between faces; the one focused pulls away from the row and shows its name." },
    { keys: "Home / End", action: "First or last face." },
    { keys: "Enter / Space", action: "Select the face; on \"+N\", pour out everyone it holds (and fold them back)." },
    { keys: "Escape", action: "Hide the name pill." },
  ],
  accessibility: [
    "The group is a named group (\"5 people: Ada, Bea and 3 more\"); each face is an image or a button named for its person, and \"+N\" names everyone it hides.",
    "\"+N\" is a button with aria-expanded; pressing it shows everyone (and the group's name already lists the count).",
    "People joining and leaving change the group's name; the component doesn't announce each one, so a live list can say it in a way that suits the page.",
    "Focus shows as the fan, the lift and the name pill, with no ring.",
    "At the default size each face's visible slice is at least 24px wide, and pointing at it fans the faces apart before you click (WCAG 2.5.8).",
    "The name pill can be pointed at without closing and is hidden with Escape (WCAG 1.4.13). It repeats the accessible name, so nothing is only in it.",
    "The goo is drawn in an aria-hidden svg.",
  ],
  reducedMotion: "The faces still fan out and gather, but jump there: no ripple, no lift wobble. Blob faces hold still.",
  clip:
    "7 s loop: a stack of five Blobs and a \"+3\", one soft body. The pointer arrives and they fan out on necks, one after another; " +
    "it slides along and each face lifts out of the row in turn, its name pill above, the neighbours leaning back. The pointer leaves and they gather into the stack.",
  files: [
    "components/avatar-group/avatar-group.tsx",
    "components/avatar-group/avatar-group.css",
    "engines/avatar-group.js",
    "components/blob/blob.tsx",
    "components/blob/blob.css",
    "engines/blob.js",
    "core/neck.js",
    "core/spring.js",
    "core/filter.js",
    "core/mount.js",
  ],
};
