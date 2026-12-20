import type { DocsEntry } from "./types";

export const addToCartEntry: DocsEntry = {
  slug: "add-to-cart",
  title: "Add to Cart",
  category: "Drag and drop",
  relationships: ["Commitment"],
  summary: "Shows where the item went: it flies into the cart and the count confirms it, no toast needed.",
  whenToUse: [
    "Adding something to a cart, a basket, a list or a bag that sits somewhere else on the page.",
    "When it helps to see where the thing went, so people know where to find it.",
  ],
  notFor: "Saving something in place, such as a favourite (use a toggle), or anything the person carries themselves (use Drop Target).",
  props: [
    { name: "cart", type: "RefObject<HTMLElement | null>", description: "The cart it flies into: any element on the page." },
    { name: "onAdd", type: "() => void", description: "As the drop lands: add the item and bump the count." },
    { name: "children", type: "ReactNode", default: "\"Add to cart\"", description: "The button's words." },
    { name: "addedLabel", type: "string", default: "\"Added to cart\"", description: "Read out once it's in." },
    { name: "disabled", type: "boolean", default: "false", description: "Can't be pressed, such as when sold out." },
    { name: "CartCount", type: "{ count: number }", description: "A count for the cart that pops each time it changes, and isn't shown at 0." },
  ],
  keyboard: [
    { keys: "Enter / Space", action: "Add it: the same flight as a click." },
  ],
  accessibility: [
    "A plain button; what it adds is announced politely as it lands (addedLabel).",
    "Name the cart with its count (\"Cart, 3 items\"); CartCount itself is hidden from screen readers.",
    "Keyboard focus deepens the button, never a ring.",
  ],
  reducedMotion: "No flight: the item is added at once and the count changes without popping.",
  clip: "5 s loop: Add to cart is pressed, a drop pulls out of the button and arcs up into the bag in the header, which gulps it down as the count pops from 0 to 1, then twice more quickly.",
  files: [
    "components/add-to-cart/add-to-cart.tsx",
    "components/add-to-cart/add-to-cart.css",
    "engines/add-to-cart.js",
    "core/spring.js",
    "core/filter.js",
    "core/neck.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
