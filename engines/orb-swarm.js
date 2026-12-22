/*
  Swarm: a flock of fine grains on one ball, a couple of thousand of them. The
  ball is the same in every state, its size and how many grains there are; what
  changes is where they gather and how they fly. So it's always the same
  flock, doing something else.

  Nothing holds them in rows. They're scattered, and it's how tightly they crowd
  that makes it bright or dark: where they bunch up they run together, and where
  they thin out you see through to the ones flying round the back.

  A grain is kept as a direction from the middle, and moves by turning that
  direction, so it flies round the ball to its next place and can't cut
  through it. It's drawn out along the way it's going, the more the faster.
*/

import { drawGrains, tint } from "./orb-gpu.js";
import { TURN, chance, clamp, ease, mix, near, spread } from "./orb-math.js";

export const layers = { back: 0, goo: [] };

/* px between grains, were they even. A small ball's sit closer and are finer, or there'd be too few to make a flock */
const apart = (size) => clamp(2.4 + size * 0.01, 2.6, 4.2);
const BALL = 1.07;                                              // of the room it's given: the rest is for its voice to throw grains into

const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/* The ball leans, so what goes round it slants, and you see a little over the top. */
const LEAN = 0.38, SLANT = 0.5, [cl, sl, cs, ss] = [Math.cos(LEAN), Math.sin(LEAN), Math.cos(SLANT), Math.sin(SLANT)];
function lean(x, y, z, out) {
  const v = y * cl - z * sl;
  out[0] = x * cs - v * ss; out[1] = x * ss + v * cs; out[2] = y * sl + z * cl;
  return out;
}

/* The flock's own currents: slow swells crossing the ball. Grains slide down them and pile up in the troughs, in folds
   that drift and never repeat. Each is which way it runs (longer is finer) and how fast it goes by. */
const SWELLS = [[2.9, 1.3, -0.8, 0.9], [-1.4, 3.1, 1.2, -1.15], [0.9, -2.2, 3.0, 0.75], [-3.6, -1.7, 2.1, 1.4], [2.2, -4.1, -1.9, -1.05]];
function drift(p, t, much, out) {
  let x = 0, y = 0, z = 0;
  for (const [a, b, c, w] of SWELLS) { const g = Math.cos(a * p[0] + b * p[1] + c * p[2] + w * t); x += a * g; y += b * g; z += c * g; }
  out[0] = p[0] + x * much; out[1] = p[1] + y * much; out[2] = p[2] + z * much;
  return unit(out);
}

/* Done, they settle into a spiral, as seeds do in a sunflower, with its eye turned toward you: up to the left. */
export const EYE = unit([-0.34, 0.36, 0.87]);
const U = unit(cross([0, 1, 0], EYE)), V = cross(EYE, U);
function spiral(a, lon, out) {
  const s = Math.sin(a), c = Math.cos(a), u = s * Math.cos(lon), v = s * Math.sin(lon);
  for (let j = 0; j < 3; j++) out[j] = EYE[j] * c + U[j] * u + V[j] * v;
  return out;
}

/* and it has arms, as a galaxy does: the grains along them are big, the ones between small. It's what tells this from a plain ball of dots */
const ARMS = 5, arm = (a, lon) => mix(0.62, 1.5, smooth(-0.55, 0.75, Math.cos(ARMS * lon - 7.5 * a)));

