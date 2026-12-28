# Expandable Card

A card that opens into its detail in place and closes back into the list, so you never lose your place.

```bash
npx shadcn@latest add https://dropling.live/r/expandable-card.json
```

## Example

```tsx
import { ExpandableCard } from "@/dropling/components/expandable-card/expandable-card";

export function Trips() {
  return (
    <ExpandableCard
      aria-label="Trips"
      columns={2}
      items={[
        { label: "Lisbon", card: <p>Lisbon, 3 nights</p>, title: "Lisbon", detail: <p>Alfama flat, 12 to 15 May. Check-in from 3 pm.</p> },
        { label: "Porto", card: <p>Porto, 2 nights</p>, title: "Porto", detail: <p>Riverside room, 15 to 17 May. Breakfast included.</p> },
      ]}
    />
  );
}
```

## When to use

- Something small that opens into more: an event on a week, a task on a board, a settings row. The detail is too much for the card but too little for a page of its own.
- A detail you do things in, not only read: the controls work right there, and the card can sum up what you set.
- Where coming back to the same place matters: the slot keeps a drop while the card's out, and it drips back into it. Cards can sit anywhere in a grid, such as by their time on a week.
- Opening over only part of a page, such as one column of a board: the detail opens over the component's own box. Or into a panel down the side, as a calendar's event does, so the rest stays in view and in reach.

**Not for:** Photos (use Photo Viewer), choosing from a list (Select), or a detail that's a page in its own right, with its own address.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `items` | `{ label: string; card: ReactNode; title?: ReactNode; detail: ReactNode; style?: CSSProperties }[]` | – | The cards, in order. card is what shows in the list, and its text names the card's button, so keep it to text and pictures. detail is what it opens into, under title (label if left out), and can hold controls. label names the open detail. style places a card in the list's grid, such as { gridColumn: 2, gridRow: "3 / 5" }; set --dl-expandable-card-row for a fixed row to place by. |
| `open` | `number \| null` | – | The card open, or null. With onOpenChange, controlled. |
| `defaultOpen` | `number \| null` | `null` | The card open at first, uncontrolled. |
| `onOpenChange` | `(open: number \| null) => void` | – | A card opened, or it closed (null). |
| `children` | `(cards: ReactNode) => ReactNode` | – | Place the cards yourself: you get them as one list to put anywhere inside, such as under a heading. The detail opens over the component's whole box. |
| `columns` | `number` | `1` | Cards to a row: 1 is a list, more a grid. |
| `placement` | `"over" \| "side"` | `"over"` | Where the detail opens: over the component's whole box, or into a panel down its right side (--dl-expandable-card-side wide), with the cards still in reach under a lighter dim. To the side, picking another card swaps it in: the open one drips home as the next pours out. |
| `aria-label` | `string` | `"Cards"` | Names the cards' list. |

## Keyboard

- **Tab:** Move through the cards; each is a button. Open, Tab moves through the detail.
- **Enter / Space:** Open the card. Focus goes to the detail.
- **Esc:** Close. Focus goes back to the card.

## Accessibility

- Each card is a button with aria-haspopup="dialog", named by its own text.
- Open, the detail is a dialog named by the card's label. Placed over, what's under it is inert, so focus can't land behind the scrim; to the side, the cards stay in reach and another can be picked. Closing hands focus back to the card it came from.
- The detail stays in place while it closes, so it never blanks before it's gone.
- The flight layer (the blob, the neck and the drop) is aria-hidden.

## Reduced motion

The detail appears at once and goes back at once: no swell, no blob, no neck, no flood and no pop. The drop marks the card's slot from the start, and the scrim and the detail show without fading.
