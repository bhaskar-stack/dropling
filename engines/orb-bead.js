/*
  Bead: a ball of threads, strung with fine beads. Swarm's grains go where they
  like; these never leave their thread, and it's the threads that move, into a
  different pattern for every state.

  A thread is a circle on the ball: which way its middle points, and how far along
  that the circle is. A bead is how far round its thread it sits. Every state says
  those three things its own way, and since a whole thread gets its answer at once,
  it swings to its next place in one piece.
*/

import { drawGrains, tint } from "./orb-gpu.js";
import { TURN, chance, clamp, ease, mix, near, spread } from "./orb-math.js";

export const layers = { back: 0, goo: [] };

const BALL = 1.07;
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; };

/** How many threads for a ball this wide: always even, so they can go in pairs. */
export const threads = (size) => 2 * Math.round(clamp(2.5 + size * 0.085, 5, 20));
/* px from one bead to the next along a thread: nearly touching, so it reads as a thread */
const pitch = (size) => clamp(2.1 + size * 0.004, 2.2, 3);

/** Every bead: which thread it's on, and how far round it. Longer threads have more. */
export function strung(size) {
  const count = threads(size), R = (size / 2.7) * BALL, all = [];
  for (let l = 0; l < count; l++) {
    const h = ((l + 0.5) / count) * 2 - 1, lat = Math.asin(h * 0.985), n = Math.max(6, Math.round((TURN * R * Math.max(0.5, Math.cos(lat))) / pitch(size)));
    /* its pair is the thread as far from the other end, just as long: laid along one loop, the beads of each fall between the other's.
       A small ball has too few to pair up, so there each has a loop to itself */
    const pair = size >= 100, loop = pair ? Math.min(l, count - 1 - l) / (count / 2) : l / count, between = pair && l >= count / 2 ? 0.5 / n : 0;
    for (let i = 0; i < n; i++) all.push({ l, loop, between, u: i / n, lat, h: count > 1 ? l / (count - 1) : 0, own: chance(l + 5), other: chance(l + 57), luck: chance(all.length + 3) });
  }
  return all;
}

/* a place on a circle: its middle points along a, it's lat above the ball's waist, and lon round from in front. A circle whose axis swings about says
   which way is across it, square to a; picking one here would flip as it swung past level, and throw every bead to the far side */
const U = [0, 0, 0], V = [0, 0, 0];
function round(a, lat, lon, out, across) {
  if (across) { U[0] = across[0]; U[1] = across[1]; U[2] = across[2]; unit(U); }
  else { const k = 1 / (1 + a[1]); U[0] = 1 - a[0] * a[0] * k; U[1] = -a[0]; U[2] = -a[0] * a[2] * k; }
  V[0] = U[1] * a[2] - U[2] * a[1]; V[1] = U[2] * a[0] - U[0] * a[2]; V[2] = U[0] * a[1] - U[1] * a[0];
  const s = Math.sin(lat), c = Math.cos(lat), x = c * Math.sin(lon), z = c * Math.cos(lon);
  for (let j = 0; j < 3; j++) out[j] = a[j] * s + U[j] * x + V[j] * z;
  return out;
}

const A = [0, 0, 0], B = [0, 0, 0];
const axis = (x, y, z) => { A[0] = x; A[1] = y; A[2] = z; return unit(A); };
const across = (x, y, z) => { B[0] = x; B[1] = y; B[2] = z; return B; };

/* Each state lies in a pattern of its own, so a still is enough to tell it: wound lace with a mouth, a fan, a tangle, a waveform, a ball wound even, and one torn open. */
const TEAR = 0.64, WIDE = 0.2;                                   // which threads give way in an error, and how many to either side, as parts of them all

