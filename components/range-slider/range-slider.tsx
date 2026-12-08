"use client";

/*
  Range Slider, the React shell. It renders every part on the server (the
  track filled between the two values, the ruler, a plain dot for each thumb)
  so the first paint is already right, then hands the motion to the engine,
  which adopts those parts. Props, ARIA and the label's content stay with
  React; springs, the goo and the pointer stay with the engine.
*/

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { mount } from "../../core/mount.js";
import { rangeSlider } from "../../engines/range-slider.js";
import "./range-slider.css";

export type RangeSliderValue = [number, number];
export type RangeSliderMark = { value: number; label?: ReactNode; major?: boolean };

export interface RangeSliderProps {
  /** Controlled values, low then high. Pair with onValueChange. */
  value?: RangeSliderValue;
  /** Starting values when uncontrolled. Defaults to [min, max]. */
  defaultValue?: RangeSliderValue;
  min?: number;
  max?: number;
  /** Values snap to this; arrows move a thumb by it, Page Up/Down by ten of it. */
  step?: number;
  /** The closest the two values may come. 0 lets them meet. */
  minGap?: number;
  /** Every time either value changes, while dragging or by key. */
  onValueChange?: (value: RangeSliderValue) => void;
  /** When a thumb is let go, or moved by a key. */
  onValueCommit?: (value: RangeSliderValue) => void;
  /** What the bubble shows for a thumb's value. Defaults to the number. */
  formatValue?: (value: number, thumb: 0 | 1) => ReactNode;
  /** The spoken value, when the number alone isn't enough ("$80"). */
  getAriaValueText?: (value: number, thumb: 0 | 1) => string;
  /** Names for the two thumbs. Defaults to "Minimum" and "Maximum". */
  thumbLabels?: [string, string];
  /** Ticks under the track, with optional labels. */
  marks?: RangeSliderMark[];
  disabled?: boolean;
  /** Submits both values with a form, as two fields of this name. */
  name?: string;
  id?: string;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

type Api = ReturnType<typeof rangeSlider>;

export function RangeSlider({
  value, defaultValue, min = 0, max = 100, step = 1, minGap = 0,
  onValueChange, onValueCommit, formatValue, getAriaValueText,
  thumbLabels = ["Minimum", "Maximum"], marks,
  disabled = false, name, id, className, style, ...aria
}: RangeSliderProps) {
  const root = useRef<HTMLDivElement>(null);
  const api = useRef<Api | null>(null);
  const controlled = value !== undefined;
  const snap = (v: number) => Math.min(max, Math.max(min, Number((Math.round((v - min) / step) * step + min).toFixed(10))));
  const order = (v: RangeSliderValue): RangeSliderValue => {
    const lo = snap(Math.min(v[0], v[1])), hi = snap(Math.max(v[0], v[1]));
    return [lo, Math.max(hi, Math.min(max, lo + minGap))];
  };
  const [own, setOwn] = useState(() => order(defaultValue ?? [min, max]));
  const shown = controlled ? order(value) : own;
  const [first] = useState(shown);                      // what the server drew; the engine moves things after that
  const [active, setActive] = useState<0 | 1>(0);       // whose value the bubble shows

  /* the latest callbacks, read by the engine without remounting it */
  const latest = useRef({ onValueChange, onValueCommit, snap, controlled });
  useLayoutEffect(() => { latest.current = { onValueChange, onValueCommit, snap, controlled }; });
  const reported = useRef(shown);

  const shape = JSON.stringify([min, max, step, minGap, marks?.map((m) => [m.value, !!m.major])]);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const { api: slider, unmount } = mount(el, rangeSlider, {
      min, max, step, minGap, values: reported.current, disabled,
      round: (v: number) => latest.current.snap(v),
      onInput: (v: RangeSliderValue) => {
        if (v[0] === reported.current[0] && v[1] === reported.current[1]) return;
        reported.current = v;
        if (!latest.current.controlled) setOwn(v);
        latest.current.onValueChange?.(v);
      },
      onCommit: (v: RangeSliderValue) => latest.current.onValueCommit?.(v),
      onActive: (i: 0 | 1) => setActive(i),
    });
    api.current = slider;
    return () => { unmount(); api.current = null; };
    // the engine is rebuilt only when the slider's shape changes; values and callbacks flow in through refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shape]);

  /* controlled values set from outside: move there, unless the user is mid-drag */
  useEffect(() => {
    const slider = api.current;
    if (!controlled || !slider || slider.pressed) return;
    const now = slider.values;
    if (now[0] === shown[0] && now[1] === shown[1]) return;
    reported.current = shown;
    slider.sync(shown);
  });
  useEffect(() => { api.current?.setDisabled(disabled); }, [disabled]);
  /* the label's text changed: ease the bubble to its new width */
  useLayoutEffect(() => { api.current?.refit(); }, [shown[active], active]);  // eslint-disable-line react-hooks/exhaustive-deps

  const frac = (v: number) => (v - min) / (max - min);
  const bounds: RangeSliderValue[] = [[min, shown[1] - minGap], [shown[0] + minGap, max]];
  return (
    <div
      ref={root}
      id={id}
      role="group"
      aria-disabled={disabled || undefined}
      data-disabled={disabled ? "" : undefined}
      className={["gk-range-slider", className].filter(Boolean).join(" ")}
      style={style}
      {...aria}
    >
      <svg className="gk-range-slider-goo" aria-hidden="true">
        <g>
          <line className="gk-range-slider-bond" />
          <line className="gk-range-slider-neck" />
          <rect className="gk-range-slider-bubble" />
          <circle className="gk-range-slider-dot" r={8} />
          <circle className="gk-range-slider-dot" r={8} />
        </g>
      </svg>
      <div className="gk-range-slider-track">
        <span className="gk-range-slider-fill" style={{ "--a": frac(first[0]), "--b": frac(first[1]) } as CSSProperties} />
      </div>
      {([0, 1] as const).map((i) => (
        <span
          key={i}
          className="gk-range-slider-thumb"
          data-thumb={i}
          role="slider"
          tabIndex={disabled ? -1 : 0}
          aria-label={thumbLabels[i]}
          aria-valuemin={bounds[i][0]}
          aria-valuemax={bounds[i][1]}
          aria-valuenow={shown[i]}
          aria-valuetext={getAriaValueText?.(shown[i], i)}
          aria-disabled={disabled || undefined}
          aria-orientation="horizontal"
          style={{ "--p": frac(first[i]) } as CSSProperties}
        />
      ))}
      <div className="gk-range-slider-label" aria-hidden="true">{formatValue ? formatValue(shown[active], active) : shown[active]}</div>
      <div className="gk-range-slider-ruler" aria-hidden="true">
        {marks?.map((m) => (
          <span key={m.value} className="gk-range-slider-tick" data-v={m.value}
            data-major={m.major ? "" : undefined} data-on={m.value >= first[0] && m.value <= first[1] ? "" : undefined}
            style={{ left: `${(frac(m.value) * 100).toFixed(3)}%` }}>
            {m.label != null && <b>{m.label}</b>}
          </span>
        ))}
      </div>
      {name && shown.map((v, i) => <input key={i} type="hidden" name={name} value={v} />)}
    </div>
  );
}
