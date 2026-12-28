# Action Button

A floating button for a few actions; they come out of it, so you see where they belong.

```bash
npx shadcn@latest add https://dropling.live/r/action-button.json
```

## Example

```tsx
"use client";

import { Calendar03Icon, Image01Icon, Note01Icon } from "@hugeicons/core-free-icons";
import { ActionButton } from "@/dropling/components/action-button/action-button";

export function NewButton({ onCreate }: { onCreate: (kind: "note" | "photo" | "event") => void }) {
  return (
    <ActionButton
      label="Create"
      actions={[
        { label: "Note", icon: Note01Icon, onSelect: () => onCreate("note") },
        { label: "Photo", icon: Image01Icon, onSelect: () => onCreate("photo") },
        { label: "Event", icon: Calendar03Icon, onSelect: () => onCreate("event") },
      ]}
    />
  );
}
```

## When to use

- The add button in the middle of a tab bar, bursting into the kinds of thing you can add.
- A corner button on a map or a photo, fanning out what you can do with it.
- Attaching to a message from a button by the field: the actions rise and run along over it, never on it.
- The few things you can make on a screen, in a column with their names: a note, a checklist, a voice memo.

**Not for:** One action (use a plain button), or a long list of them (use Popover's menu).

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `actions` | `{ label: string; icon: IconSvgElement; onSelect?: () => void; disabled?: boolean }[]` | – | The actions, nearest the button first. Two to five read best. |
| `label` | `string` | `"Actions"` | The button's name ("New note", "Attach"), read out and given to the menu; the button shows only its icon. |
| `icon` | `IconSvgElement` | `a plus` | The button's icon. The plus turns into a cross when it's open; any other icon gives way to a cross. |
| `direction` | `"up" \| "down" \| "left" \| "right" \| "up-left" \| "up-right" \| "down-left" \| "down-right"` | `"up"` | Which way the actions come out. In a line up or down, every action shows its label; otherwise only the one you're on. The diagonals are for a fan from a corner. |
| `spread` | `number` | `0` | Fan the actions out round the button on an arc this many degrees wide, centred on direction: about 150 for a button in the middle of a bar, 90 for one in a corner. The button bursts into them, throwing off a spray of drops. 0 keeps them in a line, each budding out of the one before. |
| `then` | `"left" \| "right"` | – | In a line up or down: the first action rises out of the button and the rest turn and run this way, in a row over it. For a button beside a text field, so the actions never cover what you're typing. |
| `labelSide` | `"start" \| "end"` | `"start"` | Up or down: the side the labels grow to. Start (the left) for a button in the right-hand corner. |
| `onOpenChange` | `(open: boolean) => void` | – | Every open and close. |

## Keyboard

- **Enter / Space:** Open it, on the first action (or close it). Open: do the action you're on.
- **↑ (or ↓ ← →, the way it opens):** Open it, on the first action.
- **↑ ↓ or ← →:** In a line: the next or previous action, along the way they came out (a row that turns, along the row); skips any that are off, and wraps. In a fan: the nearest action that way.
- **Home / End:** The first or last action.
- **Esc:** Close it and go back to the button.
- **Tab:** Close it and move on.

## Accessibility

- A menu button: aria-haspopup="menu" and aria-expanded on the button, which is named by label. The actions are a menu of menuitems, named by their labels; in a line, with aria-orientation the way they came out.
- Open, focus is on the menu, which points at the action you're on with aria-activedescendant; that action swells, which is the focus mark (no ring). Closing puts focus back on the button.
- In a row or a fan only the action you're on shows its label, but every action is named by it all the time, so screen readers hear each one.
- A press anywhere else closes it. The goo is aria-hidden and takes no pointer events; the icons and labels are real text over it.

## Reduced motion

The actions and their labels are simply there, and go at once; nothing buds, bursts, sprays, gathers or squashes. The plus still turns into a cross, without the turn.
