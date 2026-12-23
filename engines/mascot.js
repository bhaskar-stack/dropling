/*
  Mascot: a Blob that shows what an agent is doing by how its goo behaves.

  It's the shared character (engines/character.js) playing a state, and each
  state is told by what the goo does, not by a word or an icon:

    idle       it's a Blob: breathes, blinks, watches the pointer, fidgets
    listening  leans toward the input, eyes wide, and reaches a lobe out on a
               neck like an arm; with a level, the reach pulses with the voice
    thinking   glances up and to the side while a drop buds off the top of
               its head, circles it and melts back in, again and again
    speaking   a mouth opens and closes with the level (or its own babble) and
               little drops pop off its sides as it talks
    done       gulps, wobbles, smiles with happy eyes and grows a tick of goo
               beside it; its shade brightens a step
    error      shudders, its eyes narrow to worried slits, and a drop in the
               danger red drips off its side: the one colour that isn't the
               accent
    sleeping   sags lower and wider, eyes shut, breathing slow, while bubbles
               grow off its head and float away; its shade dims a step

  Between states nothing swaps: the eyes bend from one shape to the next, the
  arm draws back in, the orbiting drops shrink away, the sag fills back up.
  Intensity (0 to 1) is how hard it's working: more drops, moving faster, and
  quicker breathing.

    const { api } = mount(svg, gooMascot, { state: "thinking", intensity: 0.6 });
    api.setState("speaking"); api.setLevel(0.8);

  Under reduced motion every state is a still pose and changes cut: the arm
  out, one drop above its head, the mouth half open, the tick drawn, the red
  drop hanging, one bubble afloat.
*/

import { narrow, GONE } from "./turn.js";
import { spring } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { character } from "./character.js";

/** @typedef {import("./character.js").Circle} Circle */
/** @typedef {import("./character.js").Mood} Mood */
/** @typedef {"idle" | "listening" | "thinking" | "speaking" | "done" | "error" | "sleeping"} MascotState */
/** @typedef {"down" | "up" | "left" | "right"} Toward */

/** @type {readonly MascotState[]} */
export const MASCOT_STATES = ["idle", "listening", "thinking", "speaking", "done", "error", "sleeping"];

/** The words for each state in a label ("Assistant, thinking"); Persona uses them too. */
/** @type {Readonly<Record<MascotState, string>>} */
export const MASCOT_WORDS = {
  idle: "ready", listening: "listening", thinking: "thinking", speaking: "speaking",
  done: "done", error: "ran into a problem", sleeping: "asleep",
};

/** @type {Readonly<Record<MascotState, Mood>>} */
export const MASCOT_MOODS = {
  idle: "open", listening: "wide", thinking: "open", speaking: "open", done: "happy", error: "worried", sleeping: "shut",
};

/* where the input is: the way the arm reaches (degrees, 0 is right, 90 down) and the eyes look.
   An input below gets an arm out to the front and down, not into the floor. */
const TOWARD = {
  down: { arm: 18, gaze: /** @type {[number, number]} */ ([0.3, 0.9]) },
  up: { arm: -62, gaze: /** @type {[number, number]} */ ([0.25, -0.9]) },
  left: { arm: 180, gaze: /** @type {[number, number]} */ ([-0.95, 0.1]) },
  right: { arm: 0, gaze: /** @type {[number, number]} */ ([0.95, 0.1]) },
};
const THINK_GAZE = /** @type {[number, number]} */ ([0.55, -0.85]);
const FLOOR = 92;
const AMOUNT = { stiffness: 150, damping: 17 };   // a state's goo growing in or drawing back
const TICK = { stiffness: 70, damping: 16 };      // the tick drawing itself, one drop after the next
const MOUTH = { stiffness: 700, damping: 40 };
const DRIP_MS = 2600, BUBBLE_MS = 3200;
/* the tick's own goo: crisper than the body's, so its drops join into a clean stroke instead of a lump */
const TICK_GOO = { blur: 1.6, alpha: 18, bias: -7, crisp: false, region: /** @type {[number, number]} */ ([30, 30]) };

const clamp01 = (n) => Math.min(1, Math.max(0, n));
/* aim a spring only when the aim changes: aiming wakes the frame loop, and a mouth at rest should let it sleep */
const to = (s, v, jump) => {
  if (jump && s.x !== v) s.jump(v);
  else if (!jump && s.target !== v) s.set(v);
};
const smooth = (t) => t * t * (3 - 2 * t);

/* ---- each state's goo, as plain circles: the engine draws them each frame, the server once at rest ---- */

