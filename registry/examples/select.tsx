"use client";

import { useState } from "react";
import { Select } from "@/dropling/components/select/select";

export function Country() {
  const [country, setCountry] = useState<string | null>(null);
  return (
    <Select
      aria-label="Country"
      placeholder="Choose a country"
      options={[{ value: "pt", label: "Portugal" }, { value: "es", label: "Spain" }, { value: "fr", label: "France" }]}
      value={country}
      onValueChange={setCountry}
    />
  );
}
