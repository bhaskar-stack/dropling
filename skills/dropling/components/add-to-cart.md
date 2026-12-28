# Add to Cart

Shows where the item went: it flies into the cart and the count confirms it, no toast needed.

```bash
npx shadcn@latest add https://dropling.live/r/add-to-cart.json
```

## Example

```tsx
"use client";

import { useRef, useState } from "react";
import { AddToCart, CartCount } from "@/dropling/components/add-to-cart/add-to-cart";

export function Product() {
  const cart = useRef<HTMLButtonElement>(null);
  const [count, setCount] = useState(0);
  return (
    <>
      {/* the drop travels to whatever cart points at */}
      <button ref={cart} type="button">Cart <CartCount count={count} /></button>
      <AddToCart cart={cart} onAdd={() => setCount((n) => n + 1)} />
    </>
  );
}
```

## When to use

- Adding something to a cart, a basket, a list or a bag that sits somewhere else on the page.
- When it helps to see where the thing went, so people know where to find it.

**Not for:** Saving something in place, such as a favourite (use a toggle), or anything the person carries themselves (use Drop Target).

## Props

| Prop | Type | Default | What it does |
|---|---|---|---|
| `cart` | `RefObject<HTMLElement \| null>` | – | The cart it flies into: any element on the page. |
| `onAdd` | `() => void` | – | As the drop lands: add the item and bump the count. |
| `children` | `ReactNode` | `"Add to cart"` | The button's words. |
| `addedLabel` | `string` | `"Added to cart"` | Read out once it's in. |
| `disabled` | `boolean` | `false` | Can't be pressed, such as when sold out. |
| `CartCount` | `{ count: number }` | – | A count for the cart that pops each time it changes, and isn't shown at 0. |

## Keyboard

- **Enter / Space:** Add it: the same flight as a click.

## Accessibility

- A plain button; what it adds is announced politely as it lands (addedLabel).
- Name the cart with its count ("Cart, 3 items"); CartCount itself is hidden from screen readers.
- Keyboard focus deepens the button, never a ring.

## Reduced motion

No flight: the item is added at once and the count changes without popping.
