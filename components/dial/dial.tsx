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
  /** Holds on harder: you turn further before it lets go (every fifth minute, a mixer's 0). Its pip is bigger. */
  firm?: boolean;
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
  /** Where the first stop sits, in degrees clockwise from the top, if not centred: 0 with a sweep of 360 is a full ring from the top, which winds like a timer's knob. */
  start?: number;
  /** A turn ended: the pointer let go of the dial (a timer starts here). */
  onCommit?: (value: string) => void;
  /** A place between stops to show instead of the value (a timer running down: 12.5 is half way from 12 to 13). The marker glides there, and lands on the value with a bounce when this goes back to undefined. */
  position?: number;
  /** Where things are now, as a place between stops (a room's temperature): a faint second marker, with drops running from it into the marker while they're apart. */
  ghost?: number;
  /** A knob in the middle: a ridged edge and a pointer that turns with the marker. Turn it off to draw your own (give it the class gk-dial-knob). */
  cap?: boolean;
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
/* the ticks stand just outside the groove, a firm stop's longer; a faint ring round it all */
const TICK_IN = R + DOT_U + 2.6, TICK = 2.4, TICK_FIRM = 4, HALO = 49.5;
/* the server and the browser can differ in a trig result's last digits, and the drawn SVG has to match exactly to
   hydrate: every point is kept to a thousandth of a unit, far finer than a pixel */
const snap = (n: number) => Math.round(n * 1000) / 1000;
const pt = (deg: number, r = R) => ({ x: snap(50 + r * Math.sin((deg * Math.PI) / 180)), y: snap(50 - r * Math.cos((deg * Math.PI) / 180)) });

export function Dial({
  stops, value, defaultValue, onValueChange, sweep = 270, start = -sweep / 2, onCommit, position, ghost, cap = true, fill = true, fillFrom, showLabels = true,
  children, getValueText = (s) => s.label, name, disabled = false, className = "", style, ...aria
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
  const live = useRef<{ at: number; disabled: boolean; choose: (i: number) => void; commit: () => void; position?: number; ghost?: number; firm: boolean[] }>({ at, disabled, choose: () => {}, commit: () => {}, firm: [] });
  const choose = (i: number) => {
    const next = stops[Math.max(0, Math.min(n - 1, i))];
    if (disabled || !next || next.value === stop.value) return;
    if (value === undefined) setInner(next.value);
    onValueChange?.(next.value, next);
  };
  useEffect(() => { live.current = { at, disabled, choose, commit: () => onCommit?.(stop.value), position, ghost, firm: stops.map((s) => !!s.firm) }; });

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, dial, {
      prefix: PREFIX, sweep, start, count: () => n, index: () => live.current.at, disabled: () => live.current.disabled,
      onPick: (i: number) => live.current.choose(i), onCommit: () => live.current.commit(), focus: face.current, fill, fillFrom: from,
      firm: (i: number) => !!live.current.firm[i], position: () => live.current.position ?? null, ghost: () => live.current.ghost ?? null,
    });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, [n, sweep, start, fill, from]);
  useEffect(() => { api.current?.update(); }, [at, position, ghost]);

  const onKeyDown = (e: KeyboardEvent) => {
    const to = { ArrowRight: at + 1, ArrowUp: at + 1, ArrowLeft: at - 1, ArrowDown: at - 1, PageUp: at + 2, PageDown: at - 2, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    choose(to);
  };

  const ring = sweep >= 360;
  const ends = [pt(start), pt(start + sweep)];
  const markerDeg = stopAngle(position ?? at, n, sweep, start), marker = pt(markerDeg);
  const fromDeg = stopAngle(from, n, sweep, start), first = pt(fromDeg), mid = pt((fromDeg + markerDeg) / 2);
  const cw = markerDeg > fromDeg ? 1 : 0;
  /* a tick is inked while the fill covers its stop */
  const lo = Math.min(from, position ?? at), hi = Math.max(from, position ?? at);
  return (
    <>
      <div ref={root} className={`${PREFIX} ${className}`.trim()} data-disabled={disabled ? "" : undefined}
        style={{ "--gk-dial-at": `${markerDeg}deg`, ...style } as CSSProperties}>
        <svg className={`${PREFIX}-track`} viewBox="0 0 100 100" aria-hidden="true">
          {ring
            ? <circle className={`${PREFIX}-groove`} strokeWidth={DOT_U * 2 + 2.6} cx="50" cy="50" r={R} />
            : <path className={`${PREFIX}-groove`} strokeWidth={DOT_U * 2 + 2.6}
              d={`M${ends[0].x} ${ends[0].y}A${R} ${R} 0 ${sweep > 180 ? 1 : 0} 1 ${ends[1].x} ${ends[1].y}`} />}
          <circle className={`${PREFIX}-halo`} cx="50" cy="50" r={HALO} />
          {stops.map((s, i) => {
            // a full ring's last stop sits on its first: one tick there
            if (ring && i === n - 1) return null;
            const a = stopAngle(i, n, sweep, start), p = pt(a, TICK_IN), q = pt(a, TICK_IN + (s.firm ? TICK_FIRM : TICK));
            return <line key={s.value} className={`${PREFIX}-tick`} data-firm={s.firm ? "" : undefined}
              data-on={fill && i >= lo - 1e-6 && i <= hi + 1e-6 && lo !== hi ? "" : undefined}
              x1={p.x} y1={p.y} x2={q.x} y2={q.y} />;
          })}
          {/* in two halves, so more than half the ring still draws */}
          {fill && Math.abs(markerDeg - fromDeg) > 0.5 && <path className={`${PREFIX}-static-fill`} strokeWidth={2 * DOT_U * FILL}
            d={`M${first.x} ${first.y}A${R} ${R} 0 0 ${cw} ${mid.x} ${mid.y}A${R} ${R} 0 0 ${cw} ${marker.x} ${marker.y}`} />}
          <circle className={`${PREFIX}-static-marker`} cx={marker.x} cy={marker.y} r={DOT_U} />
        </svg>
        <div ref={face} className={`${PREFIX}-face`} role="slider" tabIndex={disabled ? -1 : 0}
          aria-valuemin={0} aria-valuemax={n - 1} aria-valuenow={at} aria-valuetext={getValueText(stop)}
          aria-orientation="horizontal" aria-disabled={disabled || undefined} onKeyDown={onKeyDown} {...aria}>
          {cap && <span className={`${PREFIX}-cap`} aria-hidden="true"><span className={`${PREFIX}-pointer gk-dial-knob`} /></span>}
          {/* with the knob in the middle, nothing sits on it unless you give it something */}
          {(children !== undefined || !cap) && <div className={`${PREFIX}-centre`}>{typeof children === "function" ? children(stop) : children ?? stop.label}</div>}
        </div>
        {showLabels !== false && stops.map((s, i) => (showLabels === true || showLabels(s, i)) && (
          <span key={s.value} aria-hidden="true" className={`${PREFIX}-label`} data-active={i === at ? "" : undefined}
            style={{ "--gk-dial-angle": `${stopAngle(i, n, sweep, start)}deg` } as CSSProperties}>{s.icon ?? s.label}</span>
        ))}
      </div>
      {name && <input type="hidden" name={name} value={stop.value} />}
    </>
  );
}
