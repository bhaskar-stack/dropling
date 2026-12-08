"use client";

/* Live demos for Radio Group: choices with a little weight to them, where
   seeing the dot leave one option for the next makes the change feel made. */

import { useId, useState } from "react";
import { RadioGroup } from "../../../components/radio-group/radio-group";
import { DemoStage } from "../_shell/demo-stage";

/* a checkout's shipping options: the total follows the choice */
const SHIPPING = [
  { value: "standard", label: "Standard", description: "4–6 business days", price: 0 },
  { value: "express", label: "Express", description: "2 business days", price: 9 },
  { value: "overnight", label: "Overnight", description: "Tomorrow, before noon", price: 24 },
];
function Shipping() {
  const heading = useId();
  const [method, setMethod] = useState("standard");
  const price = SHIPPING.find((s) => s.value === method)!.price;
  return (
    <div className="flex w-72 flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <span id={heading} className="font-semibold">Shipping</span>
        <span className="text-sm text-muted tabular-nums">Total <b className="font-semibold text-fg">${(64 + price).toFixed(2)}</b></span>
      </div>
      <RadioGroup aria-labelledby={heading} value={method} onValueChange={setMethod} name="shipping"
        options={SHIPPING.map((s) => ({ value: s.value, label: s.label, description: `${s.description} · ${s.price ? `$${s.price}` : "Free"}` }))} />
    </div>
  );
}

/* the hero: shipping options at checkout */
export function Hero() {
  return <Shipping />;
}

/* a row: the dot travels sideways too */
function Row() {
  const heading = useId();
  return (
    <div className="flex flex-col items-start gap-2.5">
      <span id={heading} className="text-sm font-semibold">Notify me about</span>
      <RadioGroup aria-labelledby={heading} orientation="horizontal" defaultValue="mentions"
        options={[{ value: "all", label: "Everything" }, { value: "mentions", label: "Mentions" }, { value: "none", label: "Nothing" }]} />
    </div>
  );
}

/* nothing chosen yet: the first pick buds the dot, and clearing melts it */
function Unset() {
  const heading = useId();
  const [size, setSize] = useState<string | null>(null);
  return (
    <div className="flex w-64 flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <span id={heading} className="font-semibold">Size</span>
        <button type="button" onClick={() => setSize(null)} disabled={size === null}
          className="text-sm text-muted underline-offset-2 hover:underline disabled:opacity-40 disabled:no-underline">Clear</button>
      </div>
      <RadioGroup aria-labelledby={heading} value={size} onValueChange={setSize} required
        options={[{ value: "s", label: "Small" }, { value: "m", label: "Medium" }, { value: "l", label: "Large" }]} />
    </div>
  );
}

/* options that are off are skipped, by the arrows and by the dot */
function Unavailable() {
  return (
    <div className="w-72">
      <RadioGroup aria-label="Delivery" defaultValue="pickup"
        options={[
          { value: "pickup", label: "Pick up in store", description: "Ready in an hour" },
          { value: "courier", label: "Courier", description: "Not available at this address", disabled: true },
          { value: "post", label: "Post", description: "3–5 business days" },
        ]} />
    </div>
  );
}

export function Demos() {
  return (
    <DemoStage scenes={[
      { name: "Shipping", note: "The dot leaves its ring on a neck, and the old ring lets go as it lands.", demo: <Shipping /> },
      { name: "Row", note: "A row works the same way; the dot squashes along the way it came.", demo: <Row /> },
      { name: "Unset", note: "Nothing chosen to start. The first pick buds a dot; Clear melts it away.", demo: <Unset /> },
      { name: "Unavailable", note: "Courier is off: the arrows skip it and the dot passes over it.", demo: <Unavailable /> },
    ]} />
  );
}
