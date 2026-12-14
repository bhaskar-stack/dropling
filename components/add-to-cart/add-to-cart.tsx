"use client";

/*
  Add to Cart, the React shell. A button that tosses a drop of itself into
  your cart (engines/add-to-cart.js): the cart is any element on the page,
  given by ref, and it gulps the drop down. onAdd runs as it lands, so the
  count changes the moment the cart has it; CartCount pops when it does.
*/

import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { mount } from "../../core/mount.js";
import { addToCart } from "../../engines/add-to-cart.js";
import "./add-to-cart.css";

export interface AddToCartProps {
  /** The cart the item flies into: an icon button in the header, say. */
  cart: RefObject<HTMLElement | null>;
  /** The item is in the cart (as the drop lands): add it, bump the count. */
  onAdd: () => void;
  /** The button's words. */
  children?: ReactNode;
  /** Read out once it's in, such as "Linen shirt added to cart". */
  addedLabel?: string;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

const PREFIX = "gk-add-to-cart";

export function AddToCart({ cart, onAdd, children = "Add to cart", addedLabel = "Added to cart", disabled = false, className = "", style }: AddToCartProps) {
  const button = useRef<HTMLButtonElement>(null);
  const api = useRef<ReturnType<typeof addToCart> | null>(null);
  const [said, setSaid] = useState("");
  const added = useRef({ onAdd, addedLabel });
  useEffect(() => { added.current = { onAdd, addedLabel }; });

  useEffect(() => {
    const { api: engine, unmount } = mount(button.current!, addToCart, {
      prefix: PREFIX,
      cart: () => cart.current,
      onLand: () => {
        added.current.onAdd();
        // the same words twice in a row are still read out
        setSaid((s) => (s === added.current.addedLabel ? `${added.current.addedLabel}.` : added.current.addedLabel));
      },
    });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, [cart]);

  return (
    <>
      <button ref={button} type="button" className={`${PREFIX} ${className}`.trim()} style={style} disabled={disabled}
        onClick={() => api.current?.fly()}>
        {children}
      </button>
      <span className={`${PREFIX}-said`} aria-live="polite">{said}</span>
    </>
  );
}

/** The count on a cart: it pops each time it changes, and buds in from nothing at the first. */
export function CartCount({ count, className = "" }: { count: number; className?: string }) {
  if (!count) return null;
  return <span key={count} className={`${PREFIX}-count ${className}`.trim()} aria-hidden="true">{count}</span>;
}
