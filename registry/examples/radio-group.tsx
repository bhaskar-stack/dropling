"use client";

import { useState } from "react";
import { RadioGroup } from "@/dropling/components/radio-group/radio-group";

export function Delivery() {
  const [speed, setSpeed] = useState("standard");
  return (
    <RadioGroup
      aria-label="Delivery"
      name="delivery"
      value={speed}
      onValueChange={setSpeed}
      options={[
        { value: "standard", label: "Standard", description: "3 to 5 days, free" },
        { value: "express", label: "Express", description: "Tomorrow, £6" },
      ]}
    />
  );
}
