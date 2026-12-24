/*
  The goo body: a character made of named circles.

  Each part (a head, a hip, a hand) is a circle with springs on its position and
  its size. Parts are joined by beads, smaller circles strung along the bone
  between them, so through the goo filter a chain of circles reads as one limb
  that bends at its joints, and a narrow join reads as a neck. A pose is just a
  set of targets for the parts; the springs carry the body there, so a hand
  arrives a beat after the elbow and a swing lands with a little follow-through.

  On top of that:
  skeleton  poses written as bone angles rather than points, so a limb keeps
            its length and swings round its joint instead of sliding
  blend     the pose part-way between two others
  rhythm    plays a loop between two key poses on a beat: go, hold, come back,
            hold. A rep, a breath, a nod
  morph     flows the body from where it is into another pose. With melt, it
            gathers into one blob on the way and unfolds into the new shape,
            so a squat melts into a lunge rather than sliding into it
  buds      small drops or spikes along a part's edge, for effort, alarm or
            delight

  Reduced motion: the springs jump, a rhythm holds one still pose, and a morph
  cuts straight to its end.

  Plain JS like the rest of core: the body draws circles and lines into an SVG
  layer you give it, and the layer carries the goo filter (ensureGooFilter).
*/

import { spring, animate, reduced, SPRINGS } from "./spring.js";
import { paintAttr } from "./paint.js";

const SVG = "http://www.w3.org/2000/svg";

/* how a body moves when a part doesn't say otherwise */
export const BODY = Object.freeze({
  move: { stiffness: 240, damping: 19 },   // a joint: quick, with a touch of follow-through
  loose: { stiffness: 160, damping: 13 },  // an end (a hand, a head): trails its joint and settles after it
  size: SPRINGS.pop,                       // a part swelling or melting away: underdamped, so it ripples
});

/**
 * A pose: a target for each part it names, as [x, y] or [x, y, size], size being
 * a share of the part's own radius (0 melts it away, 1 is whole).
 * @typedef {Record<string, number[]>} Pose
 */
/** @typedef {{ x: number, y: number, r: number }} Circle */
/** @typedef {{ x1: number, y1: number, x2: number, y2: number, w: number }} Neck */
/** @typedef {{ circles: Circle[], necks: Neck[] }} Shapes */
/**
 * Some of a body, to draw in a layer of its own: a far limb in a paler tint
 * behind the rest, a muscle drawn solid inside its limb. parts names the parts
 * to take and joins the joins ("from-to"), each all of them when left out; size
 * scales every radius and grow adds px to it (a cut line round a limb is the
 * limb grown a little in the background colour, drawn under it).
 * @typedef {{ parts?: string[], joins?: string[], size?: number, grow?: number }} Pick
 */
/**
 * @typedef {object} PartSpec
 * @property {number} x
 * @property {number} y
 * @property {number} r  the part's radius when whole
 * @property {import("./spring.js").SpringOptions} [move]  its position spring
 * @property {import("./spring.js").SpringOptions} [size]  its size spring
 */
/**
 * A join between two parts: `beads` circles strung along the bone, their size
 * running from one end's to the other's times `taper` (under 1 pinches it into
 * a waist), and an optional neck line `neck` × the smaller end's radius wide.
 * @typedef {{ from: string, to: string, beads?: number, taper?: number, neck?: number }} Join
 */

/**
 * @param {Record<string, PartSpec>} spec
 * @param {{ joins?: Join[], move?: import("./spring.js").SpringOptions, size?: import("./spring.js").SpringOptions }} [options]
 */
