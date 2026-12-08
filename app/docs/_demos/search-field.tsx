"use client";

/* Live demos for Search Field: searches people really run, a team directory
   that filters as you type, a shop's search already filled in, one in a
   toolbar. */

import { useState } from "react";
import { SearchField } from "../../../components/search-field/search-field";
import { DemoStage } from "../_shell/demo-stage";

const PEOPLE = [
  { name: "Ana Ribeiro", role: "Design" }, { name: "Bruno Costa", role: "Engineering" }, { name: "Carla Mendes", role: "Support" },
  { name: "Diogo Alves", role: "Engineering" }, { name: "Inês Rocha", role: "Marketing" }, { name: "João Pires", role: "Sales" },
  { name: "Marta Lopes", role: "Design" }, { name: "Rui Sousa", role: "Finance" }, { name: "Sofia Martins", role: "Engineering" },
];

/* a team directory: the list narrows as you type */
function Directory() {
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const found = PEOPLE.filter((p) => !query || `${p.name} ${p.role}`.toLowerCase().includes(query)).slice(0, 5);
  return (
    <div className="flex w-72 flex-col gap-3">
      <SearchField aria-label="Search the team" placeholder="Search the team" value={q} onValueChange={setQ} aria-controls="team-results" />
      <ul id="team-results" className="flex flex-col" aria-live="polite">
        {found.map((p) => (
          <li key={p.name} className="flex h-9 items-center justify-between px-2 text-sm">
            <span>{p.name}</span><span className="text-xs text-muted">{p.role}</span>
          </li>
        ))}
        {!found.length && <li className="flex h-9 items-center px-2 text-sm text-muted">No one called “{q.trim()}”</li>}
      </ul>
    </div>
  );
}

/* the hero: the directory */
export function Hero() {
  return <Directory />;
}

/* a shop's search, already filled in: clear it and watch the text go */
function Shop() {
  const [last, setLast] = useState("");
  return (
    <div className="flex w-72 flex-col gap-2">
      <SearchField aria-label="Search the shop" placeholder="Search the shop" defaultValue="linen overshirt" onSubmit={setLast} />
      <span className="h-4 px-2 text-xs text-muted">{last ? `Searching for “${last}”…` : "Enter searches."}</span>
    </div>
  );
}

/* in a toolbar: it fills the room it's given */
function Toolbar() {
  return (
    <div className="flex w-96 items-center gap-3">
      <b className="shrink-0 font-semibold">Orders</b>
      <div className="min-w-0 flex-1"><SearchField aria-label="Search orders" placeholder="Order, name or email" /></div>
    </div>
  );
}

export function Demos() {
  return (
    <DemoStage scenes={[
      { name: "Directory", note: "Type and the clear button buds out of the field. Press it, or Escape, to swallow the text.", demo: <Directory /> },
      { name: "Shop", note: "Already filled in. Clear it and the text slides into the button, which gulps it down.", demo: <Shop /> },
      { name: "Toolbar", note: "It fills the room it's given, here beside a title.", demo: <Toolbar /> },
      { name: "Disabled", note: "Can't be typed in or focused.", demo: <div className="w-72"><SearchField aria-label="Search" defaultValue="Spring collection" disabled /></div> },
    ]} />
  );
}
