"use client";

/* Composer: a message field that takes attachments. Its attach button's kinds
   rise and run along over the field (Action Button), never on it. A kind that
   needs choosing pours up out of the button into a tray; what you pick drops
   into the field, which makes a pocket for it; send, and a drop lifts off the
   field. One goo surface, engines/composer.js; this keeps the text, the
   attachments, the tray, the keys and the ARIA.

     <Composer onSend={send} kinds={[
       { label: "Photos", icon: Image01Icon, tray: (t) => <ComposerPhotos photos={recent} {...t} /> },
       { label: "File", icon: File01Icon, onSelect: (t) => t.attach([{ id: "f1", label: "Plan.pdf", thumb: <FileThumb /> }]) },
     ]} />
*/

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { IconSvgElement } from "@hugeicons/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowUp02Icon, Cancel01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { mount } from "../../core/mount.js";
import { composer, locate } from "../../engines/composer.js";
import { ActionButton } from "../action-button/action-button";
import { CheckboxList } from "../checkbox-list/checkbox-list";
import "./composer.css";

const PREFIX = "dl-composer";
/* the tray pours out as the pick is drawn back into the button */
const POUR_AFTER_MS = 380;

export interface ComposerAttachment {
  id: string;
  /** Read out, and the name on its remove button. */
  label: string;
  /** What shows in the pocket: a photo, a file's icon, a little map. */
  thumb: ReactNode;
}

/** What a tray (or a kind with no tray) is handed. */
export interface ComposerTray {
  /** Put these in the field; from: the elements they were picked from, so each drops in from there. */
  attach: (items: ComposerAttachment[], from?: (HTMLElement | null)[]) => void;
  /** Pour the tray back into the button. */
  close: () => void;
  /** Send these at once as their own message (a location): the tray goes, and onSend hears where each one was, so it can slide into the chat from there. */
  send: (items: ComposerAttachment[], from?: (HTMLElement | null)[]) => void;
}

export interface ComposerKind {
  label: string;
  icon: IconSvgElement;
  /** A tray to choose from: it pours up out of the button. */
  tray?: (t: ComposerTray) => ReactNode;
  /** No tray: do it at once (attach a file, say). */
  onSelect?: (t: ComposerTray) => void;
}

export interface ComposerProps {
  kinds: ComposerKind[];
  /** Sent: the text and what was attached. The field empties. */
  onSend?: (message: { text: string; attachments: ComposerAttachment[]; from?: (DOMRect | null)[] }) => void;
  placeholder?: string;
  /** The field's name. */
  label?: string;
  /** Something is over the thread (the kinds or a tray): a chance to dim what's under it. */
  onOverlayChange?: (open: boolean) => void;
  className?: string;
  style?: CSSProperties;
}