/**
 * The listening arm: beads out of the body to a drop for a hand.
 * @param {Circle} main  the main lobe
 * @param {number} deg  the way it reaches
 * @param {number} reach  0 tucked in, 1 out
 * @param {number} pulse  0 to 1: how far out, with the voice
 * @returns {Circle[]}
 */
export function armCircles(main, deg, reach, pulse) {
  if (reach < 0.02) return [];
  const a = (deg * Math.PI) / 180, k = main.r / 28;
  const from = main.r * 0.6, to = from + (main.r * 0.4 + (9 + 7 * pulse) * k) * reach;
  const out = [];
  for (let i = 0; i < 6; i++) {
    const u = i / 5, d = from + (to - from) * u;
    const r = (i === 5 ? 6.6 * Math.min(1, reach * 1.4) : 6 - 2 * u) * k;
    out.push({ x: main.x + Math.cos(a) * d, y: main.y + Math.sin(a) * d, r });
  }
  return out;
}

/**
 * The thinking drops: on a flat ring round the top of the head. At the front
 * they dip into it and melt in; round the back they pass clear above it.
 * @param {Circle} top  the highest lobe
 * @param {Circle} main
 * @param {number} t  ms, or null for the still pose: one drop above the head
 * @param {number} count
 * @param {number} periodMs
 * @param {number} amount  0 to 1, as the state comes and goes
 * @returns {Circle[]}
 */
export function orbitCircles(top, main, t, count, periodMs, amount) {
  if (amount < 0.02) return [];
  const k = main.r / 28;
  const cx = top.x, cy = top.y - top.r - 8 * k, rx = main.r * 0.85, ry = main.r * 0.3;
  const out = [];
  for (let i = 0; i < (t === null ? 1 : count); i++) {
    const th = t === null ? -0.3 * Math.PI : (2 * Math.PI * t) / periodMs + (i * 2 * Math.PI) / count;
    out.push({ x: cx + Math.cos(th) * rx, y: cy + Math.sin(th) * ry, r: (6.2 + 0.8 * Math.sin(th)) * k * amount });
  }
  return out;
}

/**
 * The tick for done: drops along a check mark in a corner clear of the body,
 * appearing one after the next as it draws itself, so the goo joins them into
 * one stroke.
 * @param {number} x  where it sits: its corner
 * @param {number} y
 * @param {number} k  scale
 * @param {number} drawn  0 to 1
 * @returns {Circle[]}
 */
export function tickCircles(x, y, k, drawn) {
  if (drawn < 0.01) return [];
  const pts = [[-7.5, -0.5], [-2.2, 5.2], [9.5, -8.5]];
  const legs = [Math.hypot(5.3, 5.7), Math.hypot(11.7, 13.7)];
  const total = legs[0] + legs[1], n = 11, out = [];
  for (let i = 0; i < n; i++) {
    let s = (i / (n - 1)) * total, j = 0;
    if (s > legs[0]) { s -= legs[0]; j = 1; }
    const u = s / legs[j], [a, b] = [pts[j], pts[j + 1]];
    const grow = clamp01(drawn * (n + 2) - i);
    if (grow <= 0) break;
    out.push({ x: x + (a[0] + (b[0] - a[0]) * u) * k, y: y + (a[1] + (b[1] - a[1]) * u) * k, r: 2.6 * k * smooth(grow) });
  }
  return out;
}

/**
 * The error drip, at a point in its cycle: a drop swells on the body's side,
 * hangs, falls to the floor and spreads out to nothing.
 * @param {Circle} main
 * @param {number} u  0 to 1 through one drip
 * @param {number} amount
 * @returns {Circle[]}
 */
export function dripCircles(main, u, amount) {
  if (amount < 0.02) return [];
  const k = main.r / 28, a = (155 * Math.PI) / 180;
  const ax = main.x + Math.cos(a) * main.r * 0.9, ay = main.y + Math.sin(a) * main.r * 0.9;
  const big = 6 * k * amount;
  if (u < 0.5) {                      // swelling and sagging, still held by a neck
    const g = smooth(u / 0.5);
    return [{ x: ax, y: ay, r: 4 * k * amount * Math.min(1, g * 3) }, { x: ax - 1 * k, y: ay + 4.5 * k * g, r: big * g }];
  }
  if (u < 0.72) {                     // let go: falls, faster and faster
    const v = (u - 0.5) / 0.22, y0 = ay + 4.5 * k;
    return [{ x: ax, y: ay, r: Math.max(0, 4 * k * (1 - v * 3)) * amount }, { x: ax - 1 * k, y: y0 + (FLOOR - big * 0.7 - y0) * v * v, r: big }];
  }
  const v = (u - 0.72) / 0.28;        // a splash on the floor, spreading and drying up
  const r = big * 0.75 * (1 - smooth(v));
  return [-1, 1].map((s) => ({ x: ax - 1 * k + s * (2 + 6 * v) * k, y: FLOOR - r * 0.5, r }));
}

