/*
  Persona: the agent's full figure. A head with a face of light, on a neck
  that glows, over shoulders that fade into the page, all filled with colour
  that flows.

  Idle, it's a lone head floating there: breathing, blinking, watching the
  pointer. Give it something to do (any other state) and its body comes out
  of it: a drop swells from under its chin, runs down into a neck and
  spreads into shoulders, while the head rises and settles onto it with a
  bob. Back to idle, the body draws back up under the chin and the head
  floats down to the middle again.

  The head is a skull, not a ball: a broad crown narrowing through the
  cheeks to a soft chin, deeper in colour round its rim, with a light on
  top and a cool back light catching its far edge, so it reads as a form
  turning away from you rather than a flat cut-out. Its face is light: oval eyes whose glow spills onto the cheeks below
  them, lids that close over them from above and below to make each mood,
  and a thin, slightly lopsided mouth. The neck is broad and lit from
  within, with the jaw's shadow across its top, so the head plainly sits on
  it; the shoulders slope away from it and deepen as they fade out.

  States are Mascot's, told by the face and the body:

    idle       a lone head; breathes, blinks, turns toward the pointer
    listening  leans in; level eyes, a small closed smile; glows with the voice
    thinking   turns its head side to side, glancing up, mouth pressed flat;
               the colours flow faster
    speaking   its mouth opens with the voice and its glow pulses with it
    done       a crescent-eyed grin and a nod, and a wave of light runs down it
    error      a crown of spikes, a scowl, and a shudder now and then
    sleeping   eyes shut, its head drooping on its neck, its shoulders sagging,
               and goo z's rising off it, each a drop that unfolds into a Z

  A poke startles it: eyes wide, mouth an O, spikes flicking up and settling.
  The spikes are goo: drops that the head is drawn through with them, so
  they swell out of the skull in its own colours, as the kit's goo does.
  Intensity is how hard it works: faster colours, a brighter glow, taller
  spikes.

    const { api } = mount(svg, gooPersona, { state: "idle" });
    api.setState("thinking");

  The drawing is one pure function, personaFrame: the server draws the
  first frame with it, and the engine draws every frame after with it, from
  springs. The svg's scaffolding (the gradients, the glow, the fade) is the
  React shell's.

  Under reduced motion the body is simply there or not, the colours hold
  still, and every state is a still pose that cuts to the next.
*/

import { spring, reduced, animate, requestPaint } from "../core/spring.js";
import { watchPointer } from "./character.js";
import { babble } from "./mascot.js";

/** @typedef {import("./mascot.js").MascotState} PersonaState */
/** @typedef {{ x: number, y: number, tilt: number, sx: number, sy: number }} Head */
/** @typedef {{ open: number, top: number, bot: number, tilt: number, curve: number }} Eye  open is size (1 at rest); top and bot are how far each lid closes (0.5 meets in the middle); tilt slants the top lid (+ drops its outer end); curve bows the bottom lid up into a crescent */
/** @typedef {{ w: number, curve: number, open: number, skew: number }} Mouth  half-width; curve dips the middle (+ smiles); open parts the lips; skew lifts one corner */
/** @typedef {"open" | "wide" | "calm" | "happy" | "shut" | "worried" | "angry"} PersonaMood */

export const PERSONA = Object.freeze({ VIEW: 200 });

const clamp01 = (n) => Math.min(1, Math.max(0, n));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
const f = (n) => Math.round(n * 10) / 10;

/** @type {Readonly<Record<PersonaState, PersonaMood>>} */
export const PERSONA_MOODS = {
  idle: "open", listening: "calm", thinking: "open", speaking: "open", done: "happy", error: "angry", sleeping: "shut",
};

/** @type {Readonly<Record<PersonaMood, Eye>>} */
export const EYE_MOODS = {
  open: { open: 1, top: 0, bot: 0, tilt: 0, curve: 0 },
  wide: { open: 1.2, top: 0, bot: 0, tilt: 0, curve: 0 },
  calm: { open: 1, top: 0.36, bot: 0.3, tilt: 0, curve: 0 },         // level, half-lidded: paying attention
  happy: { open: 1.05, top: 0, bot: 0.34, tilt: 0, curve: 0.65 },   // the lower lid bows up into a crescent
  shut: { open: 1, top: 0.52, bot: 0.48, tilt: 0, curve: -0.15 },
  worried: { open: 1, top: 0.2, bot: 0.05, tilt: -0.45, curve: 0 }, // inner ends raised
  angry: { open: 1, top: 0.32, bot: 0.08, tilt: 0.6, curve: 0 },    // inner ends pulled down into a scowl
};

