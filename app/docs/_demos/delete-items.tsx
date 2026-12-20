"use client";

/* Delete Items' demos: one press deletes, and Undo pours it all back.
   Photos deletes a few picked out of a grid, each in its own colour; Mail deletes one big thing, a whole message;
   Voice memos deletes one row at a time, from its own button, each with its own Undo in a toast stack; Notifications clears a list, top to bottom.
   In each, Undo comes up by the control that deleted, as a snackbar would, and the bin goes once its lid is shut. */

import { useRef, useState, type ReactNode, type Ref } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import type { IconSvgElement } from "@hugeicons/react";
import { AtIcon, Calendar03Icon, Delete02Icon, Download04Icon, Mic01Icon, Tick01Icon, UserAdd01Icon } from "@hugeicons/core-free-icons";
import { DeleteItems, flip, type DeleteItemsHandle } from "../../../components/delete-items/delete-items";
import { ToastStack, type ToastStackHandle } from "../../../components/toast-stack/toast-stack";
import { DemoStage } from "../_shell/demo-stage";
import { DemoFrame } from "../_shell/demo-frame";

const button = "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium outline-none transition-colors bg-fg/[0.06] hover:bg-fg/[0.1] focus-visible:bg-fg/[0.14] disabled:cursor-default disabled:opacity-40 disabled:hover:bg-fg/[0.06]";
/* a hairline between rows, strong enough to see at half a pixel */
const divided = "border-t-[0.5px] border-fg/[0.16] first:border-t-0";
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/* what went, and where it was, so Undo can put each back in its place */
type Gone<T> = { item: T; at: number }[];
const putBack = <T,>(list: T[], gone: Gone<T>) => {
  const next = [...list];
  [...gone].sort((a, b) => a.at - b.at).forEach(({ item, at }) => next.splice(at, 0, item));
  return next;
};
/* what went that isn't back already: Undo puts only these back, so nothing is ever there twice */
const missing = <T extends { id: string }>(list: T[], gone: Gone<T>) => gone.filter((g) => !list.some((x) => x.id === g.item.id));

/* the frame's status: the bin, left of the count, budding in when something's deleted; its Undo goes in the footer */
function Status({ ref, onUndo, undoIn, children }: { ref: Ref<DeleteItemsHandle>; onUndo?: () => void; undoIn?: HTMLElement | null; children: string }) {
  return (
    <span className="inline-flex items-baseline gap-2">
      <DeleteItems ref={ref} onUndo={onUndo} undoIn={undoIn} className="font-sans normal-case tracking-normal" />
      {children}
    </span>
  );
}
/* a card's footer: Undo on the left when there's one to offer, its buttons on the right */
function Footer({ slot, children }: { slot: (el: HTMLDivElement | null) => void; children?: ReactNode }) {
  return (
    <div className="mt-auto flex min-h-8 items-center justify-between gap-2">
      <div ref={slot} className="min-w-0" />
      <div className="flex shrink-0 gap-2">{children}</div>
    </div>
  );
}

/* Photos: pick a few, Delete, and each pours into the bin in its own colour; the grid closes up after */
const PHOTOS = [
  { id: "p1", label: "Beach at dusk", from: "#f59e6b", to: "#c2410c" },
  { id: "p2", label: "Fern", from: "#86c98f", to: "#2f7a43" },
  { id: "p3", label: "Harbour", from: "#7cb4e8", to: "#2563a8" },
  { id: "p4", label: "Dunes", from: "#e8c37c", to: "#b07a1f" },
  { id: "p5", label: "Lavender field", from: "#b9a3ec", to: "#6d4fc2" },
  { id: "p6", label: "Night market", from: "#f08aa8", to: "#b8325a" },
  { id: "p7", label: "Glacier", from: "#9fe0e0", to: "#2f8f97" },
  { id: "p8", label: "Orchard", from: "#d9e07c", to: "#7f8f1f" },
];