/** Where a bead wants to be: out becomes its direction, and it gives back how big it is and how far out, as [size, reach]. */
export function place(d, k, out) {
  const { state, t, lv, turn, voice, open } = k, lon = d.u * TURN;
  if (state === "listening") {
    /* a ball of lace with a mouth turned to the voice. On a big ball they go two to a loop,
       so the lines stay close-beaded over all that way. Each loop goes once round, out from the mouth to the far side and back, so on the way out it
       slants one way and on the way home the other, and they cross all over; then the lot is wound round the way in, as water is down a drain.
       Each sound opens the mouth and winds it tighter. b is how far from the voice's side; round the back they taper off, so there's no knot */
    const go = lon + d.between * TURN, lip = 0.3 + 0.14 * lv, b = lip + (Math.PI - lip) * (0.5 - 0.5 * Math.cos(go)) ** 1.2;
    const wound = (1.5 + 1.2 * lv) * Math.exp(-1.1 * b);
    round(axis(voice[0], voice[1], 0.9), Math.PI / 2 - b, d.loop * TURN + t * 0.35 + go + wound, out, across(-voice[1], voice[0], 0));
    return [mix(1.1, 0.95, smooth(0.3, 1.5, b)) * mix(1, 0.12, smooth(2.3, 3.08, b)), 1];
  }
  if (state === "thinking") {
    /* a fan: they all stand on end, through the same two points, and close up into a sheaf that goes round the ball, as if turning something over */
    const g = d.h * Math.PI + t * 1.1, fan = g + 0.44 * Math.sin(2 * (g - t * 2.3));
    round(axis(Math.cos(fan), 0.16 * Math.cos(fan), Math.sin(fan)), 0, lon, out, across(-0.16, 1, 0));
    return [0.85, 1];
  }
  if (state === "searching") {
    /* a tangle: each on an axis of its own, all of them wandering, so they cross and slide over each other, and between them go over every part of the ball */
    const g = d.own * TURN + t * (0.35 + 0.3 * d.other), tip = d.other * 3.1 + t * 0.23, r = Math.sin(tip);
    round(axis(r * Math.cos(g), Math.cos(tip), r * Math.sin(g)), d.lat * 0.8, lon + t * 0.5, out, across(-Math.sin(g), 0, Math.cos(g)));
    return [0.95, 1];
  }
  if (state === "speaking") {
    /* a waveform: they draw in to a belt, and its voice bursts them apart into a row of waves, pinched together between one and the next. The longest threads,
       with the most beads, take the outside, so its edge is a clean line */
    const wave = Math.abs(Math.sin(lon * 3 + t * 0.9)) ** 1.2 * (0.66 + 0.34 * Math.sin(lon * 2 - t * 3.7)), much = 0.1 + (0.12 + 1.15 * lv) * wave;
    const v = d.h * 2 - 1, high = (v < 0 ? -1 : 1) * (1 - Math.abs(v)) ** 0.8;
    round(axis(0.06, 0.985, 0.14), high * much, lon, out);
    return [0.95, 1 + 0.04 * lv * wave];
  }
  /* done: all side by side, and even, a ball wound to the end */
  const off = (d.h - TEAR) / WIDE, torn = state === "error" ? 1 - off * off : 0;
  if (torn <= 0) { round(axis(0.3, 0.86, 0.42), d.lat, lon + (state === "done" ? turn : 0), out); return [state === "done" ? 1.1 : 0.95, 1]; }
  /* in an error a few of them have snapped in front, and left a tear with their loose ends hanging into it. They haul it nearly shut, strain, and it gives */
  const from = Math.atan2(Math.sin(lon), Math.cos(lon)), side = from < 0 ? -1 : 1, along = Math.abs(from) / Math.PI;
  const gap = (0.05 + (0.4 + 0.3 * d.own) * open) * Math.sqrt(torn), end = Math.exp(-((along / 0.12) ** 2));
  round(axis(0.3, 0.86, 0.42), d.lat - end * open * (0.1 + 0.3 * d.other) + 0.04 * end * Math.sin(t * 3 + d.own * 9), side * (gap + (Math.PI - gap) * along), out);
  return [1.25, 1.01 + 0.1 * end * open * d.own];
}

const PER = 6;                                                  // what's sent for each: x, y, half its length, half its width, which way it lies, how solid
const W = [0, 0, 0];

export function make(size) {
  const beads = strung(size), n = beads.length, at = new Float32Array(n * 3), big = new Float32Array(n), far = new Float32Array(n), glass = Math.round(n * 0.14), pane = Array.from({ length: glass }, (_, i) => spread(i, glass)), sent = new Float32Array((n + glass) * PER), to = [0, 0, 0];
  let placed = false;
  return {
    beads, at, far,
    step(dt, k) {
      if (placed && dt <= 0) return;
      const still = !placed || dt > 1, { finger, press } = k;
      for (let i = 0; i < n; i++) {
        const d = beads[i], j = i * 3, [r, out] = place(d, k, to);
        if (press > 0.01) {                                     // the threads part round a pointer
          const c = clamp(to[0] * finger[0] + to[1] * finger[1] + to[2] * finger[2], -1, 1), a = Math.acos(c);
          if (a < 0.62) {
            const b = a + 0.26 * press * (1 - a / 0.62), sb = Math.sin(b) / Math.max(0.02, Math.sin(a)), cb = Math.cos(b) - c * sb;
            for (let m = 0; m < 3; m++) to[m] = to[m] * sb + finger[m] * cb;
            unit(to);
          }
        }
        if (still) { at.set(to, j); big[i] = r; far[i] = out; continue; }
        /* a thread's beads keep together, each thread at its own pace */
        const go = ease(dt, 7.5 + 3.5 * d.own), x = at[j], y = at[j + 1], z = at[j + 2], opposite = x * to[0] + y * to[1] + z * to[2] < -0.9 ? 0.4 : 0;
        W[0] = x + (to[0] + opposite - x) * go; W[1] = y + (to[1] + opposite * 0.5 - y) * go; W[2] = z + (to[2] - z) * go;
        at.set(unit(W), j);
        big[i] += (r - big[i]) * go; far[i] += (out - far[i]) * ease(dt, 26);
      }
      placed = true;
    },
    draw(front, _back, s, k, px) {
      const dot = (px / size) * pitch(size) * 0.34, R = s * BALL, up = Math.min(1, k.born * 2), c = Math.cos(k.turn), v = Math.sin(k.turn);
      /* the ball itself, a faint dusting: it's there in every state, wherever the threads have gone */
      for (let i = 0; i < glass; i++) {
        const [x, y, z] = pane[i], a = x * c + z * v, b = z * c - x * v, yy = y * 0.92 - b * 0.39, zz = y * 0.39 + b * 0.92, m = near(zz) * R, o = i * PER;
        sent[o] = a * m; sent[o + 1] = -yy * m; sent[o + 2] = sent[o + 3] = dot * 0.5; sent[o + 4] = 0;
        sent[o + 5] = up * mix(0.12, 0.5, 1 - smooth(0, 0.75, Math.abs(zz)));
      }
      for (let i = 0; i < n; i++) {
        const j = i * 3, z = at[j + 2], m = near(z) * far[i] * R, o = (i + glass) * PER;
        sent[o] = at[j] * m; sent[o + 1] = -at[j + 1] * m;
        sent[o + 2] = sent[o + 3] = dot * big[i] * mix(0.72, 1.1, z * 0.5 + 0.5);
        sent[o + 4] = 0;
        sent[o + 5] = mix(0.13, 1, smooth(-0.15, 0.35, z)) * up;
      }
      const how = drawGrains(front, px, sent, n + glass);
      tint(front, px, k.ink);
      return how;
    },
  };
}
