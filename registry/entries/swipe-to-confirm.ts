import type { DocsEntry } from "./types";

export const swipeToConfirm: DocsEntry = {
  slug: "swipe-to-confirm",
  title: "Swipe to Confirm",
  category: "Inputs",
  relationships: ["Commitment"],
  summary: "Carry the thumb to the end and the end swallows it.",
  description:
    "The thumb waits at the start of the track and the end waits at the other, a small drop of ink. " +
    "Carry the thumb along and, past half-way, the end notices: it swells and reaches out an arm, longer and thicker the nearer the thumb comes, until the two melt together. " +
    "Let go there and the end swallows the thumb: it swells over it, the thumb shrinks away inside, and the end pops into a full circle with a tick. " +
    "Let go too early and the thumb springs home, and the arm stretches after it and snaps back. " +
    "Undo buds the thumb back out of the end and sends it home.",
  props: [
    { name: "label", type: "string", default: "\"Swipe to confirm\"", description: "What the track says: the action (\"Swipe to pay €24.90\"). It's the button's accessible name." },
    { name: "confirmedLabel", type: "string", default: "\"Confirmed\"", description: "What it says once confirmed (\"Paid\"). It's announced too." },
    { name: "confirmed", type: "boolean", description: "Controlled state. Pair it with onConfirm; set it back to false to undo." },
    { name: "defaultConfirmed", type: "boolean", default: "false", description: "Starting state when uncontrolled." },
    { name: "onConfirm", type: "() => void", description: "Called once, the moment it's confirmed, by any of the three ways in." },
    { name: "disabled", type: "boolean", default: "false", description: "Not focusable, and can't be swiped." },
    { name: "id", type: "string", description: "On the track's button." },
    { name: "aria-describedby", type: "string", description: "Points at more context (\"Charged to the card ending 4242\"), added to the built-in hint." },
  ],
  keyboard: [
    { keys: "Tab", action: "Move focus to the track, or past it." },
    { keys: "Enter / Space", action: "Confirm: the thumb is carried across and swallowed." },
  ],
  accessibility: [
    "The track is a native <button> named by its visible label, with a hint (\"Drag to the end, press and hold, or press Enter\") as its description.",
    "Dragging isn't the only way in: pressing and holding anywhere on the track carries the thumb across by itself, and Enter, Space or assistive tech's click confirm straight away.",
    "A plain tap only nudges the thumb, so a stray tap can't commit.",
    "Once confirmed the button stays focusable with aria-disabled, its name becomes the confirmed label, and a status region announces it.",
    "The thumb, the end and the icons are drawn in an aria-hidden layer.",
  ],
  reducedMotion:
    "The thumb still follows a drag, but it goes home, and is taken in, without springing: no arm, stretch, swallow or pop. The labels swap without fading.",
  clip:
    "8 s loop on a checkout card: drag the thumb half-way and let go (it springs home, the arm snaps), " +
    "then all the way (the end reaches, joins and swallows it, Paid), then Book another (it buds back out and goes home).",
  files: [
    "components/swipe-to-confirm/swipe-to-confirm.tsx",
    "components/swipe-to-confirm/swipe-to-confirm.css",
    "engines/swipe-to-confirm.js",
    "core/spring.js",
    "core/filter.js",
    "core/neck.js",
    "core/lifecycle.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