/**
 * A sleeping bubble, at a point in its cycle: grows on the head, lets go and
 * floats up and away, popping at the top.
 * @param {Circle} top
 * @param {number} u
 * @param {number} amount
 * @returns {Circle[]}
 */
export function bubbleCircles(top, u, amount) {
  if (amount < 0.02) return [];
  const k = top.r / 22, a = (-35 * Math.PI) / 180;
  const ax = top.x + Math.cos(a) * top.r * 0.92, ay = top.y + Math.sin(a) * top.r * 0.92;
  const big = 6.4 * k * amount;
  if (u < 0.45) {
    const g = smooth(u / 0.45);
    return [{ x: ax + Math.cos(a) * big * 0.6 * g, y: ay + Math.sin(a) * big * 0.6 * g, r: big * g }];
  }
  const v = (u - 0.45) / 0.55;
  const r = big * (1 - v * 0.35) * (v > 0.85 ? 1 - (v - 0.85) / 0.15 : 1);
  return [{ x: ax + (5 + 14 * v + Math.sin(v * 6) * 1.5) * k, y: ay - (6 + 30 * v) * k, r }];
}

/**
 * The mouth as a stroke like the eyes, but curved (the middle point pulls the
 * curve, see mouthPath): a smile for done, an opening for speaking (taller
 * the louder), and a stroke of no width otherwise.
 * @param {MascotState} state
 * @param {number} e  the eyes' size
 * @param {number} open  0 to 1, how far open when speaking
 * @returns {{ pts: number[], w: number }}
 */
export function mouthShape(state, e, open) {
  if (state === "done") return { pts: [-1.05 * e, -0.15 * e, 0, 0.85 * e, 1.05 * e, -0.15 * e], w: 0.75 * e };
  if (state === "speaking") return { pts: [-0.32 * e, 0, 0, 0.04 * e, 0.32 * e, 0], w: e * (0.55 + 1.45 * open) };
  return { pts: [-0.3 * e, 0, 0, 0, 0.3 * e, 0], w: 0 };
}

/** The mouth's curve at a place, for a <path>. */
export const mouthPath = (x, y, p) =>
  `M${(x + p[0]).toFixed(2)} ${(y + p[1]).toFixed(2)}Q${(x + p[2]).toFixed(2)} ${(y + p[3]).toFixed(2)} ${(x + p[4]).toFixed(2)} ${(y + p[5]).toFixed(2)}`;

/** Its own babble when it speaks without a level: syllables, a few words, a breath. */
export const babble = (t, intensity) => {
  const s = Math.sin(t / 95) * 0.5 + Math.sin(t / 37 + 1.3) * 0.3 + Math.sin(t / 211) * 0.4;
  return clamp01(0.45 + s * (0.45 + 0.25 * intensity)) * (Math.sin(t / 900) > -0.75 ? 1 : 0.15);
};

/* its body sags lower and wider asleep, a little lower when something's gone wrong */
const sag = (low, wide) => (p) => {
  const out = {};
  for (const n in p) out[n] = [50 + (p[n][0] - 50) * wide, FLOOR - (FLOOR - p[n][1]) * low, p[n][2]];
  return out;
};
const SLEEP_SAG = sag(0.86, 1.1), ERROR_SAG = sag(0.95, 1.03);

/**
 * Everything a state adds to the body, for the server to draw at rest (and
 * the same as the still pose under reduced motion).
 * @param {Pick<import("./character.js").BlobShape, "parts">} shape  turned, if it is (turnShape)
 * @param {MascotState} state
 * @param {Toward} toward
 */
