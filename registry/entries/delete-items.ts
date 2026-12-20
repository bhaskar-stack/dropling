import type { DocsEntry } from "./types";

export const deleteItemsEntry: DocsEntry = {
  slug: "delete-items",
  title: "Delete Items",
  category: "Feedback and overlays",
  relationships: ["Removal"],
  summary: "Delete in one press, no confirm dialog: you see what went and where, and Undo brings it back.",
  whenToUse: [
    "Deleting with one press, where a way back matters more than a question first: a voice memo from its own row, photos picked out of an album, the message you're reading, a list of notifications.",
    "Several at once: they pour in one after another, so it's plain how many went and from where.",
  ],
  notFor: "Deleting what can't come back (ask first, in a dialog), or a press that should be held to confirm. The bin is for a quick delete with an Undo.",
  props: [
    { name: "ref", type: "Ref<DeleteItemsHandle>", description: "swallow(elements, words) draws them in and says the words with Undo; take them out of your list once it resolves. release(elements) pours them back out, once they're back in the page." },
    { name: "onUndo", type: "() => void", description: "Undo: put the things back in your list, then call release() with their elements. Leave it out for no Undo bar, as when each delete gets its own Undo in a Toast Stack (Voice memos does). The bin goes once its lid shuts either way." },
    { name: "undoIn", type: "HTMLElement | null", description: "Where the Undo bar goes: by the control that deleted, such as a card's footer. Left out, it sits beside the bin." },
    { name: "undoFor", type: "number", default: "5000", description: "How long Undo is offered, in ms. It waits while the pointer or focus is on it." },
    { name: "className / style", type: "string / CSSProperties", description: "On the bin, which sits where it's placed: a card's corner, a toolbar's end." },
    { name: "--gk-delete-items-color", type: "CSS colour", default: "its own background", description: "A thing pours in the colour it's seen as; set this on one whose colour is in an image, as a photo in its own." },
    { name: "flip(containers, update)", type: "function", description: "Runs your state update so the other items glide to their new places rather than jump; use it around Undo's restore. A grid closes up this way after a delete too." },
  ],
  keyboard: [
    { keys: "Enter / Space", action: "On Undo: puts back what just went, and focus goes to the first of it." },
    { keys: "Tab", action: "To Undo while it's there; focus moves to it by itself when what had focus is what went." },
    { keys: "Delete / Backspace", action: "In a swipe-to-dismiss list, dismisses the item you're on, the same as swiping it away." },
  ],
  accessibility: [
    "What went is said once in a status region (\"3 photos deleted\"), with Undo beside it as a real button; with a Toast Stack instead, each toast is said and carries its own Undo.",
    "Undo waits while you're on it, by pointer or keyboard, so the time limit never takes it away mid-reach.",
    "A swipe is never the only way: each swipeable item has a dismiss button (shown on hover and focus) and takes Delete. Let go short of a third of the way and it springs back, so a stray drag deletes nothing.",
    "Focus is never lost: from a thing that's deleted it goes to Undo, and from Undo back to the first thing restored.",
    "The bin and its goo are drawn only (aria-hidden); Undo's text is the accent's, past 4.5:1 in both themes.",
  ],
  reducedMotion: "Things go and come back in place, with no pour; the bin appears and goes without budding or swinging its lid.",
  clip:
    "5 s on a list of voice memos: a memo's delete is pressed, and a bin buds in at the card's corner with its lid swinging open on the left. " +
    "The row lifts, slides into a funnel at its left end and pours into the bin on an arc; the lid shuts and the rows close up. Two more go the same way, and their toasts stack into \"3 memos deleted\"; hover fans it out, Undo on one, and that memo pours back into its place.",
  files: [
    "components/delete-items/delete-items.tsx",
    "components/delete-items/delete-items.css",
    "engines/delete-items.js",
    "core/spring.js",
    "core/filter.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
