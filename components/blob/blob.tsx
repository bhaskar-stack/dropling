"use client";

/*
  Blob, the React shell. The server draws the seed's Blob at rest as plain
  circles (overlapping, so it already reads as one body), so the first paint is
  the right Blob; the engine then takes over with the goo, the breathing, the
  blinks and the watching (engines/blob.js). A new seed morphs the Blob into
  the next one rather than swapping it.

  It's an image when it has a label (an avatar: "Ada's avatar"), and
  decoration otherwise, hidden from screen readers.
*/

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { mount } from "../../core/mount.js";
import { gooBlob, turnShape, narrow, GONE, blobShape, blobCircles, blobSheen, blobGlow, eyeShape, eyePoints, BLOB } from "../../engines/blob.js";
import "./blob.css";

export interface BlobProps {
  /** Who it is: the same seed always gives the same Blob. A name, an id, a number. */
  seed: string | number;
  /** Width and height in px. 24–40 for avatars, 96 and up for empty states. */
  size?: number;
  /** Follow the pointer with its eyes, then its body, and fidget when left alone. Turn it off for long lists. */
  watch?: boolean;
  /** Which way it faces: ahead, to one side, or with its back to you, for someone away or busy. It twists round to get there. */
  facing?: "front" | "left" | "right" | "away";
  /** Names it as an image ("Ada's avatar"). Without one it's decorative and hidden from screen readers. */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/* two decimals: the server's and the browser's trigonometry can differ in the last digit, which would break hydration */
const f = (n: number) => n.toFixed(2);

export function Blob({ seed, size = 48, watch = true, facing = "front", label, className = "", style }: BlobProps) {
  const shape = useMemo(() => blobShape(seed), [seed]);
  const turned = useMemo(() => turnShape(shape, facing), [shape, facing]);
  const glow = blobGlow(shape);
  const glowId = `${useId().replace(/:/g, "")}-glow`;
  // the engine is made once, from the first seed; later seeds arrive through setSeed
  const [first] = useState(() => ({ seed, watch, facing }));
  const svg = useRef<SVGSVGElement>(null);
  const api = useRef<ReturnType<typeof gooBlob> | null>(null);

  useEffect(() => {
    const { api: blob, unmount } = mount(svg.current!, gooBlob, first);
    api.current = blob;
    return () => { unmount(); api.current = null; };
  }, [first]);
  const was = useRef(seed);
  useEffect(() => {
    if (was.current === seed) return;
    was.current = seed;
    api.current?.setSeed(seed);
  }, [seed]);
  useEffect(() => { api.current?.setWatch(watch); }, [watch]);
  useEffect(() => { api.current?.setFacing(facing); }, [facing]);

  return (
    <span role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}
      className={`gk-blob ${className}`.trim()}
      style={{ width: size, height: size, "--gk-blob-shade": `${shape.shade}%`, ...style } as CSSProperties}>
      <svg ref={svg} viewBox={`0 0 ${BLOB.VIEW} ${BLOB.VIEW}`} aria-hidden="true" focusable="false">
        {/* the floor glow's soft edge; the engine's glow uses it too */}
        <defs><filter id={glowId} x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="3.4" /></filter></defs>
        <g className="gk-blob-still">
          <ellipse className="gk-blob-glow" filter={`url(#${glowId})`} cx={f(glow.cx)} cy={f(glow.cy)} rx={f(glow.rx)} ry={f(glow.ry)} opacity={0.55} />
          <g className="gk-blob-body">
            {blobCircles(turned).map((c, i) => <circle key={i} cx={f(c.x)} cy={f(c.y)} r={f(c.r)} />)}
          </g>
          <g className="gk-blob-sheen">
            {blobSheen(shape).map((c, i) => <circle key={i} cx={f(c.x)} cy={f(c.y)} r={f(c.r)} />)}
          </g>
          {turned.tail && <path className="gk-blob-tail" d={turned.tail.d} strokeWidth={f(turned.tail.w)} />}
          <g className="gk-blob-eyes">
            {turned.eyes.map((e, i) => {
              if (e.k < GONE) return null;
              const { pts, w } = eyeShape("open", e.r, i ? 1 : -1);
              return <polyline key={i} transform={narrow(e.x, e.k)} points={eyePoints(e.x, e.y, pts)} strokeWidth={f(w)} />;
            })}
          </g>
        </g>
      </svg>
    </span>
  );
}
