"use client";

/*
  Radio Group, the React shell. One Tab stop, arrows move between the options
  and choose as they go, and each option is a real <button role="radio"> with
  a ring, a label and an optional description. The dot is a goo layer the
  engine draws and moves (engines/radio-group.js); until it starts, CSS paints
  the dot in the chosen ring, so the first paint is already right.
*/

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { mount } from "../../core/mount.js";
import { rovingIndex } from "../../core/roving.js";
import { radioGroup } from "../../engines/radio-group.js";
import "./radio-group.css";

export interface RadioGroupOption {
  value: string;
  label: ReactNode;
  /** A quieter second line under the label. */
  description?: ReactNode;
  disabled?: boolean;
}

export interface RadioGroupProps {
  options: RadioGroupOption[];
  /** Controlled value; null for no choice yet. Pair with onValueChange. */
  value?: string | null;
  /** Starting value when uncontrolled. Leave it out to start with nothing chosen. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** A column (the default) or a row. */
  orientation?: "vertical" | "horizontal";
  /** Submits the value with a form. */
  name?: string;
  /** A choice is needed before the form can be sent. */
  required?: boolean;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
}

const PREFIX = "dl-radio-group";

export function RadioGroup({
  options, value, defaultValue, onValueChange, orientation = "vertical", name, required, disabled = false,
  className = "", style, ...aria
}: RadioGroupProps) {
  const [inner, setInner] = useState(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? value ?? undefined : inner;
  const root = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof radioGroup> | null>(null);
  const id = useId();

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, radioGroup, { ring: `.${PREFIX}-ring`, prefix: PREFIX });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, []);
  useEffect(() => { api.current?.update(); }, [current]);
  useEffect(() => { api.current?.place(); }, [orientation]);

  const off = options.map((o) => disabled || !!o.disabled);
  const choose = (v: string) => {
    if (v === current) return;
    if (!controlled) setInner(v);
    onValueChange?.(v);
  };
  // one Tab stop: the chosen option, or the first that's on
  const chosenAt = options.findIndex((o, i) => o.value === current && !off[i]);
  const tabStop = chosenAt >= 0 ? chosenAt : off.indexOf(false);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const from = options.findIndex((o) => o.value === current);
    const to = rovingIndex(from < 0 ? tabStop : from, e.key, off, { orientation: "both", rtl: getComputedStyle(e.currentTarget).direction === "rtl" });
    if (to < 0) return;
    e.preventDefault();
    choose(options[to].value);
    root.current?.querySelectorAll<HTMLButtonElement>(`.${PREFIX}-item`)[to]?.focus();
  };

  return (
    <>
      <div ref={root} role="radiogroup" aria-orientation={orientation} aria-required={required || undefined}
        aria-disabled={disabled || undefined} data-disabled={disabled ? "" : undefined} data-orientation={orientation}
        className={`${PREFIX} ${className}`.trim()} style={style} onKeyDown={onKeyDown} {...aria}>
        {options.map((o, i) => (
          <button key={o.value} type="button" role="radio" aria-checked={o.value === current} disabled={off[i]}
            aria-labelledby={`${id}-${i}-label`} aria-describedby={o.description != null ? `${id}-${i}-description` : undefined}
            tabIndex={i === tabStop ? 0 : -1} className={`${PREFIX}-item`} onClick={() => choose(o.value)}>
            <span className={`${PREFIX}-ring`} aria-hidden="true" />
            <span className={`${PREFIX}-text`}>
              <span id={`${id}-${i}-label`} className={`${PREFIX}-label`}>{o.label}</span>
              {o.description != null && <span id={`${id}-${i}-description`} className={`${PREFIX}-description`}>{o.description}</span>}
            </span>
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
      {name && <input type="hidden" name={name} value={current ?? ""} />}
    </>
  );
}
