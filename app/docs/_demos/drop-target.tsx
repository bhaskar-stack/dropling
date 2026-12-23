"use client";

/* Live demos for Drop Target: sorting an inbox, filing photos into albums,
   and a disabled one. */

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArchiveIcon, Clock01Icon, Delete02Icon } from "@hugeicons/core-free-icons";
import { DropTarget, type DropItem, type DropZone } from "../../../components/drop-target/drop-target";
import { DemoStage } from "../_shell/demo-stage";

const icon = (i: typeof ArchiveIcon) => <HugeiconsIcon icon={i} size={18} strokeWidth={1.7} />;
const ARCHIVE = icon(ArchiveIcon), LATER = icon(Clock01Icon), TRASH = icon(Delete02Icon);

/* unread mail carries a dot of the accent, in line with the heading above it; read mail, none */
const Unread = ({ on }: { on: boolean }) => <span className="block w-4"><span className="block size-1.5 rounded-full" style={{ background: on ? "var(--gk-color-accent)" : "transparent" }} /></span>;
const MAIL: DropItem[] = ([
  ["Your order has shipped", "Arrives Thursday", true],
  ["Team lunch on Friday?", "Mira: thinking of the noodle place", true],
  ["Invoice #4821", "Due in 14 days", false],
  ["Weekly digest", "Five stories you missed", false],
] as const).map(([label, description, unread], i) => ({ id: `m${i}`, name: label, label, description, icon: <Unread on={unread} /> }));

/* the inbox: each email filed into one of three, its count popping */
export function Inbox({ mail = MAIL.length }: { mail?: number }) {
  const all = MAIL.slice(0, mail);
  const [items, setItems] = useState(all);
  const [counts, setCounts] = useState<Record<string, number>>({ archive: 12, later: 3, trash: 0 });
  const targets: DropZone[] = [
    { id: "archive", label: "Archive", icon: ARCHIVE, count: counts.archive },
    { id: "later", label: "Later", icon: LATER, count: counts.later },
    { id: "trash", label: "Trash", icon: TRASH, count: counts.trash },
  ];
  return (
    <DropTarget aria-label="Inbox" className="w-80" items={items} targets={targets} heading="Inbox" status={items.length ? `${items.length} to sort` : "All sorted"}
      empty={<>Inbox zero. <button type="button" className="underline underline-offset-2" onClick={() => setItems(all)}>Refill</button></>}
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

export function Demos() {
  return (
    <DemoStage tall scenes={[
      { name: "Inbox", demo: <Inbox /> },
      { name: "Photos", demo: <Photos /> },
      { name: "Disabled", demo: <DropTarget aria-label="Inbox" className="w-80" items={MAIL.slice(0, 2)} targets={[{ id: "a", label: "Archive", icon: ARCHIVE }, { id: "t", label: "Trash", icon: TRASH }]} onDrop={() => {}} disabled /> },
    ]} />
  );
}
