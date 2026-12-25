# Colour Swatches

Pick a colour and see it land on the thing it colours, not just a ring on the swatch.

```bash
npx shadcn@latest add bhaskar-stack/dropling/colour-swatches
```

## Example

```tsx
"use client";

import { useRef, type CSSProperties } from "react";
import { ColourSwatches } from "@/dropling/components/colour-swatches/colour-swatches";

const COLOURS = [
  { value: "sand", label: "Sand", color: "#d8c3a5" },
  { value: "moss", label: "Moss", color: "#6b7f5c" },
  { value: "ink", label: "Ink", color: "#2a2f45" },
];

export function MugColour() {
  const mug = useRef<HTMLDivElement>(null);
  return (
    <>
      {/* pourInto is optional. With this class the element is painted for you: say what colour it starts, and each pick floods in */}
      <div ref={mug} className="dl-colour-swatches-target" style={{ width: 120, height: 120, borderRadius: 16, "--dl-colour-swatches-from": "#d8c3a5" } as CSSProperties} />
      <ColourSwatches aria-label="Mug colour" options={COLOURS} defaultValue="sand" pourInto={mug} />
    </>
  );
}
```

## When to use

- Picking a colour for something on screen: a product, a cover, a note, a theme.
- When the thing being coloured is in view, so the pour has somewhere to land.

**Not for:** Choices that aren't colours: use Radio Group or Segmented Control. Any colour at all: use a colour picker.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `options` | `{ value: string; label: string; color: string; disabled?: boolean }[]` | – | The colours, in order. label names each one for screen readers and the tooltip; disabled strikes it through (sold out). |
| `value` | `string \| null` | – | Controlled value; null for no pick yet. Pair it with onValueChange. |
| `defaultValue` | `string` | – | Starting value when uncontrolled. |
| `onValueChange` | `(value: string, swatch) => void` | – | Every new pick, by pointer or key, with the swatch itself. |
| `pourInto` | `RefObject<HTMLElement>` | – | What each pick pours into. Give it the class dl-colour-swatches-target and the flood is painted for you; or paint it yourself from the dl-colour-swatches-land event (the colour, and where it landed) and dl-colour-swatches-fill, as the 3D T-shirt does. |
| `pourAt` | `[number, number]` | `[0.5, 0.5]` | Where the pour lands on the target, as fractions of its width and height. |
| `size` | `"md" \| "sm"` | `"md"` | 28px swatches, or 20px for tight rows. |
| `name` | `string` | – | Submits the value with a form. |
| `disabled` | `boolean` | `false` | Turns every swatch off. |
| `aria-label / aria-labelledby` | `string` | – | Names the group. |

## Keyboard

- **Tab:** Move to the picked swatch (or the first). The row is one stop.
- **← → ↑ ↓:** Pick the next or previous swatch, pouring it; struck-through ones are passed over.
- **Home / End:** Pick the first or last swatch.

## Accessibility

- It's a role="radiogroup" of <button role="radio"> swatches, each named by its colour, so a pick is read as "Cobalt, radio button, checked".
- Name every colour, and say the picked one in text nearby, as the demos do: a swatch alone tells nothing to someone who can't see it, or can't tell two greens apart.
- A soft tile sits behind the picked swatch, and pale swatches keep a hairline edge, so the pick shows on any colour; the tile travels to a new pick on goo, like the Segmented Control's.
- The pour is drawn on a layer over the page that's aria-hidden and takes no clicks; the target's colour changes whether or not anyone sees it.

## Reduced motion

No pour: the target takes the new colour at once.
