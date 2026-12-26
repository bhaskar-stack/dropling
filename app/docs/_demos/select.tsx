"use client";

/* Live demos for Select: choices people make in real forms, a delivery
   speed, a country from a long list, a size with one sold out. */

import { useId, useState } from "react";
import { Select } from "../../../components/select/select";
import { DemoFrame } from "../_shell/demo-frame";
import { DemoStage } from "../_shell/demo-stage";

const DELIVERY = [
  { value: "standard", label: "Standard · 3–5 days" },
  { value: "express", label: "Express · next day" },
  { value: "pickup", label: "Pick up in store" },
  { value: "locker", label: "Parcel locker" },
];

const PRICES: Record<string, string> = { standard: "Free", express: "€9.90", pickup: "Free", locker: "€1.50" };

/* checkout: how it gets to you */
function Delivery() {
  const id = useId();
  const [v, setV] = useState("standard");
  const price = PRICES[v];
  return (
    <div className="flex w-64 flex-col gap-2">
      {/* the price is up here, clear of the list, which opens where a line under the field would be */}
      <div className="flex items-baseline justify-between gap-3">
        <span id={id} className="text-sm font-medium">Delivery</span>
        <span className="text-xs text-muted">{price}</span>
      </div>
      <Select aria-labelledby={id} options={DELIVERY} value={v} onValueChange={setV} />
    </div>
  );
}

const COUNTRIES = ["Australia", "Brazil", "Canada", "Denmark", "France", "Germany", "India", "Ireland", "Italy", "Japan",
  "Mexico", "Netherlands", "Norway", "Portugal", "Singapore", "Spain", "Sweden", "United Kingdom", "United States"]
  .map((c) => ({ value: c.toLowerCase().replace(/ /g, "-"), label: c }));

/* a long list: it scrolls, and typing jumps to a country */
function Country() {
  const id = useId();
  return (
    <div className="flex w-64 flex-col gap-1.5">
      <span id={id} className="text-sm font-medium">Country</span>
      <Select aria-labelledby={id} options={COUNTRIES} placeholder="Choose a country" name="country" />
    </div>
  );
}

/* the overview's: where it's going and how, with what that costs across from the heading */
export function Shipping() {
  const country = useId(), delivery = useId();
  const [v, setV] = useState("standard");
  return (
    <DemoFrame heading="Shipping" status={PRICES[v]}>
      <div className="flex flex-col gap-2">
        <span id={country} className="text-sm font-medium">Country</span>
        <Select aria-labelledby={country} options={COUNTRIES} defaultValue="portugal" />
      </div>
      <div className="flex flex-col gap-2">
        <span id={delivery} className="text-sm font-medium">Delivery</span>
        <Select aria-labelledby={delivery} options={DELIVERY} value={v} onValueChange={setV} />
      </div>
    </DemoFrame>
  );
}

const SIZES = [
  { value: "s", label: "S" }, { value: "m", label: "M" }, { value: "l", label: "L" },
  { value: "xl", label: "XL · sold out", disabled: true },
];
const COLOURS = [{ value: "sand", label: "Sand" }, { value: "olive", label: "Olive" }, { value: "ink", label: "Ink" }];

/* a product: two selects side by side, one option sold out */
function Product() {
  const size = useId(), colour = useId();
  return (
    <div className="flex w-72 flex-col gap-3">
      <b className="font-semibold">Linen overshirt <span className="font-normal text-muted">· €69</span></b>
      <div className="flex gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <span id={size} className="text-sm font-medium">Size</span>
          <Select aria-labelledby={size} options={SIZES} defaultValue="m" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <span id={colour} className="text-sm font-medium">Colour</span>
          <Select aria-labelledby={colour} options={COLOURS} defaultValue="sand" />
        </div>
      </div>
    </div>
  );
}

export function Demos() {
  return (
    <DemoStage phone={160} scenes={[
      { name: "Delivery", demo: <Delivery /> },
      { name: "Country", demo: <Country /> },
      { name: "Product", demo: <Product /> },
      { name: "Disabled", demo: <div className="w-64"><Select aria-label="Delivery" options={DELIVERY} defaultValue="express" disabled /></div> },
    ]} />
  );
}