/** @type {Readonly<Record<PersonaState, Mouth>>} */
export const MOUTHS = {
  idle: { w: 8, curve: 1.4, open: 0, skew: 1 },        // the resting line: a little lopsided, like it knows something
  listening: { w: 6, curve: 1, open: 0, skew: 0.4 },
  thinking: { w: 4.5, curve: -0.2, open: 0, skew: -0.9 },
  speaking: { w: 5, curve: 0.4, open: 2.5, skew: 0 },
  done: { w: 10, curve: 3.6, open: 1.6, skew: 0 },
  error: { w: 6.5, curve: -2.6, open: 0, skew: 0 },
  sleeping: { w: 3, curve: 0, open: 0.9, skew: 0 },
};
const STARTLED_MOUTH = { w: 3.6, curve: 0, open: 3.4, skew: 0 };

/* ---- the drawing ---- */

/* the skull's right half, from the crown round to the chin, about the head's middle; the left mirrors it */
const SKULL = [[18, -44, 33, -31, 33, -11], [33, 9, 26.5, 25, 16, 34], [9.5, 39, 4.2, 41, 0, 41]];
const SKULL_TOP = [0, -44];
const PIVOT_Y = 30;                       // it turns about the top of its neck, up under the jaw
const EYE_AT = [13, -6], EYE_RX = 5, EYE_RY = 6.6, MOUTH_Y = 17;
/* alone it floats in the middle, a little bigger; on its body it sits higher */
const ALONE = { y: 98, sx: 1.1, sy: 1.08 }, ON_BODY = { y: 66, sx: 1, sy: 1.02 };

/** A point on the head (in its own frame, about its middle) placed on the page. @param {Head} h */
export const headPoint = (h, x, y) => {
  const a = (h.tilt * Math.PI) / 180, px = x * h.sx, py = (y - PIVOT_Y) * h.sy;
  return [h.x + px * Math.cos(a) - py * Math.sin(a), h.y + PIVOT_Y * h.sy + px * Math.sin(a) + py * Math.cos(a)];
};
const P = (pt) => `${f(pt[0])},${f(pt[1])}`;

/** The skull's outline. @param {Head} h */
export function headPath(h) {
  const T = (x, y) => P(headPoint(h, x, y));
  let d = `M${T(...SKULL_TOP)}`;
  for (const s of SKULL) d += `C${T(s[0], s[1])} ${T(s[2], s[3])} ${T(s[4], s[5])}`;
  /* back up the left side: each segment's controls mirrored and reversed */
  const starts = [SKULL_TOP, ...SKULL.map((s) => [s[4], s[5]])];
  for (let i = SKULL.length - 1; i >= 0; i--) {
    const s = SKULL[i], from = starts[i];
    d += `C${T(-s[2], s[3])} ${T(-s[0], s[1])} ${T(-from[0], from[1])}`;
  }
  return d + "Z";
}

/**
 * The body, grown g of the way out of the chin: first a drop, then a neck,
 * then it spreads into shoulders that run off the bottom.
 * @param {number} g  0 to 1
 * @param {number[]} chin  where the chin is
 * @param {number} [sag]  0 to 1: asleep, the shoulders drop and spread
 * @param {number} [lift]  a breath raises them a little
 */
