"use client";

/*
  Select, the React shell. A select-only combobox, the WAI-ARIA way: the
  trigger is a <button role="combobox"> that keeps focus while the list is
  open, and points at the option you're on with aria-activedescendant. The
  menu, the ink under the active option and the pick's trip back up are
  drawn by the engine (engines/select.js); until it starts, CSS paints the
  trigger, so the first paint is right.
*/

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { mount } from "../../core/mount.js";
import { select } from "../../engines/select.js";
import "./select.css";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  options: SelectOption[];
  /** Controlled value. Pair it with onValueChange. */
  value?: string | null;
  /** Starting value when uncontrolled. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Shown while nothing is chosen. */
  placeholder?: string;
  disabled?: boolean;
  /** Submits the value with a form. */
  name?: string;
  id?: string;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

const PREFIX = "gk-select";
const TYPEAHEAD_MS = 500;
const PAGE = 10;

const Chevron = () => (
  <svg className={`${PREFIX}-chevron`} width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Tick = () => (
  <svg className={`${PREFIX}-tick`} width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3.5 8.3l2.9 2.9 6-6.4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export function Select({
  options, value, defaultValue, onValueChange, placeholder = "Choose…", disabled = false, name, id,
  className = "", style, ...aria
}: SelectProps) {
  const [inner, setInner] = useState(defaultValue ?? null);
  const current = value === undefined ? inner : value;
  const chosen = options.findIndex((o) => o.value === current);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const root = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof select> | null>(null);
  const picked = useRef(false);             // the last close was a pick: the engine draws it up into the trigger
  const typed = useRef({ text: "", at: 0 });
  const fromKeys = useRef(false);           // the last move was a key: the list scrolls to follow it, never under the pointer
  const wasOpen = useRef(false);
  const listId = useId(), triggerId = useId();
  const optionId = (i: number) => `${listId}-${i}`;

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, select, { prefix: PREFIX });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, []);
  // the engine follows: open and close first, then the active option
  const activeNow = useRef(active);
  useLayoutEffect(() => { activeNow.current = active; });
  useEffect(() => {
    if (open) api.current?.open(activeNow.current);
    else { api.current?.close(picked.current); picked.current = false; }
  }, [open]);
  useEffect(() => {
    api.current?.highlight(active);
    const opening = open && !wasOpen.current;
    wasOpen.current = open;
    const row = open && active >= 0 && (opening || fromKeys.current) ? document.getElementById(optionId(active)) : null;
    // a long list opens with the choice in the middle, what's either side of it in view. Measured from the layout, as
    // the options are still sliding into place
    const list = row?.parentElement;
    if (opening && row && list) list.scrollTop = row.offsetTop - (list.clientHeight - row.offsetHeight) / 2;
    row?.scrollIntoView({ block: "nearest" });
    // optionId is derived from a stable id
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, open]);

  // a press anywhere else closes it
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const enabled = (i: number) => i >= 0 && i < options.length && !options[i].disabled;
  /** The next enabled option from i in direction d, or i itself if there's none. */
  const step = (i: number, d: number) => {
    for (let j = i + d; j >= 0 && j < options.length; j += d) if (enabled(j)) return j;
    return i;
  };
  const first = () => step(-1, 1), last = () => step(options.length, -1);

  const show = (i: number) => { if (disabled) return; setActive(enabled(i) ? i : first()); setOpen(true); };
  const pick = (i: number) => {
    if (!enabled(i)) return;
    picked.current = true;
    setActive(i);
    setOpen(false);
    if (options[i].value !== current) {
      if (value === undefined) setInner(options[i].value);
      onValueChange?.(options[i].value);
    }
  };

  /* type-ahead: letters typed close together find the next option that starts with them */
  const seek = (key: string) => {
    const now = Date.now(), t = typed.current;
    t.text = now - t.at < TYPEAHEAD_MS ? t.text + key.toLowerCase() : key.toLowerCase();
    t.at = now;
    const from = open ? active : chosen;
    const order = options.map((_, k) => (from + (t.text.length > 1 ? 0 : 1) + k + options.length) % options.length);
    return order.find((k) => enabled(k) && options[k].label.toLowerCase().startsWith(t.text)) ?? -1;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    fromKeys.current = true;
    const k = e.key;
    if (!open) {
      const keys: Record<string, () => void> = {
        ArrowDown: () => show(chosen >= 0 ? chosen : first()),
        ArrowUp: () => show(chosen >= 0 ? chosen : first()),
        Enter: () => show(chosen >= 0 ? chosen : first()),
        " ": () => show(chosen >= 0 ? chosen : first()),
        Home: () => show(first()),
        End: () => show(last()),
      };
      if (keys[k]) { e.preventDefault(); keys[k](); return; }
      if (k.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) { const i = seek(k); if (i >= 0) { e.preventDefault(); show(i); } }
      return;
    }
    if (k === "Tab") { if (active >= 0) pick(active); else setOpen(false); return; }   // picks and moves on, as the pattern asks
    const keys: Record<string, () => void> = {
      ArrowDown: () => (e.altKey ? null : setActive(step(active, 1))),
      ArrowUp: () => (e.altKey ? pick(active) : setActive(active < 0 ? last() : step(active, -1))),
      Home: () => setActive(first()),
      End: () => setActive(last()),
      PageDown: () => { let i = active; for (let n = 0; n < PAGE; n++) i = step(i, 1); setActive(i); },
      PageUp: () => { let i = active; for (let n = 0; n < PAGE; n++) i = step(i, -1); setActive(i); },
      Enter: () => (active >= 0 ? pick(active) : setOpen(false)),
      " ": () => (typed.current.text && Date.now() - typed.current.at < TYPEAHEAD_MS ? setActive(seek(" ")) : active >= 0 ? pick(active) : setOpen(false)),
      Escape: () => setOpen(false),
    };
    if (keys[k]) { e.preventDefault(); keys[k](); return; }
    if (k.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) { const i = seek(k); if (i >= 0) { e.preventDefault(); setActive(i); } }
  };

  return (
    <div ref={root} className={`${PREFIX} ${className}`.trim()} style={style} data-open={open ? "" : undefined} data-disabled={disabled ? "" : undefined}>
      <button type="button" id={id ?? triggerId} role="combobox" className={`${PREFIX}-trigger`} disabled={disabled}
        aria-haspopup="listbox" aria-expanded={open} aria-controls={listId}
        aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
        onClick={() => (open ? setOpen(false) : show(chosen >= 0 ? chosen : first()))} onKeyDown={onKeyDown} {...aria}>
        {/* the engine melts the old value into the new one in here */}
        <span className={`${PREFIX}-text`}>
          <span className={`${PREFIX}-value`} data-placeholder={chosen < 0 ? "" : undefined}>{chosen >= 0 ? options[chosen].label : placeholder}</span>
        </span>
        <Chevron />
      </button>
      {/* hidden until opened; the engine shows it and hides it again once the menu is back in the trigger */}
      <div id={listId} role="listbox" className={`${PREFIX}-list`} hidden tabIndex={-1}
        aria-labelledby={aria["aria-labelledby"]} aria-label={aria["aria-labelledby"] ? undefined : aria["aria-label"]}
        onPointerDown={(e) => e.preventDefault()}>
        {options.map((o, i) => (
          <div key={o.value} id={optionId(i)} role="option" aria-selected={i === chosen} aria-disabled={o.disabled || undefined}
            className={`${PREFIX}-option`} style={{ ["--i" as string]: i }}
            onPointerMove={() => { fromKeys.current = false; if (enabled(i) && i !== active) setActive(i); }}
            onClick={() => pick(i)}>
            <span className={`${PREFIX}-label`}>{o.label}</span>
            {i === chosen && <Tick />}
          </div>
        ))}
      </div>
      {name && <input type="hidden" name={name} value={current ?? ""} />}
    </div>
  );
}
