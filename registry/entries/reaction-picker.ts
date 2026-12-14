import type { DocsEntry } from "./types";

export const reactionPickerEntry: DocsEntry = {
  slug: "reaction-picker",
  title: "Reaction Picker",
  category: "Inputs",
  relationships: ["Origin", "Commitment"],
  summary: "The reactions bud out of the button one after another, and your pick is tossed back into it, swallowing the old one, and lands with a bounce.",
  whenToUse: [
    "Reacting to a message, a post or a comment with one of a few emoji.",
    "A team's own quick responses on an update: ship it, looking, done.",
  ],
  notFor: "Choosing from many emoji (use a full emoji picker), or a score (use Rating).",
  props: [
    { name: "reactions", type: "{ value: string; label: string; emoji: ReactNode }[]", default: "Like, Love, Haha, Wow, Sad, Thanks", description: "The row, in order. The label is read out and shown over the one you're on. Five or six fit a phone." },
    { name: "value", type: "string | null", description: "Your reaction, controlled: a reaction's value, or null for none. Pair it with onValueChange." },
    { name: "defaultValue", type: "string | null", default: "null", description: "Your reaction to start with, when uncontrolled." },
    { name: "onValueChange", type: "(value: string | null) => void", description: "Every change to your reaction: a new one, or null when you pick yours again to take it back." },
    { name: "count", type: "number", default: "0", description: "Everyone else's reactions. The button shows it with yours added." },
    { name: "disabled", type: "boolean", default: "false", description: "Shows the count, but can't be opened or focused." },
    { name: "aria-label", type: "string", default: "\"React\"", description: "Names the button by what's being reacted to (\"React to Maya's message\"). Your reaction and the count are added to it." },
  ],
  keyboard: [
    { keys: "Enter / Space", action: "Open the row (or close it). Open: pick the reaction you're on." },
    { keys: "↑ / ↓", action: "Open the row, on your reaction or the first." },
    { keys: "← →", action: "The previous or next reaction." },
    { keys: "Home / End", action: "The first or last reaction." },
    { keys: "Esc", action: "Close without picking." },
  ],
  accessibility: [
    "The button keeps focus while the row is open and points at the reaction you're on with aria-activedescendant; the row is a horizontal listbox, and yours is aria-selected.",
    "The button's name says what it's for, your reaction and the count (\"React to Maya's message, your reaction: Love, 4 reactions\"); the emoji themselves are hidden, and each reaction is read by its label.",
    "Resting the mouse on the button opens the row too, but nothing needs hover: a press opens it, on touch as well.",
    "The goo surface is aria-hidden and takes no pointer events.",
  ],
  reducedMotion: "The row is simply there, the reaction you're on is a little bigger without lifting, and a pick changes the button at once, with no toss, bounce or gather.",
  clip:
    "7 s loop on a chat message: the pointer rests on the reaction button and the row rises out of it, the reactions budding one after another; " +
    "Haha and Love swell as the pointer passes, and Love is picked: it's tossed into the button on an arc, the button squashes as it swallows it, and the heart bounces into place as the count goes from 3 to 4.",
  files: [
    "components/reaction-picker/reaction-picker.tsx",
    "components/reaction-picker/reaction-picker.css",
    "engines/reaction-picker.js",
    "core/spring.js",
    "core/filter.js",
    "core/neck.js",
    "core/lifecycle.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
