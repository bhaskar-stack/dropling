"use client";

/*
  Goo Slider, the React shell. It renders every part on the server (the track
  filled to the value, the ruler, a plain dot where the thumb is) so the first
  paint is already right, then hands the motion to the engine, which adopts
  those parts. Props, ARIA and the label's content stay with React; springs,
  the goo and the pointer stay with the engine.
*/

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { mount } from "../../core/mount.js";
import { gooSlider } from "../../engines/goo-slider.js";
import "./goo-slider.css";

export type GooSliderMark = { value: number; label?: ReactNode; major?: boolean };

export interface GooSliderProps {
  /** Controlled value. Pair with onValueChange. */
  value?: number;
  /** Starting value when uncontrolled. Defaults to min. */
  defaultValue?: number;
  min?: number;
  max?: number;
  /** Values snap to this; arrows move by it, Page Up/Down by ten of it. */
  step?: number;
  /** Every time the stepped value changes, while dragging or by key. */
  onValueChange?: (value: number) => void;
  /** When a value is let go, or set by a key. */
  onValueCommit?: (value: number) => void;
  /** What the bubble shows. Defaults to the number. */
  formatValue?: (value: number) => ReactNode;
  /** The spoken value, when the number alone isn't enough ("15%, $4.20"). */
  getAriaValueText?: (value: number) => string;
  /** Magnetic values: they pull the thumb onto them, with a squash as it lands. */
  stops?: number[];
  /** Ticks under the track, with optional labels. */
  marks?: GooSliderMark[];
  /** Values where the track breaks into chapters. */
  segments?: number[];
  /** On release the bubble pinches off and floats away instead of sinking back. */
  detach?: boolean;
  /** The detached bubble is gone: show the value arriving wherever it's used. */
  onDetach?: () => void;
  disabled?: boolean;
  /** Submits the value with a form. */
  name?: string;
  id?: string;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

type Api = ReturnType<typeof gooSlider>;

export function GooSlider({
  value, defaultValue, min = 0, max = 100, step = 1,
  onValueChange, onValueCommit, formatValue, getAriaValueText,
  stops, marks, segments, detach = false, onDetach,
  disabled = false, name, id, className, style, ...aria
}: GooSliderProps) {
  const root = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  const controlled = value !== undefined;
  const snap = (v: number) => Math.min(max, Math.max(min, Number((Math.round((v - min) / step) * step + min).toFixed(10))));
  const [own, setOwn] = useState(() => snap(defaultValue ?? min));
  const shown = controlled ? snap(value) : own;
  const [first] = useState(shown);                      // what the server drew; the engine moves things after that

  /* the latest callbacks, read by the engine without remounting it */
  const latest = useRef({ onValueChange, onValueCommit, onDetach, getAriaValueText, snap, controlled });
  useLayoutEffect(() => { latest.current = { onValueChange, onValueCommit, onDetach, getAriaValueText, snap, controlled }; });
  const reported = useRef(shown);

  const shape = JSON.stringify([min, max, step, stops, segments, marks?.map((m) => [m.value, !!m.major]), detach]);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const near = (held: boolean) => (held ? 0.9 : 0.5) * step;
    const { api: slider, unmount } = mount(el, gooSlider, {
      min, max, step, value: reported.current, detach, stops, segments, bubbleH: 26,
      disabled,
      // stops pull the thumb onto them as it passes; elsewhere it glides while held and settles on a step when let go
      pull: (v: number, held: boolean) => stops?.find((s) => Math.abs(v - s) <= near(held)) ?? (held ? v : latest.current.snap(v)),
      keyStep: (v: number, d: number) => latest.current.snap(v) + d * step,
      ariaValue: (v: number) => latest.current.snap(v),
      text: (v: number) => latest.current.getAriaValueText?.(latest.current.snap(v)) ?? String(latest.current.snap(v)),
      onInput: (v: number) => {
        const s = latest.current.snap(v);
        if (s === reported.current) return;
        reported.current = s;
        if (!latest.current.controlled) setOwn(s);
        latest.current.onValueChange?.(s);
      },
      onCommit: (v: number) => latest.current.onValueCommit?.(latest.current.snap(v)),
      onDetach: () => latest.current.onDetach?.(),
    });
    api.current = slider;
    return () => { unmount(); api.current = null; };
    // the engine is rebuilt only when the slider's shape changes; values and callbacks flow in through refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shape]);

  /* a controlled value set from outside: move there, unless the user is mid-drag */
  useEffect(() => {
    const slider = api.current;
    if (!controlled || !slider || slider.pressed || snap(slider.value) === shown) return;
    reported.current = shown;
    slider.sync(shown);
  });
  useEffect(() => { api.current?.setDisabled(disabled); }, [disabled]);
  /* the label's text changed: ease the bubble to its new width */
  useLayoutEffect(() => { api.current?.refit(); }, [shown]);

  const frac = (v: number) => (v - min) / (max - min);
  const bounds = [min, ...(segments ?? []), max];
  return (
    <div
      ref={root}
      id={id}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={first}
      aria-valuetext={getAriaValueText?.(first)}
      aria-disabled={disabled || undefined}
      data-disabled={disabled ? "" : undefined}
      className={["gk-goo-slider", className].filter(Boolean).join(" ")}
      style={style}
      {...aria}
    >
      <svg className="gk-goo-slider-goo" aria-hidden="true">
        <g>
          <line className="gk-goo-slider-neck" />
          <rect className="gk-goo-slider-bubble" />
          <circle className="gk-goo-slider-thumb" r={8} />
        </g>
      </svg>
      <span className="gk-goo-slider-thumb-static" style={{ "--p": frac(first) } as CSSProperties} aria-hidden="true" />
      <div className="gk-goo-slider-track">
        {bounds.slice(1).map((b, i) => (
          <span key={i} className="gk-goo-slider-segment"
            style={{ "--len": b - bounds[i], "--f": Math.max(0, Math.min(1, (first - bounds[i]) / (b - bounds[i]))) } as CSSProperties}>
            <i />
          </span>
        ))}
      </div>
      <div className="gk-goo-slider-label" aria-hidden="true">{formatValue ? formatValue(shown) : shown}</div>
      <div className="gk-goo-slider-ruler" aria-hidden="true">
        {marks?.map((m) => (
          <span key={m.value} className="gk-goo-slider-tick" data-v={m.value}
            data-major={m.major ? "" : undefined} data-on={m.value <= first ? "" : undefined}
            style={{ left: `${(frac(m.value) * 100).toFixed(3)}%` }}>
            {m.label != null && <b>{m.label}</b>}
          </span>
        ))}
      </div>
      {name && <input type="hidden" name={name} value={shown} />}
    </div>
  );
}
