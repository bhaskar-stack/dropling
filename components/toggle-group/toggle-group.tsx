"use client";

/*
  Toggle Group, the React shell. A row of real toggle buttons (aria-pressed)
  in a group; any number can be on. The ink is Checkbox List's engine run
  along the row (engines/checkbox-list.js): each pressed button is a pill of
  ink, and a band as tall as the buttons swells between two pressed
  neighbours, so a run of them reads as one: Monday to Wednesday as one band.
  Press one in the middle and the band pinches in two.

  The row (or column, with orientation="vertical") is one Tab stop; the
  arrows move between the buttons, and Space or Enter presses the one you're on.
*/

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { mount } from "../../core/mount.js";
import { checkboxList } from "../../engines/checkbox-list.js";
import { rovingIndex } from "../../core/roving.js";
import "./toggle-group.css";

export interface ToggleItem {
  value: string;
  /** What's on the button: a short word, a letter, an icon. */
  label: ReactNode;
  /** Read out instead of the label: needed when the label is a letter or an icon. */
  ariaLabel?: string;
  disabled?: boolean;
}

export interface ToggleGroupProps {
  items: ToggleItem[];
  /** Controlled: the values that are on. Pair it with onValueChange. */
  value?: string[];
  /** Starting values when uncontrolled. */
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  disabled?: boolean;
  /** A row (the default) or a column; the arrows follow. */
  orientation?: "horizontal" | "vertical";
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

const PREFIX = "gk-toggle-group";

export function ToggleGroup({ items, value, defaultValue = [], onValueChange, disabled = false, orientation = "horizontal", className = "", style, ...aria }: ToggleGroupProps) {
  const [inner, setInner] = useState(defaultValue);
  const on = value ?? inner;
  const [focus, setFocus] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const api = useRef<ReturnType<typeof checkboxList> | null>(null);

  useEffect(() => {
    // the band is as thick as the buttons (tall in a row, wide in a column), so pressed neighbours fuse into one piece
    const b = buttons.current[0];
    const band = (orientation === "vertical" ? b?.offsetWidth : b?.offsetHeight) ?? 36;
    const { api: engine, unmount } = mount(root.current!, checkboxList, { box: `.${PREFIX}-item`, item: `.${PREFIX}-item`, prefix: PREFIX, band, state: "aria-pressed" });
    api.current = engine;
    return () => { unmount(); api.current = null; };
    // the orientation is fixed for the life of the group
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useLayoutEffect(() => { api.current?.update(); }, [on]);

  const toggle = (v: string) => {
    const next = on.includes(v) ? on.filter((x) => x !== v) : items.filter((it) => it.value === v || on.includes(it.value)).map((it) => it.value);
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  };
  const off = items.map((it) => disabled || !!it.disabled);
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const to = rovingIndex(buttons.current.indexOf(e.currentTarget), e.key, off, { orientation });
    if (to < 0) return;
    e.preventDefault();
    setFocus(to);
    buttons.current[to]?.focus();
  };

  return (
    <div ref={root} role="group" className={`${PREFIX} ${className}`.trim()} style={style}
      aria-disabled={disabled || undefined} data-orientation={orientation} data-disabled={disabled ? "" : undefined} {...aria}>
      <svg className={`${PREFIX}-goo`} aria-hidden="true"><g /></svg>
      {items.map((it, i) => (
        <button key={it.value} ref={(el) => { buttons.current[i] = el; }} type="button" className={`${PREFIX}-item`}
          aria-pressed={on.includes(it.value)} aria-label={it.ariaLabel} disabled={off[i]}
          tabIndex={i === (off[focus] ? off.findIndex((d) => !d) : focus) ? 0 : -1}
          onFocus={() => setFocus(i)} onClick={() => toggle(it.value)} onKeyDown={onKeyDown}>
          {it.label}
        </button>
      ))}
    </div>
  );
}
