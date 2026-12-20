import type { DocsEntry } from "./types";

export const toastStackEntry: DocsEntry = {
  slug: "toast-stack",
  title: "Toast Stack",
  category: "Feedback and overlays",
  relationships: ["Growth", "Belonging"],
  summary: "Toasts of a kind merge into one with a count, and pull apart to be read.",
  whenToUse: [
    "Brief news about something that just happened, with a way back: a setting changed, an item added to a bag (Undo).",
    "Many of the same thing at once (a run of settings, a few adds to a bag, people joining): they merge instead of burying the screen.",
  ],
  notFor: "Anything that needs a decision before going on: use a dialog. Or the only place an error is shown.",
  props: [
    { name: "ref", type: "Ref<{ toast(options), dismiss(id), dismissKind(kind) }>", description: "toast() shows one and returns its id." },
    { name: "toast({ kind })", type: "string", description: "Toasts of the same kind merge into one. Leave it out and the toast is a kind of its own." },
    { name: "toast({ title, body, icon })", type: "string, string, IconSvgElement", description: "What it says, and a HugeIcons icon." },
    { name: "toast({ summary })", type: "(n: number) => string", description: "What a kind merged into one says for its count, as \"3 photos uploaded\"." },
    { name: "toast({ tone })", type: "\"default\" | \"danger\"", default: "\"default\"", description: "danger is said at once (role=\"alert\") and its icon takes the danger colour." },
    { name: "toast({ duration })", type: "number", default: "5000", description: "How long it stays while nothing is being read, in ms; 0 keeps it until dismissed." },
    { name: "toast({ action })", type: "{ label, onClick }", description: "One action, such as Undo or Retry; the toast goes once it's used. Keep it a word that can't be read as closing the toast (not Remove or Close): the × already does that." },
    { name: "placement", type: "\"page\" | \"panel\"", default: "\"page\"", description: "page: over the bottom of the window. panel: over the nearest positioned parent, such as a card." },
    { name: "duration", type: "number", default: "5000", description: "The default for every toast." },
    { name: "label", type: "string", default: "\"Notifications\"", description: "Names the list the toasts are in." },
    { name: "hotkey", type: "string | null", default: "\"alt+KeyT\"", description: "Moves focus to the newest toast from anywhere; null for none." },
    { name: "onPause", type: "(paused: boolean) => void", description: "Called when the clocks stop and start again." },
  ],
  keyboard: [
    { keys: "Alt + T", action: "Moves focus to the newest toast." },
    { keys: "Tab", action: "Moves through a toast's action and Dismiss; focus in a kind pulls it apart." },
    { keys: "Escape", action: "Dismisses the toast that has focus; focus moves to the next." },
  ],
  accessibility: [
    "Each toast is said once as it arrives, in a polite live region; a danger toast in an alert. A kind that merges says its new count.",
    "Timers stop while the pointer or focus is on the stack, and while the page is hidden (WCAG 2.2.1); give anything with an action a longer duration, or 0.",
    "Toasts hidden in a merged kind are inert until it's pulled apart, so Tab never lands on something unseen.",
    "Dismiss buttons are named for their toast (\"Dismiss: Archived …\"). Focus shows as the button's colour, never a ring.",
    "A toast is the page's own kind of card, light or dark with the theme, its words in the foreground and muted colours (past 4.5:1 on it in both). The accent goes on the icon, the action and the count, in its text shade where it's text.",
  ],
  reducedMotion: "Toasts appear, merge, pull apart and leave in place, without rising, wobbling or shrinking.",
  clip:
    "6 s on a settings table: three switches flip; each toast rises out of the bottom edge into the last, the count ticking 2, 3 with a wobble, " +
    "the older cards showing as layers behind. The pointer moves over it and it pulls apart into three, joined by necks; one Undo, and the rest melt back into one.",
  files: [
    "components/toast-stack/toast-stack.tsx",
    "components/toast-stack/toast-stack.css",
    "engines/toast-stack.js",
    "core/spring.js",
    "core/filter.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
