"use client";

/* Live demos for Toast Stack: notification settings changed one by one (each
   with its own Undo, merging into "3 settings changed"), a shop where adding
   to the bag merges, and a shared doc where people join and mention you live
   while a save fails (kinds kept apart, the clocks stopping while you read). */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { CheckmarkSquare01Icon, SmartPhone01Icon, Mail01Icon, ShoppingBagAddIcon, Add01Icon, AtIcon, CloudOffIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import { ToastStack, type ToastStackHandle } from "../../../components/toast-stack/toast-stack";
import { AvatarGroup } from "../../../components/avatar-group/avatar-group";
import { DemoStage } from "../_shell/demo-stage";
import { DemoFrame } from "../_shell/demo-frame";

/* the panel the toasts appear over: they stack up from its bottom edge */
function Surface({ children, toasts, onPause }: { children: ReactNode; toasts: React.RefObject<ToastStackHandle | null>; onPause?: (p: boolean) => void }) {
  return (
    <div className="relative -m-4 h-64 overflow-hidden rounded-[15px] p-4">
      {children}
      <ToastStack ref={toasts} onPause={onPause} placement="panel" />
    </div>
  );
}

/* the checkbox: HugeIcons' checkmark square, filled with the accent when on (the free set has the outline only,
   so its two paths are drawn here: the square filled, the tick in what reads on the accent); off, the bare square
   in the edge colour, which keeps 3:1 */
const [SQUARE, TICK] = CHECKMARK_PATHS();
function CHECKMARK_PATHS() {
  return (CheckmarkSquare01Icon as unknown as [string, { d: string }][]).map(([, a]) => a.d);
}

function Check({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label} onClick={onChange}
      className="grid size-7 cursor-pointer place-items-center rounded-md outline-none hover:bg-fg/5 focus-visible:bg-fg/10">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
        {checked ? (
          <>
            <path d={SQUARE} fill="var(--gk-color-accent)" stroke="var(--gk-color-accent)" strokeWidth="1.5" />
            <path d={TICK} stroke="var(--gk-color-accent-contrast)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </>
        ) : (
          <path d={SQUARE} stroke="var(--gk-color-edge)" strokeWidth="1.5" />
        )}
      </svg>
    </button>
  );
}

/* settings: each change is a toast with its own Undo; changes are one kind, so they merge */
const TOPICS = ["Comments", "Mentions", "Weekly digest", "Product news"];
const CHANNELS = [{ name: "Email", icon: Mail01Icon, where: "by email" }, { name: "Mobile", icon: SmartPhone01Icon, where: "on your phone" }] as const;

