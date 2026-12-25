"use client";

/*
  Drop Target, the React shell. A row of targets and a list of items; carry
  an item and the targets reach for it, let go on one and it's swallowed
  (engines/drop-target.js). onDrop hears which item went where once the
  swallow is done: take the item out of the list there.

  Without dragging (a single click or tap each, WCAG 2.5.7): click an item to
  pick it up, then click the place it goes; click it again to put it back.

  By keyboard: the items are one Tab stop and the arrows walk them. Space or
  Enter picks one up and the first target reaches for it; ← → (or ↑ ↓) pass
  the reach from target to target; Space or Enter drops it there, and Escape
  puts it back. Every step is announced.
*/

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { mount } from "../../core/mount.js";
import { dropTarget } from "../../engines/drop-target.js";
import { rovingIndex } from "../../core/roving.js";
import "./drop-target.css";

export interface DropItem { id: string; label: ReactNode; description?: ReactNode; /** A small mark before the label, such as a status. */ icon?: ReactNode; /** The colours it crumbles into when grabbed, instead of the accent: one, or two for a gradient corner to corner. */ colors?: [string] | [string, string]; /** Read out for the item. */ name: string }
export interface DropZone { id: string; label: string; icon?: ReactNode; /** A count shown on the target, such as what's in it. */ count?: number }

export interface DropTargetProps {
  items: DropItem[];
  targets: DropZone[];
  /** An item was dropped on a target (after the swallow): take it out of items. */
  onDrop: (item: string, target: string) => void;
  /** Shown when there are no items left. */
  empty?: ReactNode;
  /** The items as a list of rows on one surface (the default), or a grid of tiles such as photos. */
  layout?: "list" | "grid";
  /** A title over the items, such as "Inbox". */
  heading?: ReactNode;
  /** A short status across from the heading, such as "4 to sort". */
  status?: ReactNode;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
}

const PREFIX = "dl-drop-target";

