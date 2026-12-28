import type { DocsEntry } from "./types";

export const likeButtonEntry: DocsEntry = {
  slug: "like-button",
  title: "Like Button",
  category: "Inputs",
  relationships: ["Commitment", "Origin"],
  summary: "A heart that throws your like into the total, so you see the number go up because of you.",
  whenToUse: [
    "Liking a post, a photo, a comment or a song, with or without a count.",
    "Saving something as a favourite, when a heart is how your app says it.",
  ],
  notFor: "Picking one of several reactions (use Reaction Picker), a score (use Rating), or a setting (use Switch).",
  props: [
    { name: "liked", type: "boolean", description: "Whether you like it, controlled. Pair it with onLikedChange." },
    { name: "defaultLiked", type: "boolean", default: "false", description: "Whether you like it to start with, when uncontrolled." },
    { name: "onLikedChange", type: "(liked: boolean) => void", description: "Called as soon as it’s pressed, before the number on screen changes." },
    { name: "count", type: "number", description: "Everyone else’s likes. The number shows it with yours added. Leave it out for a heart on its own." },
    { name: "format", type: "(total: number) => string", default: "1,234", description: "How the number is written, for \"1.2K\" and the like. It’s read out in full either way." },
    { name: "size", type: "number", default: "22", description: "The heart’s width in px. The number is sized to match, and the button is never smaller than 36px." },
    { name: "sparkles", type: "\"none\" | \"few\" | \"many\"", default: "by size", description: "How much it sparkles when you like. By size: none under 20px, where a list of them would be busy, a few up to 64px, and more, finer ones above that." },
    { name: "disabled", type: "boolean", default: "false", description: "Shows the heart and the count, but can’t be pressed or focused." },
    { name: "aria-label", type: "string", default: "\"Like\"", description: "Names what’s being liked (\"Like Jonas’s photo\"). The count is added to it." },
  ],
  keyboard: [
    { keys: "Enter / Space", action: "Like it, or take the like back." },
  ],
  accessibility: [
    "A button with aria-pressed, so it’s read as pressed or not, and its name stays the same.",
    "The count is part of the name (\"Like Jonas’s photo, 666 likes\") and is right the moment you press, without waiting for the drop.",
    "Liked is a solid heart and not liked is a hollow one, so it doesn’t rest on colour.",
    "Keyboard focus is a soft tint behind the button, in place of the kit’s usual focus drop, which would look like a second like.",
    "The heart, its face, the drop and the sparkles are aria-hidden and take no pointer events.",
  ],
  reducedMotion: "The heart is filled or hollow at once and the number changes with it: no face, no drop and no sparkles.",
  clip:
    "5 s loop on a photo post: the pointer presses the heart and it closes up solid, wakes with a face and an antenna, lifts, and tosses its drop into the number, " +
    "which goes from 665 to 666, with a few sparkles round the heart and over the number; it shuts its eyes and settles. Pressed again, the drop comes out of the number and flies home, and the heart is hollow.",
};
