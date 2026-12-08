"use client";

/*
  File Upload, the React shell. A drop zone with a real file input behind a
  "browse" button, and the list of files under it with a count and Clear all.
  The files are yours: you pass them in with their progress and do the
  uploading yourself, so this works with any backend. The zone's surface, its
  reach for a dragged file, the files' surfaces and their progress ink are
  drawn by the engine (engines/file-upload.js); until it starts, CSS paints
  them, so the first paint is right.
*/

import { useEffect, useImperativeHandle, useLayoutEffect, useRef, type CSSProperties, type ReactNode, type Ref } from "react";
import { mount } from "../../core/mount.js";
import { fileUpload } from "../../engines/file-upload.js";
import "./file-upload.css";

export interface FileUploadItem {
  /** Stable and unique: a row keeps its surface and its motion by its id. */
  id: string;
  name: string;
  /** In bytes: "1.3 MB of 3.2 MB" while it uploads, "3.2 MB" once it's done. */
  size?: number;
  /** MIME type, for the row's icon. Without it the icon goes by the name's extension. */
  type?: string;
  /** 0 to 1. At 1 it's done and the bar gathers into a tick. Leave it out for a file that's already there. */
  progress?: number;
  /** Shown instead of the progress, for a file that failed or was turned away. */
  error?: string;
}

/** For carrying something to the zone by hand, from elsewhere on the page (a sample file's pill, say). */
export interface FileUploadHandle {
  /** On every move: a pill of w × h centred at client x, y. The zone reaches for it, and it's drawn as goo. Returns whether it's over the zone (any of it touching). */
  carry(x: number, y: number, size?: { w: number; h: number }): boolean;
  /** Let it go centred at client x, y. Over the zone, the files are taken as if dropped and it returns true; elsewhere, or if none match accept, the pill goes back. */
  release(x: number, y: number, files: File[]): boolean;
}

export interface FileUploadProps {
  /** The files to list, newest first. */
  files: FileUploadItem[];
  /** Files dropped or picked that match accept. Add them to files, newest first, and start uploading. */
  onFilesAdded: (files: File[]) => void;
  /** Files dropped that don't match accept. */
  onFilesRejected?: (files: File[]) => void;
  /** A row's remove button. Without it, rows have none. */
  onRemove?: (id: string) => void;
  /** A failed row's retry button. Without it, failed rows have none. */
  onRetry?: (id: string) => void;
  /** The list's Clear all button. Without it, there's none. */
  onClear?: () => void;
  /** As on <input type="file">: ".pdf,image/*". Dropped files are checked against it too. */
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  /** The zone's main line, before "or browse". */
  label?: ReactNode;
  /** A line under it: what it takes, and how big. */
  hint?: ReactNode;
  /** The browse button's text. */
  browseLabel?: string;
  /** The remove button's accessible name, from the file's name. */
  removeLabel?: (name: string) => string;
  /** Submits the picked files with a form. */
  name?: string;
  id?: string;
  className?: string;
  style?: CSSProperties;
  /** carry() and release(), for dragging something to it by hand. */
  ref?: Ref<FileUploadHandle>;
}

const PREFIX = "gk-file-upload";
/* after the last dragover, how long until the drag counts as gone (it left the window, or was let go elsewhere) */
const DRAG_IDLE_MS = 150;

