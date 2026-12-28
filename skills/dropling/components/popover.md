# Popover

One component for a button's menu, submenu, panel or hint, each opening out of the button itself.

```bash
npx shadcn@latest add https://dropling.live/r/popover.json
```

## Example

```tsx
"use client";

import { Copy01Icon, Delete02Icon, Share01Icon } from "@hugeicons/core-free-icons";
import { Popover, PopoverHints } from "@/dropling/components/popover/popover";

/* a menu */
export function MemoMenu({ onDelete }: { onDelete: () => void }) {
  return (
    <Popover
      trigger="More"
      items={[
        { label: "Copy link", icon: Copy01Icon },
        { label: "Share", icon: Share01Icon, items: [{ label: "Ana" }, { label: "Tom" }] },
        { label: "Delete", icon: Delete02Icon, tone: "danger", onSelect: onDelete },
      ]}
    />
  );
}

/* a panel of your own */
export function Details() {
  return <Popover trigger="Details" panelLabel="Flight details" width={240}><p>Gate 14, boarding at 9:20</p></Popover>;
}

/* one hint that slides between a row of buttons: one hint for each, in order */
export function Toolbar() {
  return (
    <PopoverHints role="toolbar" aria-label="Format" hints={["Bold", "Italic"]}>
      <button type="button" aria-label="Bold">B</button>
      <button type="button" aria-label="Italic">I</button>
    </PopoverHints>
  );
}
```

## When to use

- A menu of actions on one thing: a file's ⋯ (Star, Duplicate, Delete).
- A small panel that belongs to a button: sharing a doc, a link and who can open it.
- Hints on icon-only buttons: the name and shortcut, out of the button on hover or focus.

**Not for:** Picking one value from a list (use Select), or anything that must be answered before going on (use a dialog).

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `trigger` | `ReactNode` | – | What's on the button: a HugeIcons icon, a word, or both. |
| `label` | `string` | – | The button's name when it shows only an icon; a menu takes it too. |
| `items` | `{ label, icon?, tone?, disabled?, onSelect?, items? }[]` | – | A menu of actions. tone "danger" puts a destructive one in the danger colour; an item with items opens a submenu beside it, out from behind the menu's edge on a bridge of goo. |
| `hint` | `ReactNode` | – | A tooltip instead: a few words out of the button on hover (after a beat) or keyboard focus. |
| `children` | `ReactNode` | – | A panel of anything instead, named by panelLabel. |
| `panelLabel` | `string` | – | Names a panel for screen readers. |
| `align` | `"start" \| "center" \| "end"` | `"start"` | Which edge of the button it lines up with. |
| `width` | `number` | `200` | Its width in px; a hint fits its words. |
| `onPress / pressed` | `() => void, boolean` | – | A hint's button does its own thing (a toolbar's Bold); pressed says whether it's on. |
| `onOpenChange` | `(open: boolean) => void` | – | Called as it opens and closes. |
| `PopoverHints` | `{ hints: ReactNode[], side?, children }` | – | One hint for a row of icon buttons (a toolbar): it comes out of the button you're on and slides to the next as you move along, joined to it by a stem. |

## Keyboard

- **Enter / Space:** Opens a menu or panel from its button; in a menu, does the item you're on.
- **Arrow Down / Arrow Up:** From the button, opens a menu on its first or last item; in a menu, moves between items.
- **Home / End:** The first or last item in a menu.
- **Arrow Right / Arrow Left:** Into an item's submenu, on its first item; back out of it to the menu.
- **Escape:** Closes it and puts focus back on its button; a hint just goes.
- **Tab:** Leaves a menu (closing it), or moves through a panel and closes it past the end.

## Accessibility

- A menu is role="menu" with menuitems, and its button says aria-haspopup="menu" and whether it's expanded. Focus goes to the menu, and the item you're on is its active descendant.
- A panel is a non-modal role="dialog" named by panelLabel; focus goes to the first thing in it, and back to the button when it closes.
- A submenu's item says aria-haspopup="menu" and whether it's expanded; the submenu is a menu of its own, named for its item, and takes focus when you go into it.
- A hint is role="tooltip" and describes its button while it's out. It comes on focus as well as hover, the pointer can rest on it, and Escape puts it away (WCAG 1.4.13).
- Focus shows as a tint over the button or the ink under an item, never a ring. A danger item uses the danger colour, past 4.5:1 in both themes.

## Reduced motion

It appears and goes in place, without the drop, the neck, the wobble or the pick drawn back up.