function Photos() {
  const [photos, setPhotos] = useState(PHOTOS);
  const [picked, setPicked] = useState<string[]>(["p2", "p5", "p6"]);
  const [busy, setBusy] = useState(false);
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const bin = useRef<DeleteItemsHandle>(null);
  const grid = useRef<HTMLDivElement>(null);
  const gone = useRef<Gone<(typeof PHOTOS)[number]>>([]);
  const tile = (id: string) => grid.current?.querySelector<HTMLElement>(`[data-photo="${id}"]`);
  const del = async () => {
    const ids = photos.filter((p) => picked.includes(p.id)).map((p) => p.id);
    if (!ids.length) return;
    setBusy(true);
    gone.current = photos.flatMap((item, at) => (ids.includes(item.id) ? [{ item, at }] : []));
    await bin.current?.swallow(ids.map(tile).filter((e): e is HTMLElement => !!e), `${plural(ids.length, "photo")} deleted`, () => {
      setPhotos((ps) => ps.filter((p) => !ids.includes(p.id)));
      setPicked([]);
    });
    setBusy(false);
  };
  const undo = () => {
    const g = missing(photos, gone.current);
    gone.current = [];
    if (!g.length) return;
    // the others glide aside to make room, and each photo pours back into its place
    flip([grid.current], () => setPhotos((ps) => putBack(ps, g)));
    bin.current?.release(g.map((x) => tile(x.item.id)).filter((e): e is HTMLElement => !!e));
  };
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <DemoFrame heading="Album" className="w-96" status={<Status ref={bin} onUndo={undo} undoIn={slot}>{picked.length ? `${picked.length} selected` : plural(photos.length, "photo")}</Status>}>
      <div className="flex h-[224px] flex-col gap-3">
        <div ref={grid} className="grid grid-cols-4 gap-2" role="group" aria-label="Photos">
          {photos.map((p) => {
            const on = picked.includes(p.id);
            return (
              <button key={p.id} type="button" data-photo={p.id} aria-pressed={on} aria-label={p.label} onClick={() => toggle(p.id)}
                className="group relative aspect-square rounded-xl outline-none"
                style={{ background: `linear-gradient(145deg, ${p.from}, ${p.to})`, ["--gk-delete-items-color" as string]: p.to }}>
                {/* keyboard focus: the photo brightens, no ring */}
                <span className="absolute inset-0 rounded-xl bg-white/0 transition-colors group-hover:bg-white/10 group-focus-visible:bg-white/25" aria-hidden />
                <span aria-hidden className={`absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-full transition-colors ${on ? "bg-white text-black" : "bg-black/20 text-transparent"}`}>
                  <HugeiconsIcon icon={Tick01Icon} size={13} strokeWidth={2.4} />
                </span>
              </button>
            );
          })}
        </div>
        <Footer slot={setSlot}>
          {!photos.length && <button type="button" className={button} onClick={() => { gone.current = []; bin.current?.dismiss(); setPhotos(PHOTOS); }}>Bring back</button>}
          <button type="button" className={button} disabled={busy || !picked.length} onClick={del}>
            <HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={1.8} />
            Delete{picked.length ? ` ${picked.length}` : ""}
          </button>
        </Footer>
      </div>
    </DemoFrame>
  );
}

/* Mail: delete the message you're reading, and the whole of it pours into the bin; the next one comes up */
const MAIL = [
  { id: "m1", from: "Priya Shah", time: "9:41", subject: "Venue confirmed for Saturday", body: "Good news: the rooftop is ours from six. They need final numbers by Thursday, so send me the guest list when you can." },
  { id: "m2", from: "Sam Okafor", time: "Yesterday", subject: "Playlist, take two", body: "Swapped the slow ones for something people can dance to. Have a listen on the way home and tell me what to cut." },
  { id: "m3", from: "Rooftop Events", time: "Mon", subject: "Your booking reference", body: "Thanks for booking with us. Your reference is RT-2291. Bring it on the night and ask for Lena at the door." },
];