export function Composer({ kinds, onSend, placeholder = "Message", label = "Message", onOverlayChange, className = "", style }: ComposerProps) {
  const [text, setText] = useState("");
  const [items, setItems] = useState<ComposerAttachment[]>([]);
  const [tray, setTray] = useState(-1);          // the kind whose tray is open (or pouring back)
  const [kindsOpen, setKindsOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof composer> | null>(null);
  const arriving = useRef<{ ids: string[]; from: (DOMRect | null)[] } | null>(null);
  const pourTimer = useRef(0);

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, composer, {
      prefix: PREFIX,
      onTrayAway: () => setTray(-1),
      onRemoved: (id: string) => setItems((list) => list.filter((a) => a.id !== id)),
    });
    api.current = engine;
    return () => { unmount(); api.current = null; clearTimeout(pourTimer.current); };
  }, []);

  // new attachments are in the pocket now: the engine drops each in from where it was picked
  useLayoutEffect(() => {
    if (!arriving.current) return;
    api.current?.arrive(arriving.current.ids, arriving.current.from);
    arriving.current = null;
  }, [items]);

  // a tray, once rendered, pours up and takes focus
  const trayOpen = tray >= 0;
  useLayoutEffect(() => {
    if (!trayOpen) return;
    api.current?.pour(true);
    // focus goes to what there is to choose (a photo), or failing that the tray's first button
    const tray = trayRef.current;
    const first = tray?.querySelector<HTMLElement>(`.${PREFIX}-cell, .dl-checkbox-list-item, .${PREFIX}-tray-action:not(:disabled)`) ?? tray?.querySelector<HTMLElement>("button:not(:disabled)");
    first?.focus({ preventScroll: true });
  }, [trayOpen, tray]);
  // between the kinds closing and the tray pouring up it still counts as covered, or the thread would flash back for a moment
  const [pouring, setPouring] = useState(false);
  useEffect(() => { onOverlayChange?.(kindsOpen || pouring || trayOpen); }, [kindsOpen, pouring, trayOpen, onOverlayChange]);

  // what a tray is handed: kept stable, and only ever called from its events, never while rendering
  const attach = useCallback<ComposerTray["attach"]>((list, from = []) => {
    const fresh = list.filter((a) => !items.some((b) => b.id === a.id));
    if (!fresh.length) return;
    arriving.current = { ids: fresh.map((a) => a.id), from: fresh.map((a) => from[list.indexOf(a)]?.getBoundingClientRect() ?? null) };
    setItems((prev) => [...prev, ...fresh]);
  }, [items]);
  const close = useCallback(() => {
    api.current?.pour(false);
    root.current?.querySelector<HTMLElement>(".dl-action-button-trigger")?.focus({ preventScroll: true });
  }, []);
  const sendNow = useCallback<ComposerTray["send"]>((list, from = []) => {
    const rects = list.map((_, i) => from[i]?.getBoundingClientRect() ?? null);
    api.current?.pour(false, true);
    root.current?.querySelector<HTMLElement>(".dl-action-button-trigger")?.focus({ preventScroll: true });
    onSend?.({ text: "", attachments: list, from: rects });
  }, [onSend]);
  const handle = useMemo<ComposerTray>(() => ({ attach, close, send: sendNow }), [attach, close, sendNow]);

  const send = () => {
    if (!text.trim() && !items.length) return;
    api.current?.lift();
    onSend?.({ text: text.trim(), attachments: items });
    setText("");
    setItems([]);
  };

  return (
    <div ref={root} className={`${PREFIX} ${className}`.trim()} style={style}>
      {/* the tray: hidden until a kind that needs choosing is picked; the engine pours it out of the button */}
      <div ref={trayRef} className={`${PREFIX}-tray`} role="group" aria-label={tray >= 0 ? kinds[tray].label : undefined} hidden={!trayOpen}
        onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); handle.close(); } }}>
        {trayOpen && kinds[tray].tray && <TrayBody render={kinds[tray].tray} handle={handle} />}
      </div>
      <div className={`${PREFIX}-field`}>
        {items.length > 0 && (
          <ul className={`${PREFIX}-pocket`} aria-label="Attached">
            {items.map((a) => (
              <li key={a.id} className={`${PREFIX}-chip`} data-id={a.id}>
                <span className={`${PREFIX}-thumb`}>{a.thumb}</span>
                <button type="button" className={`${PREFIX}-remove`} aria-label={`Remove ${a.label}`} onClick={() => api.current?.remove(a.id)}>
                  <HugeiconsIcon icon={Cancel01Icon} size={11} strokeWidth={2.4} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className={`${PREFIX}-row`}>
          <ActionButton className={`${PREFIX}-attach`} label="Attach" then="right" onOpenChange={setKindsOpen}
            style={{ ["--dl-action-button-size" as string]: "36px", ["--dl-action-button-action" as string]: "36px" }}
            actions={kinds.map((k, i) => ({
              label: k.label, icon: k.icon,
              onSelect: () => {
                if (k.tray) { clearTimeout(pourTimer.current); setPouring(true); pourTimer.current = window.setTimeout(() => { setTray(i); setPouring(false); }, POUR_AFTER_MS); }
                else k.onSelect?.(handle);
              },
            }))} />
          <input className={`${PREFIX}-input`} value={text} placeholder={placeholder} aria-label={label}
            onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); send(); } }} />
          <button type="button" className={`${PREFIX}-send`} aria-label="Send" disabled={!text.trim() && !items.length} onClick={send}>
            <HugeiconsIcon icon={ArrowUp02Icon} size={18} strokeWidth={2} />
          </button>
        </div>
      </div>
    </div>
  );
}

