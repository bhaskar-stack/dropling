/*
  The character: what Blob and Mascot are both made of.

  A body of one to four lobes run through the goo filter, so they melt into one
  soft shape, two eyes, a lighter sheen drop on its upper side and a soft glow
  on the floor. A seed always gives the same one (blobShape). On its own it
  does everything a Blob does: breathes, blinks, watches the pointer (eyes
  first, body leaning after, lobes swaying like jelly), goes happy on a hover
  and wide-eyed at a rush, squashes and bounces drops off its top when poked,
  fidgets when left alone, and morphs into another seed's shape.

  On top of that it can be given an act: a face, a gaze, a pose, a breath and
  goo of its own, drawn every frame. Blob has none; Mascot's states are acts,
  and setAct flows from one to the next instead of swapping.

  It can look to one side or turn its back (engines/turn.js): it twists round
  head first, and from behind there's a little tail. With its back to you it
  doesn't watch the pointer; its tail wags now and then, and more when you
  hover over it.

  Under reduced motion it holds still: no breathing, blinking, fidgeting or
  reacting, eyes ahead, facing another way at once, an act shown as its still pose, and a new seed cuts to
  the new shape. The sheen and the glow stay.
*/

import { spring, reduced, animate, requestPaint, SPRINGS } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { twist, turnTo, turnShape, within, narrow, FACING, TURN, GONE } from "./turn.js";
import { body, rhythm, morph, BODY } from "../core/body.js";

const NS = "http://www.w3.org/2000/svg";

/** The drawing box: a Blob is drawn in 100 × 100 and scaled to its size. */
export const BLOB = Object.freeze({ VIEW: 100, SHADES: [0, 10, 20, 30] });

/* big round shapes: a wide blur so lobes melt with deep, soft joins */
const BLOB_GOO = { blur: 4.2, alpha: 20, bias: -8.4, crisp: false, region: [30, 30] };
const LOBES = ["lobe0", "lobe1", "lobe2", "lobe3"];
const TOPPER = ["stem", "tip", "budL", "budR"];
const JOINS = [
  { from: "stem", to: "tip", beads: 3, taper: 0.55 },    // the antenna: a thin neck up to a drop
  { from: "stem", to: "budL", beads: 2, taper: 0.5 },    // the sprout: two leaves on short stalks
  { from: "stem", to: "budR", beads: 2, taper: 0.5 },
];
const EYE_TRAVEL = 3.4;      // how far the eyes look within the face
const LEAN_BODY = 2.2;       // how far the body leans after them
const LEAN_TOP = 4;          // and the topper, which swings furthest
const LOOK_REACH_PX = 180;   // a pointer this far away (screen px) gets the full look
const EYES = { stiffness: 320, damping: 26 };    // the eyes: quick, they lead
const LEAN = { stiffness: 70, damping: 12 };     // the body: slow and a little wobbly, it follows
const EYE_SHAPE = { stiffness: 900, damping: 44 };   // a mood or a blink: quick, no wobble
const BLINK_SHUT_MS = 90;
const MORPH_MS = 620;
const SQUASH_X = 0.16, SQUASH_Y = 0.2;               // how much a squash of 1 widens and flattens it
const POKE_KICK = 9;                                  // a poke: flat, then a few wobbles back
const HOP = { stiffness: 240, damping: 15 };
const SHAKE = { stiffness: 1400, damping: 14 };        // a shudder: a quick shiver side to side
const DROP = { stiffness: 110, damping: 9 };          // a drop bounced off the top: up, and back in
const STARTLE_PX_PER_MS = 1.4;                        // a pointer coming in this fast makes the eyes go wide
const IDLE_AFTER_MS = 3000;                           // a still pointer this long and it starts to fidget
const GLOW_OPACITY = 0.55;

/* ---- the seed ---- */