function Mail() {
  const [mail, setMail] = useState(MAIL);
  const [busy, setBusy] = useState(false);
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const bin = useRef<DeleteItemsHandle>(null);
  const pane = useRef<HTMLDivElement>(null);
  const gone = useRef<Gone<(typeof MAIL)[number]>>([]);
  const open = mail[0];
  const del = async () => {
    const el = pane.current?.querySelector<HTMLElement>("article");
    if (!open || !el) return;
    setBusy(true);
    gone.current = [{ item: open, at: 0 }];
    await bin.current?.swallow([el], "Message deleted", () => setMail((m) => m.slice(1)));
    setBusy(false);
  };
  const undo = () => {
    const g = missing(mail, gone.current);
    gone.current = [];
    if (!g.length) return;
    flip([pane.current], () => setMail((m) => putBack(m, g)));
    const el = pane.current?.querySelector<HTMLElement>("article");
    if (el) bin.current?.release([el]);
  };

  return (
    <DemoFrame heading="Inbox" className="w-96" status={<Status ref={bin} onUndo={undo} undoIn={slot}>{mail.length ? `1 of ${mail.length}` : "Empty"}</Status>}>
      <div className="flex h-[224px] flex-col gap-3">
        <div ref={pane} className="grid min-h-0 flex-1">
          {open ? (
            <article key={open.id} aria-label={open.subject} className="flex flex-col gap-1.5 rounded-xl bg-fg/[0.04] p-3.5">
              <div className="flex items-baseline justify-between text-xs text-muted">
                <span className="font-medium text-fg">{open.from}</span>
                <span>{open.time}</span>
              </div>
              <h3 className="text-sm font-semibold">{open.subject}</h3>
              <p className="text-[13px] leading-5 text-muted">{open.body}</p>
            </article>
          ) : (
            <p className="grid place-items-center text-sm text-muted">Inbox zero.</p>
          )}
        </div>
        <Footer slot={setSlot}>
          {!mail.length && <button type="button" className={button} onClick={() => { gone.current = []; bin.current?.dismiss(); setMail(MAIL); }}>Bring back</button>}
          <button type="button" className={button} disabled={busy || !open} onClick={del}>
            <HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={1.8} />
            Delete
          </button>
        </Footer>
      </div>
    </DemoFrame>
  );
}

/* Voice memos: each row has its own delete; that one pours in, and the rows below close up. Each delete gets a
   toast of its own with its Undo, and a few in a row stack up into one ("3 memos deleted") that fans out on hover,
   so any of them can still come back */
const MEMOS = [
  { id: "v1", title: "Chorus idea", meta: "0:42 · Today" },
  { id: "v2", title: "Interview with Sam", meta: "18:06 · Yesterday" },
  { id: "v3", title: "Bridge, take 3", meta: "2:31 · Nov 24" },
  { id: "v4", title: "Grocery list", meta: "0:18 · Nov 22" },
  { id: "v5", title: "Lecture: colour theory", meta: "52:40 · Nov 19" },
];

function Memos() {
  const [memos, setMemos] = useState(MEMOS);
  const bin = useRef<DeleteItemsHandle>(null);
  const toasts = useRef<ToastStackHandle>(null);
  const list = useRef<HTMLUListElement>(null);
  const row = (id: string) => list.current?.querySelector<HTMLElement>(`[data-memo="${id}"]`);
  // one memo back, in its place: the list keeps the memos' own order
  const undo = (id: string) => {
    flip([list.current], () => setMemos((ms) => (ms.some((m) => m.id === id) ? ms : MEMOS.filter((m) => m.id === id || ms.some((x) => x.id === m.id)))));
    const el = row(id);
    if (el) bin.current?.release([el]);
  };
  const del = async (id: string) => {
    const memo = MEMOS.find((m) => m.id === id), el = row(id);
    if (!memo || !el) return;
    await bin.current?.swallow([el], "", () => setMemos((ms) => ms.filter((m) => m.id !== id)));
    toasts.current?.toast({ kind: "memo-deleted", title: `“${memo.title}” deleted`, icon: Delete02Icon, summary: (n) => `${n} memos deleted`, action: { label: "Undo", onClick: () => undo(id) } });
  };

  return (
    <DemoFrame heading="Voice memos" className="w-96" status={<Status ref={bin}>{plural(memos.length, "memo")}</Status>}>
      {/* the toasts come up over the panel's bottom edge, as they would over the app */}
      <div className="relative -m-4 h-[256px] overflow-hidden rounded-[15px] p-4">
        <ul ref={list} className="flex h-full flex-col overflow-y-auto [scrollbar-width:none]">
          {memos.map((m) => (
            <li key={m.id} data-memo={m.id} className={`flex shrink-0 items-center gap-3 py-2 first:pt-0 ${divided}`}>
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-fg/[0.07]">
                <HugeiconsIcon icon={Mic01Icon} size={17} strokeWidth={1.7} aria-hidden />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-[13px] font-medium">{m.title}</span>
                <span className="text-[12px] text-muted">{m.meta}</span>
              </span>
              <button type="button" aria-label={`Delete ${m.title}`} onClick={() => del(m.id)}
                className="grid size-8 shrink-0 place-items-center rounded-lg text-muted outline-none transition-colors hover:bg-fg/[0.08] hover:text-fg focus-visible:bg-fg/[0.12] focus-visible:text-fg">
                <HugeiconsIcon icon={Delete02Icon} size={17} strokeWidth={1.7} />
              </button>
            </li>
          ))}
          {!memos.length && (
            <li className="grid flex-1 place-items-center content-center gap-3 text-sm text-muted">
              No memos.
              <button type="button" className={button} onClick={() => { toasts.current?.dismissKind("memo-deleted"); bin.current?.dismiss(); setMemos(MEMOS); }}>Bring back</button>
            </li>
          )}
        </ul>
        <ToastStack ref={toasts} placement="panel" label="Deleted memos" hotkey={null} />
      </div>
    </DemoFrame>
  );
}

