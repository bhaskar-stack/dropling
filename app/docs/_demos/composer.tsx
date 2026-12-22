"use client";

/* Composer's demos. Chat: a thread with Maya; Photos and Location pour up into
   trays, Camera and File drop straight in, and what you send joins the thread.
   Assistant: an empty prompt in the middle of the card; attach a photo or a
   file and ask about it. What's under a tray fades while it's out. */

import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Camera01Icon, File01Icon, Image01Icon, Location01Icon } from "@hugeicons/core-free-icons";
import { Composer, ComposerFiles, ComposerLocation, ComposerPhotos, type ComposerAttachment, type ComposerFileItem, type ComposerKind } from "../../../components/composer/composer";
import { DemoStage } from "../_shell/demo-stage";
import { DemoFrame } from "../_shell/demo-frame";
import { Veil } from "../_shell/veil";

const dim = (on: boolean) => `transition-opacity duration-200 motion-reduce:transition-none ${on ? "opacity-25" : "delay-150"}`;

/* photos are flat gradient tiles: only the shapes are goo, never the pictures */
const tile = (from: string, to: string) => <span style={{ background: `linear-gradient(150deg, ${from}, ${to})` }} />;
const PHOTOS = [
  { id: "p1", label: "Kitchen", thumb: tile("#f2c29b", "#c76b3a") },
  { id: "p2", label: "Living room", thumb: tile("#a9c8e8", "#3f6fa3") },
  { id: "p3", label: "Balcony", thumb: tile("#b7dcae", "#4c8a45") },
  { id: "p4", label: "Hallway", thumb: tile("#e5d3f0", "#8d63b5") },
  { id: "p5", label: "Bathroom", thumb: tile("#bfe6e4", "#3a948f") },
  { id: "p6", label: "Bedroom", thumb: tile("#f3c6d2", "#b8506f") },
  { id: "p7", label: "Garden", thumb: tile("#dfe9b0", "#8a9a2c") },
  { id: "p8", label: "Street view", thumb: tile("#d9d9de", "#6b6b78") },
];
const MAP = (
  <svg viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="150" style={{ fill: "light-dark(#e4e8e2, #202421)" }} />
    <path d="M0 118 C60 104 120 132 190 122 S270 100 300 108 V150 H0Z" style={{ fill: "light-dark(#c9dbe6, #1d2a33)" }} />
    <rect x="16" y="14" width="70" height="44" rx="8" style={{ fill: "light-dark(#cfe0c8, #22301f)" }} />
    <g strokeLinecap="round" fill="none" style={{ stroke: "light-dark(#ffffff, #33383a)" }}>
      <path d="M-10 78 L310 62" strokeWidth="9" />
      <path d="M150 -10 L162 160" strokeWidth="7" />
      <path d="M40 -10 L64 130" strokeWidth="4" />
      <path d="M200 70 L310 104" strokeWidth="4" />
    </g>
  </svg>
);
/* recent files: each type wears its own colour on its badge */
const FILES: ComposerFileItem[] = [
  { id: "f1", name: "Floor plan.pdf", meta: "1.2 MB · Today", type: "PDF", tint: ["#ff7979", "#e85555"] },
  { id: "f2", name: "Lease agreement.doc", meta: "86 KB · Yesterday", type: "DOC", tint: ["#6f9bff", "#3d6fe6"] },
  { id: "f3", name: "Moving budget.xls", meta: "42 KB · Dec 18", type: "XLS", tint: ["#4fcf95", "#1f9e66"] },
  { id: "f4", name: "Room layout.fig", meta: "3.4 MB · Dec 16", type: "FIG", tint: ["#b78bff", "#8b56ee"] },
  { id: "f5", name: "Old place photos.zip", meta: "48 MB · Dec 12", type: "ZIP", tint: ["#ffc65c", "#e59e1c"] },
  { id: "f6", name: "Housewarming.ppt", meta: "2.1 MB · Dec 9", type: "PPT", tint: ["#ff9f66", "#ee6f2a"] },
];

const kinds = (): ComposerKind[] => [
  { label: "Photos", icon: Image01Icon, tray: (t) => <ComposerPhotos photos={PHOTOS} {...t} /> },
  { label: "Camera", icon: Camera01Icon, onSelect: (t) => t.attach([{ id: `cam-${Date.now()}`, label: "Photo just taken", thumb: tile("#ffd59e", "#e07b39") }]) },
  { label: "File", icon: File01Icon, tray: (t) => <ComposerFiles files={FILES} {...t} /> },
  { label: "Location", icon: Location01Icon, tray: (t) => <ComposerLocation place="Harbour Street" map={MAP} {...t} /> },
];

type Msg = { id: number; mine: boolean; text: string; files?: ComposerAttachment[]; from?: DOMRect | null };

