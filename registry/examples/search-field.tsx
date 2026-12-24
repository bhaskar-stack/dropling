"use client";

import { useState } from "react";
import { SearchField } from "@/dropling/components/search-field/search-field";

const PLACES = ["Lisbon", "Porto", "Faro"];

export function PlaceSearch() {
  const [query, setQuery] = useState("");
  return (
    <>
      <SearchField aria-label="Search places" aria-controls="places" value={query} onValueChange={setQuery} />
      <ul id="places">{PLACES.filter((p) => p.toLowerCase().includes(query.toLowerCase())).map((p) => <li key={p}>{p}</li>)}</ul>
    </>
  );
}
