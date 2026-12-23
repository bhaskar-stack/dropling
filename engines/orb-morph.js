/*
  One orb becoming another, with the same grains.

  Six of the orbs are nothing but grains, and by the time they're drawn they
  all come to the same thing: a list of small ellipses, each with a place, a
  size and how solid it is. So one can turn into another without anything
  being swapped: each grain leaves its place in the old orb and flies to a
  place in the new one.

  Which goes where is settled by lining both up the same way, in rings from the
  middle out and round each ring, so neighbours stay neighbours and none has
  to cross the whole ball. The new one hardly ever has as many grains as the
  old. When it has more, some split in two on the way; when it has fewer, some
  land on another and run together, as drops do.

  They don't all go at once. It runs through them like a pour, from the upper
  left, and each swings a little round the middle on its way, drawn out along
  its path while it's quick. The new orb is already moving when they set off,
  and they fly to where it is, not where it was, so there's no moment when they
  land and it starts: by the last one, it's simply the new orb.
*/

import { chance, clamp, mix } from "./orb-math.js";

export const PER = 6;                                           // for each grain: x, y, half its length, half its width, which way it lies, how solid
export const TAKES = 1.35;                                      // seconds, from the first setting off to the last landing
const WAIT = 0.4;                                               // how much of that the last one waits before it goes
const FAINT = 0.02;                                             // fainter than this it can't be seen, so it has nowhere to go from or to

/**
 * Somewhere for an orb to draw its grains to be taken, instead of on the page.
 * @returns {{ takes: true, list: Float32Array | null, n: number, busy?: object | null }}
 */
export const taker = () => ({ takes: true, list: null, n: 0, busy: null });

/** Every grain that can be seen, in rings from the middle out, and round each ring. */
export function ranked(list, n, rings) {
  const seen = [];
  for (let i = 0; i < n; i++) if (list[i * PER + 5] > FAINT) seen.push(i);
  const out = new Float32Array(n), round = new Float32Array(n);
  for (const i of seen) { const x = list[i * PER], y = list[i * PER + 1]; out[i] = x * x + y * y; round[i] = Math.atan2(y, x); }
  seen.sort((a, b) => out[a] - out[b]);
  const all = [];
  for (let r = 0; r < rings; r++) {
    const ring = seen.slice(Math.round((seen.length * r) / rings), Math.round((seen.length * (r + 1)) / rings));
    all.push(...ring.sort((a, b) => round[a] - round[b]));
  }
  return all;
}

/**
 * Who goes where: as many flights as whichever has more, each from a grain of the old one to a grain of the new.
 * @param {Float32Array} old  a copy of its own: the flights set off from it
 * @param {number} m
 * @param {Float32Array} next
 * @param {number} n
 */
export function pairs(old, m, next, n) {
  const few = Math.max(1, Math.min(m, n)), rings = Math.max(1, Math.round(Math.sqrt(few / Math.PI) / 1.5));
  const a = ranked(old, m, rings), b = ranked(next, n, rings), many = a.length && b.length ? Math.max(a.length, b.length) : 0;
  const from = new Uint32Array(many), to = new Uint32Array(many), late = new Float32Array(many), own = new Float32Array(many);
  /* one of those sharing a grain is that grain; the rest come out of it, or run into it */
  const splits = new Uint8Array(many), joins = new Uint8Array(many), taken = new Uint8Array(n);
  let wide = 1;
  for (const i of a) wide = Math.max(wide, Math.hypot(old[i * PER], old[i * PER + 1]));
  for (let i = 0; i < many; i++) {
    const p = Math.floor((i * a.length) / many), q = Math.floor((i * b.length) / many);
    from[i] = a[p]; to[i] = b[q]; taken[b[q]] = 1;
    splits[i] = i && p === Math.floor(((i - 1) * a.length) / many) ? 1 : 0;
    joins[i] = i && q === Math.floor(((i - 1) * b.length) / many) ? 1 : 0;
    own[i] = chance(i + 11);
    const x = old[a[p] * PER] / wide, y = old[a[p] * PER + 1] / wide;
    late[i] = WAIT * clamp(0.72 * (0.5 + 0.36 * x + 0.36 * y) + 0.28 * own[i]);
  }
  return { old, many, from, to, late, own, splits, joins, taken, sent: new Float32Array((many + n) * PER), last: null };
}

const soft = (v) => v * v * (3 - 2 * v);                        // sets off and lands without a jolt, but doesn't dawdle

/**
 * Where every grain is, part way.
 * @param {ReturnType<typeof pairs>} plan
 * @param {Float32Array} next  the new orb as it is this frame
 * @param {number} n
 * @param {number} p  0 to 1, the whole way
 * @param {number} dt  seconds since the last time, for how fast each is going
 * @returns {number} how many are in plan.sent
 */
export function fly(plan, next, n, p, dt) {
  const { old, many, from, to, late, own, splits, joins, taken, sent } = plan, was = plan.last;
  const now = (plan.last ??= new Float32Array(many * 2));
  for (let i = 0; i < many; i++) {
    const a = from[i] * PER, b = to[i] * PER, o = i * PER, q = clamp((p - late[i]) / (1 - WAIT)), e = soft(q), mid = Math.sin(Math.PI * e);
    /* round the middle as it goes, and out a little, so they pour and don't just slide across */
    const swing = mid * (0.3 + 0.35 * own[i]), out = 1 + mid * (0.02 + 0.09 * own[i]), c = Math.cos(swing) * out, s = Math.sin(swing) * out;
    const x0 = mix(old[a], next[b], e), y0 = mix(old[a + 1], next[b + 1], e), x = x0 * c - y0 * s, y = x0 * s + y0 * c;
    sent[o] = x; sent[o + 1] = y;
    const width = mix(old[a + 3], next[b + 3], e), end = q < 0.5 ? a : b, its = q < 0.5 ? old : next;
    /* as long as it was, or will be, at either end; between, drawn out by its speed */
    let long = mix(old[a + 2] / Math.max(0.01, old[a + 3]), next[b + 2] / Math.max(0.01, next[b + 3]), e), lies = its[end + 4];
    if (was && dt > 0 && mid > 0.02) {
      const vx = x - now[i * 2], vy = y - now[i * 2 + 1], pull = mid * Math.min(1.5, Math.hypot(vx, vy) / dt / (width * 90 + 1));
      if (pull > long - 1) { long = 1 + pull; lies = Math.atan2(vy, vx); }
    }
    now[i * 2] = x; now[i * 2 + 1] = y;
    sent[o + 2] = width * long; sent[o + 3] = width; sent[o + 4] = lies;
    sent[o + 5] = mix(old[a + 5], next[b + 5], e) * (splits[i] ? clamp(e * 12) : 1) * (joins[i] ? clamp((1 - e) * 12) : 1);
  }
  /* and the ones that weren't in sight when it began, but are coming round into view */
  let m = many * PER;
  const come = soft(clamp((p - 0.6) / 0.4));
  if (come > 0) for (let i = 0; i < n; i++) {
    if (taken[i] || next[i * PER + 5] <= FAINT) continue;
    for (let j = 0; j < PER; j++) sent[m + j] = next[i * PER + j];
    sent[m + 5] *= come;
    m += PER;
  }
  return m / PER;
}
