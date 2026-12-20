"use client";

/* Live demos for Badge, each a different reason to count: unread messages on
   a phone's tab bar (they arrive on their own, and opening a tab reads them),
   and who's online (a dot out of the bottom of each face: a state, not how
   much). */

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Home01Icon, Message01Icon, Notification01Icon, UserIcon } from "@hugeicons/core-free-icons";
import { Badge } from "../../../components/badge/badge";
import { Blob } from "../../../components/blob/blob";
import { Switch } from "../../../components/switch/switch";
import { DemoStage } from "../_shell/demo-stage";
import { DemoFrame } from "../_shell/demo-frame";

/* a phone's tab bar: messages and alerts come in on their own; opening a tab reads them, and the badge goes back in */
const TABS = [
  { key: "home", label: "Home", icon: Home01Icon },
  { key: "chats", label: "Chats", icon: Message01Icon },
  { key: "alerts", label: "Alerts", icon: Notification01Icon },
  { key: "you", label: "You", icon: UserIcon },
] as const;
type TabKey = (typeof TABS)[number]["key"];
const INCOMING: TabKey[] = ["chats", "chats", "alerts", "chats", "chats", "alerts", "chats", "chats", "chats", "chats", "chats", "alerts"];

function TabBar() {
  const [tab, setTab] = useState<TabKey>("home");
  const [unread, setUnread] = useState<Record<TabKey, number>>({ home: 0, chats: 0, alerts: 0, you: 0 });
  const on = useRef<TabKey>("home");
  useEffect(() => { on.current = tab; }, [tab]);
  useEffect(() => {
    let i = 0;
    const t = setInterval(() => {
      const to = INCOMING[i++ % INCOMING.length];
      // what arrives in the tab you're on is read as it lands
      if (on.current !== to) setUnread((u) => ({ ...u, [to]: u[to] + 1 }));
    }, 1600);
    return () => clearInterval(t);
  }, []);
  const open = (k: TabKey) => { setTab(k); setUnread((u) => ({ ...u, [k]: 0 })); };
  const total = unread.chats + unread.alerts;
  return (
    <DemoFrame heading="Phone" status={total ? `${total} unread` : "All read"} className="w-96">
      <div className="flex h-56 flex-col justify-end">
        <p className="mb-auto text-[13px] text-muted">{TABS.find((t) => t.key === tab)!.label}</p>
        <nav aria-label="Tabs" className="flex justify-around border-t border-fg/10 pt-3">
          {TABS.map((t) => (
            <button key={t.key} type="button" onClick={() => open(t.key)} aria-current={tab === t.key ? "page" : undefined}
              aria-label={unread[t.key] ? `${t.label}, ${unread[t.key]} unread` : t.label}
              className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] outline-none hover:bg-fg/5 focus-visible:bg-fg/10 ${tab === t.key ? "text-fg" : "text-muted"}`}>
              <Badge count={unread[t.key]}><HugeiconsIcon icon={t.icon} size={22} strokeWidth={1.6} /></Badge>
              {t.label}
            </button>
          ))}
        </nav>
      </div>
    </DemoFrame>
  );
}

/* who's around: a dot buds out of the bottom of someone's face as they come online, and goes back in as they leave */
const TEAM = [
  { name: "Ana", role: "Design" },
  { name: "Kofi", role: "Engineering" },
  { name: "Mei", role: "Research" },
];
// online is always this green, whatever the accent, so it reads the same on every face (4.2:1 on light, 8:1 on dark);
// the faces are plain ink, as in Avatar Group, so a dot never melts into an accent-coloured face
const ONLINE = { "--gk-badge-color": "light-dark(#1f8f4e, #3fb950)" } as CSSProperties;
const FACE = { "--gk-blob-ink": "var(--gk-color-fg)", "--gk-blob-eye": "var(--gk-color-bg)" } as CSSProperties;
const COMINGS: [number, boolean][] = [[1, true], [2, true], [0, false], [1, false], [0, true], [2, false]];

function Presence() {
  const [online, setOnline] = useState([true, false, false]);
  const [me, setMe] = useState(true);
  useEffect(() => {
    let i = 0;
    const t = setInterval(() => {
      const [who, here] = COMINGS[i++ % COMINGS.length];
      setOnline((o) => o.map((v, j) => (j === who ? here : v)));
    }, 2200);
    return () => clearInterval(t);
  }, []);
  const people = [...TEAM.map((p, i) => ({ ...p, here: online[i] })), { name: "You", role: "Product", here: me }];
  return (
    <DemoFrame heading="Team" status={`${people.filter((p) => p.here).length} online`} className="w-96">
      <ul className="flex h-56 flex-col justify-between">
        {people.map((p) => (
          <li key={p.name} className="flex items-center gap-3">
            <Badge dot={p.here} placement="bottom-end" inset={4} style={ONLINE}><Blob seed={p.name} size={36} watch={false} style={FACE} /></Badge>
            <span className="flex flex-1 flex-col">
              <span className="text-[13px] font-medium">{p.name}</span>
              <span className="text-[12px] text-muted">{p.role} · {p.here ? "Online" : "Offline"}</span>
            </span>
            {p.name === "You" && <Switch checked={me} onCheckedChange={setMe} aria-label="Show me as online" size="sm" />}
          </li>
        ))}
      </ul>
    </DemoFrame>
  );
}

export function Hero() {
  return <TabBar />;
}

export function Demos() {
  return (
    <DemoStage
      scenes={[
        { name: "Tab bar", note: "Messages and alerts arrive on their own; each count buds out of its tab's icon and pops as it grows. Open a tab to read them, and the badge goes back in.", demo: <TabBar /> },
        { name: "Presence", note: "A dot, not a number: it buds out of the bottom of someone’s face as they come online, and goes back in as they leave. Turn yourself off and watch yours go.", demo: <Presence /> },
      ]}
    />
  );
}
