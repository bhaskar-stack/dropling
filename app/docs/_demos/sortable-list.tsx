"use client";

/* Live demos for Sortable List: a road trip's stops, a ranked shortlist, and
   a disabled one. */

import { useState } from "react";
import { SortableList, type SortableItem } from "../../../components/sortable-list/sortable-list";
import { DemoStage } from "../_shell/demo-stage";

const STOPS = ["Porto", "Coimbra", "Nazaré", "Sintra", "Lisbon"];
/* a trip: the order is the route, and the first and last are where you start and end */
function Trip() {
  const [rows, setRows] = useState<SortableItem[]>(STOPS.map((s) => ({ id: s, name: s })));
  return (
    <div className="flex w-72 flex-col gap-2">
      <SortableList aria-label="Stops, in order" value={rows} onValueChange={setRows} />
      <p className="px-1 text-xs text-muted">From {rows[0].name} to {rows[rows.length - 1].name}</p>
    </div>
  );
}

const PICKS: SortableItem[] = [
  ["Linen shirt", "€48"], ["Canvas tote", "€22"], ["Field watch", "€160"], ["Wool socks", "€14"],
].map(([n, p]) => ({ id: n, name: `${n}, ${p}`, content: <span className="flex justify-between"><span>{n}</span><span className="text-muted tabular-nums">{p}</span></span> }));

export function Hero() {
  return <Trip />;
}

export function Demos() {
  return (
    <DemoStage scenes={[
      { name: "Trip", note: "Carry a stop: the others glide aside, and the two either side of the gap lean in to meet it.", demo: <Trip /> },
      { name: "Wishlist", note: "Rows with more in them. By keyboard: Space picks one up, ↑ ↓ move it, Space puts it down.", demo: <div className="w-72"><SortableList aria-label="Wishlist, most wanted first" defaultValue={PICKS} /></div> },
      { name: "Disabled", note: "Shows the order; can't be changed.", demo: <div className="w-72"><SortableList aria-label="Stops" defaultValue={STOPS.slice(0, 3).map((s) => ({ id: s, name: s }))} disabled /></div> },
    ]} />
  );
}
