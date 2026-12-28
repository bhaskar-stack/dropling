# Delete Items

Delete in one press, no confirm dialog: you see what went and where, and Undo brings it back.

```bash
npx shadcn@latest add https://dropling.live/r/delete-items.json
```

## Example

```tsx
"use client";

import { useRef, useState } from "react";
import { DeleteItems, flip, type DeleteItemsHandle } from "@/dropling/components/delete-items/delete-items";

const MEMOS = [{ id: "m1", name: "Standup" }, { id: "m2", name: "Song idea" }, { id: "m3", name: "Groceries" }];

export function Memos() {
  const [memos, setMemos] = useState(MEMOS);
  const list = useRef<HTMLUListElement>(null);
  const bin = useRef<DeleteItemsHandle>(null);
  const gone = useRef<{ memo: (typeof MEMOS)[number]; at: number } | null>(null);
  const row = (id: string) => list.current!.querySelector<HTMLElement>(`[data-id="${id}"]`)!;

  /* take it out of the list in the last argument, which runs once the row has gone in, not before */
  const remove = (memo: (typeof MEMOS)[number], at: number) => {
    gone.current = { memo, at };
    void bin.current?.swallow([row(memo.id)], `${memo.name} deleted`, () => setMemos((all) => all.filter((m) => m.id !== memo.id)));
  };
  /* put it back in the list first, then pour it out into its place */
  const undo = () => {
    if (!gone.current) return;
    const { memo, at } = gone.current;
    flip([list.current], () => setMemos((all) => all.toSpliced(at, 0, memo)));
    void bin.current?.release([row(memo.id)]);
  };

  return (
    <>
      <DeleteItems ref={bin} onUndo={undo} />
      <ul ref={list}>
        {memos.map((m, i) => (
          <li key={m.id} data-id={m.id}>
            {m.name} <button type="button" aria-label={`Delete ${m.name}`} onClick={() => remove(m, i)}>Delete</button>
          </li>
        ))}
      </ul>
    </>
  );
}
```

## When to use

- Deleting with one press, where a way back matters more than a question first: a voice memo from its own row, photos picked out of an album, a list of notifications.
- Several at once: they pour in one after another, so it's plain how many went and from where.

**Not for:** Deleting what can't come back (ask first, in a dialog), or a press that should be held to confirm. The bin is for a quick delete with an Undo.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `ref` | `Ref<DeleteItemsHandle>` | – | swallow(elements, words, remove) draws them in, calls remove so you take them out of your list, and says the words with Undo. release(elements) pours them back out, once they're back in the page. |
| `onUndo` | `() => void` | – | Undo: put the things back in your list, then call release() with their elements. Leave it out for no Undo bar, as when each delete gets its own Undo in a Toast Stack (Voice memos does). The bin goes once its lid shuts either way. |
| `undoIn` | `HTMLElement \| null` | – | Where the Undo bar goes: by the control that deleted, such as a card's footer. Left out, it sits beside the bin. |
| `undoFor` | `number` | `5000` | How long Undo is offered, in ms. It waits while the pointer or focus is on it. |
| `className / style` | `string / CSSProperties` | – | On the bin, which sits where it's placed: a card's corner, a toolbar's end. |
| `--dl-delete-items-color` | `CSS colour` | `its own background` | A thing pours in the colour it's seen as; set this on one whose colour is in an image, as a photo in its own. |
| `flip(containers, update)` | `function` | – | Runs your state update so the other items glide to their new places rather than jump; use it around Undo's restore. A grid closes up this way after a delete too. |

## Keyboard

- **Enter / Space:** On Undo: puts back what just went, and focus goes to the first of it.
- **Tab:** To Undo while it's there; focus moves to it by itself when what had focus is what went.
- **Delete / Backspace:** In a swipe-to-dismiss list, dismisses the item you're on, the same as swiping it away.

## Accessibility

- What went is said once in a status region ("3 photos deleted"), with Undo beside it as a real button; with a Toast Stack instead, each toast is said and carries its own Undo.
- Undo waits while you're on it, by pointer or keyboard, so the time limit never takes it away mid-reach.
- A swipe is never the only way: each swipeable item has a dismiss button (shown on hover and focus) and takes Delete. Let go short of a third of the way and it springs back, so a stray drag deletes nothing.
- Focus is never lost: from a thing that's deleted it goes to Undo, and from Undo back to the first thing restored.
- The bin and its goo are drawn only (aria-hidden); Undo's text is the accent's, past 4.5:1 in both themes.

## Reduced motion

Things go and come back in place, with no pour; the bin appears and goes without budding or swinging its lid.
