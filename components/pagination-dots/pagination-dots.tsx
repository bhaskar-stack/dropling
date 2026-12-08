"use client";

/*
  Pagination Dots, the React shell. A tab list of small dots, one per page:
  one Tab stop, the arrows move to the next or previous page and turn to it as
  they go. The current page's dot is a goo layer the engine draws and moves
  (engines/pagination-dots.js); until it starts, CSS fills the current dot, so
  the first paint is already right.
*/

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { mount } from "../../core/mount.js";
import { rovingIndex } from "../../core/roving.js";
import { paginationDots } from "../../engines/pagination-dots.js";
import "./pagination-dots.css";

export interface PaginationDotsProps {
  /** How many pages. */
  count: number;
  /** Controlled page, from 0. Pair with onValueChange. */
  value?: number;
  /** Starting page when uncontrolled. */
  defaultValue?: number;
  onValueChange?: (page: number) => void;
  /** Each dot's name. Defaults to "Page 2 of 5". */
  getLabel?: (page: number, count: number) => string;
  /** The id of the panel each dot shows (aria-controls), so the dots and the slides are linked. */
  getControlsId?: (page: number) => string;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

const PREFIX = "gk-pagination-dots";

export function PaginationDots({
  count, value, defaultValue = 0, onValueChange, getLabel = (p, n) => `Page ${p + 1} of ${n}`, getControlsId,
  disabled = false, className = "", style, ...aria
}: PaginationDotsProps) {
  const [inner, setInner] = useState(defaultValue);
  const current = Math.max(0, Math.min(count - 1, value ?? inner));
  const root = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof paginationDots> | null>(null);

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, paginationDots);
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, []);
  useEffect(() => { api.current?.update(); }, [current]);
  useEffect(() => { api.current?.place(); }, [count]);

  const go = (p: number) => {
    if (p === current) return;
    if (value === undefined) setInner(p);
    onValueChange?.(p);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const to = rovingIndex(current, e.key, Array(count).fill(disabled), { orientation: "horizontal", rtl: getComputedStyle(e.currentTarget).direction === "rtl" });
    if (to < 0) return;
    e.preventDefault();
    go(to);
    root.current?.querySelectorAll<HTMLButtonElement>(`.${PREFIX}-item`)[to]?.focus();
  };

  return (
    <div ref={root} role="tablist" aria-orientation="horizontal" aria-disabled={disabled || undefined}
      data-disabled={disabled ? "" : undefined} className={`${PREFIX} ${className}`.trim()} style={style} onKeyDown={onKeyDown} {...aria}>
      {Array.from({ length: count }, (_, p) => (
        <button key={p} type="button" role="tab" aria-selected={p === current} aria-label={getLabel(p, count)}
          aria-controls={getControlsId?.(p)} disabled={disabled} tabIndex={p === current ? 0 : -1}
          className={`${PREFIX}-item`} onClick={() => go(p)}>
          <span className={`${PREFIX}-dot`} aria-hidden="true" />
        </button>
      ))}
      <svg className={`${PREFIX}-goo`} aria-hidden="true">
        <g>
          <line className={`${PREFIX}-neck`} />
          <circle className={`${PREFIX}-tail`} r={0} />
          <ellipse className={`${PREFIX}-indicator`} />
        </g>
      </svg>
    </div>
  );
}
