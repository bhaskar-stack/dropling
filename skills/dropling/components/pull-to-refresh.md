# Pull to Refresh

Pull to load new items, or tap the pill of waiting ones; each arrives in the list where you can see it.

```bash
npx shadcn@latest add https://dropling.live/r/pull-to-refresh.json
```

## Example

```tsx
"use client";

import { useState } from "react";
import { PullToRefresh, PullToRefreshItem } from "@/dropling/components/pull-to-refresh/pull-to-refresh";

/* onRefresh returns a promise: the goo waits for it, then pours in the rows that are new. Each row needs a steady key */
export function Inbox({ load }: { load: () => Promise<{ id: string; subject: string }[]> }) {
  const [mail, setMail] = useState([{ id: "1", subject: "Dinner on Friday?" }]);
  return (
    <PullToRefresh label="Inbox" style={{ height: 420 }} onRefresh={async () => setMail(await load())}>
      <ul>{mail.map((m) => <PullToRefreshItem key={m.id}>{m.subject}</PullToRefreshItem>)}</ul>
    </PullToRefresh>
  );
}
```

## When to use

- A feed, an inbox or a list people check again and again, on touch screens first.
- Anywhere new content arrives at the top: show what's waiting with waiting, and let people take it when they're ready instead of moving the list under them.

**Not for:** Content that changes on its own and should simply appear: a pull is for checking on demand.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `children` | `ReactNode` | – | What scrolls. |
| `onRefresh` | `() => unknown` | – | Runs on a refresh: add the new rows here. Return a promise and the drop hangs until it settles; a rejection shows as a failure. |
| `label` | `string` | – | Names the scrolling region. |
| `waiting` | `number` | `0` | How many new items are ready. Above zero, a pill hangs from the top edge; a tap or a pull pours them in. |
| `pillLabel` | `(n: number) => string` | `"3 new"` | The pill's text for a count. |
| `labels` | `{ refresh?, pull?, release?, refreshing?, done?: (added) => string, failed? }` | `"Refresh" (the bump's name), "Pull to refresh", "Let go to refresh", "Refreshing", "3 new items" or "Up to date", "Couldn't refresh"` | The word beside the drop at each step; the outcomes are also said in the live region. |
| `threshold` | `number` | `64` | Pull this far (px) and letting go refreshes. Capped at 96, where the rubber band still gets to. |
| `haptics` | `boolean` | `true` | A tick as the drop arms, on devices that can. |
| `ref` | `Ref<{ refresh(): void }>` | – | refresh() does what a pull does: for a shortcut, a timer, or a button if your app wants one. |

## Keyboard

- **Tab:** Focuses the bump at the edge (it swells), then the scrolling region, so the arrows and Page keys scroll it.
- **↑ (at the top):** Pulls past the top: refreshes, or pours in what's waiting.
- **Enter / Space:** On the bump: refreshes. On the pill: pours in what's waiting.

## Accessibility

- A pull never needs a drag (WCAG 2.5.7): the bump at the edge is a button named "Refresh" with a 48 by 24 hit area, and waiting items come in with a single tap on the pill. A wheel or trackpad scrolled past the top, and ↑ on the focused list at the top, pull too.
- The scrolling region is focusable and named by label, so it can be scrolled from the keyboard.
- The pill is a real button with its count in words; it leaves the tab order (inert) when nothing is waiting.
- A live region (role="status") says "Refreshing", then how many new items came in, "Up to date" or "Couldn't refresh"; set your own with messages.
- The goo is drawn only (aria-hidden); new rows are ordinary list items, in the DOM from the start.

## Reduced motion

The content still follows the pull, but the pill and the drop appear and go without stretching, bobbing or shuddering, and new rows are simply there.
