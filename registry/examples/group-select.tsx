"use client";

import { useState } from "react";
import { GroupSelect } from "@/dropling/components/group-select/group-select";

/* null leaves a gap, such as an aisle */
const ROWS = ["A", "B", "C"].map((row) => [1, 2, null, 3, 4].map((n) => (n ? { id: `${row}${n}`, label: `${row}${n}`, disabled: row === "A" && n === 1 } : null)));

export function Seats() {
  const [picked, setPicked] = useState<string[]>([]);
  return (
    <>
      <GroupSelect aria-label="Pick two seats together" rows={ROWS} rowLabels={["A", "B", "C"]} size={2} onValueChange={(_, seats) => setPicked(seats)} />
      <p>{picked.length ? picked.join(" and ") : "No seats yet"}</p>
    </>
  );
}
