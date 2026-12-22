/*
  Swarm: many loose drops of goo on one ball. The ball is the same in every
  state, its size, its lean and how many drops there are; what changes is where
  on it they gather, how they move and how big they are. So it's always the
  same crowd, doing something else.

  A drop is kept as a direction from the middle, and moves by turning that
  direction, so it slides round the ball to its next place and can't cut
  through it. Where drops crowd they join, and where they spread they part:
  each state joins up its own way.

  The ball itself is there faintly behind them, so it's whole even where they've
  left it bare.
*/

import { TURN, chance, clamp, ease, mix, near, tilted } from "./orb-math.js";

export const layers = { back: 0.3, ball: 0.09, goo: ["front", "back"], blur: 0.0165 };

const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };

/** A place on the ball, by how far up it is and how far round. The ball leans, so rows slant and you see a little over the top. */
const on = (lat, lon) => {
  const [x, y, z] = tilted([Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)], 0.38);
  return [x * Math.cos(0.5) - y * Math.sin(0.5), x * Math.sin(0.5) + y * Math.cos(0.5), z];
};
/** Where a drop sits when they're all evenly spread. */
export const home = (d, turn) => on(d.lat, d.lon + turn);

/** Every drop, in rows, every other row half a step round so they sit in a lattice: fewer and bigger on a small orb. */
export function crowd(size) {
  const rows = size > 110 ? [3, 9, 14, 17, 18, 17, 14, 9, 3] : size > 50 ? [3, 8, 12, 14, 12, 8, 3] : [3, 8, 10, 8, 3];
  const gap = Math.PI / rows.length;                            // how far apart they sit when they're even
  const drops = rows.flatMap((n, row) => Array.from({ length: n }, (_, j) => ({ row, n, gap, lat: ((row + 0.5) / rows.length - 0.5) * Math.PI, lon: ((j + (row % 2) / 2) / n) * TURN })))
    .map((d, i) => ({ ...d, i, at: null, size: 0 }));
  /* the lines it reads along. Each takes the drops nearest it, more for a longer line, and splits them into trains with a gap between */
  const lines = size > 110 ? 5 : size > 50 ? 4 : 3, high = Array.from({ length: lines }, (_, l) => ((l + 0.5) / lines - 0.5) * 2.5), all = high.reduce((sum, a) => sum + Math.cos(a), 0);
  let from = 0, sum = 0;
  high.forEach((lat, l) => {
    sum += Math.cos(lat);
    const to = Math.round((sum / all) * drops.length), mine = drops.slice(from, to).sort((a, b) => a.lon - b.lon), trains = Math.cos(lat) > 0.75 ? 2 : 1, each = Math.ceil(mine.length / trains);
    mine.forEach((d, k) => { d.line = { lat, l, train: Math.floor(k / each) / trains, f: (k % each) / each, long: (TURN / trains) * 0.78 }; });
    from = to;
  });
  drops[drops.length >> 1].tries = true;                        // the one that won't give up when the rest have
  return drops;
}

/** Where a drop wants to be, as a direction, and how big. since: seconds in this state. */
export function place(d, { state, t, lv, turn, voice }, since) {
  const big = d.gap / 0.449, even = home(d, turn);
  if (state === "listening") {
    /* they crowd to the side the voice is on, thick there and thin round the back, and each sound runs back through them as a ripple */
    const V = unit([voice[0] * 0.72, voice[1] * 0.72, 0.7]), wave = lv * Math.sin(Math.PI * 6 * (Math.acos(clamp(dot(even, V), -1, 1)) / Math.PI) ** 1.6 - t * 10);
    const [to, a] = gathered(even, V, (a) => Math.PI * (a / Math.PI) ** (1.55 + 0.35 * lv) + 0.1 * wave);
    return [to, (mix(0.135, 0.05, clamp(a / 2.4)) + 0.035 * wave) * big];
  }
  if (state === "thinking") {
    /* rows slide against each other, get mixed up and bump. They only ever slide by whole steps, so they always line up again, and hold there a beat */
    const go = since / 2.7, f = go % 1, moved = Math.floor(go) + smooth(0, 0.62, f), mess = Math.sin(Math.PI * clamp(f / 0.62));
    const steps = moved * (d.row % 2 ? 1 : -1) * (d.row % 3 === 1 ? 2 : 1);
    const lat = d.lat + mess * d.gap * 0.85 * Math.sin(chance(d.i) * TURN + f * 5), lon = d.lon + (steps / d.n) * TURN + mess * 0.35 * Math.sin(chance(d.i + 40) * TURN + f * 4);
    return [on(lat, lon + turn), mix(0.125, 0.06 + 0.07 * chance(d.i + 7), mess) * big];
  }
  if (state === "searching") {
    /* in slanted lines, running along them, each train with its biggest drop in front: as if reading */
    const { lat, l, train, f, long } = d.line;
    return [on(lat, (l % 2 ? 1 : -1) * (t * 1.9 - f * long) + train * TURN + l * 1.7), mix(0.165, 0.085, f) * big];
  }
  if (state === "speaking") return [even, (0.085 + 0.105 * lv) * big];   // they swell with its voice, until neighbours touch
  if (state === "done") return [even, 0.182 * big];                      // dead even, each just touching the next: one closed net
  /* error: lost their grip, slid to the bottom and lying there. One keeps climbing, and slipping back */
  if (d.tries) {
    const f = (t / 3.4) % 1, a = mix(0.7, 2.25, smooth(0.05, 0.72, f) * (1 - smooth(0.8, 0.93, f)));
    return [[Math.sin(a) * 0.5, -Math.cos(a), Math.sin(a) * 0.866], 0.17 * big];
  }
  return [gathered(even, [0, -1, 0], (a) => Math.acos(1 - ((1 - Math.cos(a)) / 2) * 0.56))[0], (0.15 + 0.04 * chance(d.i)) * big];
}