export function bodyPath(g, chin, sag = 0, lift = 0) {
  if (g <= 0.01) return "";
  const drip = smooth(g / 0.45), spread = smooth((g - 0.3) / 0.7), open = smooth(spread * 1.6);
  const top = chin[1] - 12, len = lerp(6, 40, drip), nb = top + len - lift * 0.4;
  const nw = lerp(7, 15, drip), nwb = lerp(9, 17, drip);
  const bulb = (1 - spread) * lerp(3, 5, drip);
  const sh = lerp(nwb, 60, spread) * (1 + sag * 0.05), shy = nb + lerp(4, 22, spread) + sag * 5 - lift;
  const arm = lerp(nwb + 2, 96, spread) * (1 + sag * 0.04), army = nb + lerp(bulb * 2, 52, spread) + sag * 7 - lift;
  const bot = lerp(army + 3, 260, open), round = (1 - open) * 9;
  /* the neck's top follows the chin; the shoulders mostly stay put */
  const ct = chin[0], cb = 100 + (chin[0] - 100) * 0.25;
  const R = (cx, x, y) => `${f(cx + x)},${f(y)}`, L = (cx, x, y) => `${f(cx - x)},${f(y)}`;
  const side = (S) => [
    `C${S(ct, nw + 1, top + len * 0.5)} ${S(cb, nwb - 1, nb - len * 0.15)} ${S(cb, nwb, nb)}`,
    `C${S(cb, nwb + (sh - nwb) * 0.25 + bulb, nb + (shy - nb) * 0.7 + bulb)} ${S(cb, sh - (sh - nwb) * 0.35, shy)} ${S(cb, sh, shy)}`,
    `C${S(cb, sh + (arm - sh) * 0.55, shy + 2)} ${S(cb, arm - 2, army - (army - shy) * 0.5)} ${S(cb, arm, army)}`,
  ];
  const r = side(R);
  /* walk the left side back up: reverse each curve */
  const back = (S) => [
    `C${S(cb, arm - 2, army - (army - shy) * 0.5)} ${S(cb, sh + (arm - sh) * 0.55, shy + 2)} ${S(cb, sh, shy)}`,
    `C${S(cb, sh - (sh - nwb) * 0.35, shy)} ${S(cb, nwb + (sh - nwb) * 0.25 + bulb, nb + (shy - nb) * 0.7 + bulb)} ${S(cb, nwb, nb)}`,
    `C${S(cb, nwb - 1, nb - len * 0.15)} ${S(ct, nw + 1, top + len * 0.5)} ${S(ct, nw, top)}`,
  ];
  return `M${L(ct, nw, top)}L${R(ct, nw, top)}${r.join("")}`
    + `C${R(cb, arm, lerp(army + 4, 260, open))} ${R(cb, arm * (1 - open) * 0.6, bot + round)} ${f(cb)},${f(bot + round)}`
    + `C${L(cb, arm * (1 - open) * 0.6, bot + round)} ${L(cb, arm, lerp(army + 4, 260, open))} ${L(cb, arm, army)}`
    + back(L).join("") + "Z";
}

/**
 * One eye: an oval of light with lids closing over it from above and below.
 * @param {Head} h @param {number} side  -1 left, 1 right @param {Eye} e @param {number[]} look
 */
export function eyePath(h, side, e, look = [0, 0]) {
  const cx = side * EYE_AT[0] + look[0] * 3, cy = EYE_AT[1] + look[1] * 2.5;
  const rx = EYE_RX * e.open, ry = EYE_RY * e.open;
  const pts = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, u = Math.cos(a);
    const x = cx + rx * u;
    const outer = u * side;                                         // +1 at its outer corner, -1 at its inner
    const lidTop = cy - ry + e.top * 2 * ry + e.tilt * ry * 0.5 * outer;
    const lidBot = cy + ry - e.bot * 2 * ry - e.curve * ry * (1 - u * u);
    let y = cy + ry * Math.sin(a);
    if (lidTop > lidBot) y = (lidTop + lidBot) / 2;               // the lids have met: a line
    else y = Math.min(lidBot, Math.max(lidTop, y));
    pts.push(P(headPoint(h, x, y)));
  }
  return `M${pts.join("L")}Z`;
}

/** How open an eye is, 0 to 1: how much light it throws on the cheek below. @param {Eye} e */
const eyeLight = (e) => clamp01((1 - e.top - e.bot - e.curve * 0.4) * e.open);

/** The mouth: two lips of light, apart when it's open. @param {Head} h @param {Mouth} m @param {number[]} look */
export function mouthPath(h, m, look = [0, 0]) {
  const cx = look[0] * 2.2, cy = MOUTH_Y + look[1] * 1.6;
  const T = (x, y) => P(headPoint(h, cx + x, cy + y));
  const a = T(-m.w, -m.skew * 0.5), b = T(m.w, m.skew * 0.5);
  return `M${a}Q${T(0, m.curve * 2 - m.open * 0.5)} ${b}Q${T(0, m.curve * 2 + m.open * 2)} ${a}Z`;
}