export function DropTarget({ items, targets, onDrop, empty = "All sorted", layout = "list", heading, status, disabled = false, className = "", style, ...aria }: DropTargetProps) {
  const root = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof dropTarget> | null>(null);
  const [focus, setFocus] = useState(0);
  const uid = useId();
  const [lifted, setLifted] = useState<{ item: string; aim: number } | null>(null);
  const [said, setSaid] = useState("");
  const refocus = useRef(false);         // a drop while focus was in here: it moves on to the next item
  const dropRef = useRef(onDrop);
  useLayoutEffect(() => { dropRef.current = onDrop; });
  const named = useRef<{ items: DropItem[]; targets: DropZone[] }>({ items, targets });
  useLayoutEffect(() => { named.current = { items, targets }; });

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, dropTarget, {
      prefix: PREFIX,
      onDrop: (item: string, target: string) => {
        const { items: is, targets: ts } = named.current;
        setSaid(`${is.find((i) => i.id === item)?.name ?? ""} dropped in ${ts.find((t) => t.id === target)?.label ?? ""}.`);
        setLifted(null);
        refocus.current = !!root.current?.contains(document.activeElement);
        dropRef.current(item, target);
      },
    });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, []);
  useLayoutEffect(() => { api.current?.sync(); }, [items, targets, lifted]);
  // a drop by the keys: focus goes on to the item that took its place
  useLayoutEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    root.current?.querySelectorAll<HTMLElement>("[data-item]")[Math.min(focus, items.length - 1)]?.focus();
    // only when the items change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  const at = Math.min(focus, Math.max(0, items.length - 1));
  const focusItem = (i: number) => root.current?.querySelectorAll<HTMLElement>("[data-item]")[i]?.focus();
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    if (disabled) return;
    const item = items[i];
    if (lifted) {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
        e.preventDefault();
        const aim = (lifted.aim + (e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1) + targets.length) % targets.length;
        setLifted({ ...lifted, aim });
        setSaid(`Over ${targets[aim].label}.`);
      } else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        // picked up by a click, nothing is aimed at yet: Space aims at the first place rather than dropping blind
        if (lifted.aim < 0) { setLifted({ ...lifted, aim: 0 }); setSaid(`Over ${targets[0].label}.`); return; }
        api.current?.drop(lifted.item, targets[lifted.aim].id);
      } else if (e.key === "Escape") {
        e.preventDefault();
        setLifted(null);
        setSaid(`${item.name} put back.`);
      }
      return;
    }
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (!targets.length) return;
      setLifted({ item: item.id, aim: 0 });
      setSaid(`${item.name} picked up. Over ${targets[0].label}.`);
      return;
    }
    const to = rovingIndex(i, e.key, items.map(() => false), { orientation: "vertical" });
    if (to < 0) return;
    e.preventDefault();
    setFocus(to);
    focusItem(to);
  };

  /* the pointer without a drag: a click picks up, a click on a place drops; the keys' own clicks are left to onKeyDown */
  const onItemClick = (e: MouseEvent, item: DropItem) => {
    if (disabled || e.detail === 0 || !targets.length) return;
    if (lifted?.item === item.id) { setLifted(null); setSaid(`${item.name} put back.`); return; }
    setLifted({ item: item.id, aim: -1 });
    setSaid(`${item.name} picked up. Choose where it goes.`);
  };
  // while something's picked up, pressing a place mustn't take focus off it (its blur would put it back)
  const hold = (e: MouseEvent) => { if (lifted) e.preventDefault(); };

  return (
    <div ref={root} className={`${PREFIX} ${className}`.trim()} style={style} data-layout={layout} role="group" {...aria}
      data-holding={lifted ? "" : undefined}
      data-disabled={disabled ? "" : undefined} aria-disabled={disabled || undefined}>
      <div className={`${PREFIX}-targets`} role="list">
        {targets.map((t, i) => (
          <div key={t.id} role="listitem" data-target="" data-key={t.id} className={`${PREFIX}-target`}
            data-aimed={lifted && lifted.aim === i ? "" : undefined}
            onMouseDown={hold} onClick={() => { if (lifted && !disabled) api.current?.drop(lifted.item, t.id); }}
            onPointerEnter={(e) => { if (lifted && e.pointerType !== "touch") setLifted({ ...lifted, aim: i }); }}
            onPointerLeave={() => { if (lifted && lifted.aim === i) setLifted({ ...lifted, aim: -1 }); }}>
            {t.icon && <span className={`${PREFIX}-icon`} aria-hidden="true">{t.icon}</span>}
            <span className={`${PREFIX}-name`}>{t.label}</span>
            {t.count !== undefined && <span key={t.count} className={`${PREFIX}-count`}>{t.count}</span>}
          </div>
        ))}
      </div>
      <div className={`${PREFIX}-list`}>
      {(heading || status) && (
        <div className={`${PREFIX}-head`}>
          <span className={`${PREFIX}-heading`}>{heading}</span>
          {status && <span className={`${PREFIX}-status`}>{status}</span>}
        </div>
      )}
      <div className={`${PREFIX}-items`} data-panel={layout === "list" ? "" : undefined}>
        {items.map((it, i) => (
          <button key={it.id} type="button" data-item="" data-key={it.id} className={`${PREFIX}-item`} disabled={disabled}
            style={it.colors && ({ "--dl-drop-target-carry": it.colors[0], "--dl-drop-target-carry-2": it.colors[1] ?? it.colors[0] } as CSSProperties)}
            data-lifted={lifted?.item === it.id ? "" : undefined} aria-pressed={lifted?.item === it.id}
            aria-roledescription="draggable item" aria-label={it.name} aria-describedby={`${it.description ? `${uid}-${it.id} ` : ""}${uid}-how`}
            tabIndex={i === at ? 0 : -1} onFocus={() => setFocus(i)}
            onBlur={() => { if (lifted?.item === it.id) setLifted(null); }}
            onKeyDown={(e) => onKeyDown(e, i)} onMouseDown={(e) => { if (lifted && lifted.item !== it.id) e.preventDefault(); }}
            onClick={(e) => onItemClick(e, it)}>
            {it.icon && <span className={`${PREFIX}-mark`} aria-hidden="true">{it.icon}</span>}
            <span className={`${PREFIX}-text`}>
              <span className={`${PREFIX}-label`}>{it.label}</span>
              {it.description && <span id={`${uid}-${it.id}`} className={`${PREFIX}-description`}>{it.description}</span>}
            </span>
          </button>
        ))}
        {!items.length && <p className={`${PREFIX}-empty`}>{empty}</p>}
      </div>
      </div>
      <span id={`${uid}-how`} hidden>Space or click to pick up; arrows to choose where, or click a place; Space to drop; Escape to put back.</span>
      <span className={`${PREFIX}-said`} aria-live="assertive">{said}</span>
    </div>
  );
}
