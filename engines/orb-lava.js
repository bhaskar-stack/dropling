/*
  Lava: seven globs of fine grains in a glass ball, as in a lamp. The ball is
  always there, faint, and never changes; the lava in it does. It pools toward a
  voice, rises and sinks as it thinks, and fills the ball when it's done.

  The globs are only round places with a size. Every grain belongs to one, and is
  set down on the skin of them all together: where two globs come near, the skin
  runs from one to the other, so they swell toward each other, join, and pinch
  apart. Grains are big where the light falls and specks in the shade, as in a
  stippled drawing, and that's what makes the globs round.
*/

import { drawGrains, tint } from "./orb-gpu.js";
import { TURN, chance, clamp, ease, mix, near, spread } from "./orb-math.js";

export const layers = { back: 0, goo: [] };

export const GLOBS = 7;
const SOFT = 0.085;                                             // how near two globs come before they reach for each other
const BALL = 1.12, LIGHT = [-0.54, 0.6, 0.59];
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

const FROM = [0.62, 0.785];                                    // where it speaks from: up to the right

/** Where the globs are, and how big: x, y, z and radius for each, in a ball of radius 1. */
export function globs(k, out) {
  const { state, t, lv, voice, open, turn } = k;
  const put = (i, x, y, z, r) => { const o = i * 4; out[o] = x; out[o + 1] = y; out[o + 2] = z; out[o + 3] = r; };
  for (let i = 0; i < GLOBS; i++) {
    const own = chance(i + 3), pace = 0.8 + 0.4 * own;
    if (state === "listening") {
      /* it pools on the side the voice is on and swells with it, and small ones run down the inside of the glass into the pool, some by one side and some by the other */
      if (!i) { put(0, voice[0] * 0.36, voice[1] * 0.36, 0.06, 0.55 + 0.09 * lv); continue; }
      const u = (t * 0.11 + i / 6 + 0.07 * own) % 1, a = mix(2.9, 0.75, u) * (i % 2 ? 1 : -1), r = 0.1 + 0.07 * own, c = Math.cos(a) * 0.72, s = Math.sin(a) * 0.72, z = 0.5 * Math.sin(i * 2.2);
      const n = Math.sqrt(1 - z * z);
      put(i, (voice[0] * c - voice[1] * s) * n, (voice[1] * c + voice[0] * s) * n, z * 0.72, r * smooth(0.02, 0.17, u) * (1 - smooth(0.8, 0.95, u)));
    } else if (state === "thinking") {
      /* a lamp on full: each goes up one side and down the other, on a loop of its own, and they join and part as they pass */
      const a = t * 0.75 * pace + i * 2.4, lie = i * 0.95 + turn * 0.6;
      put(i, 0.5 * Math.cos(a) * Math.cos(lie), 0.6 * Math.sin(a), 0.5 * Math.cos(a) * Math.sin(lie), (i ? 0.23 : 0.33) + 0.06 * Math.sin(t * 0.9 + i * 2));
    } else if (state === "searching") {
      /* they go round the ball in a slanted ring, and the quick ones catch up with the slow, join, and slip on ahead */
      const a = -t * 1.5 + (i * TURN) / GLOBS + 0.42 * Math.sin(t * 1.3 + i * 2.6), x = 0.68 * Math.sin(a), z = 0.68 * Math.cos(a), y = -z * 0.42;
      put(i, x * 0.93 - y * 0.36, x * 0.36 + y * 0.93, z * 0.91, 0.21 + 0.07 * own);
    } else if (state === "speaking") {
      /* listening the other way round: it's up to the right, set back a little, and small ones break out of it and run down the inside of the glass, by one side
         and the other, coming toward you as they go. Every word swells it and pushes them on */
      if (!i) { put(0, FROM[0] * 0.38, FROM[1] * 0.38, -0.1, 0.5 + 0.11 * lv); continue; }
      const u = ((k.run ?? t * 0.16) + i / 6 + 0.07 * own) % 1, a = mix(0.6, 2.9, u) * (i % 2 ? 1 : -1), c = Math.cos(a), s = Math.sin(a), z = mix(-0.15, 0.15 + 0.5 * chance(i + 19), u), n = 0.72 * Math.sqrt(1 - z * z);
      put(i, (FROM[0] * c - FROM[1] * s) * n, (FROM[1] * c + FROM[0] * s) * n, z * 0.72, (0.11 + 0.08 * own) * smooth(0, 0.1, u) * (1 - smooth(0.78, 0.97, u)));
    } else if (state === "done") {
      /* all one, and it fills the ball */
      if (i) put(i, 0, 0, 0, 0.5); else put(0, 0, 0, 0, 0.93 + 0.008 * Math.sin(t * 1.6));
    } else {
      /* all one but for the last glob, which has floated off up to the right. It's hauled in by its neck, all but joins, and springs away again */
      const off = 0.4 + 0.36 * open, a = 0.76 + 0.07 * Math.sin(t * 1.9) * open, x = Math.cos(a), y = Math.sin(a);
      if (!i) put(0, -0.2, -0.19, 0, 0.65);
      else if (i === 1) put(1, x * off, y * off, 0.08, 0.225);
      else if (i < 4) { const u = i === 2 ? 0.62 : 0.8; put(i, x * off * u, y * off * u, 0.08, 0.13 * (1 - smooth(0.5, 0.9, open)) + 0.02); }
      else put(i, -0.2, -0.19, 0, 0.4);
    }
  }
  return out;
}