/* the goo the head is drawn through: smooth on the skull, and it melts the spikes' drops into soft points */
export const PERSONA_GOO = Object.freeze({ blur: 4.2, alpha: 20, bias: -8.4 });

/**
 * A crown of spikes round the top of the head, height of the way out: each a
 * short run of shrinking drops, which the goo melts into the skull and into
 * soft points, so they swell out of the head rather than sit on it.
 * @param {Head} h @param {number} height  0 to 1 @param {number | null} t  ms, for their flicker; null holds them still
 * @returns {{ x: number, y: number, r: number }[]}
 */
export function spikeDrops(h, height, t) {
  if (height < 0.03) return [];
  const out = [];
  for (let i = 0; i < 9; i++) {
    const a = ((-160 + i * 17.5) * Math.PI) / 180;
    const len = height * (t === null ? 1 : 0.75 + 0.25 * Math.sin(t / 90 + i * 1.7));
    /* from just inside the skull's edge, outward */
    const ex = Math.cos(a) * 29, ey = -12 + Math.sin(a) * 31;
    for (let k = 0; k < 4; k++) {
      const d = 2 + k * 7 * len;
      const [x, y] = headPoint(h, ex + Math.cos(a) * d, ey + Math.sin(a) * d);
      out.push({ x: f(x), y: f(y), r: f((6.4 - 1.25 * k) * (0.5 + 0.5 * Math.min(1, len)) * h.sx) });
    }
  }
  return out;
}

/* the z's of sleep: how long each takes to rise, how many at once, and their own crisp goo */
const Z_MS = 3300, Z_COUNT = 3;
export const Z_GOO = Object.freeze({ blur: 1.3, alpha: 18, bias: -7 });

/**
 * The z's that rise off a sleeping head. Each is born as a drop beside the
 * crown, unfolds into a Z as it drifts up and away, grows a little, and
 * thins back to nothing near the top: a breath of goo, not a label. They're
 * strokes, drawn through a crisp goo so their corners stay round.
 * @param {Head} h @param {number | null} t  ms; null draws them still, part-way up
 * @returns {{ d: string, w: number }[]}
 */
export function zzzLetters(h, t) {
  const [bx, by] = headPoint(h, 37, -20);                          // out beside the temple, clear of the skull
  const out = [];
  for (let i = 0; i < Z_COUNT; i++) {
    const life = t === null ? 0.3 + i * 0.3 : (((t / Z_MS) + i / Z_COUNT) % 1);   // still: three set out along the way
    const unfold = smooth(life / 0.3), fade = t === null ? 1 : 1 - smooth((life - 0.72) / 0.28);
    const s = lerp(1, 2.4 + life * 3.4, unfold);                       // half its width: bigger as it rises
    /* up and away to the right, far enough apart that the goo never melts one into the next */
    const cx = bx + life * 50 + Math.sin(life * 6 + i) * 1.4, cy = by - life * 38;
    const P = (x, y) => `${f(cx + (x - y * 0.18) * s)},${f(cy + y * s)}`;   // a slight lean, as if drifting
    out.push({ d: `M${P(-1, -1)}L${P(1, -1)}L${P(-1, 1)}L${P(1, 1)}`, w: f(lerp(5, 2.3, unfold) * fade) });
  }
  return out;
}

/**
 * Everything the svg needs for one pose.
 * @param {{ grow: number, head: Partial<Head>, eyes: Eye[], mouth: Mouth, look?: number[], spikes?: number, t?: number | null, sag?: number, lift?: number, zzz?: number }} p
 *   zzz (0 to 1) is how asleep it is: the z's only rise once it's well under
 *   head moves the head from where the body puts it (x, y as offsets; tilt; sx, sy as factors)
 */
