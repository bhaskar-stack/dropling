"use client";

/* Live demos for Add to Cart: a shop's product card with the cart up in the
   header, a row of add-ons, and a sold-out one. */

import { useRef, useState } from "react";
import { AddToCart, CartCount } from "../../../components/add-to-cart/add-to-cart";
import { DemoStage } from "../_shell/demo-stage";

const Bag = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4.5 6.5h11l-.8 9.5H5.3zM7.5 6.5V5a2.5 2.5 0 0 1 5 0v1.5" />
  </svg>
);

/* a shop: the cart in the header, a product below; the bag gulps each one down */
function Shop({ soldOut = false }: { soldOut?: boolean }) {
  const cart = useRef<HTMLButtonElement>(null);
  const [count, setCount] = useState(0);
  return (
    <div className="flex w-72 flex-col gap-6">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">Fieldhouse</span>
        <button ref={cart} type="button" aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`} className="relative grid size-10 place-items-center rounded-full bg-black/5 dark:bg-white/10">
          <Bag />
          <CartCount count={count} className="absolute -right-1 -top-1" />
        </button>
      </div>
      <div className="flex flex-col gap-3">
        <div className="aspect-[4/3] rounded-2xl bg-gradient-to-br from-stone-300 to-stone-400 dark:from-stone-600 dark:to-stone-800" aria-hidden="true" />
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-medium">Linen overshirt</span>
          <span className="text-sm text-muted tabular-nums">€68</span>
        </div>
        <AddToCart cart={cart} onAdd={() => setCount((n) => n + 1)} addedLabel="Linen overshirt added to cart" disabled={soldOut}>
          {soldOut ? "Sold out" : "Add to cart"}
        </AddToCart>
      </div>
    </div>
  );
}

/* add-ons: small buttons in a list, one cart */
function AddOns() {
  const cart = useRef<HTMLButtonElement>(null);
  const [count, setCount] = useState(1);
  return (
    <div className="flex w-72 flex-col gap-3">
      {["Gift wrap · €4", "Spare laces · €6", "Care kit · €12"].map((n) => (
        <div key={n} className="flex items-center justify-between">
          <span className="text-sm">{n}</span>
          <AddToCart cart={cart} onAdd={() => setCount((c) => c + 1)} addedLabel={`${n.split(" ·")[0]} added`} className="!h-8 !px-3 !text-xs">Add</AddToCart>
        </div>
      ))}
      <button ref={cart} type="button" aria-label={`Basket, ${count} items`} className="mt-2 flex items-center gap-2 self-end rounded-full bg-black/5 px-3 py-2 text-sm dark:bg-white/10">
        <Bag /> Basket <CartCount count={count} />
      </button>
    </div>
  );
}

export function Hero() {
  return <Shop />;
}

export function Demos() {
  return (
    <DemoStage tall scenes={[
      { name: "Shop", note: "The drop pulls out of the button and is tossed up into the bag, which gulps it down; the count pops. Press a few times quickly.", demo: <Shop /> },
      { name: "Add-ons", note: "Small buttons in a list, all into one basket below them: the arc works in any direction.", demo: <AddOns /> },
      { name: "Sold out", note: "Disabled.", demo: <Shop soldOut /> },
    ]} />
  );
}
