import type { DocsEntry } from "./types";

export const blobEntry: DocsEntry = {
  slug: "blob",
  title: "Blob",
  category: "Characters",
  relationships: ["Origin", "Belonging"],
  summary: "A goo character to give an empty state or an assistant some life: it breathes, blinks and watches the pointer.",
  whenToUse: [
    "Avatars for agents, bots or people without a photo: a name always gives the same Blob.",
    "Showing who's away: it turns its back.",
    "Empty states and placeholders that should feel alive.",
  ],
  notFor: "Showing what an agent is doing: use Mascot.",
  props: [
    { name: "seed", type: "string | number", description: "Who it is: the same seed always gives the same Blob. A name, an id, a number." },
    { name: "size", type: "number", default: "48", description: "Width and height in px: 24–40 for avatars, 96 and up for empty states." },
    { name: "watch", type: "boolean", default: "true", description: "Follow the pointer with its eyes, then its body, and fidget when left alone. Turn it off for long lists." },
    { name: "facing", type: "\"front\" | \"left\" | \"right\" | \"away\"", default: "\"front\"", description: "Which way it faces. It twists round to get there, and with its back to you it shows a little tail and stops watching the pointer." },
    { name: "label", type: "string", description: "Names it as an image (\"Ada's avatar\"). Without one it's decorative and hidden from screen readers." },
  ],
  keyboard: [
    { keys: "Tab", action: "Passes over it: it isn't a control, so it never takes focus." },
  ],
  accessibility: [
    "With a label it's an image (role=\"img\") named by the label, so an avatar is announced as whose it is.",
    "Without a label it's decoration and hidden from screen readers, as it should be beside a name that's already written out.",
    "Facing away isn't announced. Say what it means in words, beside it or in the label (\"Ada, away\").",
    "The goo is drawn in an aria-hidden svg; nothing in it is focusable.",
    "A poke (click or tap) is only for delight and does nothing else, so there's nothing a keyboard user misses.",
    "Its eyes are in the colour that sits on the accent, so they keep their contrast on every shade.",
  ],
  reducedMotion:
    "It holds still: no breathing, blinking, fidgeting or reacting to hover and pokes; the eyes look straight ahead and it doesn't follow the pointer. Facing another way, it's simply turned. " +
    "A new seed cuts to the new Blob. The sheen and the floor glow stay.",
  clip:
    "8 s loop: a row of six Blobs; the pointer sweeps across and their eyes follow, then their bodies, the antennas swinging after. " +
    "One blinks twice; one is poked, squashes flat with its eyes squeezed and bounces two drops off its top. " +
    "Then a name is typed into a field and its Blob morphs letter by letter, lobes budding and melting.",
};