export function body(spec, { joins = [], move = BODY.move, size = BODY.size } = {}) {
  const names = Object.keys(spec);
  /** @type {Record<string, { x: import("./spring.js").Spring, y: import("./spring.js").Spring, s: import("./spring.js").Spring, r: number }>} */
  const parts = {};
  for (const n of names) {
    const p = spec[n];
    parts[n] = { x: spring(p.x, p.move ?? move), y: spring(p.y, p.move ?? move), s: spring(1, p.size ?? size), r: p.r };
  }
  for (const j of joins) if (!parts[j.from] || !parts[j.to]) throw new Error(`body: no part "${parts[j.from] ? j.to : j.from}"`);

  /* each layer drawn into keeps its own elements, so one body can draw in several layers */
  /** @type {Map<SVGElement, { circles: SVGCircleElement[], necks: SVGLineElement[] }>} */
  const pools = new Map();

  const b = {
    names,
    parts,
    /**
     * Spring to a pose (or jump there). Parts it leaves out keep their targets.
     * @param {Pose} pose
     * @param {{ jump?: boolean }} [opts]
     */
    set(pose, { jump = false } = {}) {
      for (const n in pose) {
        const p = parts[n], v = pose[n];
        if (!p) continue;
        const go = jump ? "jump" : "set";
        p.x[go](v[0]);
        p.y[go](v[1]);
        if (v.length > 2 && p.s.target !== v[2]) p.s[go](v[2]);
      }
    },
    /** Where every part is heading, as a pose. @returns {Pose} */
    targets() {
      /** @type {Pose} */ const pose = {};
      for (const n of names) pose[n] = [parts[n].x.target, parts[n].y.target, parts[n].s.target];
      return pose;
    },
    /** Where every part is now. @returns {Record<string, Circle>} */
    now() {
      /** @type {Record<string, Circle>} */ const out = {};
      for (const n of names) {
        const p = parts[n];
        out[n] = { x: p.x.x, y: p.y.x, r: Math.max(0, p.r * p.s.x) };
      }
      return out;
    },
    /**
     * Every circle and neck to draw this frame (or the picked ones): beads
     * first, so the parts sit on top. place moves each part from where its
     * springs have it (a turn, say), and the beads follow.
     * @param {Pick} [pick]
     * @param {(c: Circle, name: string) => Circle} [place]
     * @returns {Shapes}
     */
    shapes(pick, place) {
      const at = b.now(), size = pick?.size ?? 1, grow = pick?.grow ?? 0;
      if (place) for (const n of names) at[n] = place(at[n], n);
      const r = (x) => Math.max(0, x * size + grow);
      /** @type {Circle[]} */ const circles = [];
      /** @type {Neck[]} */ const necks = [];
      for (const j of joins) {
        if (pick?.joins && !pick.joins.includes(`${j.from}-${j.to}`)) continue;
        const a = at[j.from], c = at[j.to], beads = j.beads ?? 0, taper = j.taper ?? 1;
        for (let i = 1; i <= beads; i++) {
          const t = i / (beads + 1);
          circles.push({ x: a.x + (c.x - a.x) * t, y: a.y + (c.y - a.y) * t, r: r((a.r + (c.r - a.r) * t) * taper) });
        }
        if (j.neck) necks.push({ x1: a.x, y1: a.y, x2: c.x, y2: c.y, w: r(Math.min(a.r, c.r) * j.neck) });
      }
      for (const n of pick?.parts ?? names) if (at[n]) circles.push({ ...at[n], r: r(at[n].r) });
      return { circles, necks };
    },
    /**
     * Draw into an SVG layer (the one with the goo filter), reusing its elements
     * frame to frame. pick draws only some of the body; extra adds shapes for
     * this frame only, such as buds. Colour comes from the layer: fill and
     * stroke are currentColor.
     * @param {SVGElement} layer
     * @param {{ pick?: Pick, extra?: Partial<Shapes>, place?: (c: Circle, name: string) => Circle }} [options]
     */
    draw(layer, { pick, extra, place } = {}) {
      const { circles, necks } = b.shapes(pick, place);
      if (extra?.circles) circles.push(...extra.circles);
      if (extra?.necks) necks.push(...extra.necks);
      let pool = pools.get(layer);
      if (!pool) pools.set(layer, (pool = { circles: [], necks: [] }));
      const { circles: circlePool, necks: neckPool } = pool;
      fit(neckPool, necks.length, layer, "line", (el) => {
        paintAttr(el, "stroke", "currentColor");
        el.setAttribute("stroke-linecap", "round");
        paintAttr(el, "fill", "none");
      });
      fit(circlePool, circles.length, layer, "circle", (el) => {
        paintAttr(el, "fill", "currentColor");
        paintAttr(el, "stroke", "none");
      });
      necks.forEach((k, i) => {
        const el = neckPool[i];
        paintAttr(el, "x1", k.x1.toFixed(2));
        paintAttr(el, "y1", k.y1.toFixed(2));
        paintAttr(el, "x2", k.x2.toFixed(2));
        paintAttr(el, "y2", k.y2.toFixed(2));
        paintAttr(el, "stroke-width", Math.max(0, k.w).toFixed(2));
      });
      circles.forEach((c, i) => {
        const el = circlePool[i];
        paintAttr(el, "cx", c.x.toFixed(2));
        paintAttr(el, "cy", c.y.toFixed(2));
        paintAttr(el, "r", Math.max(0, c.r).toFixed(2));
      });
    },
    /** Take the drawn elements off the page. */
    detach() {
      for (const pool of pools.values()) [...pool.circles, ...pool.necks].forEach((el) => el.remove());
      pools.clear();
    },
    /** True when every spring has come to rest. */
    get settled() {
      return names.every((n) => parts[n].x.settled && parts[n].y.settled && parts[n].s.settled);
    },
  };
  return b;
}

