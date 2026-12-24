"use client";

import { useState } from "react";
import { DatePicker } from "@/dropling/components/date-picker/date-picker";

export function Appointment() {
  const [day, setDay] = useState<Date | null>(null);
  return (
    <DatePicker
      aria-label="Appointment day"
      value={day}
      onValueChange={setDay}
      isDateUnavailable={(date) => date.getDay() === 0}
    />
  );
}

/* mode="range" picks a start and an end, and changes the value's type to match */
export function Stay() {
  const [stay, setStay] = useState<{ start: Date; end: Date } | null>(null);
  return <DatePicker mode="range" aria-label="Your stay" value={stay} onValueChange={setStay} />;
}
