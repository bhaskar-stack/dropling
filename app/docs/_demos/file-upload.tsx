"use client";

/* Live demos for File Upload: attachments, a form that only takes PDFs, and
   a disabled one. The uploads are pretend: each file's progress is ticked
   along at a pace that goes with its size, and the brand assets fail the
   first time so there's something to retry. Under each one, sample files
   you can carry in (or click), for anyone without a file to hand. */

import { useEffect, useRef, useState, type RefObject } from "react";
import { FileUpload, FileKindIcon, formatBytes, type FileUploadHandle, type FileUploadItem } from "../../../components/file-upload/file-upload";
import { DemoStage } from "../_shell/demo-stage";

const MB = 1024 * 1024;
/* the stage has room for three files, so the oldest goes as a fourth comes in */
const ROOM = 3;
let next = 0;
const newId = () => `f${++next}`;

interface Sample { name: string; size: number; type: string }
const PHOTO: Sample = { name: "Hero shot.jpg", size: 2.4 * MB, type: "image/jpeg" };
const ASSETS: Sample = { name: "Brand assets.zip", size: 7.9 * MB, type: "application/zip" };
const DEMO_CUT: Sample = { name: "Product demo.mp4", size: 52 * MB, type: "video/mp4" };
const INVOICE: Sample = { name: "Invoice 0412.pdf", size: 0.8 * MB, type: "application/pdf" };
const SCAN: Sample = { name: "Scan full res.pdf", size: 14.6 * MB, type: "application/pdf" };
const SAMPLES = [PHOTO, ASSETS, DEMO_CUT, INVOICE, SCAN];
/* a sample dragged in arrives as a tiny file; it's listed at the size it says */
const sizeOf = (f: File) => SAMPLES.find((s) => s.name === f.name)?.size ?? f.size;

type Upload = FileUploadItem & { failAt?: number; step: number };

/* files, each uploading at its own pace until it's done or fails */
function useUploads(limit: number, there: Upload[] = [], room = ROOM) {
  const [files, setFiles] = useState(there);
  const failedOnce = useRef(new Set<string>());
  const busy = files.some((f) => !f.error && f.progress !== undefined && f.progress < 1);
  useEffect(() => {
    if (!busy) return;
    const id = window.setInterval(() => {
      setFiles((all) => all.map((f) => {
        if (f.error || f.progress === undefined || f.progress >= 1) return f;
        const progress = Math.min(1, f.progress + f.step * (0.6 + Math.random() * 0.8));
        if (f.failAt !== undefined && progress >= f.failAt) return { ...f, progress: f.failAt, error: "Upload failed, try again" };
        return { ...f, progress };
      }));
    }, 160);
    return () => window.clearInterval(id);
  }, [busy]);

  const start = (f: { name: string; size: number; type?: string }): Upload => {
    const tooBig = f.size > limit;
    // the first brand assets zip fails partway, so there's something to retry
    const fails = f.name === ASSETS.name && !failedOnce.current.has(f.name);
    if (fails) failedOnce.current.add(f.name);
    return {
      id: newId(), name: f.name, size: f.size, type: f.type, progress: tooBig ? undefined : 0,
      error: tooBig ? `Too large: ${formatBytes(f.size)} (max ${formatBytes(limit)})` : undefined,
      failAt: fails ? 0.55 : undefined, step: 0.16 / (1.4 + (f.size / MB) * 0.25),
    };
  };
  // each upload is made here, once, not inside the state update: React may run an update twice, and the second run
  // would find the first failure already used up, so the zip would sail through
  const add = (list: { name: string; size: number; type?: string }[]) => {
    const made = list.map(start).reverse();
    setFiles((all) => [...made, ...all].slice(0, room));
  };
  const retry = (id: string) =>
    setFiles((all) => all.map((f) => (f.id === id ? { ...f, error: undefined, progress: 0, failAt: undefined } : f)));
  const remove = (id: string) => setFiles((all) => all.filter((f) => f.id !== id));
  const clear = () => setFiles([]);
  return { files, add, retry, remove, clear };
}

/* sample files to carry in. A page can't put a made-up file into a real drag, so these are carried by
   hand instead (the pointer is captured, so the cursor stays the pill's grabbing hand): picked up, the pill turns to goo the zone can reach for, and let go
   touching the zone it's dropped in as a real (tiny) file. Over the zone its goo has run into the zone's, so the pill lifts out as a card of its own, or
   it would vanish and its words would land on the zone's. Click one, or press Enter on it, to add it without the drag. */