/** Keep a pool of one kind of element the right length; necks go under circles. */
function fit(pool, count, layer, tag, init) {
  while (pool.length < count) {
    const el = document.createElementNS(SVG, tag);
    init(el);
    if (tag === "line") layer.insertBefore(el, layer.firstChild);
    else layer.appendChild(el);
    pool.push(el);
  }
  while (pool.length > count) pool.pop().remove();
}

/* ---- skeleton: poses as angles ---- */

/**
 * Bones, each hanging off a parent at a length; the one with no parent is the
 * root. A pose for it gives the root [x, y] and every other bone [angle] or
 * [angle, size], the angle in degrees in the page's own turn (0 points right,
 * 90 down), measured on its own, not from its parent, so a pose reads as
 * where each limb points. solve() turns it into a body pose.
 *
 * pin names the part that stays put: the root's [x, y] then says where that
 * part goes rather than the root, so a planted foot stays planted while the
 * angles change around it.
 *
 * Angles blend as written, so a swing past 180 is written as 190, not -170.
 * @param {Record<string, { from?: string, length?: number }>} bones
 */
export function skeleton(bones) {
  const root = Object.keys(bones).find((n) => !bones[n].from);
  if (!root) throw new Error("skeleton: no root bone");
  for (const n in bones) if (bones[n].from && !bones[bones[n].from]) throw new Error(`skeleton: "${n}" hangs off nothing`);
  return {
    root,
    /**
     * @param {Pose} pose
     * @param {{ pin?: string }} [opts]
     * @returns {Pose}
     */
    solve(pose, { pin } = {}) {
      /** @type {Pose} */ const out = {};
      const place = (n) => {
        if (out[n]) return out[n];
        const bone = bones[n];
        if (!bone.from) return (out[n] = [0, 0, pose[n]?.[2] ?? 1]);
        const parent = place(bone.from);
        const [deg = 0, s = 1] = pose[n] ?? [];
        const a = (deg * Math.PI) / 180, len = bone.length ?? 0;
        return (out[n] = [parent[0] + Math.cos(a) * len, parent[1] + Math.sin(a) * len, s]);
      };
      for (const n in bones) place(n);
      const anchor = out[pin && out[pin] ? pin : root];
      const [x = 0, y = 0] = pose[root] ?? [];
      const dx = x - anchor[0], dy = y - anchor[1];
      for (const n in out) { out[n][0] += dx; out[n][1] += dy; }
      return out;
    },
  };
}

/* ---- blending, rhythm, morph ---- */

/** Ease in and out, so a rep starts and stops softly. */
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * The pose part-way from a to b (t from 0 to 1), part by part and number by
 * number. A part, or a number, only one of them gives is kept as it is.
 * @param {Pose} a
 * @param {Pose} b
 * @param {number} t
 * @returns {Pose}
 */
export function blend(a, b, t) {
  /** @type {Pose} */ const out = {};
  for (const n in a) {
    const u = a[n], v = b[n];
    out[n] = v ? Array.from({ length: Math.max(u.length, v.length) }, (_, i) => {
      const x = u[i] ?? v[i], y = v[i] ?? u[i];
      return x + (y - x) * t;
    }) : u.slice();
  }
  for (const n in b) if (!out[n]) out[n] = b[n].slice();
  return out;
}

/**
 * How far apart two body poses are: the mean distance their parts move. Handy
 * for deciding how much a morph should melt.
 * @param {Pose} a
 * @param {Pose} b
 */
export function poseDistance(a, b) {
  let sum = 0, n = 0;
  for (const k in a) if (b[k]) { sum += Math.hypot(a[k][0] - b[k][0], a[k][1] - b[k][1]); n++; }
  return n ? sum / n : 0;
}

/**
 * Loop between two key poses on a beat: [go, hold, come back, hold] in ms.
 * It starts in the last hold, resting on the first key, so a loop that's just
 * arrived pauses before its first rep. resolve turns a blended pose into a
 * body pose (skeleton.solve for angle poses; as-is by default).
 * Under reduced motion it holds keys[still] and doesn't tick.
 * @param {ReturnType<typeof body>} target
 * @param {{ keys: [Pose, Pose], beats: [number, number, number, number], resolve?: (p: Pose) => Pose, ease?: (t: number) => number, still?: 0 | 1 }} options
 */
