"use client";

import { useState } from "react";
import { RangeSlider } from "@/dropling/components/range-slider/range-slider";

export function PriceFilter({ onFilter }: { onFilter: (range: [number, number]) => void }) {
  const [price, setPrice] = useState<[number, number]>([40, 180]);
  return (
    <RangeSlider
      aria-label="Price"
      thumbLabels={["Lowest price", "Highest price"]}
      max={300}
      step={10}
      minGap={20}
      value={price}
      onValueChange={setPrice}
      onValueCommit={onFilter}
      formatValue={(v) => `£${v}`}
      getAriaValueText={(v) => `${v} pounds`}
    />
  );
}
