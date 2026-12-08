"use client";

/*
  Stepper, the React shell. A pill with minus, the number and plus, and beside
  it a strip of units, one per count, that the engine grows and melts
  (engines/stepper.js). The number is a spin button: it holds focus and takes
  the keys. The buttons are for the pointer, and repeat while held.
*/

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { mount } from "../../core/mount.js";
import { stepper, slotX, stripWidth, UNITS } from "../../engines/stepper.js";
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
  disabled?: boolean;
  /** Submits the value with a form. */
  name?: string;
  id?: string;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

const PREFIX = "gk-stepper";
const REPEAT_AFTER_MS = 420;   // hold a button this long and it starts repeating…
const REPEAT_EVERY_MS = 110;   // …at this pace

const Minus = () => <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 7h8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>;
const Plus = () => <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 7h8M7 3v8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>;

export function Stepper({
  value, defaultValue, min = 0, max = 10, step = 1, onValueChange, formatValue, getAriaValueText,
  units = max <= 12, disabled = false, name, id, className = "", style, ...aria
}: StepperProps) {
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  const [inner, setInner] = useState(() => clamp(defaultValue ?? min));
  const current = clamp(value ?? inner);
  const strip = useRef<SVGSVGElement>(null);
  const api = useRef<ReturnType<typeof stepper> | null>(null);
  const latest = useRef(current);
  latest.current = current;
  const [first] = useState(current);   // what the server drew; the engine moves things after that

  useEffect(() => {
    if (!units || !strip.current) return;
    const { api: engine, unmount } = mount(strip.current, stepper, { slots: max, value: latest.current, prefix: PREFIX });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, [units, max]);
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
        <svg ref={strip} className={`${PREFIX}-units`} width={stripWidth(max)} height={UNITS.HEIGHT_PX} aria-hidden="true">
          <g>
            {Array.from({ length: max }, (_, i) => {
              const w = i < first ? UNITS.SIZE_PX : 0;
              return <rect key={i} className={`${PREFIX}-unit`} x={slotX(i) - w / 2} y={(UNITS.HEIGHT_PX - w) / 2} width={w} height={w} rx={i < first ? UNITS.RADIUS_PX : 0} />;
            })}
          </g>
        </svg>
      )}
      {name && <input type="hidden" name={name} value={current} />}
    </div>
  );
}
