"use client";

/*
  Persona, the React shell. It draws the scaffolding once: the skull and the
  body as paths filled with their gradients, the drifting colour pools, the
  rim and the light on the head, the glow the eyes throw on the cheeks, the
  neck's light and the jaw's shadow across it, the wave for done, a glow of
  the same colours behind, and a fade that lets the shoulders melt into the
  page. The server draws the head alone with its state's face (the body only
  arrives once it's on screen and at work), from the same drawing function
  the engine (engines/persona.js) then uses for every frame. Later props
  flow into the engine rather than remounting.

  It's an image named by its name and state ("Assistant, thinking"); with
  announce, changes are read out through a polite live region too.
*/

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { mount } from "../../core/mount.js";
import { gooPersona, personaStill, POOL_REST, PERSONA, PERSONA_GOO, Z_GOO, type PersonaState } from "../../engines/persona.js";
import { MASCOT_WORDS } from "../../engines/mascot.js";
import "./persona.css";

export type { PersonaState };

export interface PersonaProps {
  /** What the agent is doing. */
  state?: PersonaState;
  /** How hard it's working, 0 to 1: faster colours, a brighter glow, taller spikes. */
  intensity?: number;
  /** The voice, 0 to 1: brightens the glow when listening, opens the mouth when speaking. Leave it out and it babbles. */
  level?: number;
  /** Let the body grow out of the head whenever it's at work (any state but idle; idle is a lone head). false keeps just the head. */
  body?: boolean;
  /** Each state's own colours, or shades of the accent so it matches the brand (an error still runs red). */
  palette?: "state" | "accent";
  /** Width and height in px. */
  size?: number;
  /** Who it is, for its label: "Assistant, thinking". */
  name?: string;
  /** The words for each state in its label and announcements. */
  labels?: Partial<Record<PersonaState, string>>;
  /** Read state changes aloud. For when nothing else on the page says what the agent is doing. */
  announce?: boolean;
  /** Turn its head toward the pointer when idle, speaking or done. */
  watch?: boolean;
  className?: string;
  style?: CSSProperties;
}

/* one decimal, as the drawing rounds: the server's and the browser's trigonometry can differ further down */
const f = (n: number) => n.toFixed(1);
const V = PERSONA.VIEW;
/* the pools: the head's are small and stay inside it; the body's are broad */
const POOL_R = { head: 26, body: 46 };

