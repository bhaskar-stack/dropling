"use client";

/* Action Button's demos, one way out each. Journal: the add button in the
   middle of a tab bar bursts into a half-circle of kinds of entry. Map: the
   button in a corner fans a quarter-circle of things to do with the place.
   Chat: the attach button by the field: its actions rise out of it and run
   along a row over the field, never on it. Notes:
   the classic, a column rising out of the corner with every label showing.
   A pick does its thing in each (an entry, a route, a send, a note). */

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import type { IconSvgElement } from "@hugeicons/react";
import {
  BellIcon, Bookmark01Icon, Camera01Icon, CheckListIcon, File01Icon, Home01Icon, Image01Icon, Location01Icon, Mic01Icon,
  Navigation03Icon, Note01Icon, Search01Icon, Share08Icon, User02Icon,
} from "@hugeicons/core-free-icons";
import { ActionButton } from "../../../components/action-button/action-button";
import { DemoStage } from "../_shell/demo-stage";
import { DemoFrame } from "../_shell/demo-frame";
import { Veil } from "../_shell/veil";

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
/* while the actions are out, what's under them steps back */
const fade = (open: boolean, under = false) => `transition-opacity duration-200 motion-reduce:transition-none ${open ? (under ? "opacity-0" : "opacity-25") : "delay-150"}`;   // "under": right beneath one, so it goes altogether
const dim = (open: boolean) => fade(open);
const divided = "border-t-[0.5px] border-fg/[0.16] first:border-t-0";

type Row = { id: number; icon: IconSvgElement; title: string; meta: string };

/* Notes: the button in the corner, the actions rising out of it */
const KINDS: Record<string, { icon: IconSvgElement; title: string; meta: string }> = {
  Note: { icon: Note01Icon, title: "Untitled note", meta: "Just now" },
  Checklist: { icon: CheckListIcon, title: "New checklist", meta: "Just now · 0 of 0" },
  "Voice memo": { icon: Mic01Icon, title: "Voice memo", meta: "Just now · 0:12" },
  Photo: { icon: Image01Icon, title: "Photo note", meta: "Just now" },
};
const NOTES: Row[] = [
  { id: 1, icon: CheckListIcon, title: "Groceries", meta: "Today · 3 of 7" },
  { id: 2, icon: Note01Icon, title: "Cabin trip", meta: "Yesterday" },
  { id: 3, icon: Mic01Icon, title: "Talk idea", meta: "Mon · 1:04" },
  { id: 4, icon: Note01Icon, title: "Book list", meta: "12 Dec" },
  { id: 5, icon: Image01Icon, title: "Whiteboard", meta: "9 Dec" },
];

