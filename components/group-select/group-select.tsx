"use client";

/*
  Group Select, the React shell. Rows of seats (or time slots) and a party
  size; the chosen seats are one block of goo that moves as one
  (engines/group-select.js). Press a seat and the block glides there,
  starting at it if it fits, or as near as it can in that row; change the
  size and a seat buds onto the block or melts off its end.

  By keyboard: the seats are one Tab stop. ← → move the block a seat along,
  ↑ ↓ to the row above or below; it skips seats that are taken. Every move
  is announced.
*/

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { mount } from "../../core/mount.js";
import { groupSelect } from "../../engines/group-select.js";
import "./group-select.css";

export interface Seat {
  id: string;
  /** What's on the seat: a number, a time. */
  label: string;
  /** Read out instead of the label, such as "Row D, seat 5". */
  name?: string;
  /** Taken: can't be part of the block. */
  disabled?: boolean;
}

export interface GroupSelectProps {
  /** The seats, row by row. A null is a gap, such as an aisle. */
  rows: (Seat | null)[][];
  /** Row names shown at the start of each row, such as "D". */
  rowLabels?: string[];
  /** How many seats go together. */
  size: number;
  /** Controlled: the seat the block starts from. Pair it with onValueChange. */
  value?: string | null;
  /** Starting seat when uncontrolled. */
  defaultValue?: string | null;
  /** The block moved, or changed size: the seat it starts from and every seat in it. */
  onValueChange?: (anchor: string, seats: string[]) => void;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
}

const PREFIX = "dl-group-select";

/** The `size` seats in a row around `anchor`: starting at it if they're free, else sliding back toward the row's start. */
function fit(rows: (Seat | null)[][], anchor: string | null, size: number) {
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r], at = row.findIndex((s) => s?.id === anchor);
    if (at < 0) continue;
    const free = (i: number) => !!row[i] && !row[i]!.disabled;
    const window = (start: number) => Array.from({ length: size }, (_, k) => start + k);
    for (let start = at; start > at - size; start--) {
      if (start < 0) break;
      const w = window(start);
      if (w.every(free)) return w.map((i) => row[i]!.id);
    }
    return [];
  }
  return [];
}

export function GroupSelect({ rows, rowLabels, size, value, defaultValue = null, onValueChange, disabled = false, className = "", style, ...aria }: GroupSelectProps) {
  const [inner, setInner] = useState(defaultValue);
  const anchor = value === undefined ? inner : value;
  const chosen = fit(rows, anchor, size);
  const [said, setSaid] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof groupSelect> | null>(null);
  const all = rows.flat().filter((s): s is Seat => !!s);
  const nameOf = (id: string) => { const s = all.find((x) => x.id === id); return s?.name ?? s?.label ?? id; };

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, groupSelect, { prefix: PREFIX });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, []);
  const key = chosen.join(",");
  useLayoutEffect(() => { api.current?.sync(); }, [key]);
  // the parent hears every change to the block, a new size included
  const heard = useRef("");
  const tellRef = useRef(onValueChange);
  useLayoutEffect(() => { tellRef.current = onValueChange; });
  useEffect(() => {
    if (!anchor || key === heard.current) return;
    heard.current = key;
    if (chosen.length) tellRef.current?.(anchor, chosen);
    // key stands for chosen
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, anchor]);

  const choose = (id: string, announce = true) => {
    const seats = fit(rows, id, size);
    if (!seats.length) { if (announce) setSaid(`${size} seats together don’t fit there.`); return false; }
    if (value === undefined) setInner(id);
    else onValueChange?.(id, seats);
    if (announce) setSaid(seats.length > 1 ? `${nameOf(seats[0])} to ${nameOf(seats[seats.length - 1])}.` : `${nameOf(seats[0])}.`);
    return true;
  };

  /* the keys: the block moves a free seat along, or to the nearest that fits in the next row */
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    const r = rows.findIndex((row) => row.some((s) => s?.id === (chosen[0] ?? anchor)));
    if (r < 0) return;
    const c = rows[r].findIndex((s) => s?.id === (chosen[0] ?? anchor));
    const tries: [number, number][] = [];
    if (e.key === "ArrowRight") for (let i = c + 1; i < rows[r].length; i++) tries.push([r, i]);
    else if (e.key === "ArrowLeft") for (let i = c - 1; i >= 0; i--) tries.push([r, i]);
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const d = e.key === "ArrowDown" ? 1 : -1;
      for (let rr = r + d; rr >= 0 && rr < rows.length; rr += d) {
        const order = rows[rr].map((_, i) => i).sort((a, b) => Math.abs(a - c) - Math.abs(b - c));
        order.forEach((i) => tries.push([rr, i]));
      }
    } else return;
    e.preventDefault();
    for (const [rr, i] of tries) {
      const s = rows[rr][i];
      if (!s || s.disabled) continue;
      const seats = fit(rows, s.id, size);
      // moving along a row, the block has to actually move
      if (seats.length && seats[0] !== chosen[0] && choose(s.id)) {
        requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(seats[0])}"]`)?.focus());
        return;
      }
    }
    setSaid(`No room for ${size} together that way.`);
  };

  const stop = chosen[0] ?? all.find((s) => !s.disabled)?.id;
  return (
    <div ref={root} className={`${PREFIX} ${className}`.trim()} style={style} role="group" {...aria}
      data-disabled={disabled ? "" : undefined} aria-disabled={disabled || undefined}>
      {rows.map((row, r) => (
        <div key={r} className={`${PREFIX}-row`}>
          {rowLabels?.[r] && <span className={`${PREFIX}-row-label`} aria-hidden="true">{rowLabels[r]}</span>}
          {row.map((s, i) => s ? (
            <button key={s.id} type="button" data-seat="" data-key={s.id} data-row={r} className={`${PREFIX}-seat`}
              data-on={chosen.includes(s.id) ? "" : undefined} aria-pressed={chosen.includes(s.id)}
              aria-label={s.name} disabled={disabled || s.disabled} tabIndex={s.id === stop ? 0 : -1}
              onClick={() => choose(s.id)} onKeyDown={onKeyDown}>
              <span className={`${PREFIX}-label`}>{s.label}</span>
            </button>
          ) : <span key={`gap-${i}`} className={`${PREFIX}-gap`} aria-hidden="true" />)}
        </div>
      ))}
      <span className={`${PREFIX}-said`} aria-live="polite">{said}</span>
    </div>
  );
}
