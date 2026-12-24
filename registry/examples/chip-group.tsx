"use client";

import { useState } from "react";
import { ChipGroup, type ChipSet } from "@/dropling/components/chip-group/chip-group";

export function Tables() {
  const [sets, setSets] = useState<ChipSet[]>([
    { id: "window", label: "Window table", chips: [{ id: "ana", label: "Ana" }, { id: "tom", label: "Tom" }] },
    { id: "garden", label: "Garden table", chips: [{ id: "mei", label: "Mei" }] },
  ]);
  return <ChipGroup aria-label="Seating" value={sets} onValueChange={setSets} />;
}
