# Blob

A small goo creature for every name, in twelve shapes: it breathes, blinks and watches the pointer.

```bash
npx shadcn@latest add https://dropling.live/r/blob.json
```

## Example

```tsx
import { Blob } from "@/dropling/components/blob/blob";

/* the same seed always gives the same character, so use something that stays put, like an id */
export function Author({ id, name }: { id: string; name: string }) {
  return (
    <span>
      <Blob seed={id} size={32} /> {name}
    </span>
  );
}
```

## When to use

- Avatars for agents, bots or people without a photo: a name always gives the same Blob.
- Showing who's away: it turns its back.
- Empty states and placeholders that should feel alive.

**Not for:** Showing what an agent is doing: use Mascot.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `seed` | `string \| number` | – | Who it is: the same seed always gives the same Blob. A name, an id, a number. |
| `shape` | `"ball" \| "egg" \| "square" \| "tower" \| "loaf" \| "triangle" \| "dome" \| "hexagon" \| "diamond" \| "flower" \| "star" \| "heart"` | – | The shape to be, instead of the one its seed gives it. |
| `size` | `number` | `48` | Width and height in px: 24–40 for avatars, 96 and up for empty states. |
| `watch` | `boolean` | `true` | Turn toward the pointer, and look about and hop when left alone. Turn it off for long lists. |
| `facing` | `"front" \| "left" \| "right" \| "away"` | `"front"` | Which way it faces. It twists round to get there, and with its back to you it shows a little tail and stops watching the pointer. |
| `sound` | `boolean \| number` | `false` | Give it a voice, made from code: true, or how loud from 0 to 1. A poke pops, and for a while after it you can hear it hop. Its size and seed set its note, and all of them are in tune. Nothing plays before the first click, tap or key on the page. |
| `label` | `string` | – | Names it as an image ("Ada's avatar"). Without one it's decorative and hidden from screen readers. |

## Keyboard

- **Tab:** Passes over it: it isn't a control, so it never takes focus.

## Accessibility

- With a label it's an image (role="img") named by the label, so an avatar is announced as whose it is.
- Without a label it's decoration and hidden from screen readers, as it should be beside a name that's already written out.
- Facing away isn't announced. Say what it means in words, beside it or in the label ("Ada, away").
- It's drawn on an aria-hidden canvas; nothing in it is focusable.
- A poke (click or tap) is only for delight and does nothing else, so there's nothing a keyboard user misses.
- Sound is off unless you turn it on, and never the only sign of anything: every sound goes with a move you can see. Give people a way to turn it off.
- Its eyes are in the colour that sits on the accent, so they keep their contrast on every shade.

## Reduced motion

It holds still: no breathing, blinking, fidgeting or reacting to hover and pokes; it looks straight ahead and doesn't follow the pointer. Facing another way, it's simply turned. A new seed cuts to the new Blob.
