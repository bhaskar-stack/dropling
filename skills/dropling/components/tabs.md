# Tabs

Tabs whose underline moves to the one you pick, so you see where you came from.

```bash
npx shadcn@latest add https://dropling.live/r/tabs.json
```

## Example

```tsx
import { Tabs } from "@/dropling/components/tabs/tabs";

export function Listing() {
  return (
    <Tabs
      aria-label="About this flat"
      items={[
        { value: "about", label: "About", content: <p>Two bedrooms above a bakery in Alfama.</p> },
        { value: "rules", label: "House rules", content: <p>Quiet after 10 pm.</p> },
      ]}
    />
  );
}
```

## When to use

- Switching between panels of related content on one page.

**Not for:** Two or three modes of one view: Segmented Control reads better.

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `items` | `{ value: string; label: ReactNode; content: ReactNode; disabled?: boolean }[]` | – | The tabs and their panels, in order. |
| `value` | `string` | – | Controlled open tab. Pair it with onValueChange. |
| `defaultValue` | `string` | `the first tab that's on` | The tab open at first when uncontrolled. |
| `onValueChange` | `(value: string) => void` | – | Every tab opened, by pointer or key. |
| `aria-label / aria-labelledby` | `string` | – | Names the tab list. |

## Keyboard

- **Tab:** Move focus to the open tab, then into its panel.
- **← →:** Open the next or previous tab, skipping ones that are off. Wraps at the ends.
- **Home / End:** Open the first or last tab that's on.

## Accessibility

- role="tablist" with a <button role="tab"> per tab: aria-selected on the open one, aria-controls pointing at its panel, and each role="tabpanel" labelled by its tab.
- Only the open tab is in the tab order; the arrows open tabs as they move.
- Every panel stays in the page, hidden when closed, so what's in it is still there when you come back. Panels take focus, so a panel with nothing focusable in it can still be reached and read.
- The bar is drawn in an aria-hidden layer; the open tab is announced through the tabs themselves.

## Reduced motion

The bar moves straight to the new tab, with no stretch or snap, and the labels change colour without fading.
