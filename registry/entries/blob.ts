import type { DocsEntry } from "./types";

export const blobEntry: DocsEntry = {
  slug: "blob",
  title: "Blob",
  category: "Characters",
  relationships: ["Origin", "Belonging"],
  summary: "A little character made of goo that breathes, blinks and watches the pointer.",
  description:
    "A body of one to four lobes melted into one soft shape, and two drops for eyes. A seed always gives the same Blob, " +
    "so a list of names becomes a whole family without drawing any: tall ones, wide ones, lumpy ones, some with an antenna drop " +
    "on a thin neck or a sprout of two leaves, each a shade of the one accent. At rest it breathes on its own slow beat, blinks now " +
    "and then, and watches the pointer: the eyes get there first and the body leans after, the antenna swinging a beat behind, the lobes " +
    "swaying like jelly. Its eyes have moods that flow from one to the next: wide when the pointer rushes in, happy arcs while you hover, " +
    "squeezed shut when you poke it, which squashes it flat and bounces two drops off its top. Left alone it fidgets: looks around, hops, " +
    "bobs its antenna. A lighter sheen on its upper side and a soft glow on the floor under it give it a little depth. " +
    "Give it a new seed and it doesn't swap: lobes it no longer has melt back into the body, new ones bud out, and the eyes slide over.",
  props: [
    { name: "seed", type: "string | number", description: "Who it is: the same seed always gives the same Blob. A name, an id, a number." },
    { name: "size", type: "number", default: "48", description: "Width and height in px: 24–40 for avatars, 96 and up for empty states." },
    { name: "watch", type: "boolean", default: "true", description: "Follow the pointer with its eyes, then its body, and fidget when left alone. Turn it off for long lists." },
    { name: "label", type: "string", description: "Names it as an image (\"Ada's avatar\"). Without one it's decorative and hidden from screen readers." },
  ],
  keyboard: [
    { keys: "Tab", action: "Passes over it: it isn't a control, so it never takes focus." },
  ],
  accessibility: [
    "With a label it's an image (role=\"img\") named by the label, so an avatar is announced as whose it is.",
    "Without a label it's decoration and hidden from screen readers, as it should be beside a name that's already written out.",
    "The goo is drawn in an aria-hidden svg; nothing in it is focusable.",
    "A poke (click or tap) is only for delight and does nothing else, so there's nothing a keyboard user misses.",
    "Its eyes are in the colour that sits on the accent, so they keep their contrast on every shade.",
  ],
  reducedMotion:
    "It holds still: no breathing, blinking, fidgeting or reacting to hover and pokes; the eyes look straight ahead and it doesn't follow the pointer. " +
    "A new seed cuts to the new Blob. The sheen and the floor glow stay.",
  clip:
    "8 s loop: a row of six Blobs; the pointer sweeps across and their eyes follow, then their bodies, the antennas swinging after. " +
    "One blinks twice; one is poked, squashes flat with its eyes squeezed and bounces two drops off its top. " +
    "Then a name is typed into a field and its Blob morphs letter by letter, lobes budding and melting.",
  files: [
    "components/blob/blob.tsx",
    "components/blob/blob.css",
    "engines/blob.js",
    "core/body.js",
    "core/spring.js",
    "core/filter.js",
    "core/mount.js",
  ],
};
