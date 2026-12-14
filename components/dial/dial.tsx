"use client";

/*
  Dial, the React shell. A knob with stops: a fan's speeds, an oven's modes,
  a timer's minutes. It's one slider (role="slider" on the face, one Tab stop,
  the arrows step through the stops); the labels round it are for pointers,
  and a press anywhere on the dial picks the nearest stop and turns it. The
  marker is the engine's (engines/dial.js): it clings to its stop as you turn,
  and lets go of it on a neck as it snaps to the next. Until the engine runs,
  the track draws the marker in place, so the first paint is already right.
*/

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { mount } from "../../core/mount.js";
import { dial, stopAngle, RING, DOT, FILL } from "../../engines/dial.js";
import "./dial.css";

export interface DialStop {
  value: string;
  /** What's read out, and shown round the dial unless there's an icon. */
  label: string;
  /** Shown round the dial in place of the label. */
  icon?: ReactNode;
}

export interface DialProps {
  /** The stops, in order round the dial. Two or more. */
  stops: DialStop[];
  /** Controlled stop (its value). Pair with onValueChange. */
  value?: string;
  /** Starting stop when uncontrolled. Defaults to the first. */
  defaultValue?: string;
  /** Every new stop, by turning, tapping or keys. */
  onValueChange?: (value: string, stop: DialStop) => void;
  /** Degrees the stops spread over, centred on the top. */
  sweep?: number;
  /** Fill the groove from the first stop up to the marker: for amounts (a timer, a speed), not modes. */
  fill?: boolean;
  /** The stop the fill starts from (its value): the first, unless the dial goes both ways from a middle. */
  fillFrom?: string;
  /** Show the stops' labels round the dial: all, none, or the ones this picks. */
  showLabels?: boolean | ((stop: DialStop, index: number) => boolean);
  /** What sits in the middle of the face: the current stop's label, unless you give something. */
  children?: ReactNode | ((stop: DialStop) => ReactNode);
  /** What's read out for a stop. Defaults to its label. */
  getValueText?: (stop: DialStop) => string;
  /** Submits the stop's value with a form. */
  name?: string;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

const PREFIX = "gk-dial";
/* the track is drawn in a 100-unit box, so it scales with the dial */
const R = RING * 100, DOT_U = DOT * 100;
const pt = (deg: number) => ({ x: 50 + R * Math.sin((deg * Math.PI) / 180), y: 50 - R * Math.cos((deg * Math.PI) / 180) });

export function Dial({
  stops, value, defaultValue, onValueChange, sweep = 270, fill = true, fillFrom, showLabels = true, children, getValueText = (s) => s.label,
  name, disabled = false, className = "", style, ...aria
}: DialProps) {
  const [inner, setInner] = useState(defaultValue ?? stops[0]?.value);
  const found = stops.findIndex((s) => s.value === (value ?? inner));
  const at = found < 0 ? 0 : found;
  const stop = stops[at];
  const n = stops.length;
  const from = Math.max(0, stops.findIndex((s) => s.value === fillFrom));

  const root = useRef<HTMLDivElement>(null);
  const face = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof dial> | null>(null);
  /* the engine reads these when it needs them, so it outlives every render */
  const live = useRef<{ at: number; disabled: boolean; choose: (i: number) => void }>({ at, disabled, choose: () => {} });
  const choose = (i: number) => {
    const next = stops[Math.max(0, Math.min(n - 1, i))];
    if (disabled || !next || next.value === stop.value) return;
    if (value === undefined) setInner(next.value);
    onValueChange?.(next.value, next);
  };
  useEffect(() => { live.current = { at, disabled, choose }; });

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, dial, {
      prefix: PREFIX, sweep, count: () => n, index: () => live.current.at, disabled: () => live.current.disabled,
      onPick: (i: number) => live.current.choose(i), focus: face.current, fill, fillFrom: from,
    });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, [n, sweep, fill, from]);
  useEffect(() => { api.current?.update(); }, [at]);

  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowRight: at + 1, ArrowUp: at + 1, ArrowLeft: at - 1, ArrowDown: at - 1, PageUp: at + 2, PageDown: at - 2, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    choose(to);
  };

  const ends = [pt(-sweep / 2), pt(sweep / 2)];
  const markerDeg = stopAngle(at, n, sweep), marker = pt(markerDeg);
  const fromDeg = stopAngle(from, n, sweep), start = pt(fromDeg);
  return (
    <>
      <div ref={root} className={`${PREFIX} ${className}`.trim()} data-disabled={disabled ? "" : undefined}
        style={{ "--gk-dial-at": `${markerDeg}deg`, ...style } as CSSProperties}>
        <svg className={`${PREFIX}-track`} viewBox="0 0 100 100" aria-hidden="true">
          <path className={`${PREFIX}-groove`} strokeWidth={DOT_U * 2 + 2.6}
            d={`M${ends[0].x} ${ends[0].y}A${R} ${R} 0 ${sweep > 180 ? 1 : 0} 1 ${ends[1].x} ${ends[1].y}`} />
          {stops.map((s, i) => { const p = pt(stopAngle(i, n, sweep)); return <circle key={s.value} className={`${PREFIX}-pip`} cx={p.x} cy={p.y} r={0.9} />; })}
          {fill && at !== from && <path className={`${PREFIX}-static-fill`} strokeWidth={2 * DOT_U * FILL}
            d={`M${start.x} ${start.y}A${R} ${R} 0 ${Math.abs(markerDeg - fromDeg) > 180 ? 1 : 0} ${markerDeg > fromDeg ? 1 : 0} ${marker.x} ${marker.y}`} />}
          <circle className={`${PREFIX}-static-marker`} cx={marker.x} cy={marker.y} r={DOT_U} />
        </svg>
        <div ref={face} className={`${PREFIX}-face`} role="slider" tabIndex={disabled ? -1 : 0}
          aria-valuemin={0} aria-valuemax={n - 1} aria-valuenow={at} aria-valuetext={getValueText(stop)}
          aria-orientation="horizontal" aria-disabled={disabled || undefined} onKeyDown={onKeyDown} {...aria}>
          <div className={`${PREFIX}-centre`}>{typeof children === "function" ? children(stop) : children ?? stop.label}</div>
        </div>
        {showLabels !== false && stops.map((s, i) => (showLabels === true || showLabels(s, i)) && (
          <span key={s.value} aria-hidden="true" className={`${PREFIX}-label`} data-active={i === at ? "" : undefined}
            style={{ "--gk-dial-angle": `${stopAngle(i, n, sweep)}deg` } as CSSProperties}>{s.icon ?? s.label}</span>
        ))}
      </div>
      {name && <input type="hidden" name={name} value={stop.value} />}
    </>
  );
}
