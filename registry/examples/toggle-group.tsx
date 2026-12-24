"use client";

import { useState } from "react";
import { ToggleGroup } from "@/dropling/components/toggle-group/toggle-group";

export function RepeatDays() {
  const [days, setDays] = useState<string[]>(["mon", "tue"]);
  return (
    <ToggleGroup
      aria-label="Repeat on"
      items={[
        { value: "mon", label: "M", ariaLabel: "Monday" },
        { value: "tue", label: "T", ariaLabel: "Tuesday" },
        { value: "wed", label: "W", ariaLabel: "Wednesday" },
      ]}
      value={days}
      onValueChange={setDays}
    />
  );
}
