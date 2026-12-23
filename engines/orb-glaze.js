/*
  Glaze: goo poured over a ball. The ball never changes; where the goo has run
  to says what it's doing. Listening, it pools on the voice's side, higher the
  louder it is; thinking, it winds round in stripes; searching, a streak of it
  races round and thins out behind; speaking, it's a belt whose edges jump like
  a sound. Done, it has set like icing, with drips round the rim. Failed, it
  slides off and drips from the bottom; it climbs part of the way back, and
  slides again.

  With no card, the same goo is laid on flat, spot by spot.
*/

import { TURN, clamp, mix, spread } from "./orb-math.js";
import { drawShader } from "./orb-gpu.js";
import { CREASE, common, facing, layers, seenAt, smooth, solid, unit } from "./orb-solid.js";

export { layers };
export const SIZE = 0.96;

/** @type {import("./orb-solid.js").Part} */
export const PART = { size: SIZE, pace: 0.3, loosens: true, uniforms: "uniform vec4 St, Dr, F; uniform vec2 Fi; uniform vec3 X, Y, Z, V, C; uniform float swirl, run;", goo: `
float loose = 0.;
float cut(float a, float n, float k) { return pow(.5 + .5 * cos(a * n), k); }
/* how far inside the goo's edge a place on the ball is: less than nothing, it's bare */
float edge(vec3 d) {
  vec3 q = vec3(dot(d, X), dot(d, Y), dot(d, Z)); float a = atan(q.z, q.x), e = 0.;
  /* listening: a pool on the voice's side, its rim in soft peaks */
  if (St.x > .003) { vec3 u = normalize(cross(V, vec3(0, 0, 1))), v = cross(V, u); float f = atan(dot(d, u), dot(d, v)); e += St.x * (dot(d, V) - .12 + .3 * lv + (.16 + .1 * lv) * sin(f * 6. + sin(f * 2. + t * .6)) ); }
  /* thinking: two stripes winding round it, closed over at the ends */
  if (St.y > .003) e += St.y * mix(.4, .62 * cos(2. * a + 5.2 * q.y - swirl) + .02, smoothstep(.12, .5, length(q.xz)));
  /* searching: a streak, thick at its head and drawn out to nothing behind */
  if (St.z > .003) { vec3 r = vec3(q.x, q.y * .92 - q.z * .38, q.z * .92 + q.y * .38); float g = mod(run - atan(r.z, r.x), 6.28318); e += St.z * ((g > 5.6 ? .52 - length(vec2((6.28318 - g) , r.y)) * 1. : .55 * pow(max(1. - g / 5.4, 0.), .8) - .03 - abs(r.y)) ); }
  /* a belt whose edges jump, like a sound drawn round it */
  if (St.w > .003) { float up = .5 + .5 * sin(a * 6. + sin(a * 2. + t * 1.7) * 1.4 + t * 2.), down = .5 + .5 * sin(a * 5. - sin(a * 3. - t * 1.3) * 1.2 - t * 2.4 + 2.); e += St.w * (.17 + lv * .78 * mix(down * down, up * up, smoothstep(-.2, .2, q.y)) * mix(1., smoothstep(0., .5, length(q.xz)), min(loose * 6., 1.)) - abs(q.y) + .06 * lv); }
  /* done: a cap over the top, with drips round its rim */
  if (Fi.x > .003) e += Fi.x * (dot(d, C) - .12 + .42 * cut(a + .3 * sin(a * 3.), 3.5, 2.) * (.6 + .4 * sin(a * 2. + 1.)) + .12 * cut(a, 7.5, 3.));
  /* failed: what's left of it, low down, with thin runs up to where it slid from */
  if (Fi.y > .003) { vec3 u = normalize(cross(C, vec3(0, .1, 1))); float f = atan(dot(d, u), dot(d, cross(C, u))); e += Fi.y * (dot(d, C) - .5 + cut(f + .25 * sin(f * 2.), 3., 7.) * (.75 + .35 * sin(f * 2. + 1.))); }
  e += F.w * .45 * smoothstep(.6, 1., dot(d, F.xyz));   /* it gathers under a pointer */
  return e + 1.7 * loose;      /* gone soft, it runs over the whole ball */
}
float coat(vec3 d) { float e = clamp(edge(d) / .24, 0., 1.); return (.17 + .1 * St.x * lv * max(dot(d, V), 0.) + .16 * St.w * lv) * pow(e * (2. - e), .75); }
float goo(vec3 p) { float l = length(p), g = l - .72; if (l < 1.12) g = l - .72 - coat(p / max(l, 1e-4)); else g = l - 1.05; if (Dr.w > .003) { float h, d = rod(p, vec3(Dr.x * .8, -.7, Dr.z * .8), Dr.xyz, h); g = smin(g, d - Dr.w * mix(.75, 1., h * h), .2); } return g; }`,
  shut: CREASE,
  skin: "if (length(p) / (born * " + SIZE.toFixed(3) + ") < .738 && edge(normalize(p)) < .004) c = mix(side, page, .5 + .18 * smoothstep(.2 + w, .2 - w, l));",      // the bare ball
};
const GLAZE = solid(PART);

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const cut = (a, n, k) => (0.5 + 0.5 * Math.cos(a * n)) ** k;

