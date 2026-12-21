import type { DocsEntry } from "./types";

export const actionButtonEntry: DocsEntry = {
  slug: "action-button",
  title: "Action Button",
  category: "Feedback and overlays",
  relationships: ["Growth"],
  summary: "A floating button for a few actions; they come out of it, so you see where they belong.",
  whenToUse: [
    "The add button in the middle of a tab bar, bursting into the kinds of thing you can add.",
    "A corner button on a map or a photo, fanning out what you can do with it.",
    "Attaching to a message from a button by the field: the actions rise and run along over it, never on it.",
    "The few things you can make on a screen, in a column with their names: a note, a checklist, a voice memo.",
  ],
  notFor: "One action (use a plain button), or a long list of them (use Popover's menu).",
  props: [
    { name: "actions", type: "{ label: string; icon: IconSvgElement; onSelect?: () => void; disabled?: boolean }[]", description: "The actions, nearest the button first. Two to five read best." },
    { name: "label", type: "string", default: "\"Actions\"", description: "The button's name (\"New note\", \"Attach\"), read out and given to the menu; the button shows only its icon." },
    { name: "icon", type: "IconSvgElement", default: "a plus", description: "The button's icon. The plus turns into a cross when it's open; any other icon gives way to a cross." },
    { name: "direction", type: "\"up\" | \"down\" | \"left\" | \"right\" | \"up-left\" | \"up-right\" | \"down-left\" | \"down-right\"", default: "\"up\"", description: "Which way the actions come out. In a line up or down, every action shows its label; otherwise only the one you're on. The diagonals are for a fan from a corner." },
    { name: "spread", type: "number", default: "0", description: "Fan the actions out round the button on an arc this many degrees wide, centred on direction: about 150 for a button in the middle of a bar, 90 for one in a corner. The button bursts into them, throwing off a spray of drops. 0 keeps them in a line, each budding out of the one before." },
    { name: "then", type: "\"left\" | \"right\"", description: "In a line up or down: the first action rises out of the button and the rest turn and run this way, in a row over it. For a button beside a text field, so the actions never cover what you're typing." },
    { name: "labelSide", type: "\"start\" | \"end\"", default: "\"start\"", description: "Up or down: the side the labels grow to. Start (the left) for a button in the right-hand corner." },
    { name: "onOpenChange", type: "(open: boolean) => void", description: "Every open and close." },
  ],
  keyboard: [
    { keys: "Enter / Space", action: "Open it, on the first action (or close it). Open: do the action you're on." },
    { keys: "↑ (or ↓ ← →, the way it opens)", action: "Open it, on the first action." },
    { keys: "↑ ↓ or ← →", action: "In a line: the next or previous action, along the way they came out (a row that turns, along the row); skips any that are off, and wraps. In a fan: the nearest action that way." },
    { keys: "Home / End", action: "The first or last action." },
    { keys: "Esc", action: "Close it and go back to the button." },
    { keys: "Tab", action: "Close it and move on." },
  ],
  accessibility: [
    "A menu button: aria-haspopup=\"menu\" and aria-expanded on the button, which is named by label. The actions are a menu of menuitems, named by their labels; in a line, with aria-orientation the way they came out.",
    "Open, focus is on the menu, which points at the action you're on with aria-activedescendant; that action swells, which is the focus mark (no ring). Closing puts focus back on the button.",
    "In a row or a fan only the action you're on shows its label, but every action is named by it all the time, so screen readers hear each one.",
    "A press anywhere else closes it. The goo is aria-hidden and takes no pointer events; the icons and labels are real text over it.",
  ],
  reducedMotion: "The actions and their labels are simply there, and go at once; nothing buds, bursts, sprays, gathers or squashes. The plus still turns into a cross, without the turn.",
  clip:
    "7 s loop on a journal: the add button in the middle of the tab bar is pressed and bursts, four entry kinds flying out of it round a half-circle on necks that let go, a spray of small drops thrown out between them; " +
    "the pointer moves over Photo and Voice, each swelling and growing its name outward, and picks Voice: the rest are drawn back in, then Voice, and the button squashes as a new voice entry appears at the top of the journal.",
  files: [
    "components/action-button/action-button.tsx",
    "components/action-button/action-button.css",
    "engines/action-button.js",
    "engines/popover-hints.js",
    "components/popover/hints.css",
    "core/spring.js",
    "core/filter.js",
    "core/neck.js",
    "core/lifecycle.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
