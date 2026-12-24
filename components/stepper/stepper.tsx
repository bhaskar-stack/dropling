"use client";

/*
  Stepper, the React shell. A pill with minus, the number and plus, and beside
  it a strip of units, one per count, that the engine grows and melts
  (engines/stepper.js). The number is a spin button: it holds focus and takes
  the keys. The buttons are for the pointer, and repeat while held.
*/

import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { mount } from "../../core/mount.js";
import { stepper, UNITS } from "../../engines/stepper.js";
import "./stepper.css";

export interface StepperProps {
  /** Controlled value. Pair with onValueChange. */
  value?: number;
  /** Starting value when uncontrolled. Defaults to min. */
  defaultValue?: number;
  min?: number;
  max?: number;
  /** How much one press changes the value. */
  step?: number;
  onValueChange?: (value: number) => void;
  /** What the pill shows. Defaults to the number. */
  formatValue?: (value: number) => ReactNode;
  /** The spoken value, when the number alone isn't enough ("4 guests"). */
  getAriaValueText?: (value: number) => string;
  /** Show the strip of units. On by default when max is 12 or less. */
  units?: boolean;
  /** How the units sit: a row (default), in twos, or round a table, a seat each. */
  unitLayout?: "row" | "pairs" | "ring";
  /** A small picture on each unit, so it reads as what it counts (a person, a glass): SVG content in a 16 × 16 box.
      It fades in once the unit has budded into place, and stays out of the goo so it never melts. */
  unitIcon?: ReactNode;
  /** Show every place up to max, faintly, so the count reads against what it could be ("2 at a table for 8"). */
  showSlots?: boolean;
  disabled?: boolean;
  /** Submits the value with a form. */
  name?: string;
  id?: string;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

const PREFIX = "dl-stepper";

/* where each unit sits, and how big: a row of small squares by default; with a picture on them they're bigger, in twos
   there's a gap after each pair, and round a table they're round seats evenly spaced from the top */
function geometry(layout: "row" | "pairs" | "ring", slots: number, icon: boolean) {
  const size = layout === "ring" || icon ? 20 : UNITS.SIZE_PX;
  const radius = layout === "ring" ? size / 2 : icon ? 6 : UNITS.RADIUS_PX;
  if (layout === "ring") {
    const table = Math.max(16, slots * 3.2), ring = table + size / 2 + 5, half = ring + size / 2 + 5;
    const at = (i: number) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / slots;
      return { x: half + ring * Math.cos(a), y: half + ring * Math.sin(a) };
    };
    return { size, radius, w: half * 2, h: half * 2, table, at };
  }
  const split = layout === "pairs" ? 8 : 0, h = size + 10;
  const x = (i: number) => size / 2 + i * (size + UNITS.GAP_PX) + Math.floor(i / 2) * split;
  return { size, radius, w: x(slots - 1) + size / 2, h, table: 0, at: (i: number) => ({ x: x(i), y: h / 2 }) };
}
const REPEAT_AFTER_MS = 420;   // hold a button this long and it starts repeating…
const REPEAT_EVERY_MS = 110;   // …at this pace

const Minus = () => <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 7h8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>;
const Plus = () => <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 7h8M7 3v8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>;

