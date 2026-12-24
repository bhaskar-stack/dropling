"use client";

import { useState } from "react";
import { Stepper } from "@/dropling/components/stepper/stepper";

export function Guests() {
  const [guests, setGuests] = useState(2);
  return (
    <Stepper aria-label="Guests" min={1} max={8} value={guests} onValueChange={setGuests} getAriaValueText={(n) => `${n} ${n === 1 ? "guest" : "guests"}`} />
  );
}
