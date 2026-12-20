"use client";

/* Delete Items' demos: one press deletes, and Undo pours it all back.
   Photos deletes a few picked out of a grid, each in its own colour; Mail deletes one big thing, a whole message;
   Voice memos deletes one row at a time, from its own button, each with its own Undo in a toast stack; Notifications is swiped away, one at a time, the pointer pulling it in.
   In each, Undo comes up by the control that deleted, as a snackbar would, and the bin goes once its lid is shut. */

import { useRef, useState, type ReactNode, type Ref } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import type { IconSvgElement } from "@hugeicons/react";
import { AtIcon, Calendar03Icon, Cancel01Icon, Delete02Icon, Download04Icon, Mic01Icon, Tick01Icon, UserAdd01Icon } from "@hugeicons/core-free-icons";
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
  { id: "p9", label: "Red rocks", from: "#f2a07b", to: "#a8402a" },
  { id: "p10", label: "Lagoon", from: "#8fd6c9", to: "#1f7a6e" },
  { id: "p11", label: "Snowfield", from: "#c9d3e6", to: "#5f6f91" },
  { id: "p12", label: "Poppies", from: "#f7b267", to: "#d1495b" },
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
      <div className="flex h-[304px] flex-col gap-3">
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
      <div className="flex h-[304px] flex-col gap-3">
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
  { id: "v6", title: "Voicemail from Mum", meta: "1:05 · Nov 17" },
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
      <div className="relative -m-4 h-[336px] overflow-hidden rounded-[15px] p-4">
        <ul ref={list} className="flex h-full flex-col overflow-y-auto [scrollbar-width:none]">
          {memos.map((m) => (
            <li key={m.id} data-memo={m.id} className={`flex shrink-0 items-center gap-3 py-3 first:pt-0 ${divided}`}>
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

/* Notifications: swipe one left to dismiss it. The pointer pulls it into the funnel, so how far you've pulled is
   how much has gone; let go past a third of the way (or flick) and it pours into the bin, let go short and it
   springs back. Pointing at one shows a dismiss button too, and Delete dismisses the one you're on. */
const NOTES: { id: string; icon: IconSvgElement; text: string; time: string }[] = [
  { id: "n1", icon: AtIcon, text: "Priya mentioned you in Launch plan", time: "2m" },
  { id: "n2", icon: UserAdd01Icon, text: "Sam joined the Party crew", time: "18m" },
  { id: "n3", icon: Calendar03Icon, text: "Venue walk-through moved to 4pm", time: "1h" },
  { id: "n4", icon: Download04Icon, text: "guest-list.csv finished downloading", time: "3h" },
  { id: "n5", icon: AtIcon, text: "Lena replied to your comment", time: "5h" },
  { id: "n6", icon: Calendar03Icon, text: "Playlist review tomorrow at 10am", time: "1d" },
];
const KEEP_AT = 0.33, FLICK = 0.6;   // let go past a third of the row, or faster than 0.6px/ms, and it goes

function Notifications() {
  const [notes, setNotes] = useState(NOTES);
  const bin = useRef<DeleteItemsHandle>(null);
  const toasts = useRef<ToastStackHandle>(null);
  const list = useRef<HTMLUListElement>(null);
  const going = useRef(new Set<string>());
  const drag = useRef<{ id: string; el: HTMLElement; x: number; y: number; px: number; v: number; at: number; lastX: number; g: ReturnType<DeleteItemsHandle["grab"]> } | null>(null);
  const dragged = useRef(false);
  const row = (id: string) => list.current?.querySelector<HTMLElement>(`[data-note="${id}"]`);

  const undo = (id: string) => {
    flip([list.current], () => setNotes((ns) => (ns.some((n) => n.id === id) ? ns : NOTES.filter((n) => n.id === id || ns.some((x) => x.id === n.id)))));
    const el = row(id);
    if (el) bin.current?.release([el]);
  };
  const gone = (id: string) => {
    going.current.delete(id);
    toasts.current?.toast({ kind: "note-dismissed", title: "Notification dismissed", icon: Delete02Icon, summary: (n) => `${n} notifications dismissed`, action: { label: "Undo", onClick: () => undo(id) } });
  };
  const remove = (id: string) => () => setNotes((ns) => ns.filter((n) => n.id !== id));
  // by button or key: the same pour, on its own
  const dismiss = async (id: string) => {
    const el = row(id);
    if (!el || going.current.has(id)) return;
    going.current.add(id);
    await bin.current?.swallow([el], "", remove(id));
    gone(id);
  };

  const down = (e: React.PointerEvent<HTMLLIElement>, id: string) => {
    if (e.button !== 0 || going.current.has(id)) return;
    dragged.current = false;
    drag.current = { id, el: e.currentTarget, x: e.clientX, y: e.clientY, px: 0, v: 0, at: e.timeStamp, lastX: e.clientX, g: null };
  };
  const move = (e: React.PointerEvent<HTMLLIElement>) => {
    const d = drag.current;
    if (!d) return;
    const px = d.x - e.clientX, dy = Math.abs(e.clientY - d.y);
    if (!d.g) {
      // a scroll, not a swipe
      if (dy > 8 && dy > Math.abs(px)) { drag.current = null; return; }
      if (px < 6) return;
      d.g = bin.current?.grab(d.el) ?? null;
      if (!d.g) { drag.current = null; return; }
      going.current.add(d.id);
      dragged.current = true;
      // keep the swipe when the pointer leaves the row (a pointer that's gone already can't be captured)
      if (d.el.hasPointerCapture?.(e.pointerId) === false) try { d.el.setPointerCapture(e.pointerId); } catch {}
    }
    const dt = Math.max(1, e.timeStamp - d.at);
    d.v = (d.lastX - e.clientX) / dt;
    d.lastX = e.clientX;
    d.at = e.timeStamp;
    d.px = Math.max(0, px);
    d.g.to(d.px);
  };
  const up = async () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.g) return;
    if (d.px > d.el.offsetWidth * KEEP_AT || d.v > FLICK) {
      await d.g.keep("", remove(d.id));
      gone(d.id);
    } else {
      await d.g.back();
      going.current.delete(d.id);
    }
  };

  return (
    <DemoFrame heading="Notifications" className="w-96" status={<Status ref={bin}>{notes.length ? `${notes.length} new` : "None"}</Status>}>
      <div className="relative -m-4 h-[336px] overflow-hidden rounded-[15px] p-4">
        <ul ref={list} className="flex h-full flex-col">
          {notes.map((n) => (
            <li key={n.id} data-note={n.id}
              onPointerDown={(e) => down(e, n.id)} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
              onKeyDown={(e) => { if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); dismiss(n.id); } }}
              className={`group flex shrink-0 cursor-grab touch-pan-y items-center gap-3 py-3 text-[13px] select-none first:pt-0 last:pb-0 active:cursor-grabbing ${divided}`}>
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-fg/[0.07]">
                <HugeiconsIcon icon={n.icon} size={15} strokeWidth={1.7} aria-hidden />
              </span>
              <span className="min-w-0 flex-1 truncate">{n.text}</span>
              <span className="grid w-7 shrink-0 place-items-center">
                <span className="col-start-1 row-start-1 text-xs text-muted transition-opacity group-focus-within:opacity-0 group-hover:opacity-0">{n.time}</span>
                <button type="button" aria-label={`Dismiss: ${n.text}`} aria-keyshortcuts="Delete"
                  onClick={() => { if (!dragged.current) dismiss(n.id); }}
                  className="col-start-1 row-start-1 grid size-7 place-items-center rounded-lg text-muted opacity-0 outline-none transition hover:bg-fg/[0.08] hover:text-fg focus-visible:bg-fg/[0.12] focus-visible:text-fg focus-visible:opacity-100 group-hover:opacity-100">
                  <HugeiconsIcon icon={Cancel01Icon} size={15} strokeWidth={1.8} />
                </button>
              </span>
            </li>
          ))}
          {!notes.length && (
            <li className="grid flex-1 place-items-center content-center gap-3 text-sm text-muted">
              All caught up.
              <button type="button" className={button} onClick={() => { toasts.current?.dismissKind("note-dismissed"); bin.current?.dismiss(); setNotes(NOTES); }}>Bring back</button>
            </li>
          )}
        </ul>
        <ToastStack ref={toasts} placement="panel" label="Dismissed notifications" hotkey={null} />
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
      roomy
      scenes={[
        { name: "Voice memos", demo: <Memos /> },
        { name: "Photos", demo: <Photos /> },
        { name: "Mail", demo: <Mail /> },
        { name: "Notifications", demo: <Notifications /> },
      ]}
    />
  );
}