export function Stepper({
  value, defaultValue, min = 0, max = 10, step = 1, onValueChange, formatValue, getAriaValueText,
  units = max <= 12, unitLayout = "row", unitIcon, showSlots = false, disabled = false, name, id, className = "", style, ...aria
}: StepperProps) {
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  const [inner, setInner] = useState(() => clamp(defaultValue ?? min));
  const current = clamp(value ?? inner);
  const strip = useRef<SVGSVGElement>(null);
  const api = useRef<ReturnType<typeof stepper> | null>(null);
  const latest = useRef(current);
  latest.current = current;
  const [first] = useState(current);   // what the server drew; the engine moves things after that
  const hasIcon = unitIcon !== undefined;
  const geo = useMemo(() => geometry(unitLayout, max, hasIcon), [unitLayout, max, hasIcon]);

  useEffect(() => {
    if (!units || !strip.current) return;
    const { api: engine, unmount } = mount(strip.current, stepper,
      { slots: max, value: latest.current, prefix: PREFIX, size: geo.size, radius: geo.radius, at: geo.at });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, [units, max, geo]);
  useEffect(() => { api.current?.set(current); }, [current]);

  /** Move by d steps, or bump the strip if it's already at that end. */
  const by = (d: number) => {
    if (disabled) return;
    const next = clamp(Number((latest.current + d * step).toFixed(10)));
    if (next === latest.current) { api.current?.bump(Math.sign(d)); return; }
    latest.current = next;
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  };
  /** Go straight to an end; already there, it bumps. */
  const to = (end: number, dir: number) => by(latest.current === end ? dir : (end - latest.current) / step);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, () => void> = {
      ArrowUp: () => by(1), ArrowRight: () => by(1), ArrowDown: () => by(-1), ArrowLeft: () => by(-1),
      PageUp: () => by(Math.max(1, Math.round((max - min) / step / 10))), PageDown: () => by(-Math.max(1, Math.round((max - min) / step / 10))),
      Home: () => to(min, -1), End: () => to(max, 1),
    };
    const run = keys[e.key];
    if (!run) return;
    e.preventDefault();
    run();
  };

  /* hold to repeat: a press steps once, then keeps stepping until it's let go */
  const hold = useRef<{ timer: number; fromPointer: boolean }>({ timer: 0, fromPointer: false });
  const release = () => { clearTimeout(hold.current.timer); clearInterval(hold.current.timer); };
  useEffect(() => release, []);
  const press = (d: number) => (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button) return;
    e.preventDefault();                // keep focus where it is
    hold.current.fromPointer = true;
    by(d);
    release();
    hold.current.timer = window.setTimeout(() => { hold.current.timer = window.setInterval(() => by(d), REPEAT_EVERY_MS); }, REPEAT_AFTER_MS);
  };
  // a click that didn't come from a press (assistive tech activating the button) steps once
  const click = (d: number) => () => { if (hold.current.fromPointer) hold.current.fromPointer = false; else by(d); };
  const button = (d: number, label: string, icon: ReactNode, atEnd: boolean) => (
    <button type="button" tabIndex={-1} aria-label={label} aria-disabled={atEnd || disabled || undefined} disabled={disabled}
      data-at-end={atEnd ? "" : undefined} className={`${PREFIX}-button`}
      onPointerDown={press(d)} onPointerUp={release} onPointerLeave={release} onPointerCancel={release} onClick={click(d)}>
      {icon}
    </button>
  );

  return (
    <div className={`${PREFIX} ${className}`.trim()} style={style} data-disabled={disabled ? "" : undefined}>
      <div className={`${PREFIX}-control`}>
        {button(-1, "Decrease", <Minus />, current <= min)}
        <div id={id} role="spinbutton" tabIndex={disabled ? -1 : 0} aria-valuenow={current} aria-valuemin={min} aria-valuemax={max}
          aria-valuetext={getAriaValueText?.(current)} aria-disabled={disabled || undefined} className={`${PREFIX}-value`}
          onKeyDown={onKeyDown} {...aria}>
          {formatValue ? formatValue(current) : current}
        </div>
        {button(1, "Increase", <Plus />, current >= max)}
      </div>
      {units && (
        <svg ref={strip} className={`${PREFIX}-units`} width={geo.w} height={geo.h} aria-hidden="true" data-layout={unitLayout}>
          {geo.table > 0 && <circle className={`${PREFIX}-table`} cx={geo.w / 2} cy={geo.h / 2} r={geo.table} />}
          {showSlots && Array.from({ length: max }, (_, i) => {
            const p = geo.at(i);
            return <rect key={i} className={`${PREFIX}-slot`} x={p.x - geo.size / 2} y={p.y - geo.size / 2} width={geo.size} height={geo.size} rx={geo.radius} />;
          })}
          <g className={`${PREFIX}-goo`}>
            {Array.from({ length: max }, (_, i) => {
              const w = i < first ? geo.size : 0, p = geo.at(i);
              return <rect key={i} className={`${PREFIX}-unit`} x={p.x - w / 2} y={p.y - w / 2} width={w} height={w} rx={i < first ? geo.radius : 0} />;
            })}
          </g>
          {hasIcon && Array.from({ length: max }, (_, i) => {
            const p = geo.at(i), s = Math.round(geo.size * 0.7);
            return <svg key={i} className={`${PREFIX}-icon`} x={p.x - s / 2} y={p.y - s / 2} width={s} height={s} viewBox="0 0 16 16"
              fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" data-on={i < current ? "" : undefined}>{unitIcon}</svg>;
          })}
        </svg>
      )}
      {name && <input type="hidden" name={name} value={current} />}
    </div>
  );
}
