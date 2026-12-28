import type { DocsEntry } from "./types";

export const blobEntry: DocsEntry = {
  slug: "blob",
  title: "Blob",
  category: "Characters",
  relationships: ["Origin", "Belonging"],
  summary: "A small goo creature for every name, in twelve shapes: it breathes, blinks and watches the pointer.",
  whenToUse: [
    "Avatars for agents, bots or people without a photo: a name always gives the same Blob.",
    "Showing who’s away: it turns its back.",
    "Empty states and placeholders that should feel alive.",
  ],
  notFor: "Showing what an agent is doing: use Mascot.",
  props: [
    { name: "seed", type: "string | number", description: "Who it is: the same seed always gives the same Blob. A name, an id, a number." },
    { name: "shape", type: "\"ball\" | \"egg\" | \"square\" | \"tower\" | \"loaf\" | \"triangle\" | \"dome\" | \"hexagon\" | \"diamond\" | \"flower\" | \"star\" | \"heart\"", description: "The shape to be, instead of the one its seed gives it." },
    { name: "size", type: "number", default: "48", description: "Width and height in px: 24–40 for avatars, 96 and up for empty states." },
    { name: "watch", type: "boolean", default: "true", description: "Turn toward the pointer, and look about and hop when left alone. Turn it off for long lists." },
    { name: "facing", type: "\"front\" | \"left\" | \"right\" | \"away\"", default: "\"front\"", description: "Which way it faces. It twists round to get there, and with its back to you it shows a little tail and stops watching the pointer." },
    { name: "sound", type: "boolean | number", default: "false", description: "Give it a voice, made from code: true, or how loud from 0 to 1. A poke pops, and for a while after it you can hear it hop. Its size and seed set its note, and all of them are in tune. Nothing plays before the first click, tap or key on the page." },
    { name: "label", type: "string", description: "Names it as an image (\"Ada’s avatar\"). Without one it’s decorative and hidden from screen readers." },
  ],
  keyboard: [
    { keys: "Tab", action: "Passes over it: it isn’t a control, so it never takes focus." },
  ],
  accessibility: [
    "With a label it’s an image (role=\"img\") named by the label, so an avatar is announced as whose it is.",
    "Without a label it’s decoration and hidden from screen readers, as it should be beside a name that’s already written out.",
    "Facing away isn’t announced. Say what it means in words, beside it or in the label (\"Ada, away\").",
    "It’s drawn on an aria-hidden canvas; nothing in it is focusable.",
    "A poke (click or tap) is only for delight and does nothing else, so there’s nothing a keyboard user misses.",
    "Sound is off unless you turn it on, and never the only sign of anything: every sound goes with a move you can see. Give people a way to turn it off.",
    "Its eyes are in the colour that sits on the accent, so they keep their contrast on every shade.",
  ],
  reducedMotion:
    "It holds still: no breathing, blinking, fidgeting or reacting to hover and pokes; it looks straight ahead and doesn’t follow the pointer. Facing another way, it’s simply turned. " +
    "A new seed cuts to the new Blob.",
  clip:
    "8 s loop: a row of six Blobs; the pointer sweeps across and they turn to follow it, antennas swinging after. " +
    "One blinks twice; one is poked, squashes, and two drops jump off its head and fall back in. " +
    "Then a name is typed into a field and its Blob grows into the next one letter by letter: a star rounds off into an egg, then squares up.",
};