/** The flock: how many for a ball this wide, and what each is given for life. */
export function flock(size) {
  const n = Math.round(clamp((4 * Math.PI * ((size / 2.7) * BALL) ** 2) / apart(size) ** 2, 80, 5000)), lanes = size > 110 ? 5 : size > 50 ? 4 : 3;
  const high = Array.from({ length: lanes }, (_, l) => ((l + 0.5) / lanes - 0.5) * 2.3), all = high.reduce((sum, a) => sum + Math.cos(a), 0);
  return Array.from({ length: n }, (_, i) => {
    /* a longer lane has more of them in it */
    let l = 0;
    for (let k = chance(i + 11) * all; l < lanes - 1 && (k -= Math.cos(high[l])) > 0; l++);
    const [x, y, z] = spread(i, n), wild = 1.6 / Math.sqrt(n), off = chance(i + 5) + chance(i + 17) + chance(i + 29) - 1.5;
    return {
      gap: mix(0.95, 0.58, clamp((size - 40) / 120)),                                       // how wide the eye stands open in an error: wider on a small ball, to be seen
      home: unit([x + (chance(i) - 0.5) * wild * 2, y + (chance(i + 1) - 0.5) * wild * 2, z + (chance(i + 2) - 0.5) * wild * 2]),
      a: Math.acos(1 - (2 * (i + 0.5)) / n), lon: i * 2.39996,                                 // its seat in the spiral
      lane: l, lat: high[l] + off * (chance(i + 23) < 0.14 ? 0.55 : 0.1), from: chance(i + 31) * TURN, pace: 0.75 + 0.5 * chance(i + 37),
      luck: chance(i + 41), quick: chance(i + 43),
    };
  });
}

const W = [0, 0, 0];
/** Where a grain wants to be: out becomes its direction, and it gives back how big it is and how far out, as [size, reach]. */
export function place(d, k, out) {
  const { state, t, lv, turn, voice, open } = k, c = Math.cos(turn), s = Math.sin(turn), [hx, hy, hz] = d.home;
  lean(hx * c + hz * s, hy, hz * c - hx * s, W);
  if (state === "listening") {
    /* they fly to the side the voice is on, thick there and thin round the back, and each sound runs back through them */
    const l = Math.hypot(voice[0] * 0.72, voice[1] * 0.72, 0.62), v0 = (voice[0] * 0.72) / l, v1 = (voice[1] * 0.72) / l, v2 = 0.62 / l;
    drift(W, t, 0.022, out);
    const cos = clamp(out[0] * v0 + out[1] * v1 + out[2] * v2, -1, 1), a = Math.acos(cos), side = Math.sin(a) || 1;
    const b = Math.PI * (a / Math.PI) ** (1.5 + 0.35 * lv) + (0.03 + 0.12 * lv) * Math.sin(a * 7 - t * 9), sb = Math.sin(b) / side, cb = Math.cos(b) - cos * sb;
    out[0] = out[0] * sb + v0 * cb; out[1] = out[1] * sb + v1 * cb; out[2] = out[2] * sb + v2 * cb;
    unit(out);
    return [1, 1 + 0.05 * lv * d.luck];
  }
  if (state === "thinking") {
    /* the whole flock folds over on itself: it bunches into ribbons, and they roll, split and fold into others */
    drift(W, t * 1.7, 0.062, out);
    return [1, 1];
  }
  if (state === "searching") {
    /* in lanes, racing along them, every other one the other way: as if running down lines of text */
    const way = d.lane % 2 ? 1 : -1, lon = d.from + way * t * 1.5 * d.pace, lat = d.lat + 0.07 * Math.sin(lon * 2 + d.lane * 1.9 + t);
    lean(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon), out);
    return [1.05, 1];
  }
  if (state === "speaking") {
    /* its voice throws them off the ball, some further than others, and they fall back between words */
    drift(W, t, 0.028 + 0.02 * lv, out);
    const gust = 0.5 + 0.5 * Math.sin(3.1 * out[0] - 2.3 * out[1] + t * 3.7);
    return [1 + 0.25 * lv, 0.95 + lv * (0.05 + 0.24 * d.luck ** 2 * gust)];
  }
  if (state === "done") { spiral(d.a, d.lon + turn, out); return [arm(d.a, d.lon), 1]; }
  /* error: the same spiral, but its eye won't close. It twists itself nearly shut, as a drawstring does, strains there, and slips back
     open. A few keep trying the middle on their own, and get thrown out again */
  const edge = d.gap * open, give = Math.exp(-d.a * 1.9), stray = d.luck < 0.05 ? 0.6 * (0.5 + 0.5 * Math.sin(t * (1.4 + d.quick) + d.quick * 9)) : 0;
  const a = d.a + edge * give * (1 - stray) + 0.16 * give * open * (d.quick - 0.5);
  spiral(Math.min(a, Math.PI), d.lon + turn + 2.6 * (1 - open) * give, out);
  return [arm(d.a, d.lon), 1];
}