function Settings() {
  const toasts = useRef<ToastStackHandle>(null);
  const [on, setOn] = useState<Record<string, boolean>>(() => Object.fromEntries(TOPICS.flatMap((t) => CHANNELS.map((c) => [`${t}/${c.name}`, true]))));
  const flip = (topic: string, ch: (typeof CHANNELS)[number]) => {
    const key = `${topic}/${ch.name}`, next = !on[key];
    setOn((o) => ({ ...o, [key]: next }));
    toasts.current?.toast({
      kind: "settings", icon: ch.icon,
      title: `${topic}: ${ch.name.toLowerCase()} ${next ? "on" : "off"}`,
      body: next ? `You'll get these ${ch.where} again.` : `You'll no longer get these ${ch.where}.`,
      summary: (n) => `${n} settings changed`, duration: 6000,
      action: { label: "Undo", onClick: () => setOn((o) => ({ ...o, [key]: !next })) },
    });
  };
  const off = Object.values(on).filter((v) => !v).length;
  return (
    <DemoFrame heading="Notifications" status={off ? `${off} turned off` : "All on"} className="w-96">
      <Surface toasts={toasts}>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="pb-2 font-medium">Topic</th>
              {CHANNELS.map((c) => <th key={c.name} className="w-16 pb-2 text-center font-medium">{c.name}</th>)}
            </tr>
          </thead>
          <tbody>
            {TOPICS.map((t) => (
              <tr key={t} className="border-t border-[color:var(--gk-color-line)]">
                <td className="py-1.5">{t}</td>
                {CHANNELS.map((c) => (
                  <td key={c.name} className="text-center">
                    <span className="inline-grid"><Check checked={on[`${t}/${c.name}`]} onChange={() => flip(t, c)} label={`${c.name} notifications for ${t}`} /></span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Surface>
    </DemoFrame>
  );
}

/* shop: adding to the bag is one kind, so a run of adds becomes one toast with a count */
const ITEMS = [
  { name: "Linen shirt", price: 48, tint: "#e8e2d6" },
  { name: "Canvas tote", price: 22, tint: "#d6e2e8" },
  { name: "Wool socks", price: 14, tint: "#e8d6dc" },
  { name: "Field cap", price: 26, tint: "#dce8d6" },
];

function Shop() {
  const toasts = useRef<ToastStackHandle>(null);
  const [bag, setBag] = useState<string[]>([]);
  const n = useRef(0);
  const add = (item: (typeof ITEMS)[number]) => {
    const id = `${item.name}-${++n.current}`;
    setBag((b) => [...b, id]);
    toasts.current?.toast({
      kind: "bag", icon: ShoppingBagAddIcon, title: `${item.name} added to your bag`, body: `£${item.price}`,
      summary: (n) => `${n} items added to your bag`,
      action: { label: "Undo", onClick: () => setBag((b) => b.filter((x) => x !== id)) },
    });
  };
  const total = bag.reduce((sum, id) => sum + (ITEMS.find((i) => id.startsWith(i.name))?.price ?? 0), 0);
  return (
    <DemoFrame heading="Shop" status={bag.length ? `Bag · ${bag.length} · £${total}` : "Bag empty"} className="w-96">
      <Surface toasts={toasts}>
        <div className="grid grid-cols-2 gap-2">
          {ITEMS.map((it) => (
            <div key={it.name} className="flex items-center gap-2 rounded-lg border border-[color:var(--gk-color-line)] p-2">
              <span className="size-9 flex-none rounded-md" style={{ background: it.tint }} aria-hidden="true" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[13px] font-medium">{it.name}</span>
                <span className="text-xs text-muted">£{it.price}</span>
              </span>
              <button type="button" onClick={() => add(it)} aria-label={`Add ${it.name} to your bag`}
                className="grid size-7 flex-none place-items-center rounded-md text-muted hover:bg-fg/5 hover:text-fg">
                <HugeiconsIcon icon={Add01Icon} size={16} strokeWidth={1.8} />
              </button>
            </div>
          ))}
        </div>
      </Surface>
    </DemoFrame>
  );
}

/* a shared doc: people join (the Avatar Group shows them; no toast needed), mention you (a kind, so they merge), and a
   save fails until the connection comes back (a kind of its own, and it stays until then). One round, a rest, again. */
const PEOPLE = ["Ana", "Kofi", "Mei", "Ravi", "Lena"];
const SCRIPT = [
  ["join", "Ana"], ["join", "Kofi"], ["mention", "Kofi", "Can you check the numbers in Q3?"], ["join", "Mei"],
  ["fail"], ["mention", "Mei", "Love this intro"], ["join", "Ravi"], ["mention", "Ravi", "Added the chart you asked for"],
  ["join", "Lena"], ["rest"], ["online"], ["rest"], ["rest"], ["rest"], ["rest"], ["rest"], ["rest"],
] as const;

function SharedDoc() {
  const toasts = useRef<ToastStackHandle>(null);
  const [paused, setPaused] = useState(false);
  const [here, setHere] = useState<string[]>([]);
  const step = useRef(0);
  const hold = useRef(false);
  useEffect(() => { hold.current = paused; }, [paused]);
  useEffect(() => {
    const t = setInterval(() => {
      if (hold.current) return;
      const line = SCRIPT[step.current++ % SCRIPT.length];
      if (step.current % SCRIPT.length === 1) setHere([]);
      // a new round starts clean: last round's mentions (kept while someone was reading) go
      if (step.current % SCRIPT.length === 1) toasts.current?.dismissKind("mention");
      if (line[0] === "rest") return;
      if (line[0] === "join") {
        setHere((h) => (h.includes(line[1]) ? h : [...h, line[1]]));
      } else if (line[0] === "online") {
        // back online: the failure has nothing left to say, and the save goes through
        toasts.current?.dismissKind("fail");
        toasts.current?.toast({ icon: Tick02Icon, title: "Back online", body: "All changes saved", duration: 3000 });
      } else if (line[0] === "mention") {
        toasts.current?.toast({ kind: "mention", icon: AtIcon, title: `${line[1]} mentioned you`, body: `“${line[2]}”`, summary: (n) => `${n} mentions`, duration: 8000, action: { label: "Reply", onClick: () => {} } });
      } else {
        toasts.current?.toast({
          kind: "fail", tone: "danger", icon: CloudOffIcon, title: "Couldn't save your changes", body: "You're offline. They're kept here until you're back.", duration: 0,
          action: { label: "Retry", onClick: () => toasts.current?.toast({ icon: Tick02Icon, title: "All changes saved", duration: 3000 }) },
        });
      }
    }, 1800);
    return () => clearInterval(t);
  }, []);
  return (
    <DemoFrame heading="Q3 plan" className="w-96" status={
      // who's here, top right: the kit's Avatar Group, each face budding out of the last as they join
      <span className="-my-1.5 inline-flex h-6 items-center gap-2 align-middle">
        {paused && <span>Paused</span>}
        {here.length > 0 && (
          <AvatarGroup people={PEOPLE.filter((p) => here.includes(p)).map((name) => ({ name }))} size={22} max={5} expandable={false}
            anchor="end" label={`Here now: ${here.join(", ")}`} />
        )}
      </span>
    }>
      <Surface toasts={toasts} onPause={setPaused}>
        <div className="flex flex-col gap-2.5">
          <span className="h-3 w-2/3 rounded bg-fg/10" aria-hidden="true" />
          <span className="h-2 w-full rounded bg-fg/5" aria-hidden="true" />
          <span className="h-2 w-11/12 rounded bg-fg/5" aria-hidden="true" />
          <span className="h-2 w-4/5 rounded bg-fg/5" aria-hidden="true" />
        </div>
      </Surface>
    </DemoFrame>
  );
}

export function Hero() {
  return <Settings />;
}

export function Demos() {
  return (
    <DemoStage
      scenes={[
        { name: "Settings", note: "Change a few settings. Each change is a toast with its own Undo; they're one kind, so they merge into \"3 settings changed\". Point at it to pull it apart and undo the one you meant.", demo: <Settings /> },
        { name: "Shop", note: "Add a few things to the bag. Each add rises into the last: one toast, a count, and an Undo on each once it’s pulled apart (the × only dismisses the toast).", demo: <Shop /> },
        { name: "Shared doc", note: "People join (their faces bud into the group) and mention you; the mentions merge into one. A save fails and stays until you retry or the connection comes back, and every clock stops while you read.", demo: <SharedDoc /> },
      ]}
    />
  );
}
