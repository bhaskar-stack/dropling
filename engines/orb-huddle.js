/*
  Huddle: seven fat segments of goo, held shut round one middle like a peeled
  tangerine. How they hold together is how it feels. Listening, they open toward
  the voice like a flower, wider the louder it is; thinking, they wind round each
  other and back; searching, one after another leans out for a look; speaking,
  they jump apart and press back with every word. Done, they turn to face you,
  shut tight. Failed, one peels away and hangs; it's hauled nearly home, and
  drops again.

  With no card, the same segments are drawn flat, a lit side on each.
*/

import { TURN, clamp, ease, mix } from "./orb-math.js";
import { drawShader } from "./orb-gpu.js";
import { CREASE, common, layers, seenAt, solid, unit } from "./orb-solid.js";

export { layers };
export const SIZE = 0.98;
const MANY = 7, FOOT = -0.6;      // how many, and how far down the middle line they're hinged

/** @type {import("./orb-solid.js").Part} */
export const PART = { size: SIZE, pace: 0.9, loosens: true, uniforms: "uniform vec3 X, Y, Z; uniform vec4 D[7], L[7], C; uniform float twist; uniform vec2 fit;", goo: `
/* one segment: a bow from the bottom to the top, fat in the middle and drawn to a point at its ends. x is away from the middle line, y along it, z across */
float segment(vec3 p, vec4 lean, float swell) {
  p.y -= ${FOOT.toFixed(2)}; p.xy = vec2(p.x * lean.x - p.y * lean.y, p.y * lean.x + p.x * lean.y); p.y += ${FOOT.toFixed(2)};
  /* it bows more gently than a ball would, from a third of the way back past the middle line */
  p.x += C.x * .5; vec2 c = p.xy / max(length(p.xy), 1e-4);
  if (c.x < .334) c = vec2(.334, c.y < 0. ? -.9426 : .9426);
  return length(vec3(p.xy - c * C.x * 1.5, p.z)) - .003 - (C.y + swell) * pow(c.x * 1.5 - .5, .8);
}
float loose = 0.;
float goo(vec3 p) {
  p = (p - vec3(0, fit.y, 0)) / fit.x;
  vec3 q = vec3(dot(p, X), dot(p, Y), dot(p, Z));
  float a = twist * q.y, s = sin(a), c = cos(a), d = length(q + vec3(0, .06, 0)) - C.z;
  q.xz = vec2(q.x * c - q.z * s, q.z * c + q.x * s);
  for (int i = 0; i < ${MANY}; i++) {
    vec4 w = D[i];
    d = smin(d, segment(vec3(q.x * w.x + q.z * w.y - w.z, q.y, q.z * w.x - q.x * w.y), L[i], w.w), C.w + .2 * loose);
  }
  return d * fit.x / sqrt(1. + twist * twist * dot(q.xz, q.xz) * .7);      // wound up it's steeper, so walk shorter
}`,
  /* wound up, it isn't evenly steep, so a crease is judged by how steep it is just here */
  shut: CREASE.replaceAll("up", "(.085 * born)").replace("/ (", "* mix(1., .02 / max(at_(p + n * .01) - at_(p - n * .01), .002), min(twist, 1.)) / ("),
};
const HUDDLE = solid(PART);

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** A round of goo on one segment's bow, h of the way from its bottom to its top: where it is, and how big. The shader's segment(), for the flat drawing. */
export function bow({ X, Y, Z, D, L, C, twist, fit }, i, h) {
  const f = mix(-1.23, 1.23, h), [co, si] = L.subarray(i * 4), [dx, dz, out] = D.subarray(i * 4);
  const x = C[0] * (1.5 * Math.cos(f) - 0.5), up = C[0] * 1.5 * Math.sin(f) - FOOT;
  const far = x * co + up * si + out, y = up * co - x * si + FOOT, a = Math.atan2(dz, dx) - twist * y;
  const at = X.map((v, n) => ((v * Math.cos(a) + Z[n] * Math.sin(a)) * far + Y[n] * y) * fit[0]);
  return [at[0], at[1] + fit[1], at[2], (0.003 + C[1] * clamp(1.5 * Math.cos(f) - 0.5) ** 0.8) * fit[0]];
}