export function rhythm(target, { keys, beats, resolve = (p) => p, ease = easeInOut, still = 0 }) {
  const cycle = beats[0] + beats[1] + beats[2] + beats[3];
  let elapsed = beats[0] + beats[1] + beats[2];
  /** @type {null | (() => void)} */ let stop = null;

  /** where in the rep a time falls: 0 on the first key, 1 on the second */
  const share = (ms) => {
    let t = ((ms % cycle) + cycle) % cycle;
    if (t < beats[0]) return ease(t / beats[0]);
    t -= beats[0];
    if (t < beats[1]) return 1;
    t -= beats[1];
    if (t < beats[2]) return 1 - ease(t / beats[2]);
    return 0;
  };
  const pose = () => resolve(blend(keys[0], keys[1], share(elapsed)));

  const r = {
    share: () => share(elapsed),
    /** Start (or carry on) the loop. */
    play() {
      if (reduced()) { target.set(resolve(keys[still]), { jump: true }); return; }
      if (stop) return;
      target.set(pose());
      stop = animate((dt) => {
        elapsed += dt * 1000;
        target.set(pose());
      });
    },
    /** Hold where it is; play() carries on from there. */
    pause() {
      stop?.();
      stop = null;
    },
    get playing() {
      return !!stop;
    },
  };
  return r;
}

/**
 * Flow the body from where it's heading now into another pose over ms. With
 * melt above 0 the parts gather toward the middle and swell on the way, most
 * at half-way, so it passes through one blob: 1 is a full melt. Calls done at
 * the end; returns a function that cancels it where it is. Under reduced
 * motion it cuts to the end at once.
 * @param {ReturnType<typeof body>} target
 * @param {Pose} to
 * @param {{ ms?: number, melt?: number, ease?: (t: number) => number, done?: () => void }} [options]
 */
export function morph(target, to, { ms = 700, melt = 0, ease = easeInOut, done } = {}) {
  if (reduced() || ms <= 0) {
    target.set(to, { jump: reduced() });
    done?.();
    return () => {};
  }
  const from = target.targets();
  const mid = (p) => {
    let x = 0, y = 0, n = 0;
    for (const k in p) { x += p[k][0]; y += p[k][1]; n++; }
    return n ? [x / n, y / n] : [0, 0];
  };
  const c0 = mid(from), c1 = mid(to);
  let t = 0;
  return animate((dt) => {
    t = Math.min(1, t + (dt * 1000) / ms);
    const e = ease(t), gather = melt * Math.sin(Math.PI * t);
    const cx = c0[0] + (c1[0] - c0[0]) * e, cy = c0[1] + (c1[1] - c0[1]) * e;
    const pose = blend(from, to, e);
    for (const k in pose) {
      const v = pose[k];
      v[0] += (cx - v[0]) * gather * 0.6;
      v[1] += (cy - v[1]) * gather * 0.6;
      v[2] = (v[2] ?? 1) * (1 + gather * 0.4);
    }
    target.set(pose);
    if (t < 1) return true;
    target.set(to);
    done?.();
    return false;
  });
}

/* ---- buds ---- */

/**
 * Small drops along a circle's edge, spread evenly over an arc (degrees, in
 * the page's turn: 0 right, 90 down). Each comes back with the point on the
 * edge it grows from, for a neck: a short reach with a neck reads as a spike,
 * a long reach without one as a drop budding off. Spring `reach` from 0 and
 * they grow out of the edge; back to 0 and they're swallowed.
 * @param {Circle} c
 * @param {{ count?: number, reach?: number, size?: number, from?: number, to?: number, spin?: number }} [options]
 *   reach and size are shares of the circle's radius; spin turns the whole ring
 * @returns {(Circle & { root: { x: number, y: number } })[]}
 */
export function buds(c, { count = 6, reach = 0.5, size = 0.3, from = 0, to = 360, spin = 0 } = {}) {
  const whole = Math.abs(to - from) >= 360;
  const step = count > 1 ? (to - from) / (whole ? count : count - 1) : 0;
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = ((from + spin + step * i) * Math.PI) / 180;
    const cos = Math.cos(a), sin = Math.sin(a), d = c.r * (1 + reach);
    out.push({
      x: c.x + cos * d,
      y: c.y + sin * d,
      r: c.r * size,
      root: { x: c.x + cos * c.r, y: c.y + sin * c.r },
    });
  }
  return out;
}
