# Badge

A count that grows out of its icon, so a new count is noticed without anything else moving.

```bash
npx shadcn@latest add https://dropling.live/r/badge.json
```

## Example

```tsx
import { Badge } from "@/dropling/components/badge/badge";

export function InboxButton({ unread }: { unread: number }) {
  return (
    <Badge count={unread}>
      <button type="button" aria-label={unread ? `Inbox, ${unread} unread` : "Inbox"}>Inbox</button>
    </Badge>
  );
}
```

## When to use

- How many of something are waiting on a control: unread messages on a tab.
- A dot, for a state rather than a number: someone online, out of the bottom of their face.

**Not for:** Status labels or tags with words in them (use a chip), or the only place a count is said: put it in the control's name too.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `count` | `number` | `0` | How many; 0 or less and the icon takes the badge back. |
| `dot` | `boolean` | `false` | A dot instead of a number. |
| `max` | `number` | `99` | Past this it reads "99+". |
| `placement` | `"top-end" \| "top-start" \| "bottom-end" \| "bottom-start"` | `"top-end"` | Which corner of its child it sits on. |
| `inset` | `number` | `3` | How far in from that corner its middle sits, in px. |
| `children` | `ReactNode` | – | What it counts for: an icon, an avatar. |
| `--dl-badge-color` | `CSS colour` | `the accent` | A colour of its own where the badge means one thing whatever the accent, as online green on a presence dot; keep it 3:1 against what's behind it. |

## Keyboard

## Accessibility

- The badge is drawn only (aria-hidden): the count belongs in the name of the control it's on, as "Inbox, 3 unread", so it's heard where it matters.
- Its number is the accent's contrast on the accent, past 4.5:1 in both themes, at 11px semibold with tabular figures so it doesn't jitter as it counts.
- A dot carries no number; say what it means in the control's name too ("Kofi, online").

## Reduced motion

The badge appears, changes and goes in place, without budding, popping or stretching.