export function make() {
  const goo = { X: [1, 0, 0], Y: unit([0.18, 0.75, 0.62]), Z: [0, 0, 1], D: new Float32Array(MANY * 4), L: new Float32Array(MANY * 4), C: [0.5, 0.36, 0.3, 0.03], twist: 0, fit: [1, 0] };
  const out = new Array(MANY).fill(0), lean = new Array(MANY).fill(0);
  let was = 0, look = 0, loose = 0, before = "";
  /** The ball faces a new way by the shortest turn, so it never spins round on itself getting there. */
  const face = (Y) => { const X = unit(goo.X.map((v, i) => v - Y[i] * dot(goo.X, Y))); return { X, Y, Z: cross(X, Y) }; };

  return {
    goo,
    code: HUDDLE,
    gives: () => goo,
    step(dt, k) {
      const { w } = k, by = (o) => Object.keys(o).reduce((n, s) => n + w[s] * o[s], 0);
      const to = unit(k.state === "listening" ? [k.voice[0] * 0.8, k.voice[1] * 0.8, 1] : { thinking: [0.2, 0.62, 0.8], searching: [0.12, 0.8, 0.6], speaking: [0.14, 0.8, 0.6], done: [0.1, 0.16, 1], error: [-0.3, 0.8, 0.55] }[k.state]);
      Object.assign(goo, face(unit(goo.Y.map((v, i) => mix(v, to[i], ease(dt, 4.5))))));
      const round = (k.turn - was) * 1.3 * (1 - w.error), c = Math.cos(round), s = Math.sin(round); was = k.turn;      // it stops turning when it fails, so the one that fell stays where you can see it
      goo.X = unit(goo.X.map((v, i) => v * c + goo.Z[i] * s)); goo.Z = cross(goo.X, goo.Y);
      if (k.still) look = 0.6; else look = (look + dt * 1.5 * w.searching) % TURN;

      /* the one that comes loose is the one that will hang nearest you, a little to the right */
      if (k.state === "error" && before !== "error") {
        const f = face(to), here = [0.86, -0.1, 0.5]; let best = -2;
        for (let i = 0; i < MANY; i++) { const a = (i / MANY) * TURN, near = dot(f.X, here) * Math.cos(a) + dot(f.Z, here) * Math.sin(a); if (near > best) { best = near; loose = i; } }
      }
      before = k.state;

      const open = Math.min(1.08, k.open), swing = k.still ? 0.6 : Math.sin(k.t * 1.5);
      goo.twist = by({ thinking: 2.1 + 0.9 * swing, error: 0.12 });
      goo.C = [by({ listening: 0.47, thinking: 0.5, searching: 0.48, speaking: 0.48, done: 0.53, error: 0.48 }), by({ listening: 0.32, thinking: 0.34, searching: 0.33, speaking: 0.32, done: 0.37, error: 0.33 }), 0.34, by({ listening: 0.015, thinking: 0.015, searching: 0.03, speaking: 0.03, done: 0.012, error: 0.02 })];
      goo.fit = [1 - by({ listening: 0.06, speaking: 0.11, searching: 0.09, error: 0.1 }), 0.08 * w.error];      // the ones that spread out need the room
      for (let i = 0; i < MANY; i++) {
        const a = (i / MANY) * TURN, x = Math.cos(a), z = Math.sin(a), dir = goo.X.map((v, j) => v * x + goo.Z[j] * z);
        const seek = Math.max(0, Math.cos(look - a)) ** 7, beat = 0.5 + 0.5 * Math.sin(k.t * 7 + i * 2.6), press = k.press * Math.max(0, dot(dir, k.finger)) ** 3;
        const o = by({ searching: 0.24 * seek, speaking: k.lv * (0.05 + 0.24 * beat), error: i === loose ? 0.05 : 0 }) - 0.1 * press;
        const l = by({ listening: 0.2 + 0.28 * k.lv, searching: 0.22 * seek, speaking: k.lv * 0.12 * beat, error: i === loose ? 0.12 + 0.56 * open : 0 });
        out[i] += (o - out[i]) * ease(dt, 15); lean[i] += (l - lean[i]) * ease(dt, 15);
        goo.D.set([x, z, out[i], 0], i * 4); goo.L.set([Math.cos(lean[i]), Math.sin(lean[i]), 0, 0], i * 4);
      }
    },
    draw(front, _back, s, k, px) {
      const how = drawShader(front, "huddle", HUDDLE, px, { ...common(k), ...goo });
      if (how !== "none") return how;

      /* flat, without a card: furthest first */
      const N = 40;
      const all = Array.from({ length: MANY }, (_, i) => Array.from({ length: N + 1 }, (_, j) => { const [x, y, d, r] = bow(goo, i, j / N), g = s * SIZE * seenAt(d * SIZE); return [x * g, -y * g, r * g, d]; }));
      const lay = (rows, dx, dy, fat, ink) => { front.fillStyle = ink; front.beginPath(); for (const [x, y, r] of rows) { front.moveTo(x + dx * r + r * fat, y + dy * r); front.arc(x + dx * r, y + dy * r, r * fat, 0, TURN); } front.fill(); };
      for (const rows of all.sort((a, b) => a[N / 2][3] - b[N / 2][3])) { lay(rows, 0, 0, 1, k.side); lay(rows, -0.1, -0.14, 0.76, k.ink); }
      return "flat";
    },
  };
}