const PER = 6;                                                  // what's sent for each: x, y, half its length, half its width, which way it lies, how solid
/* px between grains when it's one whole ball, and how many lie on the glass */
const apart = (size) => clamp(2.2 + size * 0.0065, 2.4, 3.6);

export function make(size) {
  const R0 = (size / 2.7) * BALL, n = Math.round(clamp((4 * Math.PI * (R0 * 0.93) ** 2) / apart(size) ** 2, 110, 5200)), glass = Math.round(n * 0.2);
  /* the first glob has the most, being the biggest. Which grain is whose is dealt out at random, so when they're all one it's an even ball */
  const seat = new Float32Array(n * 3), home = new Float32Array(n * 3), rest = new Float32Array(n * 3), whose = new Uint8Array(n), luck = new Float32Array(n), count = Array(GLOBS).fill(0);
  for (let i = 0; i < n; i++) { const c = chance(i + 7); whose[i] = c < 0.34 ? 0 : 1 + Math.min(GLOBS - 2, Math.floor(((c - 0.34) / 0.66) * (GLOBS - 1))); count[whose[i]]++; luck[i] = chance(i + 71); }
  /* two ways to be one ball: with every grain, or, when it's failed, without the ones that have gone off with the last glob */
  const dealt = Array(GLOBS).fill(0), body = (g) => g === 0 || g > 3, left = count.reduce((sum, v, g) => sum + (body(g) ? v : 0), 0);
  let next = 0;
  for (let i = 0; i < n; i++) { home.set(spread(i, n), i * 3); if (body(whose[i])) rest.set(spread(next++, left), i * 3); seat.set(spread(dealt[whose[i]]++, count[whose[i]]), i * 3); }
  const pane = Array.from({ length: glass }, (_, i) => spread(i, glass));
  const want = new Float32Array(GLOBS * 4), is = new Float32Array(GLOBS * 4), sent = new Float32Array((n + glass) * PER), hit = [0, 0, 0, 0];
  const mine = new Float32Array(GLOBS);                         // how far each glob's grains have left it for their places on the whole ball
  let placed = false, run = 0.2;                                 // how far along the ones it lets go of are: its voice drives it, so it's counted, not read off the clock

  /* how far a place is from the skin of all the globs together, and which way is out */
  const skin = (x, y, z) => {
    let sum = 1e-12, nx = 0, ny = 0, nz = 0;
    for (let o = 0; o < GLOBS * 4; o += 4) {
      const a = x - is[o], b = y - is[o + 1], c = z - is[o + 2], d = Math.sqrt(a * a + b * b + c * c) + 1e-6, e = Math.exp(Math.min(40, (is[o + 3] - d) / SOFT));
      sum += e; nx += (a / d) * e; ny += (b / d) * e; nz += (c / d) * e;
    }
    const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    hit[0] = nx / l; hit[1] = ny / l; hit[2] = nz / l; hit[3] = -SOFT * Math.log(sum);
  };

  return {
    n, globs: is,
    step(dt, k) {
      if (!k.still) run += dt * (0.07 + 0.26 * k.lv);
      globs({ ...k, run }, want);
      const go = placed ? ease(dt, 5.5) : 1;
      for (let o = 0; o < is.length; o += 4) {
        /* one that has shrunk to nothing starts again where it's wanted, without being seen to cross the glass */
        const gone = is[o + 3] < 0.03 && want[o + 3] < 0.05;
        for (let j = 0; j < 4; j++) is[o + j] += (want[o + j] - is[o + j]) * (gone ? 1 : go);
      }
      for (let g = 0; g < GLOBS; g++) mine[g] += ((k.state === "done" || (k.state === "error" && body(g)) ? 1 : 0) - mine[g]) * (placed ? ease(dt, 4) : 1);
      placed = true;
    },
    draw(front, _back, s, k, px) {
      const dot = (px / size) * (0.26 + 0.12 * apart(size)), R = s * BALL, c = Math.cos(k.turn), v = Math.sin(k.turn), { t, lv, press, pt } = k, talk = k.w.listening + k.w.speaking;
      const up = Math.min(1, k.born * 2);
      let m = 0;
      sent.fill(0);                                                  // each grain keeps a place of its own in the list, empty while it's out of sight
      const lost = k.w.error / (k.w.error + k.w.done + 1e-6);
      const add = (x, y, z, r, solid) => { const f = near(z) * R; sent[m] = x * f; sent[m + 1] = -y * f; sent[m + 2] = sent[m + 3] = r; sent[m + 4] = 0; sent[m + 5] = solid; m += PER; };
      /* the glass: a dusting, on the ball itself */
      for (const [x, y, z] of pane) { const a = x * c + z * v, b = z * c - x * v, yy = y * 0.92 - b * 0.39, zz = y * 0.39 + b * 0.92; add(a, yy, zz, dot * 0.55, up * mix(0.16, 0.62, 1 - smooth(0, 0.75, Math.abs(zz)))); }
      for (let i = 0; i < n; i++) {
        const j = i * 3, g = whose[i], o = g * 4, f = mine[g];
        m = (glass + i) * PER;
        /* from its own glob, or for the whole ball from the middle of the first, out to the skin of them all: three steps get it there */
        const r = is[o + 3], own = r * (1 - f), e = body(g) ? is[3] * f * lost : 0, all = is[3] * f - e, a = seat[j] * own + home[j] * all + rest[j] * e, b = seat[j + 2] * own + home[j + 2] * all + rest[j + 2] * e;
        let x = mix(is[o], is[0], f) + a * c + b * v, y = mix(is[o + 1], is[1], f) + seat[j + 1] * own + home[j + 1] * all + rest[j + 1] * e, z = mix(is[o + 2], is[2], f) + b * c - a * v, deep = 0;
        for (let q = 0; q < 3; q++) { skin(x, y, z); if (!q) deep = -hit[3] * (1 - f) ** 4; const d = hit[3]; x -= hit[0] * d; y -= hit[1] * d; z -= hit[2] * d; }
        const face = hit[2];
        /* one that began deep in another glob would only pile up along the seam, so it stays under */
        if (deep > 0.13 || face < -0.12) continue;                             // round the back of its glob, where you can't see it
        /* a sound runs over the skin as a ripple */
        const wave = talk * (0.006 + 0.035 * lv) * Math.sin(Math.hypot(x - is[0], y - is[1], z - is[2]) * 15 + (k.state === "speaking" ? -1 : 1) * t * 11);
        x += hit[0] * wave; y += hit[1] * wave; z += hit[2] * wave;
        /* and behind another glob */
        let seen = 1;
        for (let h = 0; h < GLOBS * 4; h += 4) {
          const rr = is[h + 3], dx = x - is[h], dy = y - is[h + 1], in2 = rr * rr - dx * dx - dy * dy;
          if (h !== o && in2 > 0) seen = Math.min(seen, 1 - smooth(0.03, 0.1, is[h + 2] + Math.sqrt(in2) - z));
        }
        if (seen <= 0.02) continue;
        if (press > 0.01) { const dx = x - pt[0] / BALL, dy = y - pt[1] / BALL, d = Math.hypot(dx, dy); if (d < 0.5) { const push = (0.2 * press * (1 - d / 0.5) ** 1.2) / (d + 0.02); x += dx * push; y += dy * push; } }
        const lam = (hit[0] * LIGHT[0] + hit[1] * LIGHT[1] + face * LIGHT[2]) * 0.5 + 0.5, tone = k.lit > 0 ? smooth(0.25, 1, lam) : smooth(0.8, 0.05, lam);
        add(x, y, z, dot * mix(k.lit > 0 ? 0.42 : 0.58, 1.42, tone) * mix(0.88, 1.12, luck[i]), up * seen * smooth(-0.12, 0.12, face) * smooth(0.015, 0.07, r) * (1 - smooth(0.05, 0.13, deep)));
      }
      const how = drawGrains(front, px, sent, n + glass);
      tint(front, px, k.ink);
      return how;
    },
  };
}
