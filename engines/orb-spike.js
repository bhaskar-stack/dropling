/*
  Spike: one solid mass of goo that grows points, the way iron-filled goo does
  near a magnet. The points are how it feels. Listening, they grow toward the
  voice; thinking, they stand in rows along folds that chase each other across
  it; searching, a crest of them runs round it; speaking, they're all over.
  Done, they settle short and even. Failed, they do the same but for one side,
  which caves in; one point stands up in the dent as it's pushed out, and goes
  under when it buckles again.

  It's the one orb drawn as a solid, in four flat tones (lit, turning away, in
  shade, and a glint), so you can see which points come toward you. The card finds its surface by walking a line in from every pixel until it meets it.
  With no card, the same points are drawn flat, as a silhouette.
*/

import { TURN, chance, clamp, ease, mix, seen, spread } from "./orb-math.js";
import { drawShader } from "./orb-gpu.js";
import { SHARED } from "./orb-solid.js";

export const layers = { back: 0, goo: [] };

const DENT = [0.6, 0.47, 0.647];   // up to the right and facing you, so you see into it
const FOLDS = 4;
const MOST = 80;                  // the points all over it and the folds', for when one state is turning into another
/** @type {import("./orb-solid.js").Part} */
export const PART = { size: 0, pace: 0.32, uniforms: `
uniform vec4 P[${MOST}];             /* each point: which way, and how long */
uniform vec3 across;
uniform vec4 A, H;           /* the folds: the way they travel, how far each has got, and how high it stands */
uniform vec4 dent;           /* where it's caved in, and how deep */
uniform float count, R, sharp;`, goo: `
/* how far a place is from the goo: a ball, plus every point near that direction, each a cusp with a wide foot */
float goo(vec3 p) {
  float l = length(p), h = 0.;
  vec3 d = p / max(l, 1e-4);
  for (int i = 0; i < int(count); i++) {
    float c = dot(d, P[i].xyz);
    if (c < .4) continue;
    float x = max(1. - c, 0.), aa = x * (2. + x * (.3333 + x * .0889));   /* the angle between them, squared */
    h += P[i].w * exp(-sqrt(aa + .004) * sharp) * smoothstep(.4, .75, c);   /* its foot fades out: cut off, it would leave a crease */
  }
  /* a fold is a sharp ridge right round the ball, steep on both sides */
  vec4 off = acos(clamp(dot(d, across), -.9999, .9999)) - A;
  h += dot(H, exp(-sqrt(off * off + .002) * 8.));
  /* a bowl with steep sides, and a lip where the skin has buckled up round it */
  if (dent.w > .001) { float a = acos(clamp(dot(d, dent.xyz), -.9999, .9999)); h -= dent.w * (1. - smoothstep(.22, .74, a) - .22 * exp(-(a - .82) * (a - .82) * 60.)); }
  return l - R - h;
}` };
const FRAGMENT = `${SHARED}${PART.uniforms}${PART.goo}
void main() {
  vec2 uv = (gl_FragCoord.xy / res * 2. - 1.) * 1.35;
  vec3 from = vec3(uv, 2.6), way = normalize(vec3(-uv * .089, -1.));
  /* nothing sticks out past reach, so look only where the line is inside it */
  float b = dot(from, way), inside = b * b - dot(from, from) + reach * reach;
  if (inside < 0.) { o = vec4(0); return; }
  inside = sqrt(inside);
  float s = -b - inside, end = -b + inside, px = 2.7 / res.x, closest = 9., at = s, cover = 0.;
  /* short steps: the sides of a point are steep, and a long one would go straight through; and plenty, so a line skimming along the goo still gets past it */
  float was = s, near = 9.;
  for (int i = 0; i < 190; i++) {
    float d = goo(from + way * s);
    if (d < closest) { closest = d; at = s; }
    /* it stepped past the skin: go back to where it crossed, or the tones get a ragged edge */
    if (d < .002) { cover = 1.; at = mix(was, s, clamp((near - .001) / max(near - d, 1e-5), 0., 1.)); break; }
    if (s > end) break;
    was = s; near = d; s += max(d * .32, .003);
  }
  /* a line that only just missed is the edge: how near it came is how much of the pixel is goo */
  cover = max(cover, clamp(1.2 - closest / px, 0., 1.));
  if (cover <= 0.) { o = vec4(0); return; }
  vec3 p = from + way * at;
  vec2 e = vec2(.012, 0);
  vec3 n = normalize(vec3(goo(p + e.xyy) - goo(p - e.xyy), goo(p + e.yxy) - goo(p - e.yxy), goo(p + e.yyx) - goo(p - e.yyx)));
  float l = dot(n, normalize(vec3(-.5, .75, .55))), w = clamp(fwidth(l), .002, .08);
  o = vec4(tones(l, w, 0.) * cover, cover);
}`;

const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