/* a tray's content, drawn from its kind with the handle it's given */
function TrayBody({ render, handle }: { render: (t: ComposerTray) => ReactNode; handle: ComposerTray }) {
  return <>{render(handle)}</>;
}

/* ---- files ---- */

const PAGE = "M47.6 12.5H89.28C90.31 12.5 90.74 12.5 91.13 12.6C91.5 12.69 91.85 12.84 92.17 13.04C92.51 13.26 92.81 13.56 93.52 14.3L115.85 37.49C116.53 38.19 116.81 38.49 117.01 38.82C117.19 39.13 117.33 39.47 117.41 39.82C117.5 40.2 117.5 40.6 117.5 41.58V110.4C117.5 112.09 117.5 113.32 117.42 114.3C117.34 115.27 117.19 115.94 116.9 116.5C116.37 117.53 115.53 118.37 114.5 118.9C113.94 119.19 113.27 119.34 112.3 119.42C111.32 119.5 110.09 119.5 108.4 119.5H47.6C45.91 119.5 44.68 119.5 43.7 119.42C42.73 119.34 42.06 119.19 41.5 118.9C40.47 118.37 39.63 117.53 39.1 116.5C38.81 115.94 38.66 115.27 38.58 114.3C38.5 113.32 38.5 112.09 38.5 110.4V21.6C38.5 19.91 38.5 18.68 38.58 17.7C38.66 16.73 38.81 16.06 39.1 15.5C39.63 14.47 40.47 13.63 41.5 13.1C42.06 12.81 42.73 12.66 43.7 12.58C44.68 12.5 45.91 12.5 47.6 12.5Z";
const PAGE_FOLD = "M92 26.2V12L118 39H104.8C100.32 39 98.08 39 96.37 38.13C94.86 37.36 93.64 36.14 92.87 34.63C92 32.92 92 30.68 92 26.2Z";
const BADGE = "M74.22 94H55.78C54.8 94 54 93.23 54 92.29V71.71C54 70.77 54.8 70 55.78 70H67.75L76 77.95V92.29C76 93.23 75.2 94 74.22 94Z";
const BADGE_FOLD = "M76 77.95H70.5C68.98 77.95 67.75 76.72 67.75 75.2V70L76 77.95Z";
/* the preview on the page: a little table, lightest at the top */
const CELLS = [[60, 48, 1], [80, 48, 2], [60, 60, 2], [80, 60, 3], [60, 72, 3], [80, 72, 4], [60, 84, 4], [80, 84, 5]];

export interface ComposerFileIconProps {
  /** What it is, on its badge: PDF, DOC, XLS… (three letters read best). */
  type: string;
  /** The badge's colour: one, or a gradient top to bottom. */
  tint: string | [string, string];
  className?: string;
}

