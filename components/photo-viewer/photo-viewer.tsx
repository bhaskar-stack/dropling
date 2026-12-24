"use client";

/* Photo Viewer: open a photo full size out of its thumbnail, and close it back into its place.

   The thumbnail swells and a blob of the photo lifts out of it on a neck of ink, which snaps half way and
   leaves a drop in the slot to show where it goes back to; the blob floods out into the full photo. Closing,
   it gathers back into a blob, drips home along the neck and settles back into its thumbnail. Swipe it for the
   next one, or pull it down to put it back. It opens over the
   component's own box: put the thumbnails anywhere inside it with children (in a chat message, say) and
   it opens over the whole thread.

     <PhotoViewer photos={trip} columns={3} aria-label="Lisbon, May" />
     <PhotoViewer photos={sent}>{(thumbs) => <Message>{thumbs}</Message>}</PhotoViewer>
*/

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, ArrowRight01Icon, Cancel01Icon } from "@hugeicons/core-free-icons";
import { mount } from "../../core/mount.js";
import { photoViewer } from "../../engines/photo-viewer.js";
import "./photo-viewer.css";

const PREFIX = "gk-photo-viewer";

export interface Photo {
  /** The full-size photo. */
  src: string;
  /** What's in it: names the thumbnail's button and the open photo. */
  alt: string;
  /** A smaller file for the thumbnail; the open photo starts as this and sharpens once src is in. */
  thumb?: string;
  /** Shown under the open photo. */
  caption?: ReactNode;
  /** Its size (any unit), so it opens in its own shape straight away; left out, it's read from the thumbnail. */
  width?: number;
  height?: number;
}

export interface PhotoViewerProps {
  photos: Photo[];
  /** The photo open, or null; with onIndexChange, controlled. */
  index?: number | null;
  defaultIndex?: number | null;
  onIndexChange?: (index: number | null) => void;
  /** Place the thumbnails yourself: you get them as one grid, to put anywhere inside. The photo opens over all of it. */
  children?: (thumbs: ReactNode) => ReactNode;
  /** How many thumbnails to a row. */
  columns?: number;
  /** Names the thumbnails' list. */
  "aria-label"?: string;
  className?: string;
  style?: CSSProperties;
}

export function PhotoViewer({
  photos, index, defaultIndex = null, onIndexChange, children, columns = 3,
  "aria-label": label = "Photos", className = "", style,
}: PhotoViewerProps) {
  const root = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState<number | null>(defaultIndex);
  const at = index !== undefined ? index : own;
  const open = at != null && at >= 0 && at < photos.length ? at : null;
  const set = (i: number | null) => { if (index === undefined) setOwn(i); onIndexChange?.(i); };
  const api = useRef<ReturnType<typeof photoViewer> | null>(null);
  const step = (by: number) => { if (open != null) set(Math.max(0, Math.min(photos.length - 1, open + by))); };
  const live = useRef({ open, photos, step, set });
  useEffect(() => { live.current = { open, photos, step, set }; });
  const captionId = useId();

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, photoViewer, {
      index: () => live.current.open,
      src: (i: number) => live.current.photos[i]?.src ?? "",
      aspect: (i: number) => { const p = live.current.photos[i]; return p?.width && p.height ? p.width / p.height : undefined; },
      onStep: (by: number) => live.current.step(by),
      onClose: () => live.current.set(null),
    });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, []);

  /* focus: into the viewer as it opens, and back to the photo's thumbnail as it closes */
  const last = useRef<number | null>(null);
  const [said, setSaid] = useState("");
  useEffect(() => {
    api.current?.update();
    const was = last.current;
    last.current = open;
    // moving between photos keeps focus where it is, so the new one is said; opening, the viewer's name says it
    setSaid(open != null && was != null && open !== was ? `Photo ${open + 1} of ${live.current.photos.length}: ${live.current.photos[open].alt}` : "");
    if (open != null && was == null) dialog.current?.focus({ preventScroll: true });
    if (open == null && was != null) root.current?.querySelector<HTMLElement>(`[data-gk-photo="${was}"]`)?.focus({ preventScroll: true });
  }, [open]);

  const n = photos.length;
  const keys = (e: KeyboardEvent) => {
    const go = { ArrowLeft: -1, ArrowRight: 1, Home: -n, End: n }[e.key];
    if (e.key === "Escape") set(null);
    else if (go !== undefined) step(go);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  const photo = open != null ? photos[open] : null;

  const thumbs = (
    <ul className={`${PREFIX}-grid`} aria-label={label} style={{ "--gk-photo-viewer-columns": columns } as CSSProperties}>
      {photos.map((p, i) => (
        <li key={p.src + i}>
          <button type="button" className={`${PREFIX}-thumb`} data-gk-photo={i} aria-label={p.alt} aria-haspopup="dialog" onClick={() => set(i)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- the kit is plain React; a photo is the app's own URL */}
            <img src={p.thumb ?? p.src} alt="" draggable={false} />
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div ref={root} className={`${PREFIX} ${className}`} style={style}>
      <div className={`${PREFIX}-content`} inert={open != null}>{children ? children(thumbs) : thumbs}</div>
      <div className={`${PREFIX}-stage`} data-open={open != null ? "" : undefined} inert={open == null}>
        <div className={`${PREFIX}-scrim`} onClick={() => set(null)} />
        <div className={`${PREFIX}-frame`} />
        <div ref={dialog} className={`${PREFIX}-dialog`} role="dialog" tabIndex={-1} onKeyDown={keys}
          aria-label={open != null ? `Photo ${open + 1} of ${n}: ${photos[open].alt}` : undefined}
          aria-describedby={photo?.caption ? captionId : undefined}>
          {/* the arrows sit in the gutters either side of the photo, the close in the top corner, and the caption under it */}
          <button type="button" className={`${PREFIX}-button`} data-place="prev" aria-label="Previous photo" aria-disabled={open === 0 || undefined}
            onClick={() => step(-1)}>
            <HugeiconsIcon icon={ArrowLeft01Icon} size={18} strokeWidth={1.8} />
          </button>
          <button type="button" className={`${PREFIX}-button`} data-place="next" aria-label="Next photo" aria-disabled={open === n - 1 || undefined}
            onClick={() => step(1)}>
            <HugeiconsIcon icon={ArrowRight01Icon} size={18} strokeWidth={1.8} />
          </button>
          <button type="button" className={`${PREFIX}-button`} data-place="close" aria-label="Close" onClick={() => set(null)}>
            <HugeiconsIcon icon={Cancel01Icon} size={18} strokeWidth={1.8} />
          </button>
          <div className={`${PREFIX}-foot`}>
            <span className={`${PREFIX}-count`} aria-hidden="true">{open != null ? `${open + 1} / ${n}` : ""}</span>
            <div id={captionId} className={`${PREFIX}-caption`}>{photo?.caption}</div>
          </div>
        </div>
      </div>
      <span className={`${PREFIX}-said`} aria-live="polite">{said}</span>
    </div>
  );
}