export function personaFrame(p) {
  const g = smooth(p.grow / 0.7), look = p.look ?? [0, 0];
  /** @type {Head} */
  const h = {
    x: 100 + (p.head.x ?? 0),
    y: lerp(ALONE.y, ON_BODY.y, g) + (p.head.y ?? 0),
    tilt: p.head.tilt ?? 0,
    sx: lerp(ALONE.sx, ON_BODY.sx, smooth(p.grow)) * (p.head.sx ?? 1),
    sy: lerp(ALONE.sy, ON_BODY.sy, smooth(p.grow)) * (p.head.sy ?? 1),
  };
  const chin = headPoint(h, 0, 41);
  const under = [-1, 1].map((s, i) => [...headPoint(h, s * EYE_AT[0] + look[0] * 3, EYE_AT[1] + 5 + look[1] * 2.5), eyeLight(p.eyes[i])]);
  return {
    head: headPath(h),
    body: bodyPath(p.grow, chin, p.sag ?? 0, p.lift ?? 0),
    spikes: spikeDrops(h, p.spikes ?? 0, p.t ?? null),
    zzz: (p.zzz ?? 0) > 0.5 ? zzzLetters(h, p.t ?? null) : [],
    /* the head's colour: brightest up and to the left of its middle, deepening to its rim (and out along any spikes) */
    shine: [...headPoint(h, -5, -18), 64 * h.sx * (1 + 0.35 * (p.spikes ?? 0))],
    eyes: [eyePath(h, -1, p.eyes[0], look), eyePath(h, 1, p.eyes[1], look)],
    under,
    mouth: mouthPath(h, p.mouth, look),
    chin,
    crown: headPoint(h, -9, -30),
    tilt: h.tilt,
  };
}

/** The server's drawing: the head alone (the body arrives once it's on screen and at work), with the state's face. */
export function personaStill(state) {
  const e = EYE_MOODS[PERSONA_MOODS[state]];
  return personaFrame({
    grow: 0, eyes: [e, e], mouth: MOUTHS[state],
    head: state === "sleeping" ? { tilt: 9, y: 4 } : {},
    spikes: state === "error" ? 1 : 0,
    zzz: state === "sleeping" ? 1 : 0,
  });
}

/* the colour pools: where each drifts round (about the head's middle, or on the page for the body), how far, how long a lap */
const POOLS = [
  { on: "head", at: [-12, -18], path: [14, 10], ms: 7000, phase: 0 },
  { on: "head", at: [14, 22], path: [12, 8], ms: 9000, phase: 2 },
  { on: "body", at: [62, 176], path: [30, 10], ms: 10000, phase: 1 },
  { on: "body", at: [140, 186], path: [30, 12], ms: 8000, phase: 3 },
];
/** Where the pools sit at rest, and on what: the shell draws them there. */
export const POOL_REST = POOLS.map((p) => ({ on: p.on, at: p.on === "head" ? [100 + p.at[0], ALONE.y + p.at[1]] : p.at }));

/* ---- the engine ---- */

const LOOK = { stiffness: 140, damping: 18 };
const FACE = { stiffness: 700, damping: 40 };      // lids and lips: quick, but they travel rather than snap
const AMOUNT = { stiffness: 150, damping: 16 };
const SPIKE = { stiffness: 260, damping: 11 };     // a startle flicks the spikes up and lets them wobble down
const NOD = { stiffness: 260, damping: 14 };
const SHAKE = { stiffness: 1400, damping: 14 };
const LOOK_REACH_PX = 260;
const BLINK_SHUT_MS = 110;
const GROW_MS = 1200, SHRINK_MS = 850;

/**
 * @param {SVGSVGElement} svg  the shell's svg: .gk-persona-head and -body paths (each may appear more than once:
 *   filled, clipped, glowing), -spikes groups for the spikes' drops, the -shine gradient, .gk-persona-eye and -mouth paths, -under ellipses, -pool circles, -light, -chin,
 *   -neck, -wave and -figure
 * @param {import("../core/mount.js").Scope} scope
 * @param {{ state?: PersonaState, intensity?: number, level?: number | null, body?: boolean, watch?: boolean }} options
 */
