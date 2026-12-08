"use client";

/*
  Tabs, the React shell. A tab list over its panels, wired the way screen
  readers expect: role=tablist, each tab a <button role="tab"> pointing at its
  panel, one Tab stop with the arrows moving between tabs and opening them as
  they go. The underline is the same goo motion as Segmented Control, as a
  thin bar (engines/segmented-control.js); until it starts, CSS draws the bar
  under the open tab, so the first paint is already right.

  Every panel stays in the page, hidden when it isn't open, so what's in it
  (a half-filled form, a scroll position) is still there when you come back.
*/

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { mount } from "../../core/mount.js";
import { rovingIndex } from "../../core/roving.js";
import { segmentedControl } from "../../engines/segmented-control.js";
import "./tabs.css";

export interface TabsItem {
  value: string;
  label: ReactNode;
  content: ReactNode;
  disabled?: boolean;
}

export interface TabsProps {
  items: TabsItem[];
  /** Controlled value. Pair with onValueChange. */
  value?: string;
  /** The tab open at first when uncontrolled. Defaults to the first that's on. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  className?: string;
  style?: CSSProperties;
  /** Names the tab list. */
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

const PREFIX = "gk-tabs";

export function Tabs({ items, value, defaultValue, onValueChange, className = "", style, ...aria }: TabsProps) {
  const [inner, setInner] = useState(() => defaultValue ?? items.find((t) => !t.disabled)?.value);
  const current = value ?? inner;
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof segmentedControl> | null>(null);

  useEffect(() => {
    const { api: engine, unmount } = mount(list.current!, segmentedControl, { variant: "underline", item: `.${PREFIX}-tab`, prefix: PREFIX });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, []);
  useEffect(() => { api.current?.update(); }, [current]);

  const off = items.map((t) => !!t.disabled);
  const open = (v: string) => {
    if (v === current) return;
    if (value === undefined) setInner(v);
    onValueChange?.(v);
  };
  const openAt = items.findIndex((t, i) => t.value === current && !off[i]);
  const tabStop = openAt >= 0 ? openAt : off.indexOf(false);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const from = items.findIndex((t) => t.value === current);
    const to = rovingIndex(from < 0 ? 0 : from, e.key, off, { rtl: getComputedStyle(e.currentTarget).direction === "rtl" });
    if (to < 0) return;
    e.preventDefault();
    open(items[to].value);
    list.current?.querySelectorAll<HTMLButtonElement>(`.${PREFIX}-tab`)[to]?.focus();
  };

  return (
    <div className={`${PREFIX} ${className}`.trim()} style={style}>
      <div ref={list} role="tablist" aria-orientation="horizontal" className={`${PREFIX}-list`} onKeyDown={onKeyDown} {...aria}>
        <svg className={`${PREFIX}-goo`} aria-hidden>
          <g>
            <line className={`${PREFIX}-neck`} />
            <rect className={`${PREFIX}-tail`} />
            <rect className={`${PREFIX}-indicator`} />
          </g>
        </svg>
        {items.map((t, i) => (
          <button key={t.value} type="button" role="tab" id={`${id}-tab-${i}`} aria-controls={`${id}-panel-${i}`}
            aria-selected={t.value === current} disabled={off[i]} tabIndex={i === tabStop ? 0 : -1}
            className={`${PREFIX}-tab`} onClick={() => open(t.value)}>
            {t.label}
          </button>
        ))}
      </div>
      {items.map((t, i) => (
        <div key={t.value} role="tabpanel" id={`${id}-panel-${i}`} aria-labelledby={`${id}-tab-${i}`}
          hidden={t.value !== current} tabIndex={0} className={`${PREFIX}-panel`}>
          {t.content}
        </div>
      ))}
    </div>
  );
}
