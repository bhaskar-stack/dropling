/*
  Shell: a ball in plates, like a tortoise's, each drawn as rings of fine grains
  that follow its own edge. Under them is a core of the same grains. It comes
  apart to work and shuts when it's sure. When it fails, the bottom half drops
  and hangs from the top by a neck of the core; it hauls itself up, nearly
  shuts, and drops again.

  The plates are the ball cut halfway between scattered points, so shut, they
  meet all round with only a seam between. Their corners are rounded, more
  so toward the middle, which is what makes them look grown and not cut.
*/

import { drawGrains, tint } from "./orb-gpu.js";
import { TURN, chance, clamp, ease, mix, near, seen, spread } from "./orb-math.js";

export const layers = { back: 0, goo: [] };

const LIGHT = [-0.54, 0.6, 0.59], CORE = 0.6;
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };

/** The ball cut into n plates: each its middle, the ones it could touch, and how far its edge is from the middle, any way you go. */
export function plates(n) {
  /* nudged off even, so some are broad and some are small: all alike, they'd be a football's */
  const middles = Array.from({ length: n }, (_, i) => unit(spread(i, n).map((v, j) => v + (chance(i * 3 + j + 11) - 0.5) * 1.5 / Math.sqrt(n))));
  return middles.map((c) => {
    const a = unit([-c[2], 0, c[0]]), b = [c[1] * a[2] - c[2] * a[1], c[2] * a[0] - c[0] * a[2], c[0] * a[1] - c[1] * a[0]];
    const edges = middles.filter((o) => o !== c).map((o) => { const d = o.map((v, j) => v - c[j]), x = dot(d, a), y = dot(d, b), l = Math.hypot(x, y); return { x: x / l, y: y / l, far: -dot(d, c) / l, d }; })
      .filter((e) => e.far > 0 && e.far < 3);
    /* to the nearest edge this way; with a lower "sharp" it cuts the corners */
    const reach = (angle, sharp) => {
      let sum = 0;
      for (const e of edges) { const v = (Math.cos(angle) * e.x + Math.sin(angle) * e.y) / e.far; if (v > 0) sum += v ** sharp; }
      return sum ** (-1 / sharp);
    };
    /** A place on the ball, from one on a flat sheet laid against the plate's middle. */
    const on = (x, y) => unit(c.map((v, j) => v + a[j] * x + b[j] * y));
    return { c, edges, reach, on };
  });
}

