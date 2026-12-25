"use client";

/*
  Colour Swatches, the React shell. A row of colours to pick one from, built
  as a radio group: one Tab stop, the arrows move and pick as they go, and
  each swatch is a <button role="radio"> named by its colour. The tile
  behind the picked swatch is the Segmented Control's: it travels to the new
  pick, stretches, leaves a share behind that pinches off and lands with a
  squash (engines/segmented-control.js). Give it a
  target (pourInto) and each pick pours out of its swatch into the target,
  which floods with the new colour from where it lands; give it several and
  the pour splits, a branch to each. The pour and the
  flood are the engine's (engines/colour-swatches.js); the target paints the
  flood with the CSS variables the engine sets on it.
*/

import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type RefObject } from "react";
import { mount } from "../../core/mount.js";
import { rovingIndex } from "../../core/roving.js";
import { colourSwatches } from "../../engines/colour-swatches.js";
import { segmentedControl } from "../../engines/segmented-control.js";
import "./colour-swatches.css";

export interface ColourSwatch {
  value: string;
  /** The colour's name: what's read out, and the tooltip. */
  label: string;
  /** Any CSS colour. */
  color: string;
  disabled?: boolean;
}

export type PourInto = RefObject<HTMLElement | null> | (() => Iterable<HTMLElement>);

export interface ColourSwatchesProps {
  options: ColourSwatch[];
  /** Controlled value; null for no pick yet. Pair with onValueChange. */
  value?: string | null;
  /** Starting value when uncontrolled. */
  defaultValue?: string;
  onValueChange?: (value: string, swatch: ColourSwatch) => void;
  /** What each pick pours into: a ref, or a function that returns every element the colour is on, and the pour splits to reach
      them all. Each is given the CSS variables to paint the flood with. */
  pourInto?: PourInto;
  /** Where the pour lands, as fractions of the target's width and height. */
  pourAt?: [number, number];
  /** 28px swatches (the default), or 20px for tight rows. */
  size?: "md" | "sm";
  /** Submits the value with a form. */
  name?: string;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

const PREFIX = "dl-colour-swatches";

/** the elements to pour into, as they are now */
function targetsOf(into?: PourInto) {
  if (!into) return [];
  if (typeof into === "function") return [...into()];
  return into.current ? [into.current] : [];
}

export function ColourSwatches({
  options, value, defaultValue, onValueChange, pourInto, pourAt = [0.5, 0.5], size = "md", name, disabled = false,
  className = "", style, ...aria
}: ColourSwatchesProps) {
  const [inner, setInner] = useState(defaultValue ?? null);
  const controlled = value !== undefined;
  const current = controlled ? value : inner;
  const root = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof colourSwatches> | null>(null);
  const tile = useRef<ReturnType<typeof segmentedControl> | null>(null);
  const wearing = useRef(new WeakMap<HTMLElement, string>());   // the colour each target has, or has on its way

  useLayoutEffect(() => {
    const { api: engine, unmount } = mount(root.current!, colourSwatches, { prefix: PREFIX });
    const pill = mount(root.current!, segmentedControl, { variant: "pill", item: `.${PREFIX}-swatch`, prefix: PREFIX });
    api.current = engine;
    tile.current = pill.api;
    return () => { unmount(); pill.unmount(); api.current = null; tile.current = null; };
  }, []);
  useLayoutEffect(() => { tile.current?.update(); }, [current]);
  /* a target that isn't wearing the picked colour, and has no pour bringing it, takes it straight away: the first value, one
     set from outside, or something new to colour. Looked at after every render, since what there is to colour can change on any */
  const colour = options.find((o) => o.value === current)?.color;
  useLayoutEffect(() => {
    if (!colour) return;
    for (const target of targetsOf(pourInto)) {
      if (wearing.current.get(target) === colour) continue;
      wearing.current.set(target, colour);
      api.current?.fill(target, colour);
    }
  });

  const off = options.map((o) => disabled || !!o.disabled);
  const swatches = () => [...(root.current?.querySelectorAll<HTMLButtonElement>(`.${PREFIX}-swatch`) ?? [])];
  const choose = (i: number) => {
    const o = options[i];
    if (o.value === current) return;
    const targets = targetsOf(pourInto);
    const from = swatches()[i]?.querySelector<HTMLElement>(`.${PREFIX}-colour`);
    if (targets.length && from) {
      targets.forEach((t) => wearing.current.set(t, o.color));
      api.current?.pour(from, targets, o.color, pourAt);
    }
    if (!controlled) setInner(o.value);
    onValueChange?.(o.value, o);
  };
  const chosenAt = options.findIndex((o, i) => o.value === current && !off[i]);
  const tabStop = chosenAt >= 0 ? chosenAt : off.indexOf(false);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const from = options.findIndex((o) => o.value === current);
    const to = rovingIndex(from < 0 ? tabStop : from, e.key, off, { orientation: "both", rtl: getComputedStyle(e.currentTarget).direction === "rtl" });
    if (to < 0) return;
    e.preventDefault();
    choose(to);
    swatches()[to]?.focus();
  };

  return (
    <>
      <div ref={root} role="radiogroup" aria-disabled={disabled || undefined} data-size={size} data-disabled={disabled ? "" : undefined}
        className={`${PREFIX} ${className}`.trim()} style={style} onKeyDown={onKeyDown} {...aria}>
        {/* under the swatches: the tile that travels to the pick */}
        <svg className={`${PREFIX}-goo`} aria-hidden="true">
          <g>
            <line className={`${PREFIX}-neck`} />
            <rect className={`${PREFIX}-tail`} />
            <rect className={`${PREFIX}-indicator`} />
          </g>
        </svg>
        {options.map((o, i) => (
          <button key={o.value} type="button" role="radio" aria-checked={o.value === current} aria-label={o.label} title={o.label}
            disabled={off[i]} tabIndex={i === tabStop ? 0 : -1} className={`${PREFIX}-swatch`} onClick={() => choose(i)}>
            <span className={`${PREFIX}-colour`} style={{ backgroundColor: o.color }} />
          </button>
        ))}
      </div>
      {name && <input type="hidden" name={name} value={current ?? ""} />}
    </>
  );
}