const PILL = "light-dark(#ffffff, #212121)";   /* the zone's panel colour, the same as the goo a carried pill turns into */
function Samples({ samples, target, onPick, bare = false }: { bare?: boolean; samples: Sample[]; target: RefObject<FileUploadHandle | null>; onPick: (s: Sample) => void }) {
  type Press = { s: Sample; x: number; y: number; dx: number; dy: number; w: number; h: number; moved: boolean };
  const press = useRef<Press | null>(null);
  const dragged = useRef(false);
  const [held, setHeld] = useState<(Press & { px: number; py: number; over: boolean }) | null>(null);
  const centre = (p: Press, x: number, y: number) => [x - p.dx + p.w / 2, y - p.dy + p.h / 2] as const;
  const end = (x: number, y: number) => {
    const p = press.current;
    press.current = null;
    if (!p?.moved) return;
    dragged.current = true;
    const [cx, cy] = centre(p, x, y);
    target.current?.release(cx, cy, [new File(["sample"], p.s.name, { type: p.s.type })]);
    setHeld(null);
  };
  return (
    <div className="flex flex-col items-center gap-1.5">
      {!bare && <span className="text-xs text-muted">Drag a sample file in</span>}
      <div className="flex flex-wrap justify-center gap-1.5">
        {samples.map((s) => (
          <button key={s.name} type="button"
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              dragged.current = false;   // a drag whose click never came mustn't swallow this one
              const b = e.currentTarget.getBoundingClientRect();
              press.current = { s, x: e.clientX, y: e.clientY, dx: e.clientX - b.left, dy: e.clientY - b.top, w: b.width, h: b.height, moved: false };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const p = press.current;
              if (!p || (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 4)) return;
              p.moved = true;
              const [cx, cy] = centre(p, e.clientX, e.clientY);
              const over = target.current?.carry(cx, cy, { w: p.w, h: p.h }) ?? false;
              setHeld({ ...p, px: e.clientX, py: e.clientY, over });
            }}
            onPointerUp={(e) => end(e.clientX, e.clientY)}
            onPointerCancel={() => end(NaN, NaN)}
            onLostPointerCapture={(e) => end(e.clientX, e.clientY)}
            onClick={() => { if (dragged.current) { dragged.current = false; return; } onPick(s); }}
            style={held?.s.name === s.name ? undefined : { background: PILL }}
            className={`flex h-7 shrink-0 cursor-grab touch-none items-center gap-1.5 rounded-lg border px-2.5 text-xs whitespace-nowrap select-none ${
              held?.s.name === s.name ? "cursor-grabbing border-dashed border-line opacity-40" : "border-line"}`}>
            <SampleLabel s={s} bare={bare} />
          </button>
        ))}
      </div>
      {/* the carried pill's words, over its goo */}
      {held && (
        <div aria-hidden="true" className={`pointer-events-none fixed z-50 flex items-center gap-1.5 rounded-lg border px-2.5 text-xs whitespace-nowrap transition-[border-color,background-color] duration-150 ${
          held.over ? "border-line" : "border-transparent"}`}
          style={{ left: held.px - held.dx, top: held.py - held.dy, width: held.w, height: held.h, background: held.over ? PILL : "transparent" }}>
          <SampleLabel s={held.s} bare={bare} />
        </div>
      )}
    </div>
  );
}
const SampleLabel = ({ s, bare }: { s: Sample; bare: boolean }) => (
  <>
    <span className="text-muted"><FileKindIcon name={s.name} type={s.type} size={14} /></span>
    {s.name}
    {!bare && <span className="text-muted">{formatBytes(s.size)}</span>}
  </>
);

/* one that's already up, for the overview, so its card shows where files go before anyone has dropped a thing */
const UP: Upload[] = [{ ...PHOTO, id: "up", progress: 1, step: 0 }];

/* attachments: anything up to 20 MB. bare: for a card on the overview, which says what to do in its own line */
export function Attachments({ bare = false }: { bare?: boolean }) {
  const { files, add, retry, remove, clear } = useUploads(20 * MB, bare ? UP : undefined, bare ? 2 : ROOM);
  const up = useRef<FileUploadHandle>(null);
  return (
    <div className={`flex w-full flex-col items-center justify-between gap-4 ${bare ? "h-[344px]" : "h-full"}`}>
      <div className={`w-full ${bare ? "max-w-[480px]" : "max-w-96"}`}>
        <FileUpload ref={up} files={files} onRemove={remove} onRetry={retry} onClear={clear} hint="Images, PDFs and ZIPs, up to 20 MB each"
          onFilesAdded={(list) => add(list.map((f) => ({ name: f.name, size: sizeOf(f), type: f.type })))} />
      </div>
      <Samples bare={bare} samples={bare ? [ASSETS, INVOICE] : [PHOTO, ASSETS, DEMO_CUT]} target={up} onPick={(s) => add([s])} />
    </div>
  );
}

/* a form that only takes PDFs, under 10 MB: other kinds are turned away, and a PDF over the limit is listed with why */
function Limits() {
  const { files, add, retry, remove, clear } = useUploads(10 * MB);
  const [note, setNote] = useState("");
  const turnAway = (names: string[]) => setNote(`${names.join(", ")}: PDFs only`);
  const up = useRef<FileUploadHandle>(null);
  return (
    <div className="flex h-full w-full flex-col items-center justify-between gap-4">
      <div className="w-full max-w-96">
        <FileUpload ref={up} files={files} onRemove={remove} onRetry={retry} onClear={clear} accept=".pdf,application/pdf"
          label="Drop your invoice" hint="PDF, up to 10 MB"
          onFilesAdded={(list) => { setNote(""); add(list.map((f) => ({ name: f.name, size: sizeOf(f), type: f.type }))); }}
          onFilesRejected={(list) => turnAway(list.map((f) => f.name))} />
        {/* why a file was turned away, right under the card it was turned away from */}
        <p className="mt-2 h-4 px-3.5 text-xs text-[var(--dl-color-danger)]" aria-live="polite">{note}</p>
      </div>
      <Samples samples={[INVOICE, SCAN, PHOTO]} target={up}
        onPick={(s) => { if (s.type === "application/pdf") { setNote(""); add([s]); } else turnAway([s.name]); }} />
    </div>
  );
}

export function Demos() {
  return (
    <DemoStage tall phone={322} scenes={[
      { name: "Attachments", demo: <Attachments /> },
      { name: "Limits", demo: <Limits /> },
      { name: "Disabled", demo: (
        <div className="w-96"><FileUpload files={[{ id: "d1", name: "Contract signed.pdf", size: 412_000 }]} onFilesAdded={() => {}} disabled /></div>
      ) },
    ]} />
  );
}
