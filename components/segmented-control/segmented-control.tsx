"use client";

/*
  Segmented Control, the React shell. A radio group: one Tab stop, arrows move
  between the options and choose as they go, and each option is a real
  <button role="radio">. The capsule behind the chosen one is a goo layer the
  engine draws and moves (engines/segmented-control.js); until it starts, CSS
  paints the chosen option itself, so the first paint is already right.
*/

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { mount } from "../../core/mount.js";
import { rovingIndex } from "../../core/roving.js";
import { segmentedControl } from "../../engines/segmented-control.js";
import "./segmented-control.css";

export interface SegmentedControlOption {
  value: string;
  label: ReactNode;
  disabled?: boolean;
  /** Needed when the label isn't text, like an icon. */
  "aria-label"?: string;
}

export interface SegmentedControlProps {
  options: SegmentedControlOption[];
  /** Controlled value. Pair with onValueChange. */
  value?: string;
  /** Starting value when uncontrolled. Defaults to the first option that's on. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Submits the value with a form. */
  name?: string;
  disabled?: boolean;
  /** Lay the options out in a row, or stacked in a column. The arrow keys work either way. */
  orientation?: "horizontal" | "vertical";
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
}

const PREFIX = "dl-segmented-control";

export function SegmentedControl({
  options, value, defaultValue, onValueChange, name, disabled = false, orientation = "horizontal", className = "", style, ...aria
}: SegmentedControlProps) {
  const [inner, setInner] = useState(() => defaultValue ?? options.find((o) => !o.disabled)?.value);
  const current = value ?? inner;
  const root = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof segmentedControl> | null>(null);

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, segmentedControl, { variant: "pill", item: `.${PREFIX}-item`, prefix: PREFIX });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, []);
  useEffect(() => { api.current?.update(); }, [current]);

  const off = options.map((o) => disabled || !!o.disabled);
  const choose = (v: string) => {
    if (v === current) return;
    if (value === undefined) setInner(v);
    onValueChange?.(v);
  };
  // one Tab stop: the chosen option, or the first that's on
  const chosenAt = options.findIndex((o, i) => o.value === current && !off[i]);
  const tabStop = chosenAt >= 0 ? chosenAt : off.indexOf(false);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const from = options.findIndex((o) => o.value === current);
    const to = rovingIndex(from < 0 ? 0 : from, e.key, off, { orientation: "both", rtl: getComputedStyle(e.currentTarget).direction === "rtl" });
    if (to < 0) return;
    e.preventDefault();
    choose(options[to].value);
    root.current?.querySelectorAll<HTMLButtonElement>(`.${PREFIX}-item`)[to]?.focus();
  };

  return (
    <>
      <div ref={root} role="radiogroup" aria-disabled={disabled || undefined} data-disabled={disabled ? "" : undefined}
        data-orientation={orientation === "vertical" ? "vertical" : undefined}
        className={`${PREFIX} ${className}`.trim()} style={style} onKeyDown={onKeyDown} {...aria}>
        <svg className={`${PREFIX}-goo`} aria-hidden>
          <g>
            <line className={`${PREFIX}-neck`} />
            <rect className={`${PREFIX}-tail`} />
            <rect className={`${PREFIX}-indicator`} />
          </g>
        </svg>
        {options.map((o, i) => (
          <button key={o.value} type="button" role="radio" aria-checked={o.value === current} aria-label={o["aria-label"]}
            disabled={off[i]} tabIndex={i === tabStop ? 0 : -1} className={`${PREFIX}-item`} onClick={() => choose(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
      {name && current !== undefined && <input type="hidden" name={name} value={current} />}
    </>
  );
}