const svg = (size: number, body: ReactNode, cls?: string) => (
  <svg className={cls} width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor"
    strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">{body}</svg>
);
const CloudGlyph = () => svg(18, <>
  <path d="M5 12.5H4.25a3 3 0 0 1-.4-5.97A4.25 4.25 0 0 1 12.1 5.6a3.25 3.25 0 0 1 .15 6.9H11" />
  <path d="M8 13.75V8.25m0 0L6 10.25M8 8.25l2 2" />
</>, `${PREFIX}-glyph`);
const KINDS = {
  image: <><rect x="2.5" y="2.5" width="11" height="11" rx="2" /><circle cx="6" cy="6.25" r="1.1" /><path d="M13.5 10.5l-3-3-6.5 6" /></>,
  video: <><rect x="2.5" y="3.5" width="11" height="9" rx="2" /><path d="M7 6.5v3l2.5-1.5z" /></>,
  archive: <><path d="M4 2.5h5.5l3 3v8a.5.5 0 0 1-.5.5H4a.5.5 0 0 1-.5-.5v-10.5a.5.5 0 0 1 .5-.5z" /><path d="M7 4h1M7 6h1M7 8h1M6.75 10h1.5v1.75h-1.5z" /></>,
  doc: <><path d="M4 2.5h5.5l3 3v8a.5.5 0 0 1-.5.5H4a.5.5 0 0 1-.5-.5v-10.5a.5.5 0 0 1 .5-.5z" /><path d="M9.25 2.75v3h3M5.75 8.5h4.5M5.75 10.75h3" /></>,
};
function kindOf(f: FileUploadItem): keyof typeof KINDS {
  const type = f.type ?? "", ext = f.name.toLowerCase().split(".").pop() ?? "";
  if (type.startsWith("image/") || /^(png|jpe?g|gif|webp|svg|avif|heic)$/.test(ext)) return "image";
  if (type.startsWith("video/") || /^(mov|mp4|webm|mkv|avi)$/.test(ext)) return "video";
  if (/zip|compressed|tar/.test(type) || /^(zip|rar|7z|tar|gz)$/.test(ext)) return "archive";
  return "doc";
}
/** The icon a file gets in the list, by its kind: image, video, archive or document. */
export function FileKindIcon({ name, type, size = 16 }: { name: string; type?: string; size?: number }) {
  return svg(size, KINDS[kindOf({ id: "", name, type })]);
}
const Check = () => svg(14, <path d="M3.5 8.25l3 3 6-6.5" strokeWidth="2" />, `${PREFIX}-check`);
const Cross = () => svg(12, <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" strokeWidth="1.6" />);
const Again = () => svg(13, <><path d="M12.75 8a4.75 4.75 0 1 1-1.4-3.36" strokeWidth="1.5" /><path d="M12.75 2.75v2.5h-2.5" strokeWidth="1.5" /></>);

/** "2.4 MB" */
export function formatBytes(bytes: number) {
  if (bytes <= 0) return "0";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const units = ["KB", "MB", "GB"];
  let v = bytes / 1024, i = 0;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v < 10 ? v.toFixed(1) : Math.round(v)} ${units[i]}`;
}

/** Does the file match an accept string, as the picker would read it? */
function accepts(file: File, accept?: string) {
  if (!accept) return true;
  const name = file.name.toLowerCase(), type = file.type.toLowerCase();
  return accept.split(",").map((a) => a.trim().toLowerCase()).filter(Boolean).some((a) =>
    a.startsWith(".") ? name.endsWith(a) : a.endsWith("/*") ? type.startsWith(a.slice(0, -1)) : type === a);
}

const isDone = (f: FileUploadItem) => !f.error && (f.progress === undefined || f.progress >= 1);

export function FileUpload({
  files, onFilesAdded, onFilesRejected, onRemove, onRetry, onClear, accept, multiple = true, disabled = false,
  label = "Drop files here", hint, browseLabel = "browse", removeLabel = (n) => `Remove ${n}`,
  name, id, className = "", style, ref,
}: FileUploadProps) {
  const root = useRef<HTMLDivElement>(null);
  const zone = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const live = useRef<HTMLParagraphElement>(null);
  const api = useRef<ReturnType<typeof fileUpload> | null>(null);

  /* what a drop does, kept current for the window's listeners */
  const take = useRef<(list: File[], dropped: boolean) => void>(() => {});
  useLayoutEffect(() => {
    take.current = (list, dropped) => {
      const ok = list.filter((f) => accepts(f, accept)), no = list.filter((f) => !accepts(f, accept));
      const kept = multiple ? ok : ok.slice(0, 1);
      if (no.length) onFilesRejected?.(no);
      if (!kept.length) { api.current?.drag("off"); return; }
      if (dropped) api.current?.gulp();
      onFilesAdded(kept);
    };
  });

  useImperativeHandle(ref, () => ({
    carry: (x, y, size) => (disabled ? false : (api.current?.carry(x, y, size) ?? false)),
    release: (x, y, files) => {
      // a pill the zone won't take goes back where it came from; the turned-away files are still reported
      const welcome = files.some((f) => accepts(f, accept));
      const over = api.current?.release(x, y, welcome) ?? false;
      if (over) take.current(files, true);
      return over && welcome;
    },
  }), [disabled, accept]);

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, fileUpload, { prefix: PREFIX });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, []);

  /* a file dragged anywhere on the page wakes the zone, and the zone reaches for it */
  useEffect(() => {
    if (disabled) return;
    let idle = 0;
    const hasFiles = (e: DragEvent) => !!e.dataTransfer && Array.from(e.dataTransfer.types).includes("Files");
    const inZone = (e: DragEvent) => !!zone.current && e.target instanceof Node && zone.current.contains(e.target);
    const over = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();             // so a file let go beside the zone isn't opened in the tab
      const there = inZone(e);
      e.dataTransfer!.dropEffect = there ? "copy" : "none";
      api.current?.drag(there ? "zone" : "page", e.clientX, e.clientY);
      clearTimeout(idle);
      idle = window.setTimeout(() => api.current?.drag("off"), DRAG_IDLE_MS);
    };
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      clearTimeout(idle);
      if (inZone(e)) take.current(Array.from(e.dataTransfer!.files), true);
      else api.current?.drag("off");
    };
    window.addEventListener("dragover", over);
    window.addEventListener("drop", drop);
    return () => {
      clearTimeout(idle);
      window.removeEventListener("dragover", over);
      window.removeEventListener("drop", drop);
      api.current?.drag("off");
    };
  }, [disabled]);

  /* say when a file finishes or fails; the percentages themselves would be too much to hear */
  const was = useRef(new Map<string, string>());
  useEffect(() => {
    const said: string[] = [];
    const now = new Map<string, string>();
    files.forEach((f) => {
      const state = f.error ? "error" : isDone(f) ? "done" : "busy";
      const before = was.current.get(f.id);
      if (before && before !== state && state !== "busy") said.push(f.error ? `${f.name}: ${f.error}` : `${f.name} uploaded`);
      else if (!before && state === "error") said.push(`${f.name}: ${f.error}`);
      now.set(f.id, state);
    });
    was.current = now;
    if (said.length && live.current) live.current.textContent = said.join(". ");
  }, [files]);

  const browse = () => { if (!disabled) input.current?.click(); };
  /* focus goes to the next file's remove button, or the one before, or browse, so it isn't lost with the row */
  const remove = (fileId: string, button: HTMLElement) => {
    const row = button.closest("li");
    const next = row?.nextElementSibling ?? row?.previousElementSibling;
    const to = next?.querySelector<HTMLElement>(`.${PREFIX}-remove`) ?? root.current?.querySelector<HTMLElement>(`.${PREFIX}-browse`);
    to?.focus();
    onRemove?.(fileId);
  };
  const clear = () => {
    root.current?.querySelector<HTMLElement>(`.${PREFIX}-browse`)?.focus();
    onClear?.();
  };

  return (
    <div ref={root} className={`${PREFIX} ${className}`.trim()} style={style} data-disabled={disabled ? "" : undefined}>
      {/* the whole zone opens the picker; the browse button is how the keyboard and screen readers get to it */}
      <div ref={zone} className={`${PREFIX}-zone`} onClick={(e) => { if (!(e.target as Element).closest("button")) browse(); }}>
        <span className={`${PREFIX}-badge`}><CloudGlyph /></span>
        <span className={`${PREFIX}-label`}>
          {label} or{" "}
          <button type="button" className={`${PREFIX}-browse`} disabled={disabled} onClick={browse}>{browseLabel}</button>
        </span>
        {hint && <span className={`${PREFIX}-hint`}>{hint}</span>}
        <input ref={input} type="file" id={id} name={name} accept={accept} multiple={multiple} disabled={disabled}
          className={`${PREFIX}-input`} tabIndex={-1} aria-hidden="true"
          onChange={(e) => { const list = Array.from(e.target.files ?? []); e.target.value = ""; if (list.length) take.current(list, true); }} />
      </div>

      {files.length > 0 && (
        <div className={`${PREFIX}-head`}>
          <span>{files.length} {files.length === 1 ? "file" : "files"}</span>
          {onClear && <button type="button" className={`${PREFIX}-clear`} disabled={disabled} onClick={clear}>Clear all</button>}
        </div>
      )}

      <ul className={`${PREFIX}-list`}>
        {files.map((f) => {
          const done = isDone(f), busy = !done && !f.error;
          const p = f.error ? 0 : Math.max(0, Math.min(1, f.progress ?? 1)), pct = Math.round(p * 100);
          return (
            <li key={f.id} data-id={f.id} data-progress={p.toFixed(3)} data-done={done ? "" : undefined} data-error={f.error ? "" : undefined}
              className={`${PREFIX}-row`} style={{ [`--${PREFIX}-progress` as string]: p }}>
              {/* the finished bar gathers here into a drop, and the tick replaces the file's icon */}
              <span className={`${PREFIX}-kind`}><FileKindIcon name={f.name} type={f.type} /><Check /></span>
              <span className={`${PREFIX}-body`}>
                <span className={`${PREFIX}-name`}>{f.name}</span>
                <span className={`${PREFIX}-status`}>
                  {busy && `${pct}%`}
                </span>
                <span className={`${PREFIX}-track`} />
                <span className={`${PREFIX}-meta`}>
                  {f.error ?? (busy && f.size !== undefined ? `${formatBytes(f.size * p)} of ${formatBytes(f.size)}`
                    : f.size !== undefined ? formatBytes(f.size) : busy ? "Uploading" : "")}
                </span>
              </span>
              {busy && (
                <span role="progressbar" className={`${PREFIX}-sr`} aria-label={`Uploading ${f.name}`}
                  aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} />
              )}
              <span className={`${PREFIX}-actions`}>
                {f.error && onRetry && (
                  <button type="button" className={`${PREFIX}-retry`} aria-label={`Try ${f.name} again`} onClick={() => onRetry(f.id)}>
                    <Again />
                  </button>
                )}
                {onRemove && (
                  <button type="button" className={`${PREFIX}-remove`} aria-label={removeLabel(f.name)} onClick={(e) => remove(f.id, e.currentTarget)}>
                    <Cross />
                  </button>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      <p ref={live} className={`${PREFIX}-sr`} aria-live="polite" />
    </div>
  );
}
