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

/* unread mail carries a dot of the accent; read mail, none */
const Unread = ({ on }: { on: boolean }) => <span className="block size-1.5 rounded-full" style={{ background: on ? "var(--gk-color-accent)" : "transparent" }} />;
const MAIL: DropItem[] = ([
  ["Your order has shipped", "Arrives Thursday", true],
  ["Team lunch on Friday?", "Mira: thinking of the noodle place", true],
  ["Invoice #4821", "Due in 14 days", false],
  ["Weekly digest", "Five stories you missed", false],
] as const).map(([label, description, unread], i) => ({ id: `m${i}`, name: label, label, description, icon: <Unread on={unread} /> }));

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
    <DropTarget aria-label="Inbox" className="w-80" items={items} targets={targets} heading="Inbox" status={items.length ? `${items.length} to sort` : "All sorted"}
      empty={<>Inbox zero. <button type="button" className="underline underline-offset-2" onClick={() => setItems(MAIL)}>Refill</button></>}
      onDrop={(item, target) => { setItems((is) => is.filter((i) => i.id !== item)); setCounts((c) => ({ ...c, [target]: c[target] + 1 })); }} />
  );
}

/* photos: square tiles in a grid, filed into round albums; each one crumbles into its own colours as it's grabbed */
const SHOTS = [
  ["Harbour at dawn", "#f4a261", "#2a6f97"], ["Ferry queue", "#8ecae6", "#219ebc"], ["Market stall", "#e76f51", "#f4a261"],
  ["Lighthouse", "#adb5bd", "#495057"], ["Tram 28", "#ffb703", "#fb8500"], ["Sunset, Alfama", "#ff8fab", "#6a4c93"],
] as const;
const PHOTOS: DropItem[] = SHOTS.map(([n, a, b], i) => ({
  id: `p${i}`, name: n, colors: [a, b],
  label: <span className="block size-full rounded-lg" style={{ background: `linear-gradient(135deg, ${a}, ${b})` }} aria-hidden="true" />,
}));
const Album = ({ a, b }: { a: string; b: string }) => <span className="block size-6 rounded-full" style={{ background: `linear-gradient(135deg, ${a}, ${b})` }} />;
function Photos() {
  const [items, setItems] = useState(PHOTOS);
  const [counts, setCounts] = useState<Record<string, number>>({ trip: 41, best: 8 });
  return (
    <DropTarget aria-label="Photos" className="w-80" layout="grid" items={items} heading="Camera roll" status={`${items.length} new`}
      targets={[{ id: "trip", label: "Lisbon trip", icon: <Album a="#ffb703" b="#fb8500" />, count: counts.trip }, { id: "best", label: "Favourites", icon: <Album a="#ff8fab" b="#6a4c93" />, count: counts.best }]}
      empty={<>All filed. <button type="button" className="underline underline-offset-2" onClick={() => setItems(PHOTOS)}>Again</button></>}
      onDrop={(item, target) => { setItems((is) => is.filter((i) => i.id !== item)); setCounts((c) => ({ ...c, [target]: c[target] + 1 })); }} />
  );
}

export function Hero() {
  return <Inbox />;
}

export function Demos() {
  return (
    <DemoStage tall scenes={[
      { name: "Inbox", note: "Grab an email and it crumbles into a drop under the pointer; the place you're over swells and reaches for it. Let go and it's swallowed, and the count pops.", demo: <Inbox /> },
      { name: "Photos", note: "Tiles in a grid (layout=\"grid\"), into albums. By keyboard: Space picks a photo up, the arrows pass the reach from album to album, Space drops it.", demo: <Photos /> },
      { name: "Disabled", note: "Can't be carried.", demo: <DropTarget aria-label="Inbox" className="w-80" items={MAIL.slice(0, 2)} targets={[{ id: "a", label: "Archive", icon: <Icon d={ARCHIVE} /> }, { id: "t", label: "Trash", icon: <Icon d={TRASH} /> }]} onDrop={() => {}} disabled /> },
    ]} />
  );
}
