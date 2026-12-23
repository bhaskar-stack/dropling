"use client";

/*
  Persona, the React shell. The server draws it as a flat still, already in its
  state (the hand at its ear, the puddle), so the first paint says what the
  agent is doing; the engine then brings it to life on a canvas over it
  (engines/persona.js). Where there's no graphics card the still is what's
  shown, and it changes with the state. Later props flow into the engine
  instead of remounting it, so a new state, or a whole new figure, grows out of
  the last.

  It's an image named by its name and state ("Assistant, thinking"). With
  announce, state changes are also read out through a polite live region,
  for when nothing else on the page says the agent is working.
*/

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { mount } from "../../core/mount.js";
import { gooPersona, type Figure, type PersonaState } from "../../engines/persona.js";
import { MASCOT_WORDS } from "../../engines/mascot.js";
import { STILLS } from "../../engines/persona-still.js";
import "./persona.css";

export type { PersonaState, Figure as PersonaFigure };

export interface PersonaProps {
  /**
   * Who it is: a goo person with hair, the Mascot grown up, or a portrait,
   * close up in a frame. Change it and one grows into the next.
   */
  figure?: Figure;
  /** What the agent is doing. */
  state?: PersonaState;
  /** How hard it's working, 0 to 1: it fidgets quicker as it thinks, and breathes faster. */
  intensity?: number;
  /** The voice, 0 to 1: opens its mouth and lifts its hands when speaking. Leave it out and it babbles on its own. */
  level?: number;
  /** Let the body pour out of the head whenever it's at work (any state but idle; idle is a lone head). false keeps just the head. */
  body?: boolean;
  /** Width and height in px. */
  size?: number;
  /** Who it is, for its label: "Assistant, thinking". */
  name?: string;
  /** The words for each state in its label and announcements. */
  labels?: Partial<Record<PersonaState, string>>;
  /** Read state changes aloud. For when nothing else on the page says what the agent is doing. */
  announce?: boolean;
  /**
   * Give each state a colour of its own instead of the accent: true for the
   * kit's (blue idle, teal listening, purple thinking, amber speaking, green
   * done, red error, slate asleep), or your own for any of them.
   */
  colors?: boolean | Partial<Record<PersonaState, string>>;
  /** Turn toward the pointer when idle, and look about when left alone. */
  watch?: boolean;
  className?: string;
  style?: CSSProperties;
}

/* made before the browser paints, so one taking another character's place never shows its still first */
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function Persona({
  figure = "person", state = "idle", intensity = 0.5, level, body = true, size = 280,
  name = "Assistant", labels, announce = false, colors = false, watch = true, className = "", style,
}: PersonaProps) {
  const word = labels?.[state] ?? MASCOT_WORDS[state];

  // the engine is made once, from the first props; later ones flow in through its api
  const [first] = useState(() => ({ figure, state, intensity, level: level ?? null, body, watch }));
  const root = useRef<HTMLSpanElement>(null);
  const api = useRef<ReturnType<typeof gooPersona> | null>(null);
  useBeforePaint(() => {
    const { api: p, unmount } = mount(root.current!, gooPersona, first);
    api.current = p;
    return () => { unmount(); api.current = null; };
  }, [first]);
  useEffect(() => { api.current?.setFigure(figure); }, [figure]);
  useEffect(() => { api.current?.setState(state); }, [state]);
  useEffect(() => { api.current?.setIntensity(intensity); }, [intensity]);
  useEffect(() => { api.current?.setLevel(level ?? null); }, [level]);
  useEffect(() => { api.current?.setBody(body); }, [body]);
  useEffect(() => { api.current?.setWatch(watch); }, [watch]);

  /* the live region says only changes, never the first state */
  const [said, setSaid] = useState("");
  const firstWord = useRef(word);
  useEffect(() => {
    if (!announce || word === firstWord.current) return;
    firstWord.current = "";
    setSaid(`${name}, ${word}`);
  }, [announce, name, word]);

  const [shape, shade, face] = STILLS[figure][body || figure === "portrait" ? state : "idle"];
  return (
    <>
      <span ref={root} role="img" aria-label={`${name}, ${word}`} data-state={state} data-figure={figure} data-colors={colors ? "" : undefined}
        className={`gk-persona ${className}`.trim()}
        style={{
          width: size, height: size,
          ...(typeof colors === "object" ? Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--gk-persona-${k}`, v])) : {}),
          ...style,
        } as CSSProperties}>
        <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
          <path className="gk-persona-body" d={shape} />
          <path className="gk-persona-shade" d={shade} />
          <path className="gk-persona-face" d={face} />
        </svg>
        <canvas aria-hidden="true" />
      </span>
      {announce && <span className="gk-persona-sr" role="status">{said}</span>}
    </>
  );
}
