"use client";

import { useState } from "react";
import { Slider } from "@/dropling/components/slider/slider";

/* onValueChange runs as it moves; onValueCommit once, when it's let go */
export function Tip({ onSave }: { onSave?: (percent: number) => void }) {
  const [tip, setTip] = useState(15);
  return (
    <Slider
      aria-label="Tip"
      max={30}
      stops={[10, 15, 20]}
      value={tip}
      onValueChange={setTip}
      onValueCommit={onSave}
      formatValue={(v) => `${v}%`}
      getAriaValueText={(v) => `${v} percent`}
    />
  );
}
