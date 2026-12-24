"use client";

import { useState } from "react";
import { RangeCalendar } from "@/dropling/components/range-calendar/range-calendar";

export function Stay() {
  const [stay, setStay] = useState<{ start: Date; end: Date } | null>(null);
  return <RangeCalendar aria-label="Your stay" min={new Date()} value={stay} onValueChange={setStay} />;
}