/** A string or number to 32 bits (FNV-1a), then a small fast generator (mulberry32). */
function random(seed) {
  let h = 2166136261;
  for (const ch of String(seed)) { h ^= ch.codePointAt(0) ?? 0; h = Math.imul(h, 16777619); }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * @typedef {{ x: number, y: number, r: number }} Circle
 * @typedef {object} BlobShape
 * @property {Record<string, Circle>} parts  every part, unused ones at r 0 inside the main lobe
 * @property {[Circle, Circle]} eyes
 * @property {Record<string, number>} depth  how far each part stands in front of the middle (behind it, below 0); only a turn shows it
 * @property {number} shade  how much of the muted grey is mixed into the accent, %
 * @property {"none" | "antenna" | "sprout"} topper
 * @property {number} lobes
 * @property {number} breathMs  one breath, in and out
 * @property {number} blinkSeed
 */

/**
 * The Blob a seed gives: the same one every time, on the server and in the
 * browser alike.
 * @param {string | number} seed
 * @returns {BlobShape}
 */
export function blobShape(seed) {
  const rnd = random(seed);
  const pick = rnd();
  const lobes = pick < 0.2 ? 1 : pick < 0.55 ? 2 : pick < 0.85 ? 3 : 4;
  /** @type {Record<string, Circle>} */
  const parts = {};
  const main = { x: 50, y: 58, r: 27 + rnd() * 5 };
  parts.lobe0 = main;
  /* the other lobes sit round the top and sides of the main one, so a Blob is
     tall, wide or lumpy but always sits on its bottom */
  for (let i = 1; i < 4; i++) {
    if (i >= lobes) { parts[LOBES[i]] = { x: main.x, y: main.y, r: 0 }; continue; }
    const a = ((-90 + (rnd() * 2 - 1) * 78) * Math.PI) / 180;
    const d = main.r * (0.62 + rnd() * 0.3);
    parts[LOBES[i]] = { x: main.x + Math.cos(a) * d, y: main.y + Math.sin(a) * d, r: main.r * (0.42 + rnd() * 0.24) };
  }
  const used = LOBES.slice(0, lobes).map((n) => parts[n]);
  const top = used.reduce((t, c) => (c.y - c.r < t.y - t.r ? c : t));

  /* the face: on the body's middle by weight, a little above */
  const mass = used.reduce((m, c) => ({ w: m.w + c.r * c.r, x: m.x + c.x * c.r * c.r, y: m.y + c.y * c.r * c.r }), { w: 0, x: 0, y: 0 });
  const fx = mass.x / mass.w, fy = mass.y / mass.w - main.r * 0.12 + (rnd() * 2 - 1) * 3;
  const gap = 11 + rnd() * 6, er = 4.2 + rnd() * 1.6;

  const t = rnd();
  const topper = t < 0.4 ? "none" : t < 0.75 ? "antenna" : "sprout";
  const stem = { x: top.x, y: top.y - top.r + 4, r: topper === "none" ? 0 : 5 };
  parts.stem = stem;
  const off = (deg, len, r) => {
    const a = (deg * Math.PI) / 180;
    return { x: stem.x + Math.cos(a) * len, y: stem.y + Math.sin(a) * len, r };
  };
  parts.tip = topper === "antenna" ? off(-90 + (rnd() * 2 - 1) * 25, 15 + rnd() * 4, 4.6 + rnd()) : { ...stem, r: 0 };
  parts.budL = topper === "sprout" ? off(-128 + (rnd() * 2 - 1) * 10, 15, 6) : { ...stem, r: 0 };
  parts.budR = topper === "sprout" ? off(-52 + (rnd() * 2 - 1) * 10, 14, 5.4) : { ...stem, r: 0 };
  if (topper === "none") parts.stem = { ...main, r: 0 };

  /** @type {[Circle, Circle]} */
  let eyes = [{ x: fx - gap / 2, y: fy, r: er }, { x: fx + gap / 2, y: fy, r: er }];

  /* fit it in the box: centred across, sitting on y = 92, scaled down only if it's too big */
  const all = Object.values(parts).filter((c) => c.r > 0);
  const minX = Math.min(...all.map((c) => c.x - c.r)), maxX = Math.max(...all.map((c) => c.x + c.r));
  const minY = Math.min(...all.map((c) => c.y - c.r)), maxY = Math.max(...all.map((c) => c.y + c.r));
  const k = Math.min(1, 86 / (maxX - minX), 84 / (maxY - minY));
  const cx = (minX + maxX) / 2;
  const place = (c) => ({ x: 50 + (c.x - cx) * k, y: 92 - (maxY - c.y) * k, r: c.r * k });
  for (const n in parts) parts[n] = place(parts[n]);
  eyes = [place(eyes[0]), place(eyes[1])];

  /* the other lobes stand a little in front or behind, so turning swings them round; the topper goes with the lobe
     it's on. Drawn from its own clock, so adding it changed nobody's Blob */
  const side = random(`${seed} depth`);
  /** @type {Record<string, number>} */
  const depth = Object.fromEntries(LOBES.map((n, i) => [n, i && i < lobes ? (side() < 0.5 ? -1 : 1) * (6 + side() * 8) * k : 0]));
  const under = LOBES[used.indexOf(top)];
  for (const n of TOPPER) depth[n] = depth[under];

  return {
    parts, eyes, depth, topper, lobes,
    shade: BLOB.SHADES[Math.floor(rnd() * BLOB.SHADES.length)],
    breathMs: 2600 + rnd() * 1200,
    blinkSeed: Math.floor(rnd() * 1e9),
  };
}

/**
 * The Blob at rest as plain circles (its lobes, topper and the beads between),
 * for the server to draw before the engine takes over, so the first paint is
 * already this Blob.
 * @param {Pick<BlobShape, "parts">} shape
 * @returns {Circle[]}
 */
export function blobCircles(shape) {
  const out = [];
  for (const j of JOINS) {
    const a = shape.parts[j.from], c = shape.parts[j.to];
    if (!a.r || !c.r) continue;
    for (let i = 1; i <= j.beads; i++) {
      const t = i / (j.beads + 1);
      out.push({ x: a.x + (c.x - a.x) * t, y: a.y + (c.y - a.y) * t, r: (a.r + (c.r - a.r) * t) * j.taper });
    }
  }
  for (const n of [...LOBES, ...TOPPER]) if (shape.parts[n].r > 0) out.push(shape.parts[n]);
  return out;
}

/* ---- the face, the sheen and the glow ---- */

/** @typedef {"open" | "wide" | "shut" | "happy" | "squeeze" | "worried" | "calm"} Mood */

/**
 * An eye as a short, thick stroke through three points, round at its ends and
 * bend: a tall capsule reads as an open eye, a thin arc as a happy one, a
 * chevron as a squeezed one, so a mood is the same shape bending and can flow
 * from one to the next. side is -1 for the left eye and 1 for the right, so a
 * squeeze points both chevrons inward.
 * @param {Mood} mood
 * @param {number} r  the eye's size
 * @param {-1 | 1} side
 * @returns {{ pts: number[], w: number }}  pts: x0, y0, x1, y1, x2, y2 from the eye's centre; w: the stroke's width
 */
export function eyeShape(mood, r, side) {
  const k = -side;
  switch (mood) {
    case "wide": return { pts: [0, -0.42 * r, 0, 0, 0, 0.42 * r], w: 2.25 * r };
    /* level slits, wide apart: listening, quiet and attentive */
    case "calm": return { pts: [-0.75 * r, 0, 0, 0, 0.75 * r, 0], w: 0.85 * r };
    case "shut": return { pts: [-0.8 * r, 0, 0, 0.14 * r, 0.8 * r, 0], w: 0.75 * r };
    case "happy": return { pts: [-0.85 * r, 0.32 * r, 0, -0.4 * r, 0.85 * r, 0.32 * r], w: 0.85 * r };
    case "squeeze": return { pts: [-0.55 * r * k, -0.62 * r, 0.5 * r * k, 0, -0.55 * r * k, 0.62 * r], w: 0.8 * r };
    /* narrow slits, the inner ends raised: something's wrong */
    case "worried": return { pts: [-0.75 * r, -0.32 * r * side, 0, 0, 0.75 * r, 0.32 * r * side], w: 0.9 * r };
    default: return { pts: [0, -0.25 * r, 0, 0, 0, 0.25 * r], w: 2 * r };
  }
}

/** The points of an eye's stroke at a place, for a <polyline>. */
export const eyePoints = (x, y, pts) =>
  `${(x + pts[0]).toFixed(2)},${(y + pts[1]).toFixed(2)} ${(x + pts[2]).toFixed(2)},${(y + pts[3]).toFixed(2)} ${(x + pts[4]).toFixed(2)},${(y + pts[5]).toFixed(2)}`;

/**
 * The sheen: two small drops on the main lobe's upper side that the goo joins
 * into one soft highlight, kept clear of the eyes.
 * @param {BlobShape} shape
 * @returns {Circle[]}
 */
export function blobSheen(shape) {
  const m = shape.parts.lobe0;
  return [
    { x: m.x - 0.52 * m.r, y: m.y - 0.5 * m.r, r: 0.18 * m.r },
    { x: m.x - 0.32 * m.r, y: m.y - 0.67 * m.r, r: 0.14 * m.r },
  ];
}

/**
 * The glow on the floor: an ellipse under the body, as wide as most of it.
 * @param {BlobShape} shape
 */
export function blobGlow(shape) {
  const lobes = LOBES.map((n) => shape.parts[n]).filter((c) => c.r > 0);
  const minX = Math.min(...lobes.map((c) => c.x - c.r)), maxX = Math.max(...lobes.map((c) => c.x + c.r));
  return { cx: (minX + maxX) / 2, cy: 95, rx: (maxX - minX) * 0.5, ry: 5 };
}

/* ---- one pointer listener for every character on the page ---- */

/** @type {Set<(p: { x: number, y: number } | null) => void>} */
const watchers = new Set();
const onMove = (e) => { for (const fn of watchers) fn({ x: e.clientX, y: e.clientY }); };
const onLeave = () => { for (const fn of watchers) fn(null); };
export function watchPointer(fn) {
  if (!watchers.size) {
    addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
  }
  watchers.add(fn);
  return () => {
    watchers.delete(fn);
    if (watchers.size) return;
    removeEventListener("pointermove", onMove);
    document.documentElement.removeEventListener("pointerleave", onLeave);
  };
}

/* ---- the engine ---- */

/**
 * What a character is doing beyond being itself: Mascot's states are acts.
 * Every hook is optional; a Blob has none.
 * @typedef {object} Act
 * @property {() => Mood} [mood]  its face, unless a hover or a rush of the pointer takes over an open one
 * @property {() => [number, number] | null} [gaze]  where it looks and leans (-1 to 1 each way) instead of at the pointer
 * @property {(p: Pose) => Pose} [pose]  reshapes its rest and its breath: a sag, a slump
 * @property {number} [breath]  how long a breath takes, against its own
 * @property {boolean} [fidget]  fidget when left alone (default true)
 * @property {boolean} [live]  keeps the frames coming, for something that moves on its own
 * @property {(ctx: Ctx) => Circle[]} [extras]  more goo for the body this frame
 * @property {(ctx: Ctx) => void} [paint]  draws its own things this frame
 *
 * @typedef {object} Ctx  the body as it is this frame
 * @property {number} now
 * @property {boolean} calm  reduced motion: show the still pose
 * @property {Circle} main  the main lobe
 * @property {Circle} top  the highest lobe
 * @property {number} left
 * @property {number} right
 * @property {{ x: number, y: number, r: number, k: number }} face  between the eyes as drawn, their size, and how wide the face still looks (0 once it's turned away)
 *
 * @typedef {Record<string, number[]>} Pose
 */

/**
 * The shared character: the body, the face, the sheen and the glow, and
 * everything a Blob does on its own. Blob is this with no act; Mascot plays
 * its states through setAct.
 * @param {SVGSVGElement} svg  a server-drawn still copy inside it (.{cls}-still) is hidden once this takes over
 * @param {import("../core/mount.js").Scope} scope
 * @param {{ seed: string | number, watch?: boolean, facing?: import("./turn.js").Facing, cls?: string, act?: Act }} options  cls names its layers (gk-blob-body…)
 */
export function character(svg, scope, { seed, watch = true, facing = "front", cls = "gk-blob", act: firstAct = {} }) {
  let shape = blobShape(seed);
  let act = firstAct;
  const still = svg.querySelector(`.${cls}-still`);
  if (still) scope.attr(still, "visibility", "hidden");
  const glowFilter = svg.querySelector(`.${cls}-glow`)?.getAttribute("filter");

  /* the live drawing: the glow on the floor, then everything that hops and squashes */
  const add = (parent, tag, name) => {
    const el = parent.appendChild(document.createElementNS(NS, tag));
    if (name) el.setAttribute("class", `${cls}-${name}`);
    return el;
  };
  const live = scope.append(svg, document.createElementNS(NS, "g"));
  const glow = add(live, "ellipse", "glow");
  if (glowFilter) glow.setAttribute("filter", glowFilter);
  const hopper = add(live, "g");
  const goo = ensureGooFilter("gk-blob-filter", BLOB_GOO);
  const layer = add(hopper, "g", "body");
  layer.setAttribute("filter", goo);
  const sheenLayer = add(hopper, "g", "sheen");
  sheenLayer.setAttribute("filter", goo);
  const sheenEls = [add(sheenLayer, "circle"), add(sheenLayer, "circle")];
  const tailEl = add(hopper, "path", "tail");
  const eyeLayer = add(hopper, "g", "eyes");
  const eyeEls = [add(eyeLayer, "polyline"), add(eyeLayer, "polyline")];

  /* the body: the main lobe at the joint feel; the others and the topper loose, so they sway after it like jelly */
  const fig = body(Object.fromEntries([...LOBES, ...TOPPER].map((n) => [n, {
    ...shape.parts[n], r: 1, move: n === "lobe0" ? BODY.move : BODY.loose,
  }])), { joins: JOINS });
  /* radii go in as sizes over a unit radius, so a part can grow from nothing */
  const restPose = (s) => Object.fromEntries(Object.entries(s.parts).map(([n, c]) => [n, [c.x, c.y, c.r]]));
  const shaped = (p) => (act.pose ? act.pose(p) : p);
  fig.set(shaped(restPose(shape)), { jump: true });

  /* where it looks (-1 to 1 each way): the eyes spring to it, the body leans after */
  const lookX = spring(0, EYES), lookY = spring(0, EYES);
  const leanX = spring(0, LEAN), leanY = spring(0, LEAN);
  const squash = spring(0, SPRINGS.squash), hop = spring(0, HOP), shake = spring(0, SHAKE);
  const trio = (c) => ({ x: spring(c.x, BODY.move), y: spring(c.y, BODY.move), r: spring(c.r, BODY.move) });
  const eyes = shape.eyes.map(trio);
  const sheen = blobSheen(shape).map(trio);
  let glowAt = blobGlow(shape);
  /* the turn: three angles, the head's quickest, and each part's depth, which flows when the seed changes */
  const turn = { top: spring(FACING[facing], TURN.top), mid: spring(FACING[facing], TURN.mid), low: spring(FACING[facing], TURN.low) };
  const depth = Object.fromEntries(Object.entries(shape.depth).map(([n, z]) => [n, spring(z, BODY.move)]));
  let way = 1, stance = turnShape(shape, facing);
  const wagging = spring(0, LEAN);
  /* each eye's stroke: three points and a width, all on springs, so moods and blinks flow */
  const lids = [0, 1].map(() => ({ pts: Array.from({ length: 6 }, () => spring(0, EYE_SHAPE)), w: spring(0, EYE_SHAPE) }));
  /** @param {Mood} m @param {boolean} [jump] */
  const setEyes = (m, jump = false) => lids.forEach((lid, i) => {
    const { pts, w } = eyeShape(m, shape.eyes[i].r, i ? 1 : -1);
    const go = jump ? "jump" : "set";
    pts.forEach((v, k) => lid.pts[k][go](v));
    lid.w[go](w);
  });

  /* the mood: the act's face; over an open one, hovered is happy and a rush of the pointer is wide-eyed */
  let hovered = false, startled = false;
  /** @returns {Mood} */
  const mood = () => {
    const own = act.mood?.() ?? "open";
    if (own !== "open") return own;
    return hovered ? "happy" : startled ? "wide" : "open";
  };
  const calm = () => reduced();
  setEyes(mood(), true);

  /* a breath: the lobes swell a little and rise, the topper rises with them */
  const inhale = (s) => {
    const p = restPose(s);
    for (const n of LOBES) p[n] = [p[n][0], p[n][1] - 0.9, p[n][2] * 1.04];
    for (const n of TOPPER) p[n] = [p[n][0], p[n][1] - 1.6, p[n][2]];
    return p;
  };
  /* the lean: higher parts lean further, so the body sways like jelly on its bottom */
  const lean = (p) => {
    const out = {};
    for (const n in p) {
      const k = TOPPER.includes(n) ? LEAN_TOP : LEAN_BODY * (0.6 + (92 - p[n][1]) / 55);
      out[n] = [p[n][0] + leanX.x * k, p[n][1] + leanY.x * k * 0.6, p[n][2]];
    }
    return out;
  };
  const breath = (s) => {
    const half = (s.breathMs * (act.breath ?? 1)) / 2;
    return rhythm(fig, { keys: [shaped(restPose(s)), shaped(inhale(s))], beats: [half * 0.9, half * 0.1, half * 0.9, half * 0.1], resolve: lean });
  };
  let breathing = breath(shape), moving = false, seen = true;
  let cancelMorph = () => {};
  const rest = () => (moving || !seen ? breathing.pause() : breathing.play());
  rest();

  /* an act that moves on its own (a drop circling, a mouth talking) keeps the frames coming while it's on screen */
  let ticking = false, stopTick = () => {};
  const wake = () => {
    const on = (!!act.live || facing === "away") && seen && !calm();     // from behind, the tail wags
    if (on === ticking) return;
    ticking = on;
    stopTick();
    stopTick = on ? animate(() => ticking) : () => {};
  };
  wake();
  scope.defer(() => { breathing.pause(); cancelMorph(); ticking = false; stopTick(); });

  /* blinking, on the character's own clock: now and then, and once in a while twice */
  let clock = random(shape.blinkSeed);
  const blinkOnce = (after = 0) => scope.timeout(() => {
    const m = mood();
    if (m !== "open" && m !== "wide") return;
    setEyes("shut");
    scope.timeout(() => setEyes(mood()), BLINK_SHUT_MS);
  }, after);
  const nextBlink = () => scope.timeout(() => {
    if (seen && !calm()) {
      blinkOnce();
      if (clock() < 0.18) blinkOnce(BLINK_SHUT_MS + 150);
    }
    nextBlink();
  }, 2200 + clock() * 3800);
  nextBlink();

  /* drops bounced off the top by a poke: they fly up and fall back into the body */
  /** @type {{ x: import("../core/spring.js").Spring, y: import("../core/spring.js").Spring, r: number }[]} */
  let drops = [];
  const topOf = (now) => LOBES.map((n) => now[n]).filter((c) => c.r > 0.5).reduce((a, c) => (c.y - c.r < a.y - a.r ? c : a));
  const poke = (e) => {
    if (calm() || (e.pointerType === "mouse" && e.button !== 0)) return;
    squash.kick(POKE_KICK);
    setEyes("squeeze");
    scope.timeout(() => setEyes(mood()), 420);
    const t = topOf(fig.now());
    const pair = [-1, 1].map((side) => {
      const d = { x: spring(t.x + side * 2, DROP), y: spring(t.y - t.r + 4, DROP), r: 3.4 };
      d.x.set(t.x + side * 9);
      d.y.kick(-150 - clock() * 40);
      scope.timeout(() => d.x.set(t.x + side * 3), 260);
      return d;
    });
    drops = [...drops, ...pair];
    scope.timeout(() => { drops = drops.filter((d) => !pair.includes(d)); }, 1100);
  };
  scope.on(svg, "pointerdown", poke);
  scope.on(svg, "pointerenter", () => {
    if (calm()) return;
    hovered = true;
    if (mood() === "happy") squash.kick(-4);   // a little stretch up, glad to see you
    wagging.set(1);                            // and from behind, the tail says it
    setEyes(mood());
  });
  scope.on(svg, "pointerleave", () => { hovered = false; wagging.set(0); setEyes(mood()); });

  /* watching: the direction to the pointer from the middle, full at LOOK_REACH_PX; an act's own gaze wins */
  let lastMove = 0, last = /** @type {{ t: number, d: number } | null} */ (null);
  const lookAt = (x, y, jump = false) => {
    for (const [s, v] of /** @type {const} */ ([[lookX, x], [lookY, y], [leanX, x], [leanY, y]])) {
      if (jump) s.jump(v); else s.set(v);
    }
  };
  const look = (p) => {
    if (act.gaze?.()) return;
    if (!p || calm() || !seen || facing === "away") { last = null; lookAt(0, 0); return; }
    const box = svg.getBoundingClientRect();
    const dx = p.x - (box.left + box.width / 2), dy = p.y - (box.top + box.height / 2);
    const d = Math.hypot(dx, dy) || 1, reach = Math.min(1, d / LOOK_REACH_PX);
    lookAt((dx / d) * reach, (dy / d) * reach * 0.8);
    /* a pointer rushing in from close by: eyes wide for a moment */
    const now = performance.now();
    if (last && !startled && !hovered && d < LOOK_REACH_PX * 1.5 && (last.d - d) / Math.max(1, now - last.t) > STARTLE_PX_PER_MS) {
      startled = true;
      setEyes(mood());
      scope.timeout(() => { startled = false; setEyes(mood()); }, 650);
    }
    last = { t: now, d };
    lastMove = now;
  };
  let watching = watch, unwatch = () => {};
  const setWatch = (on) => {
    watching = on;
    unwatch();
    unwatch = on ? watchPointer(look) : () => {};
    if (!on) look(null);
  };
  setWatch(watch);
  scope.defer(() => unwatch());
  const gaze = () => {
    const g = act.gaze?.();
    if (g) lookAt(g[0], g[1], calm());
    else lookAt(0, 0, calm());     // the pointer takes over again on its next move
  };
  gaze();

  /* left alone, it fidgets: looks around, hops, or bobs its antenna */
  const fidget = () => {
    const pick = clock();
    if (pick < 0.45) {
      const a = clock() * Math.PI * 2;
      lookAt(Math.cos(a) * 0.8, Math.sin(a) * 0.5);
      scope.timeout(() => { if (performance.now() - lastMove > IDLE_AFTER_MS && !act.gaze?.()) lookAt(0, 0); }, 900 + clock() * 600);
    } else if (pick < 0.8 || shape.topper === "none") {
      squash.kick(5);                                   // crouch…
      scope.timeout(() => hop.kick(-75), 110);          // …spring up…
      scope.timeout(() => squash.kick(7), 520);         // …and land with a wobble
    } else {
      for (const n of ["tip", "budL", "budR"]) fig.parts[n].y.kick(-45);
      squash.kick(-2);
    }
  };
  const nextFidget = () => scope.timeout(() => {
    if (watching && seen && !calm() && !hovered && !moving && act.fidget !== false && !act.gaze?.()
      && performance.now() - lastMove > IDLE_AFTER_MS) fidget();
    nextFidget();
  }, 2500 + clock() * 3500);
  nextFidget();

  scope.observe(new IntersectionObserver(([e]) => { seen = e.isIntersecting; rest(); wake(); })).observe(svg);

  scope.frame((now) => {
    /* the body where its springs have it, then turned: head first, the rest winding after */
    const flat = fig.now();
    const t = twist(flat.lobe0, { top: turn.top.x, mid: turn.mid.x, low: turn.low.x });
    const turned = Object.values(turn).some((a) => Math.abs(a.x % 360) > 0.01);
    /** @param {Circle} c @param {string} n */
    const place = (c, n) => (turned ? t.part(c, depth[n].x) : c);
    const at = Object.fromEntries(Object.entries(flat).map(([n, c]) => [n, place(c, n)]));
    const lobes = LOBES.map((n) => at[n]).filter((c) => c.r > 0.5);

    const sx = 1 + squash.x * SQUASH_X, sy = 1 - squash.x * SQUASH_Y;
    hopper.setAttribute("transform", `translate(${shake.x.toFixed(2)} ${hop.x.toFixed(2)}) translate(50 92) scale(${sx.toFixed(3)} ${(sy * t.stretch).toFixed(3)}) translate(-50 -92)`);

    const ox = leanX.x * LEAN_BODY, oy = leanY.x * LEAN_BODY * 0.6;
    sheen.forEach((c, i) => {
      sheenEls[i].setAttribute("cx", (c.x.x - ox * 0.8).toFixed(2));     // the light stays put as the body leans under it
      sheenEls[i].setAttribute("cy", (c.y.x - oy * 0.8).toFixed(2));
      sheenEls[i].setAttribute("r", Math.max(0, c.r.x).toFixed(2));
    });
    const seenAt = eyes.map((e) => [e.x.x + lookX.x * EYE_TRAVEL + ox * 1.4, e.y.x + lookY.x * EYE_TRAVEL * 0.8 + oy * 1.4]);
    const fx = (seenAt[0][0] + seenAt[1][0]) / 2, fy = (seenAt[0][1] + seenAt[1][1]) / 2;
    const nose = turned ? t.onFace(fx, fy, fx) : { x: fx, k: 1 };
    seenAt.forEach(([x0, y], i) => {
      let x = x0;
      if (turned) {
        const o = t.onFace(x0, y, fx);
        x = within(o.x, y, eyes[i].r.x * o.k, lobes);
        eyeEls[i].setAttribute("transform", narrow(x, o.k) ?? "");
        eyeEls[i].setAttribute("visibility", o.k < GONE ? "hidden" : "inherit");
      } else { eyeEls[i].removeAttribute("transform"); eyeEls[i].removeAttribute("visibility"); }
      eyeEls[i].setAttribute("points", eyePoints(x, y, lids[i].pts.map((s) => s.x)));
      eyeEls[i].setAttribute("stroke-width", Math.max(0, lids[i].w.x).toFixed(2));
    });

    /* the tail: wags in little bursts, and keeps on while you hover */
    const wag = calm() ? 0 : Math.sin(now / 190) * Math.max(Math.max(0, Math.sin(now / 1700)) * 0.35, wagging.x * 0.65);
    const tail = turned ? t.tail(wag) : null;
    tailEl.setAttribute("visibility", tail && tail.show > 0.01 ? "inherit" : "hidden");
    if (tail) {
      tailEl.setAttribute("d", tail.d);
      tailEl.setAttribute("stroke-width", (tail.w * (0.75 + 0.25 * tail.show)).toFixed(2));
      tailEl.setAttribute("opacity", tail.show.toFixed(3));
    }

    /** @type {Ctx} */
    const ctx = {
      now, calm: calm(), main: at.lobe0, top: topOf(at),
      left: Math.min(...lobes.map((c) => c.x - c.r)), right: Math.max(...lobes.map((c) => c.x + c.r)),
      face: { x: nose.x, y: fy, r: shape.eyes[0].r, k: nose.k },
    };
    const more = act.extras?.(ctx) ?? [];
    fig.draw(layer, { place, extra: { circles: [...(tail?.circles ?? []), ...drops.map((d) => ({ x: d.x.x, y: d.y.x, r: d.r })), ...more] } });
    act.paint?.(ctx);

    /* the glow: wider as it squashes, smaller and fainter the higher it hops */
    const lift = Math.max(0, Math.min(1, -hop.x / 40));
    glow.setAttribute("cx", (t.floor(glowAt.cx) + ox * 0.5).toFixed(2));
    glow.setAttribute("cy", glowAt.cy.toFixed(2));
    glow.setAttribute("rx", (glowAt.rx * (1 + squash.x * SQUASH_X) * (1 - lift * 0.35)).toFixed(2));
    glow.setAttribute("ry", glowAt.ry.toFixed(2));
    glow.setAttribute("opacity", (GLOW_OPACITY * (1 - lift * 0.5)).toFixed(3));
  });

  return {
    /** Become the character for another seed: lobes melt or bud, the eyes and the sheen slide over. */
    setSeed(next) {
      const s = blobShape(next);
      shape = s;
      stance = turnShape(s, facing);
      for (const n in depth) depth[n].set(s.depth[n]);
      clock = random(s.blinkSeed);
      glowAt = blobGlow(s);
      breathing.pause();
      cancelMorph();
      moving = true;
      const go = (springs, c) => { springs.x.set(c.x); springs.y.set(c.y); springs.r.set(c.r); };
      s.eyes.forEach((e, i) => go(eyes[i], e));
      blobSheen(s).forEach((c, i) => go(sheen[i], c));
      setEyes(mood());
      cancelMorph = morph(fig, lean(shaped(restPose(s))), {
        ms: MORPH_MS, melt: 0.35,
        done: () => { moving = false; breathing = breath(s); rest(); },
      });
    },
    /** Follow the pointer and fidget when left alone, or look ahead and keep still. */
    setWatch,
    /**
     * Look ahead, to one side, or turn its back: head first, the rest winding after.
     * @param {import("./turn.js").Facing} next
     */
    setFacing(next) {
      if (next === facing) return;
      facing = next;
      stance = turnShape(shape, next);
      const from = turn.top.target, to = turnTo(from, next, way);
      way = to < from ? -1 : 1;
      for (const a of Object.values(turn)) if (calm()) a.jump(to); else a.set(to);
      squash.kick(next === "away" || next === "front" ? 3 : 1.5);     // it pushes off
      if (next === "away" && !act.gaze?.()) lookAt(0, 0, calm());
      wake();
      requestPaint();
    },
    /** Do something else: a new face, gaze, pose, breath and goo, flowing in from the last. */
    setAct(next) {
      act = next;
      gaze();
      setEyes(mood(), calm());
      if (!moving) { breathing.pause(); breathing = breath(shape); rest(); }
      wake();
      requestPaint();
    },
    /**
     * A layer for an act's own things, over the body and under the eyes. goo
     * joins its shapes to each other: true for the body's own goo, or another
     * filter's url (a crisper one, say).
     * @param {string} name
     * @param {{ goo?: boolean | string }} [options]
     */
    layer(name, { goo: g = false } = {}) {
      const el = document.createElementNS(NS, "g");
      el.setAttribute("class", `${cls}-${name}`);
      if (g) el.setAttribute("filter", g === true ? goo : g);
      return hopper.insertBefore(el, eyeLayer);
    },
    eyeLayer,
    squash, hop, shake, calm,
    shape: () => shape,
    /** The shape as it stands once it has turned. */
    stance: () => stance,
  };
}
