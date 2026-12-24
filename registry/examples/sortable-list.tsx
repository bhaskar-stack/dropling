"use client";

import { useState } from "react";
import { SortableList, type SortableItem } from "@/dropling/components/sortable-list/sortable-list";

/* name is what's read out; content is what's shown, if it's more than the name */
export function Stops() {
  const [stops, setStops] = useState<SortableItem[]>([
    { id: "cafe", name: "Coffee" },
    { id: "museum", name: "Museum" },
    { id: "lunch", name: "Lunch by the river" },
  ]);
  return <SortableList aria-label="Today's stops" value={stops} onValueChange={setStops} />;
}
