"use client";

/*
  Blob, the React shell. The server draws the seed's Blob flat, so the first
  paint is the right Blob; the engine then brings it to life on a canvas over
  that (engines/blob.js). Where there's no graphics card the flat one is what's
  shown. A new seed grows into the next Blob rather than swapping it.

  It's an image when it has a label (an avatar: "Ada's avatar"), and
  decoration otherwise, hidden from screen readers.
*/

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { mount } from "../../core/mount.js";
import { gooBlob, blobKin, blobStill, type BlobShape } from "../../engines/blob.js";
import "./blob.css";

export type { BlobShape };

export interface BlobProps {
  /** Who it is: the same seed always gives the same Blob. A name, an id, a number. */
  seed: string | number;
  /** The shape to be, instead of the one its seed gives it. */
  shape?: BlobShape;
  /** Width and height in px. 24–40 for avatars, 96 and up for empty states. */
  size?: number;
  /** Follow the pointer with its eyes, then its body, and fidget when left alone. Turn it off for long lists. */
  watch?: boolean;
  /** Give it a voice: true, or how loud from 0 to 1. A poke pops, in a note of its own from its seed and size. Nothing plays before the first click, tap or key on the page. */
  sound?: boolean | number;
  /** Which way it faces: ahead, to one side, or with its back to you, for someone away or busy. It twists round to get there. */
  facing?: "front" | "left" | "right" | "away";
  /** Names it as an image ("Ada's avatar"). Without one it's decorative and hidden from screen readers. */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/* made before the browser paints, so one taking another character's place never shows its still first */
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function Blob({ seed, shape, size = 48, watch = true, sound = false, facing = "front", label, className = "", style }: BlobProps) {
  const made = useMemo(() => blobKin(seed, shape), [seed, shape]);
  const still = useMemo(() => blobStill(made, facing), [made, facing]);
  const clip = `${useId().replace(/:/g, "")}-body`;
  // the engine is made once, from the first seed; later seeds arrive through setSeed
  const [first] = useState(() => ({ seed, shape, watch, facing, sound }));
  const root = useRef<HTMLSpanElement>(null);
  const api = useRef<ReturnType<typeof gooBlob> | null>(null);

  useBeforePaint(() => {
    const { api: blob, unmount } = mount(root.current!, gooBlob, first);
    api.current = blob;
    return () => { unmount(); api.current = null; };
  }, [first]);
  const was = useRef({ seed, shape });
  useEffect(() => {
    if (was.current.seed === seed && was.current.shape === shape) return;
    was.current = { seed, shape };
    api.current?.setSeed(seed, shape);
  }, [seed, shape]);
  useEffect(() => { api.current?.setWatch(watch); }, [watch]);
  useEffect(() => { api.current?.setFacing(facing); }, [facing]);
  useEffect(() => { api.current?.setSound(sound); }, [sound]);

  const drawn = (
    <>
      <path d={still.body} />
      <path d={still.stalk} />
      {still.drops.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} />)}
    </>
  );
  return (
    <span ref={root} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}
      className={`dl-blob ${className}`.trim()}
      style={{ width: size, height: size, "--dl-blob-shade": `${made.shade}%`, ...style } as CSSProperties}>
      <svg viewBox="0 0 140 140" aria-hidden="true" focusable="false">
        {/* in shade, then the same shape again a little up and to the left, in the light */}
        <clipPath id={clip}>{drawn}</clipPath>
        <g className="dl-blob-shaded">{drawn}</g>
        <g clipPath={`url(#${clip})`}><g className="dl-blob-body" transform="translate(-3 -5)">{drawn}</g></g>
        {still.eyes.map((e, i) => <ellipse key={i} className="dl-blob-eyes" cx={e.x} cy={e.y} rx={e.rx} ry={e.ry} />)}
      </svg>
      <canvas aria-hidden="true" />
    </span>
  );
}
