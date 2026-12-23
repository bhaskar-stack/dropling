"use client";

/*
  Mascot, the React shell. The server draws the Mascot already in its state
  (the arm out, the drop above its head, the tick, the red drop, the bubble,
  and the face for it), so the first paint says what the agent is doing; the
  engine then takes over and brings it to life (engines/mascot.js). Later
  props flow into the engine instead of remounting it, so a new state grows
  out of the last.

  It's an image named by its name and state ("Assistant, thinking"). With
  announce, state changes are also read out through a polite live region,
  for when nothing else on the page says the agent is working.
*/

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { mount } from "../../core/mount.js";
import { blobShape, blobCircles, blobSheen, blobGlow, eyeShape, eyePoints, BLOB } from "../../engines/character.js";
import { turnShape, narrow, GONE } from "../../engines/turn.js";
import { gooMascot, mascotStill, mouthShape, mouthPath, MASCOT_WORDS, type MascotState, type Toward } from "../../engines/mascot.js";
import "./mascot.css";

export type { MascotState };

export interface MascotProps {
  /** What the agent is doing. */
  state?: MascotState;
  /** How hard it's working, 0 to 1: more drops, faster, and quicker breathing. */
  intensity?: number;
  /** The voice, 0 to 1: drives the mouth when speaking and the reach when listening. Leave it out and it babbles on its own. */
  level?: number;
  /** Where the input is, so listening leans and reaches that way. */
  toward?: Toward;
  /** Its body: the same seed always gives the same Mascot. */
  seed?: string | number;
  /** Width and height in px. */
  size?: number;
  /** Who it is, for its label: "Assistant, thinking". */
  name?: string;
  /** The words for each state in its label and announcements. */
  labels?: Partial<Record<MascotState, string>>;
  /** Read state changes aloud. For when nothing else on the page says what the agent is doing. */
  announce?: boolean;
  /**
   * Give each state a colour of its own instead of the accent: true for the
   * kit's (blue idle, teal listening, purple thinking, amber speaking, green
   * done, red error, slate asleep), or your own for any of them.
   */
  colors?: boolean | Partial<Record<MascotState, string>>;
  /** Follow the pointer when idle, and fidget when left alone. */
  watch?: boolean;
  /** Which way it faces: ahead, to one side, or with its back to you, when it's busy with something else or shouldn't look. It twists round to get there. */
  facing?: "front" | "left" | "right" | "away";
  className?: string;
  style?: CSSProperties;
}


/* two decimals: the server's and the browser's trigonometry can differ in the last digit, which would break hydration */
const f = (n: number) => n.toFixed(2);

export function Mascot({
  state = "idle", intensity = 0.5, level, toward = "down", seed = "mascot", size = 96,
  name = "Assistant", labels, announce = false, colors = false, watch = true, facing = "front", className = "", style,
}: MascotProps) {
  const shape = useMemo(() => blobShape(seed), [seed]);
  const turned = useMemo(() => turnShape(shape, facing), [shape, facing]);
  const still = useMemo(() => mascotStill(turned, state, toward), [turned, state, toward]);
  const glow = blobGlow(shape);
  const glowId = `${useId().replace(/:/g, "")}-glow`;
  const word = labels?.[state] ?? MASCOT_WORDS[state];

  // the engine is made once, from the first props; later ones flow in through its api
  const [first] = useState(() => ({ seed, state, intensity, level: level ?? null, toward, watch, facing }));
  const svg = useRef<SVGSVGElement>(null);
  const api = useRef<ReturnType<typeof gooMascot> | null>(null);
  useEffect(() => {
    const { api: m, unmount } = mount(svg.current!, gooMascot, first);
    api.current = m;
    return () => { unmount(); api.current = null; };
  }, [first]);
  const was = useRef({ seed, state });
  useEffect(() => {
    if (was.current.seed !== seed) api.current?.setSeed(seed);
    if (was.current.state !== state) api.current?.setState(state);
    was.current = { seed, state };
  }, [seed, state]);
  useEffect(() => { api.current?.setIntensity(intensity); }, [intensity]);
  useEffect(() => { api.current?.setLevel(level ?? null); }, [level]);
  useEffect(() => { api.current?.setToward(toward); }, [toward]);
  useEffect(() => { api.current?.setWatch(watch); }, [watch]);
  useEffect(() => { api.current?.setFacing(facing); }, [facing]);

  /* the live region says only changes, never the first state */
  const [said, setSaid] = useState("");
  const firstWord = useRef(word);
  useEffect(() => {
    if (!announce || word === firstWord.current) return;
    firstWord.current = "";
    setSaid(`${name}, ${word}`);
  }, [announce, name, word]);

  const mouth = mouthShape(state, shape.eyes[0].r, 0.5);
  const face = { ...turned.mouth, y: (shape.eyes[0].y + shape.eyes[1].y) / 2 };

  return (
    <>
      <span role="img" aria-label={`${name}, ${word}`} data-state={state} data-colors={colors ? "" : undefined}
        className={`gk-mascot ${className}`.trim()}
        style={{
          width: size, height: size, "--gk-mascot-shade": `${shape.shade}%`,
          ...(typeof colors === "object" ? Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--gk-mascot-${k}`, v])) : {}),
          ...style,
        } as CSSProperties}>
        <svg ref={svg} viewBox={`0 0 ${BLOB.VIEW} ${BLOB.VIEW}`} aria-hidden="true" focusable="false">
          {/* the floor glow's soft edge; the engine's glow uses it too */}
          <defs><filter id={glowId} x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="3.4" /></filter></defs>
          <g className="gk-mascot-still">
            <ellipse className="gk-mascot-glow" filter={`url(#${glowId})`} cx={f(glow.cx)} cy={f(glow.cy)} rx={f(glow.rx)} ry={f(glow.ry)} opacity={0.55} />
            <g className="gk-mascot-body">
              {[...blobCircles(turned), ...still.body].map((c, i) => <circle key={i} cx={f(c.x)} cy={f(c.y)} r={f(c.r)} />)}
            </g>
            <g className="gk-mascot-sheen">
              {blobSheen(shape).map((c, i) => <circle key={i} cx={f(c.x)} cy={f(c.y)} r={f(c.r)} />)}
            </g>
            <g className="gk-mascot-tick">
              {still.tick.map((c, i) => <circle key={i} cx={f(c.x)} cy={f(c.y)} r={f(c.r)} />)}
            </g>
            <g className="gk-mascot-drip">
              {still.drip.map((c, i) => <circle key={i} cx={f(c.x)} cy={f(c.y)} r={f(c.r)} />)}
            </g>
            {turned.tail && <path className="gk-mascot-tail" d={turned.tail.d} strokeWidth={f(turned.tail.w)} />}
            <g className="gk-mascot-eyes">
              {turned.eyes.map((e, i) => {
                if (e.k < GONE) return null;
                const { pts, w } = eyeShape(still.mood, e.r, i ? 1 : -1);
                return <polyline key={i} transform={narrow(e.x, e.k)} points={eyePoints(e.x, e.y, pts)} strokeWidth={f(w)} />;
              })}
              {mouth.w > 0 && face.k >= GONE && <path transform={narrow(face.x, face.k)} d={mouthPath(face.x, face.y + shape.eyes[0].r * 2.3, mouth.pts)} strokeWidth={f(mouth.w)} />}
            </g>
          </g>
        </svg>
      </span>
      {announce && <span className="gk-mascot-sr" role="status">{said}</span>}
    </>
  );
}
