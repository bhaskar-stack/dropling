"use client";

/* Live demos for Drop Target: sorting an inbox, filing photos into albums,
   and a disabled one. */

import { useState } from "react";
import { DropTarget, type DropItem, type DropZone } from "../../../components/drop-target/drop-target";
import { DemoStage } from "../_shell/demo-stage";

const Icon = ({ d }: { d: string }) => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const ARCHIVE = "M3 4.5h12v3H3zM4 7.5v6.5h10V7.5M7.5 10.5h3";
const LATER = "M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM9 6v3l2 1.5";
const TRASH = "M3.5 5h11M7 5V3.5h4V5M5 5l.7 9.5h6.6L13 5";

const MAIL: DropItem[] = [
  ["Your order has shipped", "Arrives Thursday"],
  ["Team lunch on Friday?", "Mira: thinking of the noodle place"],
  ["Invoice #4821", "Due in 14 days"],
  ["Weekly digest", "Five stories you missed"],
].map(([label, description], i) => ({ id: `m${i}`, name: label, label, description }));

/* the inbox: each email filed into one of three, its count popping */
function Inbox() {
  const [items, setItems] = useState(MAIL);
  const [counts, setCounts] = useState<Record<string, number>>({ archive: 12, later: 3, trash: 0 });
  const targets: DropZone[] = [
    { id: "archive", label: "Archive", icon: <Icon d={ARCHIVE} />, count: counts.archive },
    { id: "later", label: "Later", icon: <Icon d={LATER} />, count: counts.later },
    { id: "trash", label: "Trash", icon: <Icon d={TRASH} />, count: counts.trash },
  ];
  return (
    <DropTarget aria-label="Inbox" className="w-80" items={items} targets={targets}
      empty={<button type="button" className="underline" onClick={() => setItems(MAIL)}>Inbox zero. Refill</button>}
      onDrop={(item, target) => { setItems((is) => is.filter((i) => i.id !== item)); setCounts((c) => ({ ...c, [target]: c[target] + 1 })); }} />
  );
}

const PHOTOS: DropItem[] = ["Harbour at dawn", "Ferry queue", "Market stall", "Lighthouse"].map((n, i) => ({ id: `p${i}`, name: n, label: n }));
function Albums() {
  const [items, setItems] = useState(PHOTOS);
  const [counts, setCounts] = useState<Record<string, number>>({ trip: 41, best: 8 });
  return (
    <DropTarget aria-label="Photos" className="w-80" items={items}
      targets={[{ id: "trip", label: "Lisbon trip", count: counts.trip }, { id: "best", label: "Favourites", count: counts.best }]}
      empty={<button type="button" className="underline" onClick={() => setItems(PHOTOS)}>All filed. Again</button>}
      onDrop={(item, target) => { setItems((is) => is.filter((i) => i.id !== item)); setCounts((c) => ({ ...c, [target]: c[target] + 1 })); }} />
  );
}

export function Hero() {
  return <Inbox />;
}

export function Demos() {
  return (
    <DemoStage tall scenes={[
      { name: "Inbox", note: "Carry an email and the places reach for it; let go on one and it's swallowed, and its count pops. Pull away and the arm snaps back.", demo: <Inbox /> },
      { name: "Albums", note: "By keyboard: Space picks a photo up, the arrows pass the reach from album to album, Space drops it.", demo: <Albums /> },
      { name: "Disabled", note: "Can't be carried.", demo: <DropTarget aria-label="Inbox" className="w-80" items={MAIL.slice(0, 2)} targets={[{ id: "a", label: "Archive", icon: <Icon d={ARCHIVE} /> }, { id: "t", label: "Trash", icon: <Icon d={TRASH} /> }]} onDrop={() => {}} disabled /> },
    ]} />
  );
}
