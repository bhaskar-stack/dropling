"use client";

import { useState } from "react";
import { Dial } from "@/dropling/components/dial/dial";

/* values are strings: a dial turns through named stops, not a run of numbers */
const HEATS = ["Off", "Low", "Medium", "High"].map((label) => ({ value: label.toLowerCase(), label }));

export function Hob() {
  const [heat, setHeat] = useState("low");
  return <Dial aria-label="Hob heat" stops={HEATS} value={heat} onValueChange={setHeat} />;
}