const PER = 6;                                                  // what's sent for each: x, y, half its length, half its width, which way it lies, how solid

export function make(size) {
  const grains = flock(size), n = grains.length, at = new Float32Array(n * 3), big = new Float32Array(n), far = new Float32Array(n), going = new Float32Array(n * 2), sent = new Float32Array(n * PER), to = [0, 0, 0];
  let placed = false;
  return {
    grains, at, far,
    step(dt, k) {
      if (placed && dt <= 0) return;                            // two frames at the same instant: nothing has moved, and speed is a division by dt
      const still = !placed || dt > 1, { finger, press } = k;
      for (let i = 0; i < n; i++) {
        const d = grains[i], j = i * 3, [r, out] = place(d, k, to);
        if (press > 0.01) {                                     // they part round a pointer, still on the ball: most right under it, less and less further off, so there's no edge
          const c = clamp(to[0] * finger[0] + to[1] * finger[1] + to[2] * finger[2], -1, 1), a = Math.acos(c);
          if (a < 0.62) {
            const b = a + 0.32 * press * (1 - a / 0.62), sb = Math.sin(b) / Math.max(0.02, Math.sin(a)), cb = Math.cos(b) - c * sb;
            for (let m = 0; m < 3; m++) to[m] = to[m] * sb + finger[m] * cb;
            unit(to);
          }
        }
        if (still) { at[j] = to[0]; at[j + 1] = to[1]; at[j + 2] = to[2]; big[i] = r; far[i] = out; going[i * 2] = going[i * 2 + 1] = 0; continue; }
        /* each at its own pace, so the flock strings out as it goes. A step toward its place, put back on the ball */
        const go = ease(dt, 3.5 + 6 * d.quick), x = at[j], y = at[j + 1], opposite = x * to[0] + y * to[1] + at[j + 2] * to[2] < -0.9 ? 0.4 : 0;
        W[0] = x + (to[0] + opposite - x) * go; W[1] = y + (to[1] + opposite * 0.5 - y) * go; W[2] = at[j + 2] + (to[2] - at[j + 2]) * go;
        unit(W);
        at[j] = W[0]; at[j + 1] = W[1]; at[j + 2] = W[2];
        big[i] += (r - big[i]) * go;
        far[i] += (out - far[i]) * ease(dt, 14);
        const calm = ease(dt, 12);
        going[i * 2] += ((W[0] - x) / dt - going[i * 2]) * calm; going[i * 2 + 1] += ((W[1] - y) / dt - going[i * 2 + 1]) * calm;
      }
      placed = true;
    },
    draw(front, _back, s, k, px) {
      const dot = (px / size) * (0.3 + 0.1 * apart(size)), R = s * BALL;
      for (let i = 0; i < n; i++) {
        const j = i * 3, z = at[j + 2], m = near(z) * far[i] * R, u = going[i * 2], v = going[i * 2 + 1], fast = Math.hypot(u, v), o = i * PER;
        const r = dot * big[i] * mix(0.72, 1.08, z * 0.5 + 0.5);
        sent[o] = at[j] * m; sent[o + 1] = -at[j + 1] * m;
        sent[o + 2] = r * (1 + Math.min(1.7, fast * 1.1)); sent[o + 3] = r * (1 - Math.min(0.2, fast * 0.12));
        sent[o + 4] = fast > 0.01 ? Math.atan2(-v, u) : 0;
        /* the ones round the back are faint, and come up as they fly round to the front */
        sent[o + 5] = mix(0.2, 1, smooth(-0.25, 0.3, z)) * Math.min(1, k.born * 2);
      }
      const how = drawGrains(front, px, sent, n);
      tint(front, px, k.ink);
      return how;
    },
  };
}
