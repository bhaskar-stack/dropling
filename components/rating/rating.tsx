"use client";

/*
  Rating, the React shell. A radio group of stars: one Tab stop, the arrows
  choose as they move, and each star is a real <button role="radio"> with an
  outline. The fill is a layer the engine draws, one star travelling from star to star
  (engines/rating.js); until it starts, CSS fills the chosen outlines, so the
  first paint is already right. Hovering a star tints the outlines up to it,
  as a preview; only a press changes the score.
*/

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { mount } from "../../core/mount.js";
import { rovingIndex } from "../../core/roving.js";
import { rating, STAR_PATH } from "../../engines/rating.js";
import "./rating.css";

export interface RatingProps {
  /** Controlled score, 0 for none. Pair with onValueChange. */
  value?: number;
  /** Starting score when uncontrolled. */
  defaultValue?: number;
  /** How many stars. */
  max?: number;
  onValueChange?: (value: number) => void;
  /** Pressing the chosen star again clears the score. */
  clearable?: boolean;
  /** Each star's name. Defaults to "3 stars". */
  getLabel?: (value: number, max: number) => string;
  /** Submits the score with a form. */
  name?: string;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

const PREFIX = "gk-rating";

export function Rating({
  value, defaultValue = 0, max = 5, onValueChange, clearable = false,
  getLabel = (v) => `${v} ${v === 1 ? "star" : "stars"}`, name, disabled = false, className = "", style, ...aria
}: RatingProps) {
  const [inner, setInner] = useState(defaultValue);
  const score = Math.max(0, Math.min(max, Math.round(value ?? inner)));
  const [hover, setHover] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof rating> | null>(null);

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, rating, { outline: `.${PREFIX}-outline`, prefix: PREFIX });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, [max]);
  useEffect(() => { api.current?.update(); }, [score]);

  const choose = (v: number) => {
    if (disabled || v === score) return;
    if (value === undefined) setInner(v);
    onValueChange?.(v);
  };
  const press = (v: number) => choose(clearable && v === score ? 0 : v);
  const off = Array(max).fill(disabled);
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const to = rovingIndex(Math.max(0, score - 1), e.key, off, { orientation: "both", rtl: getComputedStyle(e.currentTarget).direction === "rtl" });
    if (to < 0) return;
    e.preventDefault();
    // with nothing chosen yet, the first arrow picks the first star
    choose(score === 0 && e.key !== "End" ? 1 : to + 1);
    root.current?.querySelectorAll<HTMLButtonElement>(`.${PREFIX}-star-button`)[score === 0 && e.key !== "End" ? 0 : to]?.focus();
  };

  return (
    <>
      <div ref={root} role="radiogroup" aria-disabled={disabled || undefined} data-disabled={disabled ? "" : undefined}
        className={`${PREFIX} ${className}`.trim()} style={style} onKeyDown={onKeyDown} onPointerLeave={() => setHover(0)} {...aria}>
        {Array.from({ length: max }, (_, i) => (
          <button key={i} type="button" role="radio" aria-checked={i + 1 === score} aria-label={getLabel(i + 1, max)}
            disabled={disabled} tabIndex={i === Math.max(0, score - 1) ? 0 : -1}
            data-filled={i < score ? "" : undefined} data-preview={i < hover ? "" : undefined}
            className={`${PREFIX}-star-button`} onClick={() => press(i + 1)} onPointerEnter={(e) => e.pointerType === "mouse" && setHover(i + 1)}>
            <svg className={`${PREFIX}-outline`} viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d={STAR_PATH} /></svg>
          </button>
        ))}
      </div>
      {name && <input type="hidden" name={name} value={score} />}
    </>
  );
}