export function mascotStill(shape, state, toward = "down") {
  const main = shape.parts.lobe0;
  const top = ["lobe0", "lobe1", "lobe2", "lobe3"].map((n) => shape.parts[n]).filter((c) => c.r > 0)
    .reduce((a, c) => (c.y - c.r < a.y - a.r ? c : a));
  const k = main.r / 28;
  const body = [
    ...(state === "listening" ? armCircles(main, TOWARD[toward].arm, 1, 0.5) : []),
    ...(state === "thinking" ? orbitCircles(top, main, null, 1, 1, 1) : []),
    ...(state === "sleeping" ? bubbleCircles(top, 0.72, 1) : []),
  ];
  return {
    body, mood: MASCOT_MOODS[state],
    drip: state === "error" ? dripCircles(main, 0.42, 1) : [],
    tick: state === "done" ? tickCircles(...tickAt(shape), k, 1) : [],
  };
}
/** where the tick sits: in whichever upper corner of the box has the most room, clear of the body so the goo leaves it a tick of its own */
const tickSpots = new WeakMap();
export const tickAt = (shape) => {
  if (tickSpots.has(shape)) return tickSpots.get(shape);
  const parts = Object.values(shape.parts).filter((c) => c.r > 0), k = shape.parts.lobe0.r / 28;
  const room = ([x, y]) => Math.min(...tickCircles(x, y, k, 1).flatMap((t) => parts.map((c) => Math.hypot(c.x - t.x, c.y - t.y) - c.r - t.r)));
  const spots = /** @type {[number, number][]} */ ([[83, 20], [17, 20], [84, 13], [16, 13], [86, 36], [14, 36]]);
  const best = spots.reduce((a, b) => (room(b) > room(a) + 1 ? b : a));
  tickSpots.set(shape, best);
  return best;
};

/* ---- the engine ---- */

/**
 * @param {SVGSVGElement} svg
 * @param {import("../core/mount.js").Scope} scope
 * @param {{ seed: string | number, state?: MascotState, intensity?: number, level?: number | null, toward?: Toward, watch?: boolean, facing?: import("./turn.js").Facing }} options
 */