/* Notifications: Clear all, and they pour in one after another, top to bottom */
const NOTES: { id: string; icon: IconSvgElement; text: string; time: string }[] = [
  { id: "n1", icon: AtIcon, text: "Priya mentioned you in Launch plan", time: "2m" },
  { id: "n2", icon: UserAdd01Icon, text: "Sam joined the Party crew", time: "18m" },
  { id: "n3", icon: Calendar03Icon, text: "Venue walk-through moved to 4pm", time: "1h" },
  { id: "n4", icon: Download04Icon, text: "guest-list.csv finished downloading", time: "3h" },
];

function Notifications() {
  const [notes, setNotes] = useState(NOTES);
  const [busy, setBusy] = useState(false);
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const bin = useRef<DeleteItemsHandle>(null);
  const list = useRef<HTMLUListElement>(null);
  const gone = useRef<Gone<(typeof NOTES)[number]>>([]);
  const clear = async () => {
    const rows = [...(list.current?.children ?? [])] as HTMLElement[];
    if (!rows.length) return;
    setBusy(true);
    gone.current = notes.map((item, at) => ({ item, at }));
    await bin.current?.swallow(rows, `${rows.length} cleared`, () => setNotes([]));
    setBusy(false);
  };
  const undo = () => {
    const g = missing(notes, gone.current);
    gone.current = [];
    if (!g.length) return;
    flip([list.current], () => setNotes((n) => putBack(n, g)));
    bin.current?.release(g.map((x) => list.current?.querySelector<HTMLElement>(`[data-note="${x.item.id}"]`)).filter((e): e is HTMLElement => !!e));
  };

  return (
    <DemoFrame heading="Notifications" className="w-96" status={<Status ref={bin} onUndo={undo} undoIn={slot}>{notes.length ? `${notes.length} new` : "None"}</Status>}>
      <div className="flex h-[224px] flex-col gap-2">
        <ul ref={list} className="flex flex-col">
          {notes.map((n) => (
            <li key={n.id} data-note={n.id} className={`flex shrink-0 items-center gap-3 py-3 text-[13px] first:pt-0 last:pb-0 ${divided}`}>
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-fg/[0.07]">
                <HugeiconsIcon icon={n.icon} size={15} strokeWidth={1.7} aria-hidden />
              </span>
              <span className="min-w-0 flex-1 truncate">{n.text}</span>
              <span className="text-xs text-muted">{n.time}</span>
            </li>
          ))}
        </ul>
        {!notes.length && <p className="grid flex-1 place-items-center text-sm text-muted">All caught up.</p>}
        <Footer slot={setSlot}>
          {notes.length ? (
            <button type="button" className={button} disabled={busy} onClick={clear}>Clear all</button>
          ) : (
            <button type="button" className={button} onClick={() => { gone.current = []; bin.current?.dismiss(); setNotes(NOTES); }}>Bring back</button>
          )}
        </Footer>
      </div>
    </DemoFrame>
  );
}

export function Hero() {
  return <Memos />;
}

export function Demos() {
  return (
    <DemoStage
      scenes={[
        { name: "Voice memos", note: "Each row has its own delete: that memo pours in and the rows below close up. Every delete gets its own toast with Undo; delete a few and they stack into one, which fans out on hover so you can bring back any of them.", demo: <Memos /> },
        { name: "Photos", note: "Pick a few and delete them: the bin buds in with its lid open on the left, and each photo is drawn in, in its own colour, one after another; the lid shuts, the bin goes and the grid closes up. Undo, by the Delete button, pours them back.", demo: <Photos /> },
        { name: "Mail", note: "One big thing: the message you're reading slides into the funnel at its left end and pours into the bin, and the next one comes up. Undo brings it back in front.", demo: <Mail /> },
        { name: "Notifications", note: "Clear all, and they go in one after another, top to bottom, until you're all caught up.", demo: <Notifications /> },
      ]}
    />
  );
}