/** A file: a page with a folded corner and a preview, and a badge in the type's colour that says what it is. */
export function ComposerFileIcon({ type, tint, className = "" }: ComposerFileIconProps) {
  const id = useId().replace(/:/g, "");
  const [top, bottom] = Array.isArray(tint) ? tint : [tint, tint];
  const pill = 6 + type.length * 4.6;
  return (
    <svg className={`${PREFIX}-file-icon ${className}`.trim()} viewBox="36 11 84 110" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}p`} x1="38" y1="14" x2="118" y2="124" gradientUnits="userSpaceOnUse"><stop style={{ stopColor: "var(--dl-file-page-a)" }} /><stop offset="1" style={{ stopColor: "var(--dl-file-page-b)" }} /></linearGradient>
        <linearGradient id={`${id}f`} x1="92" y1="12" x2="98.7" y2="40.5" gradientUnits="userSpaceOnUse"><stop style={{ stopColor: "var(--dl-file-fold-a)" }} /><stop offset="1" style={{ stopColor: "var(--dl-file-fold-b)" }} /></linearGradient>
        <linearGradient id={`${id}b`} x1="65" y1="70" x2="65" y2="94" gradientUnits="userSpaceOnUse"><stop stopColor={top} /><stop offset="1" stopColor={bottom} /></linearGradient>
        <clipPath id={`${id}g`}><rect x="60" y="48" width="40" height="48" rx="6" /></clipPath>
      </defs>
      <path d={PAGE} fill={`url(#${id}p)`} style={{ stroke: "var(--dl-file-edge)" }} />
      <path d={PAGE_FOLD} fill={`url(#${id}f)`} />
      <rect x="46" y="20" width="28" height="2" rx="1" style={{ fill: "var(--dl-file-edge)" }} />
      <rect x="46" y="26" width="12" height="2" rx="1" style={{ fill: "var(--dl-file-edge)" }} />
      <g clipPath={`url(#${id}g)`}>
        {CELLS.map(([x, y, k]) => <rect key={`${x}-${y}`} x={x} y={y} width="20" height="12" style={{ fill: `var(--dl-file-cell-${k})` }} />)}
      </g>
      <rect x="60.25" y="48.25" width="39.5" height="47.5" rx="5.75" fill="none" strokeWidth="0.5" style={{ stroke: "var(--dl-file-grid)" }} />
      {/* the badge: the type's colour, its corner folded, and what it is on a pill across it; drawn larger
          than on the stack, from its corner, so the type still reads when the icon is small */}
      <g transform="translate(46 96) scale(1.5) translate(-52 -94)">
      <path d={BADGE} fill={`url(#${id}b)`} />
      <path d={BADGE_FOLD} fill="#ffffff" fillOpacity="0.4" />
      <rect x="52" y="79" width={pill} height="12" rx="6" fill="#ffffff" fillOpacity="0.24" />
      <text x={52 + pill / 2} y="87.6" textAnchor="middle" fill="#ffffff" fontSize="6.2" fontWeight="650" letterSpacing="0.2">{type}</text>
      </g>
    </svg>
  );
}

export interface ComposerFileItem {
  id: string;
  /** The file's name, as shown and read out. */
  name: string;
  /** Under the name: its size, when it changed. */
  meta: string;
  type: string;
  tint: string | [string, string];
}

/** Recent files: a Checkbox List to pick from, each with its type on its icon; picked ones drop into the field from their icons. */
export function ComposerFiles({ files, attach, close }: { files: ComposerFileItem[] } & ComposerTray) {
  const [picked, setPicked] = useState<string[]>([]);
  const icons = useRef<Record<string, HTMLSpanElement | null>>({});
  const add = () => {
    const chosen = files.filter((f) => picked.includes(f.id));
    attach(chosen.map((f) => ({ id: f.id, label: f.name, thumb: <span className={`${PREFIX}-file-thumb`}><ComposerFileIcon type={f.type} tint={f.tint} /></span> })),
      chosen.map((f) => icons.current[f.id]));
    close();
  };
  return (
    <div className={`${PREFIX}-files`}>
      <div className={`${PREFIX}-tray-head`}>
        <span>Recent files</span>
        <button type="button" className={`${PREFIX}-tray-close`} aria-label="Close" onClick={close}><HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={2} /></button>
      </div>
      <div className={`${PREFIX}-file-list`}>
        <CheckboxList aria-label="Recent files" value={picked} onValueChange={setPicked}
          options={files.map((f) => ({
            value: f.id,
            label: (
              <span className={`${PREFIX}-file`}>
                <span ref={(el) => { icons.current[f.id] = el; }} className={`${PREFIX}-file-glyph`}><ComposerFileIcon type={f.type} tint={f.tint} /></span>
                <span className={`${PREFIX}-file-text`}>
                  <span className={`${PREFIX}-file-name`}>{f.name}</span>
                  <span className={`${PREFIX}-file-meta`}>{f.meta}</span>
                </span>
              </span>
            ),
          }))} />
      </div>
      <button type="button" className={`${PREFIX}-tray-action`} disabled={!picked.length} onClick={add}>
        {picked.length ? `Add ${picked.length} ${picked.length === 1 ? "file" : "files"}` : "Pick files"}
      </button>
    </div>
  );
}

