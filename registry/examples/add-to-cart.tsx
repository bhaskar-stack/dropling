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