export function gooPersona(svg, scope, { state: first = "idle", intensity = 0.5, level = null, body: allowBody = true, watch = true }) {
  let state = first;
  let seen = false, arrived = false;
  let wantBody = allowBody;
  const calm = () => reduced();
  const all = (cls) => [...svg.querySelectorAll(`.gk-persona-${cls}`)];
  const els = {
    head: all("head"), body: all("body"), spikes: all("spikes"), shine: all("shine"), eyes: all("eye"), mouth: all("mouth"), under: all("under"),
    zzz: all("z"), pools: all("pool"), light: all("light"), chin: all("chin"), neck: all("neck"), waves: all("wave"),
    figure: svg.querySelector(".gk-persona-figure"), glow: svg.querySelector(".gk-persona-glow"),
  };
  const setAll = (list, name, v) => { for (const el of list) el.setAttribute(name, v); };

  let dirty = true;
  /* the body grows out, or draws back in, as one timed motion */
  let growFrom = 0, growTo = 0, growAt = 0;
  const growNow = (now) => growFrom + (growTo - growFrom) * clamp01((now - growAt) / (growTo > growFrom ? GROW_MS : SHRINK_MS));
  const nod = spring(0, NOD), shake = spring(0, SHAKE);
  /* a body only when it's at work: idle, it's a lone head */
  const setGrow = () => {
    const target = wantBody && state !== "idle" ? 1 : 0;
    if (calm()) { growFrom = growTo = target; dirty = true; requestPaint(); return; }
    if (target === growTo) return;
    const now = performance.now();
    growFrom = growNow(now);
    growTo = target;
    growAt = now;
    if (target === 1) scope.timeout(() => { if (growTo === 1) nod.kick(45); }, GROW_MS * 0.85);   // it settles onto its neck
  };

  const lookX = spring(0, LOOK), lookY = spring(0, LOOK);
  const spikes = spring(0, SPIKE), sag = spring(0, AMOUNT), lean = spring(0, AMOUNT);
  /* aim a spring only when the aim changes; under reduced motion jump, and only once */
  const to = (s, v, jump) => {
    if (jump) { if (s.x !== v) s.jump(v); } else if (s.target !== v) s.set(v);
  };
  const KEYS_EYE = /** @type {const} */ (["open", "top", "bot", "tilt", "curve"]);
  const KEYS_MOUTH = /** @type {const} */ (["w", "curve", "open", "skew"]);
  const eyes = [0, 1].map(() => Object.fromEntries(KEYS_EYE.map((k) => [k, spring(EYE_MOODS.open[k], FACE)])));
  const mouth = Object.fromEntries(KEYS_MOUTH.map((k) => [k, spring(MOUTHS[first][k], FACE)]));
  let startled = false;
  /** @returns {PersonaMood} */
  const mood = () => (startled ? "wide" : PERSONA_MOODS[state]);
  /** @param {PersonaMood} m @param {boolean} [jump] */
  const setEyes = (m, jump = false) => eyes.forEach((e) => KEYS_EYE.forEach((k) => to(e[k], EYE_MOODS[m][k], jump)));
  setEyes(mood(), true);

  /* blinking now and then, now and then twice */
  const blink = (after = 0) => scope.timeout(() => {
    if (!["open", "calm", "wide"].includes(mood())) return;
    setEyes("shut");
    scope.timeout(() => setEyes(mood()), BLINK_SHUT_MS);
  }, after);
  const nextBlink = () => scope.timeout(() => {
    if (seen && !calm()) { blink(); if (Math.random() < 0.2) blink(BLINK_SHUT_MS + 170); }
    nextBlink();
  }, 2400 + Math.random() * 3600);

  /* watching the pointer: the head turns on its neck and the eyes lead */
  let watching = watch, unwatch = () => {};
  const look = (p) => {
    if (!p || calm() || !seen) { lookX.set(0); lookY.set(0); return; }
    const box = svg.getBoundingClientRect();
    const dx = p.x - (box.left + box.width / 2), dy = p.y - (box.top + box.height * 0.35);
    const d = Math.hypot(dx, dy) || 1, reach = Math.min(1, d / LOOK_REACH_PX);
    lookX.set((dx / d) * reach);
    lookY.set((dy / d) * reach * 0.7);
  };
  const followsPointer = () => watching && (state === "idle" || state === "speaking" || state === "done");
  const setWatch = (on) => {
    watching = on;
    unwatch();
    unwatch = on ? watchPointer((p) => { if (followsPointer()) look(p); }) : () => {};
    if (!on) look(null);
  };
  setWatch(watch);
  scope.defer(() => unwatch());

  /* a poke startles it: eyes wide, mouth an O, spikes flicking up and wobbling back down */
  scope.on(svg, "pointerdown", (e) => {
    if (calm() || (e.pointerType === "mouse" && e.button !== 0)) return;
    spikes.kick(16);
    startled = true;
    setEyes(mood());
    scope.timeout(() => { startled = false; setEyes(mood()); }, 600);
  });

  /* on screen, the colours keep flowing, so the frames keep coming; off screen everything rests */
  let ticking = false, stopTick = () => {};
  const wake = () => {
    const on = seen && !calm();
    if (on === ticking) return;
    ticking = on;
    stopTick();
    stopTick = on ? animate(() => ticking) : () => {};
  };
  scope.defer(() => { ticking = false; stopTick(); });
  scope.observe(new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen && !arrived) { arrived = true; setGrow(); }   // the body waits until it can be seen arriving
    dirty = true;
    wake();
  })).observe(svg);
  nextBlink();

  let waveAt = -1e9;
  const reshudder = () => scope.timeout(() => {
    if (state !== "error") return;
    if (!calm()) shake.kick(70 + 40 * intensity);
    reshudder();
  }, 3200);

  scope.frame((now) => {
    const c = calm();
    if (!seen || (c && !dirty)) return;   // resting: let the loop sleep
    dirty = false;
    const t = c ? 0 : now, I = intensity;
    const grow = c ? growTo : growNow(now);

    /* where it looks: its own way in some states, the pointer's in the rest */
    if (state === "thinking") { to(lookX, c ? 0.55 : Math.sin(t / (1300 - 500 * I)) * 0.9, c); to(lookY, -0.6, c); }
    else if (state === "listening") { to(lookX, 0, c); to(lookY, 0.15, c); }
    else if (state === "sleeping") { to(lookX, 0, c); to(lookY, 0.4, c); }
    else if (state === "error") { to(lookX, 0, c); to(lookY, 0.1, c); }
    else if (c || !watching) { to(lookX, 0, c); to(lookY, 0, c); }

    const breathMs = state === "sleeping" ? 5400 : 3800 - 1400 * I;
    const breath = c ? 0 : (Math.sin((2 * Math.PI * t) / breathMs) + 1) / 2;
    const voice = state === "speaking" || state === "listening" ? (c ? 0.5 : level ?? babble(t, I)) : 0;

    /* the mouth: the state's shape, opened by the voice when speaking, an O when startled */
    const m = startled ? STARTLED_MOUTH : state === "speaking"
      ? { ...MOUTHS.speaking, w: 4 + 2.5 * voice, open: 0.4 + 4.6 * voice }
      : MOUTHS[state];
    KEYS_MOUTH.forEach((k) => to(mouth[k], m[k], c));

    const lk = [lookX.x, lookY.x];
    const frame = personaFrame({
      grow,
      head: {
        x: lookX.x * 6,
        y: lookY.x * 3 + lean.x * 3 + sag.x * 6 - breath * 1.6 + nod.x
          + (!c ? Math.sin(t / 1300) * 3 * (1 - grow) : 0)          // a lone head floats
          - (state === "speaking" ? voice * 1.4 : 0),
        tilt: lookX.x * 7 + sag.x * 9,
        sx: 1 + lean.x * 0.03, sy: 1 + lean.x * 0.035 - nod.x * 0.002,
      },
      eyes: eyes.map((e) => /** @type {Eye} */ (Object.fromEntries(KEYS_EYE.map((k) => [k, e[k].x])))),
      mouth: /** @type {Mouth} */ (Object.fromEntries(KEYS_MOUTH.map((k) => [k, mouth[k].x]))),
      look: lk,
      spikes: Math.max(0, spikes.x) * (0.7 + 0.5 * I),
      t: c ? null : t,
      sag: sag.x,
      lift: breath * 1.2,
      zzz: state === "sleeping" ? sag.x : 0,
    });
    setAll(els.head, "d", frame.head);
    setAll(els.body, "d", frame.body || "M0 0");
    /* the spikes' drops, in every place the head is drawn through the goo */
    for (const g of els.spikes) {
      while (g.childElementCount < frame.spikes.length) g.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "circle"));
      [...g.children].forEach((el, i) => {
        const d = frame.spikes[i];
        el.setAttribute("cx", d ? String(d.x) : "0"); el.setAttribute("cy", d ? String(d.y) : "0"); el.setAttribute("r", d ? String(d.r) : "0");
      });
    }
    for (const el of els.shine) {
      el.setAttribute("cx", frame.shine[0].toFixed(1)); el.setAttribute("cy", frame.shine[1].toFixed(1)); el.setAttribute("r", frame.shine[2].toFixed(1));
    }
    els.eyes.forEach((el, i) => el.setAttribute("d", frame.eyes[i % 2]));
    setAll(els.mouth, "d", frame.mouth);
    els.zzz.forEach((el, i) => {
      const z = frame.zzz[i];
      el.setAttribute("d", z ? z.d : "M0 0");
      el.setAttribute("stroke-width", z ? String(z.w) : "0");
    });
    els.under.forEach((el, i) => {
      const [x, y, o] = frame.under[i % 2];
      el.setAttribute("cx", x.toFixed(1)); el.setAttribute("cy", y.toFixed(1)); el.setAttribute("opacity", (o * 0.32).toFixed(2));
    });
    const [cx, cy] = frame.chin;
    setAll(els.chin, "transform", `translate(${cx.toFixed(1)} ${(cy + 1).toFixed(1)}) rotate(${frame.tilt.toFixed(1)})`);
    setAll(els.neck, "transform", `translate(${(100 + (cx - 100) * 0.6).toFixed(1)} ${(cy + 18).toFixed(1)})`);
    setAll(els.light, "transform", `translate(${frame.crown[0].toFixed(1)} ${frame.crown[1].toFixed(1)}) rotate(${(frame.tilt - 22).toFixed(1)})`);
    els.figure?.setAttribute("transform", `translate(${shake.x.toFixed(2)} 0)`);

    /* the colour pools drift round; harder work, faster flow; asleep, barely */
    const speed = (0.6 + 1.2 * I) * (state === "thinking" ? 1.6 : state === "sleeping" ? 0.35 : 1);
    els.pools.forEach((el) => {
      const p = POOLS[Number(el.getAttribute("data-pool")) || 0], a = c ? 0 : (2 * Math.PI * t * speed) / p.ms + p.phase;
      const dx = c ? 0 : Math.cos(a) * p.path[0], dy = c ? 0 : Math.sin(a * 1.3) * p.path[1];
      const [x, y] = p.on === "head" ? [100 + lookX.x * 6 + p.at[0] + dx, (frame.chin[1] - 41) + p.at[1] + dy] : [p.at[0] + dx, p.at[1] + dy];
      el.setAttribute("cx", x.toFixed(1)); el.setAttribute("cy", y.toFixed(1));
    });
    /* done: a band of light runs down it */
    const w = (now - waveAt) / 1100;
    for (const el of els.waves) {
      el.setAttribute("cy", (-40 + w * 300).toFixed(1));
      el.setAttribute("opacity", (!c && w >= 0 && w <= 1 ? Math.sin(w * Math.PI) * 0.7 : 0).toFixed(2));
    }
    /* the glow: brighter with the voice, a little brighter the harder it works */
    els.glow?.setAttribute("opacity", (0.45 + 0.2 * I + 0.35 * voice).toFixed(2));
  });

  /**
   * @param {PersonaState} next
   * @param {boolean} [quiet]  set it without its entrance (the first state)
   */
  const setState = (next, quiet = false) => {
    const was = state;
    state = next;
    const c = calm();
    to(spikes, next === "error" ? 1 : 0, c);
    to(sag, next === "sleeping" ? 1 : next === "error" ? 0.2 : 0, c);
    to(lean, next === "listening" ? 1 : 0, c);
    if (!followsPointer()) look(null);
    setEyes(mood(), c);
    if (arrived) setGrow();
    dirty = true;
    requestPaint();
    if (c || quiet || next === was) return;
    if (next === "done") { nod.kick(70); waveAt = performance.now() + 150; }
    if (next === "error") { shake.kick(130 + 50 * intensity); reshudder(); }
  };
  setState(first, true);

  return {
    /** @param {PersonaState} next */
    setState: (next) => setState(next),
    /** How hard it's working, 0 to 1: faster colours, a brighter glow, taller spikes. */
    setIntensity(n) { intensity = clamp01(n); dirty = true; requestPaint(); },
    /** The voice: brightens the glow when listening, opens the mouth when speaking. null lets it babble. */
    setLevel(n) { level = n == null ? null : clamp01(n); },
    /** Let the body grow out when it's at work, or keep it a lone head (drawing the body back in if it's there). */
    setBody(on) {
      wantBody = on;
      if (arrived) setGrow();
    },
    setWatch,
  };
}