export function gooMascot(svg, scope, { seed, state: first = "idle", intensity = 0.5, level = null, toward = "down", watch = true, facing = "front" }) {
  let state = first, breathAt = intensity;
  /* each state's goo comes in and draws back on its own spring, so a change flows */
  const amounts = Object.fromEntries(["reach", "orbit", "drip", "bubble"].map((n) => [n, spring(0, AMOUNT)]));
  const tick = spring(0, TICK), tickX = spring(0, AMOUNT), tickY = spring(0, AMOUNT);
  const mouth = { pts: Array.from({ length: 6 }, () => spring(0, MOUTH)), w: spring(0, MOUTH) };
  const born = performance.now();
  /** @type {{ t: number, side: number }[]} */
  let pops = [];
  let lastPop = 0, popSide = 1;

  /** @returns {import("./character.js").Act} */
  const actFor = (s) => ({
    mood: () => MASCOT_MOODS[s],
    gaze: s === "listening" ? () => TOWARD[toward].gaze : s === "thinking" ? () => THINK_GAZE
      : s === "error" ? () => [0, 0.45] : s === "sleeping" ? () => [0.15, 0.55] : undefined,
    pose: s === "sleeping" ? SLEEP_SAG : s === "error" ? ERROR_SAG : undefined,
    breath: s === "sleeping" ? 1.9 : 1.25 - 0.5 * breathAt,
    fidget: s === "idle",
    live: s !== "idle" && s !== "done",
    extras, paint,
  });

  const c = character(svg, scope, { seed, watch, facing, cls: "gk-mascot", act: actFor(state) });
  const dripLayer = c.layer("drip", { goo: true });
  const dripEls = [0, 1].map(() => dripLayer.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "circle")));
  const tickLayer = c.layer("tick", { goo: ensureGooFilter("gk-mascot-tick", TICK_GOO) });
  const tickEls = Array.from({ length: 11 }, () => tickLayer.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "circle")));
  const mouthEl = c.eyeLayer.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "path"));

  /** @param {import("./character.js").Ctx} ctx */
  function extras(ctx) {
    const { main, top, now } = ctx, t = now - born;
    const k = main.r / 28;
    const pulse = ctx.calm ? 0.5 : level ?? (0.5 + 0.5 * Math.sin(t / 420)) * (0.4 + 0.6 * intensity);
    const out = [
      ...armCircles(main, TOWARD[toward].arm, amounts.reach.x, pulse),
      ...orbitCircles(top, main, ctx.calm ? null : t, 1 + Math.round(intensity * 2), 2400 - 1100 * intensity, amounts.orbit.x),
      ...bubbleCircles(top, ctx.calm ? 0.72 : (t % BUBBLE_MS) / BUBBLE_MS, amounts.bubble.x),
    ];
    /* speaking: little drops pop off its sides on the loud syllables, more of them the harder it works */
    if (state === "speaking" && !ctx.calm) {
      const lv = level ?? babble(t, intensity);
      if (lv > 0.62 && now - lastPop > 560 - 320 * intensity) { lastPop = now; popSide = -popSide; pops.push({ t: now, side: popSide }); }
    }
    pops = pops.filter((p) => now - p.t < 650);
    for (const p of pops) {
      const age = now - p.t;
      out.push({
        x: main.x + p.side * (main.r * 0.66 + age * 0.022 * k),
        y: main.y - main.r * 0.42 - age * 0.034 * k + age * age * 0.00004 * k,
        r: 5.6 * k * (1 - age / 650) ** 0.7,
      });
    }
    return out;
  }

  /** @param {import("./character.js").Ctx} ctx */
  function paint(ctx) {
    const { main, face, now } = ctx, t = now - born;
    const d = dripCircles(main, ctx.calm ? 0.42 : (t % DRIP_MS) / DRIP_MS, amounts.drip.x);
    /* the tick keeps to the corner with the most room, so it moves over if it turns round while it's out */
    const spot = tickAt(c.stance()), out = tick.x > 0.02 && !ctx.calm;
    [tickX, tickY].forEach((s, i) => { if (s.target !== spot[i]) { if (out) s.set(spot[i]); else s.jump(spot[i]); } });
    const tk = tickCircles(tickX.x, tickY.x, main.r / 28, ctx.calm ? (state === "done" ? 1 : 0) : clamp01(tick.x));
    const place = (els, cs) => els.forEach((el, i) => {
      const cc = cs[i] ?? { x: 0, y: 0, r: 0 };
      el.setAttribute("cx", cc.x.toFixed(2));
      el.setAttribute("cy", cc.y.toFixed(2));
      el.setAttribute("r", cc.r.toFixed(2));
    });
    place(dripEls, d);
    place(tickEls, tk);
    const open = ctx.calm ? 0.5 : level ?? babble(t, intensity);
    const m = mouthShape(state, face.r, open);
    m.pts.forEach((v, i) => to(mouth.pts[i], v, ctx.calm));
    to(mouth.w, m.w, ctx.calm);
    mouthEl.setAttribute("d", mouthPath(face.x, face.y + face.r * 2.3, mouth.pts.map((s) => s.x)));
    mouthEl.setAttribute("transform", narrow(face.x, face.k) ?? "");
    mouthEl.setAttribute("visibility", face.k < GONE ? "hidden" : "inherit");
    mouthEl.setAttribute("stroke-width", Math.max(0, mouth.w.x).toFixed(2));
  }

  /* the error shivers again now and then while it lasts */
  const reshudder = () => scope.timeout(() => {
    if (state === "error" && !c.calm()) c.shake.kick(60 + 40 * intensity);
    if (state === "error") reshudder();
  }, 3000);

  /**
   * @param {MascotState} next
   * @param {boolean} [quiet]  set it without the entrance (the first state)
   */
  const setState = (next, quiet = false) => {
    const was = state;
    state = next;
    const calm = c.calm();
    const go = calm ? "jump" : "set";
    amounts.reach[go](next === "listening" ? 1 : 0);
    amounts.orbit[go](next === "thinking" ? 1 : 0);
    amounts.drip[go](next === "error" ? 1 : 0);
    amounts.bubble[go](next === "sleeping" ? 1 : 0);
    if (next !== "done") tick[go](0);
    c.setAct(actFor(next));
    if (calm || quiet || next === was) { if (next === "done") tick.jump(1); return; }
    if (next === "done") {
      /* a gulp: stretched up, then down with a wobble and a little hop; the tick draws itself after */
      c.squash.kick(-7);
      scope.timeout(() => { c.squash.kick(10); c.hop.kick(-38); }, 170);
      scope.timeout(() => { if (state === "done") tick.set(1); }, 330);
    } else if (next === "error") {
      c.shake.kick(110 + 50 * intensity);
      reshudder();
    } else if (next === "listening") {
      c.squash.kick(-3);
    } else if (next === "sleeping") {
      c.squash.kick(3);
    }
  };
  setState(first, true);

  return {
    /** @param {MascotState} next */
    setState: (next) => setState(next),
    /** How hard it's working, 0 to 1: more drops, faster, and quicker breathing. */
    setIntensity(n) {
      intensity = clamp01(n);
      /* the breath only changes on a real step, so a slider dragged across it doesn't keep restarting it */
      if (Math.abs(intensity - breathAt) >= 0.15) { breathAt = intensity; c.setAct(actFor(state)); }
    },
    /** The voice: drives the mouth when speaking and the reach when listening. null lets it babble on its own. */
    setLevel(n) { level = n == null ? null : clamp01(n); },
    /** @param {Toward} to  where the input is */
    setToward(to) { toward = to; c.setAct(actFor(state)); },
    setSeed: c.setSeed,
    setWatch: c.setWatch,
    setFacing: c.setFacing,
  };
}
