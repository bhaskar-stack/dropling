"use client";

/*
  Mascot, the React shell. The server draws it as a flat still, already in its
  state (the ear out, the puddle, the bubble), so the first paint says what the
  agent is doing; the engine then brings it to life on a canvas over it
  (engines/mascot.js). Where there's no graphics card the still is what's
  shown, and it changes with the state. Later props flow into the engine
  instead of remounting it, so a new state grows out of the last.

  It's an image named by its name and state ("Assistant, thinking"). With
  announce, state changes are also read out through a polite live region,
  for when nothing else on the page says the agent is working.
*/

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { mount } from "../../core/mount.js";
import { gooMascot, MASCOT_WORDS, type MascotState, type Toward } from "../../engines/mascot.js";
import { STILLS } from "../../engines/mascot-still.js";
import "./mascot.css";

export type { MascotState };

export interface MascotProps {
  /** What the agent is doing. */
  state?: MascotState;
  /** How hard it's working, 0 to 1: its curl winds tighter and faster, and it breathes quicker. */
  intensity?: number;
  /** The voice, 0 to 1: drives its mouth when speaking and its ear when listening. Leave it out and it babbles on its own. */
  level?: number;
  /** Where the input is, so listening leans that way and grows its ear on that side. */
  toward?: Toward;
  /** Its build, a little wider, taller or wider-eyed: the same seed always gives the same Mascot. */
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
  /** Give it a voice: true, or how loud from 0 to 1. A poke pops, done is two hops and a cheer, an error sags. Nothing plays before the first click, tap or key on the page. */
  sound?: boolean | number;
  /** Which way it faces: ahead, to one side, or with its back to you, when it's busy with something else or shouldn't look. It twists round to get there, head first. */
  facing?: "front" | "left" | "right" | "away";
  className?: string;
  style?: CSSProperties;
}


/* made before the browser paints, so one taking another character's place never shows its still first */
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function Mascot({
  state = "idle", intensity = 0.5, level, toward = "down", seed = "mascot", size = 96,
  name = "Assistant", labels, announce = false, colors = false, watch = true, sound = false, facing = "front", className = "", style,
}: MascotProps) {
  const word = labels?.[state] ?? MASCOT_WORDS[state];

  // the engine is made once, from the first props; later ones flow in through its api
  const [first] = useState(() => ({ seed, state, intensity, level: level ?? null, toward, watch, facing, sound }));
  const root = useRef<HTMLSpanElement>(null);
  const api = useRef<ReturnType<typeof gooMascot> | null>(null);
  useBeforePaint(() => {
    const { api: m, unmount } = mount(root.current!, gooMascot, first);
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
  useEffect(() => { api.current?.setSound(sound); }, [sound]);

  /* the live region says only changes, never the first state */
  const [said, setSaid] = useState("");
  const firstWord = useRef(word);
  useEffect(() => {
    if (!announce || word === firstWord.current) return;
    firstWord.current = "";
    setSaid(`${name}, ${word}`);
  }, [announce, name, word]);

  const [body, shade, face] = STILLS[state];
  return (
    <>
      <span ref={root} role="img" aria-label={`${name}, ${word}`} data-state={state} data-colors={colors ? "" : undefined}
        className={`dl-mascot ${className}`.trim()}
        style={{
          width: size, height: size,
          ...(typeof colors === "object" ? Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--dl-mascot-${k}`, v])) : {}),
          ...style,
        } as CSSProperties}>
        <svg viewBox="0 0 140 140" aria-hidden="true" focusable="false" data-flip={state === "listening" && toward === "left" ? "" : undefined}>
          <path className="dl-mascot-body" d={body} />
          <path className="dl-mascot-shade" d={shade} />
          {facing !== "away" && <path className="dl-mascot-face" d={face} />}
        </svg>
        <canvas aria-hidden="true" />
      </span>
      {announce && <span className="dl-mascot-sr" role="status">{said}</span>}
    </>
  );
}
