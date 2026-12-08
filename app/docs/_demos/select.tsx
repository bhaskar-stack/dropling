"use client";

/* Live demos for Select: choices people make in real forms, a delivery
   speed, a country from a long list, a size with one sold out. */

import { useId, useState } from "react";
import { Select } from "../../../components/select/select";
import { DemoStage } from "../_shell/demo-stage";

const DELIVERY = [
  { value: "standard", label: "Standard · 3–5 days" },
  { value: "express", label: "Express · next day" },
  { value: "pickup", label: "Pick up in store" },
  { value: "locker", label: "Parcel locker" },
];

/* checkout: how it gets to you */
function Delivery() {
  const id = useId();
  const [v, setV] = useState("standard");
  const price = { standard: "Free", express: "€9.90", pickup: "Free", locker: "€1.50" }[v];
  return (
    <div className="flex w-64 flex-col gap-2">
      <span id={id} className="text-sm font-medium">Delivery</span>
      <Select aria-labelledby={id} options={DELIVERY} value={v} onValueChange={setV} />
      <span className="text-xs text-muted">{price}</span>
    </div>
  );
}

/* the hero: the checkout field */
export function Hero() {
  return <Delivery />;
}

const COUNTRIES = ["Australia", "Brazil", "Canada", "Denmark", "France", "Germany", "India", "Ireland", "Italy", "Japan",
  "Mexico", "Netherlands", "Norway", "Portugal", "Singapore", "Spain", "Sweden", "United Kingdom", "United States"]
  .map((c) => ({ value: c.toLowerCase().replace(/ /g, "-"), label: c }));

/* a long list: it scrolls, and typing jumps to a country */
function Country() {
  const id = useId();
  return (
    <div className="flex w-64 flex-col gap-2">
      <span id={id} className="text-sm font-medium">Country</span>
      <Select aria-labelledby={id} options={COUNTRIES} placeholder="Choose a country" name="country" />
    </div>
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
    <DemoStage scenes={[
      { name: "Delivery", note: "The menu drips out of the field. Pick one and it's drawn back up into it.", demo: <Delivery /> },
      { name: "Country", note: "A long list scrolls. Open it and type a letter or two to jump to a country.", demo: <Country /> },
      { name: "Product", note: "Two side by side; XL is sold out, so the keys and the pointer skip it.", demo: <Product /> },
      { name: "Disabled", note: "Shows its value; can't be opened or focused.", demo: <div className="w-64"><Select aria-label="Delivery" options={DELIVERY} defaultValue="express" disabled /></div> },
    ]} />
  );
}
