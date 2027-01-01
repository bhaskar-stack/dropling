"use client";

/* Live demos for Side Nav: a pottery studio's app, with the rail; an
   architects' office, where every page has an icon and the rail would be one
   mark too many; and the studio's messages, each row a face and the first
   lines. What opens beside it is short, enough to see that you've arrived. */

import { Analytics01Icon, Calendar03Icon, CheckListIcon, Coffee01Icon, Home01Icon, InboxIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { useState } from "react";
import { SideNav, type SideNavGroup } from "../../../components/side-nav/side-nav";
import { DemoFrame } from "../_shell/demo-frame";
import { DemoStage } from "../_shell/demo-stage";

type Place = { title: string; rows: [string, string][] };

const STUDIO: SideNavGroup[] = [
  { title: "Studio", items: [
    { href: "#today", label: "Today" },
    { href: "#classes", label: "Classes", meta: 3 },
    { href: "#members", label: "Members" },
  ] },
  { title: "Shop", items: [
    { href: "#orders", label: "Orders", meta: 2 },
    { href: "#glazes", label: "Glazes" },
    { href: "#gift-cards", label: "Gift cards", badge: "Soon", disabled: true },
  ] },
];
const STUDIO_PAGES: Record<string, Place> = {
  "#today": { title: "Today", rows: [["Kiln opens", "9:30"], ["Wheel basics", "11:00"], ["Open studio", "14:00"]] },
  "#classes": { title: "Classes", rows: [["Wheel basics", "2 left"], ["Hand building", "1 left"], ["Raku evening", "Full"]] },
  "#members": { title: "Members", rows: [["Noor Haddad", "Shelf 4"], ["Theo Lindqvist", "Shelf 9"], ["Mei Tanaka", "Shelf 12"]] },
  "#orders": { title: "Orders", rows: [["Ash bowl, pair", "To pack"], ["Tall vase", "To pack"], ["Espresso cups", "Sent"]] },
  "#glazes": { title: "Glazes", rows: [["Celadon", "4 kg"], ["Tenmoku", "2 kg"], ["Shino", "Low"]] },
};

const icon = (i: IconSvgElement) => <HugeiconsIcon icon={i} size={20} strokeWidth={1.5} />;
const OFFICE: SideNavGroup[] = [{ items: [
  { href: "#home", label: "Home", icon: icon(Home01Icon) },
  { href: "#inbox", label: "Inbox", icon: icon(InboxIcon), meta: 4 },
  { href: "#tasks", label: "My tasks", icon: icon(CheckListIcon), meta: 2 },
  { href: "#calendar", label: "Calendar", icon: icon(Calendar03Icon) },
  { href: "#reports", label: "Reports", icon: icon(Analytics01Icon) },
] }];
const OFFICE_PAGES: Record<string, Place> = {
  "#home": { title: "Home", rows: [["Site visit", "10:00"], ["Lunch with Ines", "12:30"], ["Model review", "16:00"]] },
  "#inbox": { title: "Inbox", rows: [["Planning office", "New"], ["Timber samples", "New"], ["Lift drawings", "Mon"]] },
  "#tasks": { title: "My tasks", rows: [["Send the roof section", "Today"], ["Choose the brick", "Fri"]] },
  "#calendar": { title: "Calendar", rows: [["Client meeting", "Tue"], ["Studio day", "Wed"], ["Site visit", "Thu"]] },
  "#reports": { title: "Reports", rows: [["Library, March", "Sent"], ["Library, April", "Draft"], ["School, April", "Draft"]] },
};

const MAIL = [
  { href: "#mei", from: "Mei Tanaka", icon: "MT", at: "16:08", about: "Raku evening", text: "Is there still a place for my sister? She’s never used a wheel, but she’s keen to try.", more: "We can both stay to help clear up." },
  { href: "#aurora", from: "Café Aurora", icon: <HugeiconsIcon icon={Coffee01Icon} size={20} strokeWidth={1.5} />, at: "14:20", about: "Espresso cups", text: "The cups arrived safely, thank you. Could we order twelve more in the same blue?", more: "There’s no rush, any time in May is fine." },
  { href: "#theo", from: "Theo Lindqvist", icon: "TL", at: "11:45", about: "Two bowls for the kiln", text: "I’ve left two bowls to be fired. They’re on the top shelf, with my name on a card.", more: "The smaller one is still a little damp." },
];
const MAIL_LIST: SideNavGroup[] = [{ items: MAIL.map((m) => ({ href: m.href, label: m.from, icon: m.icon, meta: m.at, detail: m.about, preview: m.text })) }];

function Messages() {
  const [at, setAt] = useState(MAIL[0].href);
  const open = MAIL.find((m) => m.href === at)!;
  return (
    <DemoFrame heading="Slow Kiln" status="Messages" className="w-full max-w-2xl">
      <div className="grid gap-5 sm:grid-cols-[304px_1fr] sm:gap-6">
        <SideNav aria-label="Messages" rail={false} groups={MAIL_LIST} current={at} onNavigate={(href, e) => { e.preventDefault(); setAt(href); }} />
        <section aria-label={open.about} className="flex flex-col gap-3 border-fg/10 text-sm max-sm:border-t max-sm:pt-4 sm:border-l sm:pl-6">
          <h3 className="font-medium">{open.about}</h3>
          <p className="text-pretty">{open.text}</p>
          <p className="text-pretty">{open.more}</p>
          <p className="text-muted">{open.from}</p>
        </section>
      </div>
    </DemoFrame>
  );
}

function App({ heading, status, name, groups, pages, rail }: { heading: string; status: string; name: string; groups: SideNavGroup[]; pages: Record<string, Place>; rail?: boolean }) {
  const [at, setAt] = useState(Object.keys(pages)[0]);
  const { title, rows } = pages[at];
  return (
    <DemoFrame heading={heading} status={status} className="w-full max-w-lg">
      <div className="grid gap-5 sm:grid-cols-[184px_1fr] sm:gap-6">
        <SideNav aria-label={name} rail={rail} groups={groups} current={at} onNavigate={(href, e) => { e.preventDefault(); setAt(href); }} />
        <section aria-label={title} className="border-fg/10 max-sm:border-t max-sm:pt-4 sm:border-l sm:pl-6">
          <h3 className="text-sm font-medium">{title}</h3>
          <ul className="mt-1 flex flex-col divide-y divide-fg/10 text-sm">
            {rows.map(([a, b]) => (
              <li key={a} className="flex items-baseline justify-between gap-4 py-2.5"><span>{a}</span><span className="text-muted">{b}</span></li>
            ))}
          </ul>
        </section>
      </div>
    </DemoFrame>
  );
}

export function Demos() {
  return (
    <DemoStage roomy scenes={[
      { name: "Rail", demo: <App heading="Slow Kiln" status="Open" name="Studio" groups={STUDIO} pages={STUDIO_PAGES} /> },
      { name: "Icons", demo: <App heading="Northlight Architects" status="Tuesday" name="Office" rail={false} groups={OFFICE} pages={OFFICE_PAGES} /> },
      { name: "Messages", demo: <Messages /> },
    ]} />
  );
}
