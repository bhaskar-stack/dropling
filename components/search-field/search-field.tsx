"use client";

/*
  Search Field, the React shell. A real <input type="search"> (so its role is
  searchbox), with a clear button that comes out of the field once there's
  text, and Escape to clear it from the keyboard. The field's surface and the
  button's are drawn by the engine (engines/search-field.js), which also
  carries cleared text into the button; until it starts, CSS paints the
  field, so the first paint is right.
*/

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { mount } from "../../core/mount.js";
import { searchField } from "../../engines/search-field.js";
import "./search-field.css";

export interface SearchFieldProps {
  /** Controlled value. Pair it with onValueChange. */
  value?: string;
  /** Starting value when uncontrolled. */
  defaultValue?: string;
  /** Every change: each keystroke, and "" when it's cleared. */
  onValueChange?: (value: string) => void;
  /** Enter pressed, with the current text. */
  onSubmit?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Submits the text with a form. */
  name?: string;
  id?: string;
  /** The clear button's accessible name. */
  clearLabel?: string;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-controls"?: string;
}

const PREFIX = "gk-search-field";

const Magnifier = () => (
  <svg className={`${PREFIX}-icon`} width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
    <circle cx="8" cy="8" r="5.25" fill="none" stroke="currentColor" strokeWidth="1.7" />
    <path d="M12 12l3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);
const Cross = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
    <path d="M3.5 3.5l7 7M10.5 3.5l-7 7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export function SearchField({
  value, defaultValue = "", onValueChange, onSubmit, placeholder = "Search", disabled = false, name, id,
  clearLabel = "Clear search", className = "", style, ...aria
}: SearchFieldProps) {
  const [inner, setInner] = useState(defaultValue);
  const text = value === undefined ? inner : value;
  const filled = text.length > 0;
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const api = useRef<ReturnType<typeof searchField> | null>(null);
  const filledNow = useRef(filled);
  useLayoutEffect(() => { filledNow.current = filled; });

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, searchField, { prefix: PREFIX });
    api.current = engine;
    engine.fill(filledNow.current, { now: true });
    return () => { unmount(); api.current = null; };
  }, []);
  useEffect(() => { api.current?.fill(filled); }, [filled]);

  const change = (next: string) => {
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  };
  /* the text goes into the button, and focus stays in the field */
  const clear = () => {
    if (!text) return;
    api.current?.swallow(text);
    change("");
    input.current?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape" && text) { e.preventDefault(); clear(); }   // instead of the browser's own clear, so it's swallowed too
    else if (e.key === "Enter") onSubmit?.(text);
  };

  return (
    <div ref={root} className={`${PREFIX} ${className}`.trim()} style={style}
      data-filled={filled ? "" : undefined} data-disabled={disabled ? "" : undefined}>
      <Magnifier />
      <input ref={input} type="search" id={id} name={name} className={`${PREFIX}-input`} value={text} placeholder={placeholder}
        disabled={disabled} autoComplete="off" spellCheck={false} enterKeyHint="search"
        onChange={(e) => change(e.target.value)} onKeyDown={onKeyDown} {...aria} />
      {/* out of the tab order: Escape clears from the keyboard, and it's still a button for everyone else */}
      <button type="button" className={`${PREFIX}-clear`} aria-label={clearLabel} tabIndex={-1} disabled={disabled || !filled}
        onPointerDown={(e) => e.preventDefault()} onClick={clear}>
        <Cross />
      </button>
    </div>
  );
}
