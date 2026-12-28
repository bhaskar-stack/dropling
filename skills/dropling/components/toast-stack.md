# Toast Stack

Toasts of a kind merge into one with a count, and pull apart to be read.

```bash
npx shadcn@latest add https://dropling.live/r/toast-stack.json
```

## Example

```tsx
"use client";

import { useRef } from "react";
import { Tick01Icon } from "@hugeicons/core-free-icons";
import { ToastStack, type ToastStackHandle } from "@/dropling/components/toast-stack/toast-stack";

/* one stack for the whole app, near its root. Toasts of the same kind merge into one, which summary words */
export function App() {
  const toasts = useRef<ToastStackHandle>(null);
  const saved = () => toasts.current?.toast({ kind: "saved", title: "Photo saved", icon: Tick01Icon, summary: (n) => `${n} photos saved` });
  return (
    <>
      <button type="button" onClick={saved}>Save photo</button>
      <ToastStack ref={toasts} />
    </>
  );
}
```

## When to use

- Brief news about something that just happened, with a way back: a setting changed, an item added to a bag (Undo).
- Many of the same thing at once (a run of settings, a few adds to a bag, people joining): they merge instead of burying the screen.

**Not for:** Anything that needs a decision before going on: use a dialog. Or the only place an error is shown.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `ref` | `Ref<{ toast(options), dismiss(id), dismissKind(kind) }>` | – | toast() shows one and returns its id. |
| `toast({ kind })` | `string` | – | Toasts of the same kind merge into one. Leave it out and the toast is a kind of its own. |
| `toast({ title, body, icon })` | `string, string, IconSvgElement` | – | What it says, and a HugeIcons icon. |
| `toast({ summary })` | `(n: number) => string` | – | What a kind merged into one says for its count, as "3 photos uploaded". |
| `toast({ tone })` | `"default" \| "danger"` | `"default"` | danger is said at once (role="alert") and its icon takes the danger colour. |
| `toast({ duration })` | `number` | `5000` | How long it stays while nothing is being read, in ms; 0 keeps it until dismissed. |
| `toast({ action })` | `{ label, onClick }` | – | One action, such as Undo or Retry; the toast goes once it's used. Keep it a word that can't be read as closing the toast (not Remove or Close): the × already does that. |
| `placement` | `"page" \| "panel"` | `"page"` | page: over the bottom of the window, in the middle, up to 360px wide, so nearly all of a phone's width; keep anything that has to stay in reach clear of there. panel: over the nearest positioned parent, such as a card. |
| `duration` | `number` | `5000` | The default for every toast. |
| `label` | `string` | `"Notifications"` | Names the list the toasts are in. |
| `hotkey` | `string \| null` | `"alt+KeyT"` | Moves focus to the newest toast from anywhere; null for none. |
| `onPause` | `(paused: boolean) => void` | – | Called when the clocks stop and start again. |

## Keyboard

- **Alt + T:** Moves focus to the newest toast.
- **Tab:** Moves through a toast's action and Dismiss; focus in a kind pulls it apart.
- **Escape:** Dismisses the toast that has focus; focus moves to the next.

## Accessibility

- Each toast is said once as it arrives, in a polite live region; a danger toast in an alert. A kind that merges says its new count.
- Timers stop while the pointer or focus is on the stack, and while the page is hidden (WCAG 2.2.1); give anything with an action a longer duration, or 0.
- Toasts hidden in a merged kind are inert until it's pulled apart, so Tab never lands on something unseen.
- Dismiss buttons are named for their toast ("Dismiss: Archived …"). Focus shows as the button's colour, never a ring.
- A toast is the page's own kind of card, light or dark with the theme, its words in the foreground and muted colours (past 4.5:1 on it in both). The accent goes on the icon, the action and the count, in its text shade where it's text.

## Reduced motion

Toasts appear, merge, pull apart and leave in place, without rising, wobbling or shrinking.
