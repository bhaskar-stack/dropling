import type { DocsEntry } from "./types";

export const expandableCardEntry: DocsEntry = {
  slug: "expandable-card",
  title: "Expandable Card",
  category: "Feedback and overlays",
  relationships: ["Origin", "Letting go", "Commitment"],
  summary: "A card that opens into its detail in place and closes back into the list, so you never lose your place.",
  whenToUse: [
    "Something small that opens into more: an event on a week, a task on a board, a settings row. The detail is too much for the card but too little for a page of its own.",
    "A detail you do things in, not only read: the controls work right there, and the card can sum up what you set.",
    "Where coming back to the same place matters: the slot keeps a drop while the card's out, and it drips back into it. Cards can sit anywhere in a grid, such as by their time on a week.",
    "Opening over only part of a page, such as one column of a board: the detail opens over the component's own box. Or into a panel down the side, as a calendar's event does, so the rest stays in view and in reach.",
  ],
  notFor: "Photos (use Photo Viewer), choosing from a list (Select), or a detail that's a page in its own right, with its own address.",
  props: [
    { name: "items", type: "{ label: string; card: ReactNode; title?: ReactNode; detail: ReactNode; style?: CSSProperties }[]", description: "The cards, in order. card is what shows in the list, and its text names the card's button, so keep it to text and pictures. detail is what it opens into, under title (label if left out), and can hold controls. label names the open detail. style places a card in the list's grid, such as { gridColumn: 2, gridRow: \"3 / 5\" }; set --gk-expandable-card-row for a fixed row to place by." },
    { name: "open", type: "number | null", description: "The card open, or null. With onOpenChange, controlled." },
    { name: "defaultOpen", type: "number | null", default: "null", description: "The card open at first, uncontrolled." },
    { name: "onOpenChange", type: "(open: number | null) => void", description: "A card opened, or it closed (null)." },
    { name: "children", type: "(cards: ReactNode) => ReactNode", description: "Place the cards yourself: you get them as one list to put anywhere inside, such as under a heading. The detail opens over the component's whole box." },
    { name: "columns", type: "number", default: "1", description: "Cards to a row: 1 is a list, more a grid." },
    { name: "placement", type: "\"over\" | \"side\"", default: "\"over\"", description: "Where the detail opens: over the component's whole box, or into a panel down its right side (--gk-expandable-card-side wide), with the cards still in reach under a lighter dim. To the side, picking another card swaps it in: the open one drips home as the next pours out." },
    { name: "aria-label", type: "string", default: "\"Cards\"", description: "Names the cards' list." },
  ],
  keyboard: [
    { keys: "Tab", action: "Move through the cards; each is a button. Open, Tab moves through the detail." },
    { keys: "Enter / Space", action: "Open the card. Focus goes to the detail." },
    { keys: "Esc", action: "Close. Focus goes back to the card." },
  ],
  accessibility: [
    "Each card is a button with aria-haspopup=\"dialog\", named by its own text.",
    "Open, the detail is a dialog named by the card's label. Placed over, what's under it is inert, so focus can't land behind the scrim; to the side, the cards stay in reach and another can be picked. Closing hands focus back to the card it came from.",
    "The detail stays in place while it closes, so it never blanks before it's gone.",
    "The flight layer (the blob, the neck and the drop) is aria-hidden.",
  ],
  reducedMotion: "The detail appears at once and goes back at once: no swell, no blob, no neck, no flood and no pop. The drop marks the card's slot from the start, and the scrim and the detail show without fading.",
  clip:
    "8 s loop on the settings: a tap swells the Notifications row, its face melts and its surface lifts out as an ink blob on a thick neck that stretches and snaps, " +
    "leaving a drop in the slot; the blob floods out over the list, drips running ahead of its edge, pales to a panel and the switches come up in it; " +
    "quiet hours is switched off, then Esc and the controls sink, it gathers back into ink and drips home, filling its slot back out as the row, its summary now without quiet hours, with a pop.",
  files: [
    "components/expandable-card/expandable-card.tsx",
    "components/expandable-card/expandable-card.css",
    "engines/expandable-card.js",
    "core/spring.js",
    "core/filter.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