/** Slide a place round the ball, nearer to V or further, by what `to` makes of the angle between them. */
function gathered(p, V, to) {
  const c = clamp(dot(p, V), -1, 1), side = unit(p.map((v, j) => v - V[j] * c)), a = to(Math.acos(c));
  return [V.map((v, j) => v * Math.cos(a) + side[j] * Math.sin(a)), a];
}

/** The ball's own give, as Bead's: its voice shakes the outline, in three waves of different lengths so it never repeats itself, and an error lets it sag. */
export function bend(x, y, { t, lv, w }) {
  const a = Math.atan2(y, x), rough = w.speaking + 0.3 * w.listening, e = w.error;
  const r = 1 + rough * (0.012 + 0.05 * lv) * (Math.sin(a * 3 + t * 4.1) + 0.7 * Math.sin(a * 5 - t * 5.3) + 0.5 * Math.sin(a * 2 + t * 2.7));
  return [(x * r) / (1 - 0.07 * e), (y * r) / (1 + 0.1 * e) - 0.07 * e];
}
const BALL = 1.07;                                              // a little past the drops, so they sit inside its edge

export function make(size) {
  const drops = crowd(size);
  let ball = 1, was = "", since = 0;
  return {
    drops,
    step(dt, k) {
      since = k.state === was ? since + dt : 0;
      was = k.state;
      if (k.still) since = 0.8;                                 // held where they're most mixed up: lined up, it would look like speaking
      ball += ((k.state === "speaking" ? 0.95 + 0.11 * k.lv : 0.99) - ball) * ease(dt, 12);
      for (const d of drops) {
        let [to, r] = place(d, k, since);
        if (k.press > 0.01) {                                   // they part round a pointer, still on the ball
          const c = dot(to, k.finger), away = 0.5 * k.press * smooth(0.72, 1, c), side = unit(to.map((v, j) => v - k.finger[j] * c));
          to = unit(to.map((v, j) => v + side[j] * away));
        }
        const go = ease(dt, k.state === "error" ? 2.2 + 3 * chance(d.i) : 6 + 5 * chance(d.i));   // each at its own pace
        if (!d.at || go > 0.999) d.at = to;
        else {
          /* a step toward it, put back on the ball; for a place right opposite, a nudge says which way round */
          const nudge = dot(d.at, to) < -0.9 ? [0.4, 0.2, 0.3] : [0, 0, 0];
          d.at = unit(d.at.map((v, j) => v + (to[j] + nudge[j] - v) * go));
        }
        d.size += (r - d.size) * go;
      }
    },
    draw(front, back, s, k, _px, under) {
      for (const c of [front, back]) c.beginPath();
      for (const { at: [x, y, z], size: r } of drops) {
        const behind = z < -0.05, c = behind ? back : front, m = near(z) * s * ball;
        /* it lies flat on the ball, so toward the edge you see it side on */
        const R = Math.max(0.4, r * m * (behind ? 0.85 : 1) * mix(0.72, 1, Math.abs(z))), thin = R * mix(0.3, 1, Math.abs(z)), a = Math.atan2(-y, x);
        const [u, v] = bend(x * near(z), y * near(z), k), X = u * s * ball, Y = -v * s * ball;
        c.moveTo(X + Math.cos(a) * thin, Y + Math.sin(a) * thin);
        c.ellipse(X, Y, thin, R, a, 0, 7);
      }
      front.fill(); back.fill();
      under.beginPath();
      for (let i = 0; i < 96; i++) {
        const [u, v] = bend(BALL * Math.cos((i / 96) * TURN), BALL * Math.sin((i / 96) * TURN), k), full = (s / (0.3 + 0.7 * k.born)) * ball;   // it's there from the start, and the drops swell up on it
        under.lineTo(u * full, -v * full);
      }
      under.fill();
      return "goo";
    },
  };
}
