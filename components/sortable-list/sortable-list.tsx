"use client";

/*
  Sortable List, the React shell. A list of rows you can put in order:
  carry one and the rows glide aside to make room, the two either side of
  the gap leaning in toward it (engines/sortable-list.js).

  By keyboard: the list is one Tab stop and ↑ ↓ walk it. Space or Enter
  picks a row up; ↑ ↓ (Home, End) move it; Space or Enter puts it down, and
  Escape puts it back where it was. Every move is announced.

  Without dragging (WCAG 2.5.7): click a row to pick it up, then click the
  row whose place it should take; click it again to put it down.
*/

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { mount } from "../../core/mount.js";
import { sortableList } from "../../engines/sortable-list.js";
import { rovingIndex } from "../../core/roving.js";
import "./sortable-list.css";

export interface SortableItem {
  id: string;
  /** What's read out for the row. */
  name: string;
  /** What the row shows; the name if left out. */
  content?: ReactNode;
}

export interface SortableListProps {
  /** Controlled: the rows in order. Pair it with onValueChange. */
  value?: SortableItem[];
  /** Starting rows when uncontrolled. */
  defaultValue?: SortableItem[];
  /** Every move: the rows in their new order. */
  onValueChange?: (value: SortableItem[]) => void;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

const PREFIX = "gk-sortable-list";
const moved = <T,>(list: T[], from: number, to: number) => {
  const out = [...list];
  out.splice(to, 0, out.splice(from, 1)[0]);
  return out;
};

const Grip = () => (
  <svg className={`${PREFIX}-grip`} width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="currentColor">
    {[3, 7, 11].flatMap((y) => [5, 9].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.1" />))}
  </svg>
);

export function SortableList({ value, defaultValue = [], onValueChange, disabled = false, className = "", style, ...aria }: SortableListProps) {
  const [inner, setInner] = useState(defaultValue);
  const rows = value ?? inner;
  const [focus, setFocus] = useState(0);
  const [lifted, setLifted] = useState<{ id: string; was: SortableItem[] } | null>(null);
  const [said, setSaid] = useState("");
  const root = useRef<HTMLUListElement>(null);
  const api = useRef<ReturnType<typeof sortableList> | null>(null);
  const set = (next: SortableItem[]) => { if (value === undefined) setInner(next); onValueChange?.(next); };
  const live = useRef({ rows, set });
  useLayoutEffect(() => { live.current = { rows, set }; });
  const tell = (list: SortableItem[], id: string, verb: string) => {
    const i = list.findIndex((r) => r.id === id);
    setSaid(`${list[i].name} ${verb}, ${i + 1} of ${list.length}.`);
  };

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, sortableList, {
      prefix: PREFIX,
      onMove: (from: number, to: number) => {
        const next = moved(live.current.rows, from, to);
        live.current.set(next);
        setFocus(to);
        tell(next, next[to].id, "moved");
      },
    });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, []);
  useLayoutEffect(() => { api.current?.sync(); }, [rows, lifted]);

  const at = Math.min(focus, Math.max(0, rows.length - 1));
  const focusRow = (i: number) => root.current?.querySelectorAll<HTMLElement>(`.${PREFIX}-item`)[i]?.focus();
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    if (disabled) return;
    const row = rows[i];
    if (lifted) {
      const to = ({ ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: rows.length - 1 } as Record<string, number>)[e.key];
      if (to !== undefined) {
        e.preventDefault();
        if (to < 0 || to >= rows.length || to === i) return;
        const next = moved(rows, i, to);
        set(next);
        setFocus(to);
        tell(next, row.id, "moved");
        requestAnimationFrame(() => focusRow(to));
      } else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setLifted(null);
        tell(rows, row.id, "put down");
      } else if (e.key === "Escape") {
        e.preventDefault();
        const back = lifted.was.findIndex((r) => r.id === row.id);
        set(lifted.was);
        setLifted(null);
        setFocus(back);
        tell(lifted.was, row.id, "put back");
        requestAnimationFrame(() => focusRow(back));
      }
      return;
    }
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      setLifted({ id: row.id, was: rows });
      tell(rows, row.id, "picked up");
      return;
    }
    const to = rovingIndex(i, e.key, rows.map(() => false), { orientation: "vertical" });
    if (to < 0) return;
    e.preventDefault();
    setFocus(to);
    focusRow(to);
  };

  /* the pointer without a drag: a click picks a row up, a click on another row moves it to that row's place */
  const onClick = (e: MouseEvent, i: number) => {
    if (disabled || e.detail === 0) return;
    const row = rows[i];
    if (!lifted) { setLifted({ id: row.id, was: rows }); tell(rows, row.id, "picked up. Choose its place"); return; }
    const from = rows.findIndex((r) => r.id === lifted.id);
    setLifted(null);
    if (from === i) { tell(rows, row.id, "put down"); return; }
    const next = moved(rows, from, i);
    set(next);
    setFocus(i);
    tell(next, lifted.id, "moved");
    requestAnimationFrame(() => focusRow(i));
  };

  return (
    <div className={`${PREFIX} ${className}`.trim()} style={style} data-disabled={disabled ? "" : undefined}>
      <ul ref={root} className={`${PREFIX}-list`} {...aria}>
        {rows.map((r, i) => (
          <li key={r.id} data-key={r.id} className={`${PREFIX}-row`} data-lifted={lifted?.id === r.id ? "" : undefined}>
            <button type="button" className={`${PREFIX}-item`} disabled={disabled}
              aria-roledescription="sortable item" aria-pressed={lifted?.id === r.id} aria-describedby={`${PREFIX}-how`}
              aria-label={`${r.name}, ${i + 1} of ${rows.length}`}
              tabIndex={i === at ? 0 : -1} onFocus={() => setFocus(i)}
              onBlur={() => { if (lifted?.id === r.id) setLifted(null); }}
              onKeyDown={(e) => onKeyDown(e, i)} onClick={(e) => onClick(e, i)}
              onMouseDown={(e) => { if (lifted && lifted.id !== r.id) e.preventDefault(); }}>
              <Grip />
              <span className={`${PREFIX}-content`}>{r.content ?? r.name}</span>
            </button>
          </li>
        ))}
      </ul>
      <span id={`${PREFIX}-how`} hidden>Space or click to pick up; up and down arrows to move, or click the row whose place it takes; Space to put down; Escape to put back.</span>
      <span className={`${PREFIX}-said`} aria-live="assertive">{said}</span>
    </div>
  );
}
