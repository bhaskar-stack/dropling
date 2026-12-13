"use client";

/*
  Checkbox List, the React shell. A column of real <button role="checkbox">
  options, each with a box, a label and an optional description, and an
  optional "select all" row on top that's ticked, clear or mixed. Under the
  boxes, the ink the engine draws (engines/checkbox-list.js): ticked
  neighbours are joined into one ribbon down the side. The ticks sit on top,
  out of the goo, so they stay crisp.
*/

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { mount } from "../../core/mount.js";
import { checkboxList } from "../../engines/checkbox-list.js";
import "./checkbox-list.css";

export interface CheckboxListOption {
  value: string;
  label: ReactNode;
  /** A quieter second line under the label. */
  description?: ReactNode;
  disabled?: boolean;
}

export interface CheckboxListProps {
  options: CheckboxListOption[];
  /** Controlled value: the ticked options. Pair with onValueChange. */
  value?: string[];
  /** Starting value when uncontrolled. */
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** A row on top that ticks or clears every option at once; true labels it "Select all". */
  selectAll?: boolean | ReactNode;
  /** Submits each ticked value under this name with a form. */
  name?: string;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
}

const PREFIX = "gk-checkbox-list";

const Tick = () => (
  <svg className={`${PREFIX}-mark`} viewBox="0 0 18 18" aria-hidden="true">
    <path d="M5 9.4l2.7 2.7L13 6.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Dash = () => (
  <svg className={`${PREFIX}-mark`} viewBox="0 0 18 18" aria-hidden="true">
    <path d="M5.5 9h7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export function CheckboxList({
  options, value, defaultValue = [], onValueChange, selectAll, name, disabled = false, className = "", style, ...aria
}: CheckboxListProps) {
  const [inner, setInner] = useState<string[]>(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? value : inner;
  const root = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof checkboxList> | null>(null);
  const id = useId();

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, checkboxList, { box: `.${PREFIX}-box`, prefix: PREFIX });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, []);
  const key = current.join("\u0000");
  useEffect(() => { api.current?.update(); }, [key, options.length, selectAll]);

  const off = options.map((o) => disabled || !!o.disabled);
  const set = (next: string[]) => {
    // keep the options' own order, whatever order they were ticked in
    const ordered = options.map((o) => o.value).filter((v) => next.includes(v));
    if (!controlled) setInner(ordered);
    onValueChange?.(ordered);
  };
  const toggle = (v: string) => set(current.includes(v) ? current.filter((x) => x !== v) : [...current, v]);

  /* select all: ticked when every option that can change is, mixed when some are; pressing it ticks the rest, or
     clears them once they're all ticked. Options that are off keep what they had. */
  const free = options.filter((_, i) => !off[i]).map((o) => o.value);
  const allOn = free.length > 0 && free.every((v) => current.includes(v));
  const someOn = options.some((o) => current.includes(o.value));
  const all = allOn ? true : someOn ? "mixed" : false;
  const toggleAll = () => set(allOn ? current.filter((v) => !free.includes(v)) : [...new Set([...current, ...free])]);

  // a checkbox takes Space; Enter belongs to the form
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => { if (e.key === "Enter") e.preventDefault(); };

  const row = (key: string, checked: boolean | "mixed", label: ReactNode, onClick: () => void, opts: { description?: ReactNode; off?: boolean; all?: boolean } = {}) => (
    <button key={key} type="button" role="checkbox" aria-checked={checked} disabled={opts.off}
      aria-labelledby={`${id}-${key}-label`} aria-describedby={opts.description != null ? `${id}-${key}-description` : undefined}
      aria-controls={opts.all ? `${id}-options` : undefined} data-all={opts.all ? "" : undefined}
      className={`${PREFIX}-item`} onClick={onClick} onKeyDown={onKeyDown}>
      <span className={`${PREFIX}-box`} aria-hidden="true">{checked === "mixed" ? <Dash /> : <Tick />}</span>
      <span className={`${PREFIX}-text`}>
        <span id={`${id}-${key}-label`} className={`${PREFIX}-label`}>{label}</span>
        {opts.description != null && <span id={`${id}-${key}-description`} className={`${PREFIX}-description`}>{opts.description}</span>}
      </span>
    </button>
  );

  return (
    <>
      <div ref={root} role="group" aria-disabled={disabled || undefined} data-disabled={disabled ? "" : undefined}
        className={`${PREFIX} ${className}`.trim()} style={style} {...aria}>
        <svg className={`${PREFIX}-goo`} aria-hidden="true"><g /></svg>
        {selectAll != null && selectAll !== false &&
          row("all", all, selectAll === true ? "Select all" : selectAll, toggleAll, { off: disabled || free.length === 0, all: true })}
        <div id={`${id}-options`} className={`${PREFIX}-options`} data-under-all={selectAll ? "" : undefined}>
          {options.map((o, i) => row(`o${i}`, current.includes(o.value), o.label, () => toggle(o.value), { description: o.description, off: off[i] }))}
        </div>
      </div>
      {name && current.map((v) => <input key={v} type="hidden" name={name} value={v} />)}
    </>
  );
}
