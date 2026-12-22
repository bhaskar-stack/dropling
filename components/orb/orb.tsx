"use client";

/*
  Orb, the React shell. The server draws an empty ball the right size, and the
  goo comes up on it once the engine is here (engines/orb.js).

  It's an image named by its name and what it's doing ("Assistant, thinking"),
  and with announce it says each new state in a polite live region. Its props
  follow Mascot's, so the two can stand in for each other.

    <Orb material="taffy" state="listening" level={() => mic.level} toward="down" />
*/

import { useEffect, useRef, type CSSProperties } from "react";
import { mount } from "../../core/mount.js";
import { orb } from "../../engines/orb.js";
import "./orb.css";

export type OrbState = "thinking" | "searching" | "listening" | "speaking" | "done" | "error";

export type OrbMaterial = "swarm" | "taffy" | "spike" | "urchin" | "shell" | "bead" | "lava" | "huddle" | "glaze" | "knot";

export interface OrbProps {
  /** What it's made of: a flock of fine grains, pulled goo with fine pleats, a solid that grows points, a ball of fine grains that grows spines, a ball in pieces, a ball of threads strung with beads, globs of grains in a glass ball, fat segments of goo held shut round one middle, goo poured over a ball, or a rope of goo in a knot. */
  material?: OrbMaterial;
  /** What it's doing. */
  state?: OrbState;
  /** How loud the voice is, 0 to 1: a number, or a function read every frame (a mic's or a player's level). */
  level?: number | (() => number);
  /** Where the voice is: it turns that way while listening. */
  toward?: "down" | "up" | "left" | "right";
  /** Width and height in px. */
  size?: number;
  /** Who it is, for its label: "Assistant, thinking". */
  name?: string;
  /** The words for each state in its label and announcements, to change them or translate them. */
  labels?: Partial<Record<OrbState, string>>;
  /** Say each change of state in a polite live region. Only when nothing else on the page says it. */
  announce?: boolean;
  /** The goo answers a pointer passing over it. */
  touch?: boolean;
  className?: string;
  style?: CSSProperties;
}

const SAID: Record<OrbState, string> = {
  thinking: "thinking", searching: "searching", listening: "listening",
  speaking: "speaking", done: "done", error: "ran into a problem",
};
const DEGREES = { right: 0, down: 90, left: 180, up: 270 } as const;

export function Orb({
  material = "swarm", state = "listening", level = 0, toward = "down", size = 96, name = "Assistant", labels, announce = false, touch = true, className = "", style,
}: OrbProps) {
  const word = (s: OrbState) => labels?.[s] ?? SAID[s];
  const canvas = useRef<HTMLCanvasElement>(null);
  const api = useRef<ReturnType<typeof orb> | null>(null);
  const live = useRef({ state, level, toward, touch });
  useEffect(() => { live.current = { state, level, toward, touch }; });

  useEffect(() => {
    const { api: engine, unmount } = mount(canvas.current!, orb, {
      material,
      state: live.current.state,
      level: () => { const l = live.current.level; return typeof l === "function" ? l() : l; },
      toward: () => DEGREES[live.current.toward],
      touch: () => live.current.touch,
    });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, [material]);
  useEffect(() => { api.current?.setState(state); }, [state]);

  return (
    <span className={`gk-orb ${className}`.trim()} data-material={material} style={{ width: size, height: size, ...style }}>
      <canvas ref={canvas} role="img" aria-label={`${name}, ${word(state)}`} />
      {/* a live region says what changes in it, not what's there on the first paint */}
      {announce && <span className="gk-orb-said" role="status">{`${name}, ${word(state)}`}</span>}
    </span>
  );
}