/** The grains of one plate: rings from its edge in, "gap" apart. Each is a place on the ball, and how far in it is, 0 at the edge to 1. */
export function rings(plate, gap, seam) {
  const out = [], turns = 160;
  let mean = 0;
  for (let i = 0; i < turns; i++) mean += plate.reach((i / turns) * TURN, 14) / turns;
  const many = Math.max(1, Math.round((mean - seam) / (gap * 1.18)));
  for (let r = 0; r < many; r++) {
    const f = r / many, big = (1 - seam / mean) * (1 - f), sharp = mix(16, 4, f);
    const line = Array.from({ length: turns + 1 }, (_, i) => { const a = (i / turns) * TURN, l = plate.reach(a, sharp) * big; return [Math.cos(a) * l, Math.sin(a) * l]; });
    const along = [0];
    for (let i = 1; i <= turns; i++) along.push(along[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    const count = Math.max(1, Math.round(along[turns] / (gap * 0.86)));
    for (let i = 0, j = 0; i < count; i++) {
      const at = ((i + (r % 2) / 2) / count) * along[turns];
      while (j < turns - 1 && along[j + 1] < at) j++;
      const k = (at - along[j]) / (along[j + 1] - along[j] || 1);
      out.push({ q: plate.on(mix(line[j][0], line[j + 1][0], k), mix(line[j][1], line[j + 1][1], k)), in: f });
    }
  }
  return out;
}

const PER = 6;                                                  // what's sent for each: x, y, half its length, half its width, which way it lies, how solid
/* px between grains */
const apart = (size) => clamp(2.1 + size * 0.0062, 2.3, 3.5);

export function make(size) {
  const R0 = size / 2.7, gap = apart(size) / R0, many = size > 130 ? 22 : size > 50 ? 15 : 9;
  const all = plates(many).map((p, i) => ({ ...p, i, up: p.c[1] > 0, grains: rings(p, gap, gap * 0.95), open: 0, side: [0, 0, 0], turn: 0, at: p.c, off: [0, 0, 0], walls: p.edges.map((e) => e.d), wide: 0 }));
  for (const p of all) { p.rim = p.grains.filter((g) => g.in === 0); p.wide = Math.min(...p.rim.map((g) => dot(g.q, p.c))) - 0.01; }
  const heart = Math.round(clamp((4 * Math.PI * (CORE * R0) ** 2) / (apart(size) * 1.12) ** 2, 50, 1700)), core = Array.from({ length: heart }, (_, i) => spread(i, heart));
  const sent = new Float32Array((heart + all.reduce((n, p) => n + p.grains.length + p.rim.length * 2, 0)) * PER);
  let twist = 0;

  /* how far out a plate is, from where it sits */
  const opened = (p, k) => {
    if (k.state === "speaking") return 0.13 + (0.04 + 0.2 * chance(p.i + 5)) * k.lv + 0.035 * Math.sin(k.t * 3 + p.i * 2.4);   // each word blows them all out, some further than others
    if (k.state === "error") return p.up ? 0 : 0.035 * k.open;     // the half that dropped is shaken a little loose
    return { listening: 0.02, thinking: 0.025, searching: 0.015, done: 0 }[k.state];
  };
  /* where they part, and how wide: the plates round that place draw back from it and lift, and the core shows through */
  const breach = { at: [0, 0, 1], wide: 0 };
  const parted = (k) => {
    if (k.state === "listening") { breach.at = unit([k.voice[0], k.voice[1], 0.75]); breach.wide = 0.16 + 0.19 * k.lv; }   // open to the voice, wider the louder it is
    else if (k.state === "searching") { const a = k.t * 1.25; breach.at = unit([Math.sin(a) * 0.85, Math.sin(a * 1.7 + 0.6) * 0.62, 0.55 + 0.25 * Math.cos(a)]); breach.wide = 0.3; }   // looking in one place, then the next
    else breach.wide = 0;
    return breach;
  };

  return {
    sent,
    step(dt, k) {
      /* thinking, the two halves turn against each other; after, they go on round to where they fit */
      twist = k.still ? 0.5 * k.w.thinking : twist + dt * 1.15 * k.w.thinking;
      if (!k.still) twist += (Math.round(twist / TURN) * TURN - twist) * ease(dt, 3 * (1 - k.w.thinking));
      const quick = k.state === "speaking" || k.state === "listening" ? 15 : 6.5;
      const g = parted(k);
      for (const p of all) {
        p.turn = k.turn + (p.up ? twist : -twist);
        p.at = seen(p.c, p.turn);
        p.open += (opened(p, k) - p.open) * ease(dt, quick);
        /* plates slide out from under a pointer, and what's inside looks up at it */
        let x = 0, y = 0, z = 0;
        for (const [to, wide] of [[g.at, g.wide], [k.finger, 0.32 * k.press]]) {
          if (wide < 0.005) continue;
          const c = dot(p.at, to), l = Math.sqrt(Math.max(1e-4, 1 - c * c)), by = wide * smooth(0.1, 0.85, c), lift = by * 0.35;
          x += ((p.at[0] - to[0] * c) / l) * by + p.at[0] * lift;
          y += ((p.at[1] - to[1] * c) / l) * by + p.at[1] * lift;
          z += ((p.at[2] - to[2] * c) / l) * by + p.at[2] * lift;
        }
        const go = ease(dt, k.state === "listening" ? 14 : 8);
        p.side[0] += (x - p.side[0]) * go; p.side[1] += (y - p.side[1]) * go; p.side[2] += (z - p.side[2]) * go;
      }
    },
    draw(front, _back, s, k, px) {
      const grain = (px / size) * (0.27 + 0.125 * apart(size)), up = Math.min(1, k.born * 2), { t, lv } = k, R = 0.98 - 0.1 * k.w.thinking - 0.16 * k.w.error - 0.1 * (k.w.listening + k.w.speaking) - 0.05 * k.w.searching;
      const lift = 0.2 * k.w.thinking * (1 + 0.12 * Math.sin(t * 2.6));
      /* dropped: the top half goes up a little, relieved of it, and the bottom swings from it */
      const drop = k.open * k.w.error, rise = 0.16 * drop, fall = -0.36 * drop, sway = drop * (0.1 + 0.07 * Math.sin(t * 2.1));
      const ct = Math.cos(-sway * 0.3), st = Math.sin(-sway * 0.3), cb = Math.cos(sway), sb = Math.sin(sway);
      let m = 0, seat = 0;
      sent.fill(0);                                                  // each grain keeps a place of its own in the list, empty while it's out of sight
      const add = (x, y, z, r, solid) => { const f = near(z) * s; sent[m] = x * f; sent[m + 1] = -y * f; sent[m + 2] = sent[m + 3] = r; sent[m + 4] = 0; sent[m + 5] = solid; m += PER; };
      const lamp = (x, y, z) => { const v = (x * LIGHT[0] + y * LIGHT[1] + z * LIGHT[2]) * 0.5 + 0.5; return k.lit > 0 ? smooth(0.22, 0.98, v) : smooth(0.82, 0.05, v); };

      /* the plates as they stand this frame: where each has gone, and its walls turned with it, to tell what it hides */
      const room = Math.max(0.05, 1.27 - R - 0.42 * drop - 0.8 * lift);                 // it can come apart as far as the canvas goes, and no further
      const stood = all.map((p) => {
        const go = p.at.map((v, j) => v * p.open + p.side[j]), far = Math.hypot(...go), kept = far > 1e-4 ? (room * Math.tanh(far / room)) / far : 1;
        const off = [go[0] * kept, go[1] * kept + (p.up ? lift : -lift), go[2] * kept];
        return { p, off, walls: p.walls.map((w) => seen(w, p.turn)) };
      });
      const place = (q, o) => { const x = q[0] * R + o.off[0], y = q[1] * R + o.off[1], c = o.p.up ? ct : cb, v = o.p.up ? st : sb; return [x * c - y * v, x * v + y * c + (o.p.up ? rise : fall), q[2] * R + o.off[2]]; };
      /* whether a plate nearer than this has it covered: looked straight at, so it can be worked out from the plate's own ball */
      const covered = (x, y, z, own) => {
        for (const o of stood) {
          if (o === own) continue;
          const c = o.p.up ? ct : cb, v = o.p.up ? st : sb, yy = y - (o.p.up ? rise : fall), a = (x * c + yy * v - o.off[0]) / R, b = (yy * c - x * v - o.off[1]) / R, in2 = 1 - a * a - b * b;
          if (in2 <= 0) continue;
          const f = Math.sqrt(in2);
          if (f * R + o.off[2] < z + 0.012 || a * o.p.at[0] + b * o.p.at[1] + f * o.p.at[2] < o.p.wide) continue;
          let inside = true;
          for (const w of o.walls) if (a * w[0] + b * w[1] + f * w[2] > 0) { inside = false; break; }
          if (inside) return true;
        }
        return false;
      };

      /* the core. Dropped, it's drawn out into a neck between the halves, thin in the middle */
      const swell = CORE * (1 + 0.2 * lv * (k.w.speaking + k.w.listening) + 0.08 * (k.w.searching + k.w.thinking) - 0.05 * drop), spin = -k.turn * 1.4 - t * 0.25;
      for (const g of core) {
        m = seat++ * PER;
        const v = g[1], pull = smooth(-0.5, 0.5, v), thin = 1 - 0.72 * drop * Math.exp(-((v / 0.34) ** 2)), tilt = 0.42 * (1 - 0.75 * drop);
        let [x, y, z] = seen([g[0] * swell * thin, v * swell, g[2] * swell * thin], spin, tilt);
        const nz = z / swell;
        if (nz < -0.05) continue;
        y += mix(fall, rise, pull) * 1.05; x += sway * 0.35 * (1 - pull) * 1.6;
        if (covered(x, y, z, null)) continue;
        add(x, y, z, grain * mix(0.6, 1.2, lamp(x / swell, (y - mix(fall, rise, pull)) / swell, nz)), up * 0.9 * smooth(-0.05, 0.25, nz));
      }

      for (const o of stood) {
        const { p } = o, n = p.at, far = n[2] < -0.35, own = mix(0.86, 1.1, chance(p.i + 31));
        const apartNow = clamp(p.open * 6 + drop + k.w.thinking + Math.hypot(...p.side) * 5);
        /* its thickness, two fainter lines under the edge, seen once it has come away from the rest */
        if (apartNow <= 0.02) seat += p.rim.length * 2;
        else for (const deep of [0.945, 0.89]) for (const g of p.rim) {
          m = seat++ * PER;
          const q = seen(g.q, p.turn), [x, y, z] = place([q[0] * deep, q[1] * deep, q[2] * deep], o);
          if (z < -0.2 || covered(x, y, z, null)) continue;
          add(x, y, z, grain * 0.62, up * 0.5 * apartNow * smooth(-0.2, 0.15, z));
        }
        for (const g of p.grains) {
          m = seat++ * PER;
          const q = seen(g.q, p.turn), face = q[2];
          /* round the back there's only the inside of it, faint, where a gap lets you see in */
          if (face < 0.0 && (far ? g.in > 0 : false)) continue;
          const [x, y, z] = place(q, o);
          if (covered(x, y, z, o)) continue;
          if (face < 0) { if (Math.hypot(x, y) < CORE * 0.98 * (1 - drop)) continue; add(x, y, z, grain * 0.55, up * 0.22); continue; }
          /* each plate takes the light as one, a little, so they read as plates and not one ball */
          const tone = lamp(mix(q[0], n[0], 0.55), mix(q[1], n[1], 0.55), mix(face, n[2], 0.55)) * own;
          const wave = 1 + 0.35 * lv * (k.w.listening + k.w.speaking) * Math.sin(g.in * 9 + (k.state === "speaking" ? -1 : 1) * t * 12);
          add(x, y, z, grain * mix(k.lit > 0 ? 0.42 : 0.55, 1.34, clamp(tone)) * (g.in === 0 ? 1.12 : 1) * wave, up * smooth(0, 0.16, face));
        }
      }
      const how = drawGrains(front, px, sent, seat);
      tint(front, px, k.ink);
      return how;
    },
  };
}
