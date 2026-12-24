"use client";

import { useState } from "react";
import { SegmentedControl } from "@/dropling/components/segmented-control/segmented-control";

export function ViewPicker() {
  const [view, setView] = useState("week");
  return (
    <SegmentedControl
      aria-label="Calendar view"
      options={[{ value: "day", label: "Day" }, { value: "week", label: "Week" }, { value: "month", label: "Month" }]}
      value={view}
      onValueChange={setView}
    />
  );
}
