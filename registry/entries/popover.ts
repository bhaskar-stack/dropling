import type { DocsEntry } from "./types";

export const popoverEntry: DocsEntry = {
  slug: "popover",
  title: "Popover",
  category: "Feedback and overlays",
  relationships: ["Origin"],
  summary: "One component for a button's menu, submenu, panel or hint, each opening out of the button itself.",
  whenToUse: [
    "A menu of actions on one thing: a file's ⋯ (Star, Duplicate, Delete).",
    "A small panel that belongs to a button: sharing a doc, a link and who can open it.",
    "Hints on icon-only buttons: the name and shortcut, out of the button on hover or focus.",
  ],
  notFor: "Picking one value from a list (use Select), or anything that must be answered before going on (use a dialog).",
  props: [
    { name: "trigger", type: "ReactNode", description: "What's on the button: a HugeIcons icon, a word, or both." },
    { name: "label", type: "string", description: "The button's name when it shows only an icon; a menu takes it too." },
    { name: "items", type: "{ label, icon?, tone?, disabled?, onSelect?, items? }[]", description: "A menu of actions. tone \"danger\" puts a destructive one in the danger colour; an item with items opens a submenu beside it, out from behind the menu's edge on a bridge of goo." },
    { name: "hint", type: "ReactNode", description: "A tooltip instead: a few words out of the button on hover (after a beat) or keyboard focus." },
    { name: "children", type: "ReactNode", description: "A panel of anything instead, named by panelLabel." },
    { name: "panelLabel", type: "string", description: "Names a panel for screen readers." },
    { name: "align", type: "\"start\" | \"center\" | \"end\"", default: "\"start\"", description: "Which edge of the button it lines up with." },
    { name: "width", type: "number", default: "200", description: "Its width in px; a hint fits its words." },
    { name: "onPress / pressed", type: "() => void, boolean", description: "A hint's button does its own thing (a toolbar's Bold); pressed says whether it's on." },
    { name: "onOpenChange", type: "(open: boolean) => void", description: "Called as it opens and closes." },
    { name: "PopoverHints", type: "{ hints: ReactNode[], side?, children }", description: "One hint for a row of icon buttons (a toolbar): it comes out of the button you're on and slides to the next as you move along, joined to it by a stem." },
  ],
  keyboard: [
    { keys: "Enter / Space", action: "Opens a menu or panel from its button; in a menu, does the item you're on." },
    { keys: "Arrow Down / Arrow Up", action: "From the button, opens a menu on its first or last item; in a menu, moves between items." },
    { keys: "Home / End", action: "The first or last item in a menu." },
    { keys: "Arrow Right / Arrow Left", action: "Into an item's submenu, on its first item; back out of it to the menu." },
    { keys: "Escape", action: "Closes it and puts focus back on its button; a hint just goes." },
    { keys: "Tab", action: "Leaves a menu (closing it), or moves through a panel and closes it past the end." },
  ],
  accessibility: [
    "A menu is role=\"menu\" with menuitems, and its button says aria-haspopup=\"menu\" and whether it's expanded. Focus goes to the menu, and the item you're on is its active descendant.",
    "A panel is a non-modal role=\"dialog\" named by panelLabel; focus goes to the first thing in it, and back to the button when it closes.",
    "A submenu's item says aria-haspopup=\"menu\" and whether it's expanded; the submenu is a menu of its own, named for its item, and takes focus when you go into it.",
    "A hint is role=\"tooltip\" and describes its button while it's out. It comes on focus as well as hover, the pointer can rest on it, and Escape puts it away (WCAG 1.4.13).",
    "Focus shows as a tint over the button or the ink under an item, never a ring. A danger item uses the danger colour, past 4.5:1 in both themes.",
  ],
  reducedMotion: "It appears and goes in place, without the drop, the neck, the wobble or the pick drawn back up.",
  clip:
    "6 s on a file list: the ⋯ on Launch notes grows a menu out of it on a neck that thins and lets go; Star, Duplicate and Delete bud in. " +
    "The ink follows the pointer to Duplicate, lifts into a drop that's drawn back into the button, and a copy of the file appears below.",
  files: [
    "components/popover/popover.tsx",
    "components/popover/popover.css",
    "components/popover/hints.css",
    "engines/select.js",
    "engines/popover-hints.js",
    "core/spring.js",
    "core/filter.js",
    "core/neck.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