/* a shared location: the map, with where it is; it slides here from the tray it was shared from, shrinking as it comes */
function Place({ m }: { m: Msg }) {
  const el = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const from = m.from, card = el.current;
    if (!from || !card || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const to = card.getBoundingClientRect();
    const slide = card.animate([
      { transformOrigin: "top left", transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})` },
      { transformOrigin: "top left", transform: "none" },
    ], { duration: 520, easing: "cubic-bezier(.22, 1, .36, 1)" });
    return () => slide.cancel();
  }, [m.from]);
  const where = m.files![0].label.replace(/^Location, /, "");
  return (
    <div ref={el} className="relative aspect-[288/176] w-[200px] self-end overflow-hidden rounded-xl [&_svg]:absolute [&_svg]:inset-0 [&_svg]:size-full">
      {MAP}
      <span className="absolute top-1/2 left-1/2 -mt-1.5 -ml-1.5 size-3 rounded-full border-2 border-white bg-[color:var(--gk-color-accent)]" />
      <span className="absolute top-2 left-2 rounded-lg px-2 py-1 text-[12px] leading-none font-semibold text-fg" style={{ background: "var(--gk-color-bg)" }}>{where}</span>
    </div>
  );
}

function Bubble({ m }: { m: Msg }) {
  if (m.files?.[0]?.id.startsWith("loc-")) return <Place m={m} />;
  return (
    <div className={`flex max-w-[80%] flex-col gap-1.5 ${m.mine ? "items-end self-end" : "items-start self-start"}`}>
      {m.files && m.files.length > 0 && (
        <div className="flex flex-wrap justify-end gap-1.5">
          {m.files.map((f) => <span key={f.id} className="block size-14 overflow-hidden rounded-xl [&>*]:block [&>*]:size-full">{f.thumb}</span>)}
        </div>
      )}
      {m.text && <p className={`rounded-2xl px-3.5 py-2 text-sm ${m.mine ? "rounded-br-md bg-fg text-bg" : "rounded-bl-md bg-surface text-fg"}`}>{m.text}</p>}
    </div>
  );
}

function Chat() {
  const [msgs, setMsgs] = useState<Msg[]>([
    { id: 2, mine: true, text: "Moved in this morning!" },
    { id: 3, mine: false, text: "How's the new place? Send me some pics!" },
    { id: 4, mine: false, text: "And where is it exactly?" },
  ]);
  const [over, setOver] = useState(false);
  const onOverlay = useCallback((on: boolean) => setOver(on), []);
  return (
    <DemoFrame heading="Maya" className="w-[340px]">
      <div className="flex h-[304px] flex-col justify-end gap-2">
        <div className="relative flex min-h-0 flex-col justify-end overflow-hidden">
          <div className={`flex flex-col gap-2 ${dim(over)}`}>{msgs.map((m) => <Bubble key={m.id} m={m} />)}</div>
          <Veil on={over} size={120} />
        </div>
        <Composer className="mt-1" kinds={kinds()} onOverlayChange={onOverlay}
          onSend={({ text, attachments, from }) => setMsgs((list) => [...list, { id: Date.now(), mine: true, text, files: attachments, from: from?.[0] }].slice(attachments.some((a) => a.id.startsWith("loc-")) ? -3 : -4))} />
      </div>
    </DemoFrame>
  );
}

function Assistant() {
  const [asked, setAsked] = useState<Msg | null>(null);
  const [over, setOver] = useState(false);
  const onOverlay = useCallback((on: boolean) => setOver(on), []);
  const shown: ReactNode = asked
    ? <div className="flex flex-col gap-2"><Bubble m={asked} /><p className="text-sm text-muted">Looking{asked.files?.length ? ` at ${asked.files.length === 1 ? "it" : `all ${asked.files.length}`}` : ""}…</p></div>
    : <p className="text-center text-lg font-medium text-fg">What can I help with?</p>;
  return (
    <DemoFrame heading="Assistant" className="w-[340px]">
      <div className="flex h-[304px] flex-col justify-end gap-4">
        <div className={`flex flex-1 flex-col justify-center ${dim(over)}`}>{shown}</div>
        <Composer placeholder="Ask about a photo or a file" label="Ask" onOverlayChange={onOverlay}
          kinds={kinds().filter((k) => k.label === "Photos" || k.label === "File")}
          onSend={({ text, attachments }) => setAsked({ id: Date.now(), mine: true, text, files: attachments })} />
      </div>
    </DemoFrame>
  );
}

export function Hero() {
  return <Chat />;
}

export function Demos() {
  return (
    <DemoStage roomy scenes={[
      { name: "Chat", demo: <Chat /> },
      { name: "Assistant", demo: <Assistant /> },
    ]} />
  );
}