/** The shader's edge(), for where there's no card: how far inside the goo's edge a place on the ball is. Less than nothing, it's bare. */
export function edge(d, { X, Y, Z, V, C, swirl, run, St, Fi, F, lv, t }) {
  const q = [dot(d, X), dot(d, Y), dot(d, Z)], a = Math.atan2(q[2], q[0]), [hears, thinks, seeks, speaks] = St;
  let e = 0;
  if (hears > 0.003) { const u = unit(cross(V, [0, 0, 1])), f = Math.atan2(dot(d, u), dot(d, cross(V, u))); e += hears * (dot(d, V) - 0.12 + 0.3 * lv + (0.16 + 0.1 * lv) * Math.sin(f * 6 + Math.sin(f * 2 + t * 0.6))); }
  if (thinks > 0.003) e += thinks * mix(0.4, 0.62 * Math.cos(2 * a + 5.2 * q[1] - swirl) + 0.02, smooth(0.12, 0.5, Math.hypot(q[0], q[2])));
  if (seeks > 0.003) {
    const r = [q[0], q[1] * 0.92 - q[2] * 0.38, q[2] * 0.92 + q[1] * 0.38], g = (((run - Math.atan2(r[2], r[0])) % TURN) + TURN) % TURN;
    e += seeks * (g > 5.6 ? 0.52 - Math.hypot(TURN - g, r[1]) : 0.55 * Math.max(1 - g / 5.4, 0) ** 0.8 - 0.03 - Math.abs(r[1]));
  }
  if (speaks > 0.003) {
    const up = 0.5 + 0.5 * Math.sin(a * 6 + Math.sin(a * 2 + t * 1.7) * 1.4 + t * 2), down = 0.5 + 0.5 * Math.sin(a * 5 - Math.sin(a * 3 - t * 1.3) * 1.2 - t * 2.4 + 2);
    e += speaks * (0.17 + lv * 0.78 * mix(down * down, up * up, smooth(-0.2, 0.2, q[1])) - Math.abs(q[1]) + 0.06 * lv);
  }
  if (Fi[0] > 0.003) e += Fi[0] * (dot(d, C) - 0.12 + 0.42 * cut(a + 0.3 * Math.sin(a * 3), 3.5, 2) * (0.6 + 0.4 * Math.sin(a * 2 + 1)) + 0.12 * cut(a, 7.5, 3));
  if (Fi[1] > 0.003) { const u = unit(cross(C, [0, 0.1, 1])), f = Math.atan2(dot(d, u), dot(d, cross(C, u))); e += Fi[1] * (dot(d, C) - 0.5 + cut(f + 0.25 * Math.sin(f * 2), 3, 7) * (0.75 + 0.35 * Math.sin(f * 2 + 1))); }
  return e + F[3] * 0.45 * smooth(0.6, 1, dot(d, F));
}

export function make(size) {
  /** @type {any} */
  const goo = { swirl: 0.6, run: 0, C: [0, 1, 0], St: new Float32Array(4), Fi: [0, 0], F: new Float32Array(4), Dr: new Float32Array(4) };
  return {
    goo,
    code: GLAZE,
    gives: () => goo,
    glint: (k) => k.rgb.glint.map((v) => mix(v, 1, 0.8)),     // nearly white: any greyer, on a light page, and a glint looks like a hole down to the ball
    step(dt, k) {
      const { w } = k, a = 2.5 * w.error * (0.45 + 0.55 * Math.min(1.05, k.open));
      if (k.still) { goo.swirl = 0.6; goo.run = 1.9; }
      else { goo.swirl = (goo.swirl + dt * 2.6 * w.thinking) % TURN; goo.run = (goo.run + dt * 3.2 * w.searching) % TURN; }
      goo.C = unit([Math.sin(a) * 0.8, Math.cos(a), 0.45 * Math.sin(a) + 0.3]);
      goo.St.set([w.listening, w.thinking, w.searching, w.speaking]); goo.Fi = [w.done, w.error];
      goo.F.set([...k.finger, k.press]);
      goo.Dr.set([0.16 + 0.03 * Math.sin(k.t * 2), -0.71 - 0.16 * Math.min(1.05, k.open), 0.2, 0.13 * w.error]);     // the drip under it
      Object.assign(goo, facing(k.turn, 0.42), { V: unit([k.voice[0], k.voice[1], 0.35]) });
    },
    draw(front, _back, s, k, px) {
      const how = drawShader(front, "glaze", GLAZE, px, { ...common(k), glint: this.glint(k), ...goo });
      if (how !== "none") return how;

      /* flat, without a card: the ball, then the goo on the half you can see */
      const z = s * SIZE * seenAt(0), n = size > 120 ? 6000 : 1600, now = { ...goo, lv: k.lv, t: k.t }, spot = z * Math.sqrt(14 / n), at = (x, y, r) => { front.moveTo(x * z + r, -y * z); front.arc(x * z, -y * z, r, 0, TURN); };
      front.globalAlpha = 0.45; front.fillStyle = k.side; front.beginPath(); at(0, 0, 0.72 * z); front.fill(); front.globalAlpha = 1;
      const lit = [], shade = [];
      for (let i = 0; i < n; i++) { const d = spread(i, n); if (d[2] < -0.05) continue; const e = clamp(edge(d, now) / 0.24); if (e > 0.02) (dot(d, [-0.47, 0.71, 0.52]) > 0.12 ? lit : shade).push([d, 0.72 + 0.17 * e]); }
      for (const [spots, ink] of [[shade, k.side], [lit, k.ink]]) { front.fillStyle = ink; front.beginPath(); for (const [d, r] of spots) at(d[0] * r, d[1] * r, spot); if (ink === k.side && goo.Dr[3] > 0.01) at(goo.Dr[0], goo.Dr[1], goo.Dr[3] * z); front.fill("nonzero"); }
      return "flat";
    },
  };
}