function List({ rows }: { rows: Row[] }) {
  return (
    <ul className="flex flex-col">
      {rows.map((r) => (
        <li key={r.id} className={`flex items-center gap-3 py-2.5 first:pt-0 ${divided}`}>
          <span className="grid size-8 flex-none place-items-center rounded-lg bg-fg/[0.06] text-muted"><HugeiconsIcon icon={r.icon} size={16} /></span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-sm text-fg">{r.title}</span>
            <span className="text-xs text-muted">{r.meta}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function Notes() {
  const [rows, setRows] = useState(NOTES);
  const [count, setCount] = useState(12);
  const [open, setOpen] = useState(false);
  const add = (kind: string) => { setRows((r) => [{ id: Date.now(), ...KINDS[kind] }, ...r].slice(0, 5)); setCount((c) => c + 1); };
  return (
    <DemoFrame heading="Notes" status={plural(count, "note")} className="w-[340px]">
      <div className="relative h-[304px] overflow-visible">
        <div className={`h-full overflow-hidden ${dim(open)}`}><List rows={rows} /></div>
        <Veil on={open} from="right" size={196} />
        <ActionButton label="New note" className="!absolute right-0 bottom-0" onOpenChange={setOpen}
          actions={Object.entries(KINDS).map(([label, k]) => ({ label, icon: k.icon, onSelect: () => add(label) }))} />
      </div>
    </DemoFrame>
  );
}

/* Chat: the attach button by the field, the actions running along the row */
const SENDS: Record<string, { icon: IconSvgElement; text: string }> = {
  Photo: { icon: Image01Icon, text: "3 photos" },
  Camera: { icon: Camera01Icon, text: "Photo" },
  File: { icon: File01Icon, text: "Floor plan.pdf" },
  Location: { icon: Location01Icon, text: "Current location" },
};
type Msg = { id: number; mine: boolean; text: string; icon?: IconSvgElement };
const CHAT: Msg[] = [
  { id: 1, mine: false, text: "Can you send the floor plan before the call?" },
  { id: 2, mine: true, text: "Sure, one sec." },
];

function Chat() {
  const [msgs, setMsgs] = useState(CHAT);
  const [open, setOpen] = useState(false);
  const send = (kind: string) => setMsgs((m) => [...m, { id: Date.now(), mine: true, ...SENDS[kind] }].slice(-4));
  return (
    <DemoFrame heading="Maya" className="w-[340px]">
      <div className="flex h-[304px] flex-col justify-end gap-2">
        {msgs.map((m, i) => (
          <p key={m.id} className={`flex max-w-[78%] items-center gap-1.5 rounded-2xl px-3.5 py-2 text-sm ${fade(open, i === msgs.length - 1)} ${m.mine ? "self-end rounded-br-md bg-fg text-bg" : "self-start rounded-bl-md bg-surface text-fg"}`}>
            {m.icon && <HugeiconsIcon icon={m.icon} size={16} />}{m.text}
          </p>
        ))}
        <div className="mt-2 flex items-center gap-2">
          <ActionButton label="Attach" then="right" onOpenChange={setOpen}
            style={{ ["--gk-action-button-size" as string]: "40px" }}
            actions={Object.entries(SENDS).map(([label, s]) => ({ label, icon: s.icon, onSelect: () => send(label) }))} />
          <span className="flex h-10 flex-1 items-center rounded-xl bg-surface px-3.5 text-sm text-muted">Message</span>
        </div>
      </div>
    </DemoFrame>
  );
}

/* Journal: the add button in the middle of the tab bar; the kinds of entry burst out of it round a half-circle */
const ENTRIES: Record<string, { icon: IconSvgElement; title: string; meta: string }> = {
  Photo: { icon: Image01Icon, title: "Morning light", meta: "Photo · just now" },
  Note: { icon: Note01Icon, title: "Untitled entry", meta: "Note · just now" },
  Voice: { icon: Mic01Icon, title: "Voice entry", meta: "0:18 · just now" },
  "Check in": { icon: Location01Icon, title: "Harbour Café", meta: "Check-in · just now" },
};
const JOURNAL: Row[] = [
  { id: 1, icon: Note01Icon, title: "Slow Sunday", meta: "Note · yesterday" },
  { id: 2, icon: Image01Icon, title: "Ferry home", meta: "Photo · Sat" },
  { id: 3, icon: Location01Icon, title: "Lakeside cabin", meta: "Check-in · Fri" },
  { id: 4, icon: Mic01Icon, title: "Thoughts on the move", meta: "1:42 · Thu" },
];
const TABS = [Home01Icon, Search01Icon, null, BellIcon, User02Icon];

function Journal() {
  const [rows, setRows] = useState(JOURNAL);
  const [count, setCount] = useState(31);
  const [open, setOpen] = useState(false);
  const add = (kind: string) => { setRows((r) => [{ id: Date.now(), ...ENTRIES[kind] }, ...r].slice(0, 4)); setCount((c) => c + 1); };
  return (
    <DemoFrame heading="Journal" status={`${count} entries`} className="w-[340px]">
      <div className="flex h-[304px] flex-col">
        <div className="relative flex-1 overflow-hidden">
          <div className={dim(open)}><List rows={rows} /></div>
          <Veil on={open} size={116} />
        </div>
        <nav className={`flex items-center justify-between border-t-[0.5px] pt-3 transition-colors duration-200 motion-reduce:transition-none ${open ? "border-transparent" : "border-fg/[0.16]"}`} aria-label="Tabs">
          {TABS.map((icon, i) => icon
            ? <span key={i} className={`grid size-10 place-items-center ${i === 0 ? "text-fg" : "text-muted"} ${fade(open, i === 1 || i === 3)}`}><HugeiconsIcon icon={icon} size={22} /></span>
            : <ActionButton key={i} label="New entry" spread={150} onOpenChange={setOpen}
                actions={Object.entries(ENTRIES).map(([label, e]) => ({ label, icon: e.icon, onSelect: () => add(label) }))} />)}
        </nav>
      </div>
    </DemoFrame>
  );
}

/* Map: the button in the corner fans a quarter-circle of what to do with the place you've dropped a pin on */
const DONE: Record<string, string> = { Directions: "12 min walk · route ready", Save: "Saved to Places", Share: "Link copied" };
function MapScene() {
  const [said, setSaid] = useState<string | null>(null);
  const icons: Record<string, IconSvgElement> = { Directions: Navigation03Icon, Save: Bookmark01Icon, Share: Share08Icon };
  return (
    <DemoFrame heading="Harbour Café" status="0.4 km" className="w-[340px]">
      <div className="relative h-[304px] overflow-hidden rounded-xl bg-[light-dark(#e4e8e2,#202421)]">
        {/* the map: water, a park, streets */}
        <svg className="absolute inset-0 size-full" viewBox="0 0 306 304" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 210 C70 190 120 240 190 225 S280 190 306 200 V304 H0Z" style={{ fill: "light-dark(#c9dbe6, #1d2a33)" }} />
          <rect x="18" y="26" width="92" height="64" rx="10" style={{ fill: "light-dark(#cfe0c8, #22301f)" }} />
          <g strokeLinecap="round" fill="none" style={{ stroke: "light-dark(#ffffff, #33383a)" }}>
            <path d="M-10 120 L320 96" strokeWidth="10" />
            <path d="M150 -10 L170 320" strokeWidth="8" />
            <path d="M40 -10 L70 200" strokeWidth="5" />
            <path d="M200 110 L320 160" strokeWidth="5" />
          </g>
        </svg>
        <span className="absolute top-[86px] left-[146px] grid size-9 place-items-center rounded-full bg-fg text-bg"><HugeiconsIcon icon={Location01Icon} size={18} /></span>
        {said && <span className="absolute top-3 left-3 rounded-lg bg-bg px-3 py-1.5 text-sm text-fg">{said}</span>}
        {/* the Directions arrow points up and right, so it reads centred a pixel left and down */}
        <ActionButton label="Place actions" direction="up-left" spread={90} className="!absolute right-3 bottom-3 [&_[role=menuitem]:first-child_svg]:translate-x-[-1px] [&_[role=menuitem]:first-child_svg]:translate-y-px"
          actions={Object.keys(DONE).map((label) => ({ label, icon: icons[label], onSelect: () => setSaid(DONE[label]) }))} />
      </div>
    </DemoFrame>
  );
}

export function Hero() {
  return <Journal />;
}

export function Demos() {
  return (
    <DemoStage roomy scenes={[
      { name: "Journal", demo: <Journal /> },
      { name: "Map", demo: <MapScene /> },
      { name: "Chat", demo: <Chat /> },
      { name: "Notes", demo: <Notes /> },
    ]} />
  );
}