export function Persona({
  state = "idle", intensity = 0.5, level, body = true, palette = "state", size = 280,
  name = "Assistant", labels, announce = false, watch = true, className = "", style,
}: PersonaProps) {
  const id = useId().replace(/:/g, "");
  const ids = {
    goo: `${id}-goo`, back: `${id}-back`, zgoo: `${id}-zgoo`, rim: `${id}-rim`, headMask: `${id}-head-mask`, glow: `${id}-glow`, soft: `${id}-soft`, shade: `${id}-shade`, light: `${id}-light`, eye: `${id}-eye`,
    fade: `${id}-fade`, fadeG: `${id}-fade-g`, bodyClip: `${id}-body-clip`, headG: `${id}-head-g`, bodyG: `${id}-body-g`,
  };
  const url = (k: keyof typeof ids) => `url(#${ids[k]})`;
  const word = labels?.[state] ?? MASCOT_WORDS[state];
  // the head alone, as it first appears, with the state's face: the same drawing the engine goes on with
  const [still] = useState(() => personaStill(state));

  // the engine is made once, from the first props; later ones flow in through its api
  const [first] = useState(() => ({ state, intensity, level: level ?? null, body, watch }));
  const svg = useRef<SVGSVGElement>(null);
  const api = useRef<ReturnType<typeof gooPersona> | null>(null);
  useEffect(() => {
    const { api: p, unmount } = mount(svg.current!, gooPersona, first);
    api.current = p;
    return () => { unmount(); api.current = null; };
  }, [first]);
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

  const big = { x: -50, y: -50, width: V + 100, height: V + 100 };
  const pools = (on: "head" | "body") => POOL_REST.map((p, i) => p.on === on &&
    <circle key={i} className={`gk-persona-pool gk-persona-pool-${on}-${i % 2}`} data-pool={i} cx={p.at[0]} cy={p.at[1]} r={POOL_R[on]} />);
  const wave = <ellipse className="gk-persona-wave" cx={100} cy={-40} rx={130} ry={16} opacity={0} />;
  /* the spikes' drops (none unless it's startled or in error): the engine keeps as many as it needs */
  const spikes = <g className="gk-persona-spikes">{still.spikes.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} />)}</g>;
  const goo = `1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${PERSONA_GOO.alpha} ${PERSONA_GOO.bias}`;

  return (
    <>
      <span role="img" aria-label={`${name}, ${word}`} data-state={state} data-palette={palette}
        className={`gk-persona ${className}`.trim()} style={{ width: size, height: size, ...style }}>
        <svg ref={svg} viewBox={`0 0 ${V} ${V}`} aria-hidden="true" focusable="false">
          <defs>
            {/* the goo: a blur, then a hard edge where it's thick enough, so the spikes' drops melt into the skull */}
            <filter id={ids.goo} filterUnits="userSpaceOnUse" {...big}>
              <feGaussianBlur stdDeviation={PERSONA_GOO.blur} />
              <feColorMatrix values={goo} />
            </filter>
            {/* the rim: the same goo outline, darkening inward from its edge, so a spiky head deepens at its edge too */}
            <filter id={ids.rim} filterUnits="userSpaceOnUse" {...big}>
              <feGaussianBlur in="SourceGraphic" stdDeviation={PERSONA_GOO.blur} />
              <feColorMatrix values={goo} result="shape" />
              <feGaussianBlur in="shape" stdDeviation="9" />
              <feComponentTransfer><feFuncA type="table" tableValues="1 0" /></feComponentTransfer>
              <feComposite in2="shape" operator="in" result="edge" />
              <feFlood className="gk-persona-rim-ink" />
              <feComposite in2="edge" operator="in" />
            </filter>
            {/* the z's of sleep: a crisp goo, so each is a soft rounded stroke (and a drop when it's born), with a faint glow */}
            <filter id={ids.zgoo} filterUnits="userSpaceOnUse" {...big}>
              <feGaussianBlur in="SourceGraphic" stdDeviation={Z_GOO.blur} />
              <feColorMatrix values={`1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${Z_GOO.alpha} ${Z_GOO.bias}`} result="z" />
              <feGaussianBlur in="z" stdDeviation="2.4" result="halo" />
              <feMerge><feMergeNode in="halo" /><feMergeNode in="z" /></feMerge>
            </filter>
            {/* the back light: the shape less itself nudged up and to the left leaves a sliver along its right and
                lower edges, softened and filled with its palest colour, as if lit from behind */}
            <filter id={ids.back} filterUnits="userSpaceOnUse" {...big}>
              <feGaussianBlur in="SourceGraphic" stdDeviation={PERSONA_GOO.blur} />
              <feColorMatrix values={goo} result="shape" />
              <feOffset in="shape" dx="-8" dy="-5" result="nudged" />
              <feComposite in="shape" in2="nudged" operator="out" />
              <feGaussianBlur stdDeviation="4" />
              <feComposite in2="shape" operator="in" result="sliver" />
              <feFlood className="gk-persona-back-ink" />
              <feComposite in2="sliver" operator="in" />
            </filter>
            <filter id={ids.glow} x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="10" /></filter>
            <filter id={ids.soft} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9" /></filter>
            <filter id={ids.shade} filterUnits="userSpaceOnUse" {...big}><feGaussianBlur stdDeviation="5" /></filter>
            <filter id={ids.light} filterUnits="userSpaceOnUse" {...big}><feGaussianBlur stdDeviation="4" /></filter>
            {/* the face is light: each shape glows a little round itself, twice over, then sits crisp on top */}
            <filter id={ids.eye} filterUnits="userSpaceOnUse" {...big}>
              <feGaussianBlur in="SourceGraphic" stdDeviation="2.2" result="b" />
              <feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
            {/* the head: brightest up and to the left, deepening to its rim */}
            <radialGradient id={ids.headG} className="gk-persona-shine" gradientUnits="userSpaceOnUse"
              cx={f(still.shine[0])} cy={f(still.shine[1])} r={f(still.shine[2])}>
              <stop offset="0" className="gk-persona-s1" />
              <stop offset="0.55" className="gk-persona-s2" />
              <stop offset="1" className="gk-persona-s0" />
            </radialGradient>
            {/* the body: the neck lit from within, the shoulders deepening as they go */}
            <linearGradient id={ids.bodyG} gradientUnits="userSpaceOnUse" x1="0" y1="85" x2="0" y2="200">
              <stop offset="0" className="gk-persona-s3" />
              <stop offset="0.22" className="gk-persona-s3" />
              <stop offset="0.5" className="gk-persona-s1" />
              <stop offset="0.85" className="gk-persona-s0" />
            </linearGradient>
            {/* the head's shape with any spikes, through the goo */}
            <mask id={ids.headMask} maskUnits="userSpaceOnUse" {...big}>
              <g className="gk-persona-mask" filter={url("goo")}><path className="gk-persona-head" d={still.head} />{spikes}</g>
            </mask>
            <clipPath id={ids.bodyClip}><path className="gk-persona-body" d="M0 0" /></clipPath>
            {/* the shoulders melt into the page toward the bottom */}
            <linearGradient id={ids.fadeG} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0.7" stopColor="#fff" />
              <stop offset="0.86" stopColor="#000" />
            </linearGradient>
            <mask id={ids.fade} maskUnits="userSpaceOnUse" {...big}><rect {...big} fill={url("fadeG")} /></mask>
          </defs>
          <g mask={url("fade")}>
            <g className="gk-persona-figure">
              {/* a glow of its own colours behind it */}
              <g className="gk-persona-glow" filter={url("glow")}>
                <path className="gk-persona-body" d="M0 0" />
                <path className="gk-persona-head" d={still.head} />
                {spikes}
              </g>
              {/* the body, under the head: the neck's light, and the jaw's shadow across its top */}
              <path className="gk-persona-body gk-persona-body-fill" d="M0 0" fill={url("bodyG")} />
              <g clipPath={url("bodyClip")}>
                <g filter={url("soft")}>{pools("body")}{wave}</g>
                <ellipse className="gk-persona-neck" filter={url("soft")} rx={16} ry={26} transform="translate(100 160)" />
                <ellipse className="gk-persona-chin" filter={url("shade")} rx={20} ry={6} transform="translate(100 143)" />
              </g>
              <g className="gk-persona-back" filter={url("back")}><path className="gk-persona-body" d="M0 0" /></g>
              {/* the head (and its spikes): its colours, a deeper rim, a light on top, and the eyes' glow on the cheeks */}
              <g mask={url("headMask")}><rect {...big} fill={url("headG")} /></g>
              <g className="gk-persona-rim" filter={url("rim")}><path className="gk-persona-head" d={still.head} />{spikes}</g>
              {/* everything inside the head is seen through the same goo as its outline, so the colour, the light
                  and the eyes' glow run out into any spikes: the head itself swells into them */}
              <g mask={url("headMask")}>
                <g filter={url("soft")}>{pools("head")}{wave}</g>
                <ellipse className="gk-persona-light" filter={url("light")} rx={13} ry={7}
                  transform={`translate(${f(still.crown[0])} ${f(still.crown[1])}) rotate(-22)`} />
                {still.under.map(([x, y, o], i) => (
                  <ellipse key={i} className="gk-persona-under" filter={url("light")} cx={f(x)} cy={f(y)} rx={9} ry={8} opacity={(o * 0.32).toFixed(2)} />
                ))}
              </g>
              <g className="gk-persona-back" filter={url("back")}><path className="gk-persona-head" d={still.head} />{spikes}</g>
              <g className="gk-persona-face" filter={url("eye")}>
                <path className="gk-persona-eye" d={still.eyes[0]} />
                <path className="gk-persona-eye" d={still.eyes[1]} />
                <path className="gk-persona-mouth" d={still.mouth} />
              </g>
              <g className="gk-persona-zzz" filter={url("zgoo")}>
                {[0, 1, 2].map((i) => <path key={i} className="gk-persona-z" d={still.zzz[i]?.d ?? "M0 0"} strokeWidth={still.zzz[i]?.w ?? 0} />)}
              </g>
            </g>
          </g>
        </svg>
      </span>
      {announce && <span className="gk-persona-sr" role="status">{said}</span>}
    </>
  );
}