export function make(size) {
  const n = size > 150 ? 39 : size > 50 ? 26 : 16, long = new Array(n).fill(0);
  const teeth = size > 150 ? 10 : size > 50 ? 8 : 6;
  let points = [], across = [1, 0, 0], folds = new Array(FOLDS).fill(0), high = new Array(FOLDS).fill(0);

  /* how long a point is, by which way it's facing */
  const length = (d, i, k) => {
    if (k.state === "listening") return Math.max(0, (d[0] * k.voice[0] + d[1] * k.voice[1]) * 1.15 + 0.1) * (0.32 + 0.36 * k.lv);   // some of them even in silence: it's waiting to hear
    if (k.state === "searching") return (size > 50 ? 0.66 : 0.54) * Math.max(0, Math.cos(Math.atan2(d[1], d[0]) - k.t * 3)) ** 3 * (1 - Math.abs(d[2]) * 0.4);
    if (k.state === "speaking") return (0.14 + k.lv * (0.42 + 0.42 * (i % 2))) * (0.7 + 0.3 * Math.sin(k.t * 12 + chance(i) * 9));
    if (k.state === "done") return 0.2;
    if (k.state === "error") { const a = Math.acos(clamp(d[0] * DENT[0] + d[1] * DENT[1] + d[2] * DENT[2], -1, 1)); return 0.2 * smooth(0.6, 0.95, a); }   // none in the dent
    return 0;
  };

  return {
    step(dt, k) {
      const quick = { speaking: 18, listening: 18, searching: 10, error: 14 }[k.state] ?? 6;
      points = [];
      /* the folds rise at one side, cross, and sink at the other, and where they come from wanders */
      const b = -0.7 + 0.5 * Math.sin(k.t * 0.35);
      across = [Math.cos(b) * 0.98, Math.sin(b) * 0.98, 0.2];
      for (let f = 0; f < FOLDS; f++) {
        const a = ((k.t * 0.26 + f / FOLDS) % 1) * Math.PI, up = Math.sin(a) ** 2 * k.w.thinking;
        folds[f] = a; high[f] = 0.12 * up;
        if (up < 0.02) continue;
        /* its points, evenly along the crest: u and v are two ways square to the way it travels */
        const u = [-Math.sin(b), Math.cos(b), 0], v = [-0.2 * Math.cos(b), -0.2 * Math.sin(b), 0.98];
        for (let i = 0; i < teeth; i++) {
          const c = ((i + (f % 2) / 2) / teeth) * TURN + k.t * 0.2, r = Math.sin(a);
          points.push([...across.map((x, j) => x * Math.cos(a) + (u[j] * Math.cos(c) + v[j] * Math.sin(c)) * r), (size > 50 ? 0.46 : 0.32) * up]);
        }
      }
      for (let i = 0; i < n; i++) {
        const d = seen(spread(i, n), k.turn);
        const near = Math.max(0, d[0] * k.finger[0] + d[1] * k.finger[1] + d[2] * k.finger[2]);
        const want = length(d, i, k) + 0.4 * k.press * near ** 14;   // a pointer is a magnet
        long[i] += (want - long[i]) * ease(dt, k.state === "done" ? 4 + 9 * (0.5 + 0.5 * d[1]) : quick);   // done, they settle from the top down
        if (long[i] > 0.004) points.push([d[0], d[1], d[2], long[i]]);
      }
      /* but for one at the bottom of it, which stands up as it's pushed out, and goes under when it buckles */
      if (k.w.error > 0.02) points.push([...DENT, k.w.error * (0.1 + 0.42 * clamp(1.25 - k.open))]);
    },
    code: FRAGMENT,
    /** Everything the card needs to know of its goo. */
    gives(k) {
      const shut = k.w.done + k.w.error, R = 0.52 * (1 - shut) + k.w.thinking * 0.05 + shut * (size > 50 ? 0.7 : 0.62);
      const most = points.reduce((m, p) => Math.max(m, p[3]), 0), list = points.slice(0, MOST);
      return {
        P: Float32Array.from({ length: MOST * 4 }, (_, i) => list[i >> 2]?.[i % 4] ?? 0), count: list.length, across, A: folds, H: high,
        R: R * k.born, reach: Math.min(1.9, R + most * 0.95 + 0.12 + 0.25 * k.w.thinking), dent: [...DENT, 0.42 * k.open * k.w.error], sharp: size > 100 ? 7.5 : 6,
      };
    },
    draw(front, _back, s, k, px) {
      const has = this.gives(k), how = drawShader(front, "spike", FRAGMENT, px, {
        ...has,
        ink: k.rgb.ink, mid: k.rgb.ink.map((v, i) => mix(v, k.rgb.side[i], 0.42)), side: k.rgb.side, glint: k.rgb.glint,
      });
      if (how !== "none") return how;

      /* flat, without a card */
      const R = has.R / (k.born || 1), deep = has.dent[3];
      const caved = (a) => deep * Math.exp(-(Math.acos(clamp(Math.cos(a - Math.atan2(DENT[1], DENT[0])), -1, 1)) ** 2) * 1.7);
      front.beginPath();
      for (let i = 0; i < 90; i++) { const a = (i / 90) * TURN, r = (R - caved(a)) * s; front.lineTo(Math.cos(a) * r, -Math.sin(a) * r); }
      front.fill();
      for (const [x, y, z, h] of points) {
        const a = Math.atan2(y, x), flat = Math.hypot(x, y), foot = 0.26, tip = (R + h * 0.85) * flat;
        if (z < -0.3 || tip < R * 0.9) continue;
        const at = (r, b) => [Math.cos(b) * (r - caved(b)) * s, -Math.sin(b) * (r - caved(b)) * s];
        front.beginPath();                                      // each filled alone, or where two overlap they'd cut each other out
        front.moveTo(...at(R * 0.9, a - foot));
        front.quadraticCurveTo(...at(R * 1.04, a - foot * 0.25), ...at(tip, a));
        front.quadraticCurveTo(...at(R * 1.04, a + foot * 0.25), ...at(R * 0.9, a + foot));
        front.fill();
      }
      return "flat";
    },
  };
}