/* ---- trays ---- */

export interface ComposerPhoto { id: string; label: string; thumb: ReactNode }

/** Recent photos: pick a few and add them; each drops into the field from where it sits. */
export function ComposerPhotos({ photos, attach, close }: { photos: ComposerPhoto[] } & ComposerTray) {
  const [picked, setPicked] = useState<string[]>([]);
  const cells = useRef<Record<string, HTMLButtonElement | null>>({});
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const add = () => {
    const chosen = photos.filter((p) => picked.includes(p.id));
    attach(chosen.map((p) => ({ id: p.id, label: p.label, thumb: p.thumb })), chosen.map((p) => cells.current[p.id]));
    close();
  };
  return (
    <div className={`${PREFIX}-photos`}>
      <div className={`${PREFIX}-tray-head`}>
        <span>Recents</span>
        <button type="button" className={`${PREFIX}-tray-close`} aria-label="Close" onClick={close}><HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={2} /></button>
      </div>
      <div className={`${PREFIX}-grid`}>
        {photos.map((p) => {
          const on = picked.includes(p.id);
          return (
            <button key={p.id} ref={(el) => { cells.current[p.id] = el; }} type="button" className={`${PREFIX}-cell`}
              aria-pressed={on} aria-label={p.label} onClick={() => toggle(p.id)}>
              {p.thumb}
              {on && <span className={`${PREFIX}-pick`} aria-hidden="true"><HugeiconsIcon icon={Tick02Icon} size={12} strokeWidth={2.6} /></span>}
            </button>
          );
        })}
      </div>
      <button type="button" className={`${PREFIX}-tray-action`} disabled={!picked.length} onClick={add}>
        {picked.length ? `Add ${picked.length} ${picked.length === 1 ? "photo" : "photos"}` : "Pick photos"}
      </button>
    </div>
  );
}

/** Your location: a soft drop that tightens onto your spot as it finds you; Share drops a little map into the field. */
export function ComposerLocation({ place, map, send, close: closeTray }: { place: string; map: ReactNode } & ComposerTray) {
  const [metres, setMetres] = useState(1200);
  const [found, setFound] = useState(false);
  const mapRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const { api: engine, unmount } = mount(mapRef.current!, locate, { onFix: setMetres, onFound: () => setFound(true) });
    engine.start();
    return unmount;
  }, []);
  // a location goes as its own message: the map itself slides out of the tray into the chat
  const share = () => send([{ id: `loc-${place}-${Date.now()}`, label: `Location, ${place}`, thumb: <span className={`${PREFIX}-mini-map`}>{map}</span> }], [mapRef.current]);
  return (
    <div className={`${PREFIX}-location`}>
      <div ref={mapRef} className={`${PREFIX}-map`}>
        {map}
        <span className={`${PREFIX}-map-status`} aria-live="polite">
          <strong>{found ? place : "Finding you"}</strong>
          <span>± {metres.toLocaleString("en")} m</span>
        </span>
        <button type="button" className={`${PREFIX}-tray-close`} aria-label="Close" onClick={closeTray}><HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={2} /></button>
      </div>
      <button type="button" className={`${PREFIX}-tray-action`} disabled={!found} onClick={share}>
        {found ? "Share location" : "Locating…"}
      </button>
    </div>
  );
}
