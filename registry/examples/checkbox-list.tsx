"use client";

import { useState } from "react";
import { CheckboxList } from "@/dropling/components/checkbox-list/checkbox-list";

export function Packing() {
  const [packed, setPacked] = useState<string[]>(["passport"]);
  return (
    <CheckboxList
      aria-label="Packing list"
      selectAll="Everything"
      options={[
        { value: "passport", label: "Passport" },
        { value: "charger", label: "Charger" },
        { value: "raincoat", label: "Raincoat", description: "Rain on Tuesday" },
      ]}
      value={packed}
      onValueChange={setPacked}
    />
  );
}
