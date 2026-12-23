/*
  Urchin: a ball that grows spines. Its grains lie in lines that run up every
  spine from its foot, the way iron filings stand on a magnet, and creep toward
  the tip. Every spine has a patch of the ball to itself, and the patches always
  meet, however the spines move, so the skin is never torn. The spines are how
  it feels. Listening, they grow toward the voice; thinking, they slide in to a
  belt round its middle, and it tumbles; searching, a crest of them runs round
  it; speaking, they're all over. Done, they settle short and even. Failed, they
  go limp and hang; it pulls them nearly straight, and they drop again.

  The graphics card lays the grains. Without one they're set down one by one.
*/

import { TURN, chance, clamp, ease, mix, near, spread, spun, tilted } from "./orb-math.js";
import { drawCloth, drawGrains, tint } from "./orb-gpu.js";

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export const layers = { back: 0, goo: [] };

const MOST = 40, SHARP = 3.6, LIGHT = [-0.54, 0.6, 0.59];
const FOOT = Math.exp(-SHARP);

const GRAINS = `
const int MOST = ${MOST};
uniform vec4 P[MOST];           /* each spine: which way, and how long */
uniform vec4 Q[MOST];           /* and which way its first line runs */
uniform float count, lines, gap, creep, ball, limp, lit, born, dot_, tall;

/* how far its patch goes this way (t, square to p) before it meets a neighbour's */
float patch_(int i, vec3 p, vec3 t) {
  float most = 9.;
  for (int j = 0; j < int(count); j++) { if (j == i) continue; float s = dot(t, P[j].xyz); if (s > .001) most = min(most, (1. - dot(p, P[j].xyz)) / s); }
  return min(atan(most), 1.4);
}
/* a cusp with a wide foot, its very tip rounded off: x is 0 at the tip and 1 where the patch ends */
float rise(float x) { return (exp(-${SHARP.toFixed(1)} * sqrt(x * x + .0016)) - ${FOOT.toFixed(6)}) * ${(1 / (1 - FOOT)).toFixed(6)}; }
/* gone limp, a spine bends over and hangs */
vec3 hung(vec3 p) { float h = max(length(p) - ball, 0.); return p - vec3(0, limp * (.95 * h * h + .26 * h), 0) - p * limp * h * .22; }
vec3 at_(vec3 p, vec3 t, float a, float edge, float high) { return hung((p * cos(a) + t * sin(a)) * (ball + high * rise(a / edge))); }
/* how far out the goo comes this way */
float out_(vec3 d) {
  int i = 0; float best = -2.;
  for (int j = 0; j < int(count); j++) { float c = dot(d, P[j].xyz); if (c > best) { best = c; i = j; } }
  if (P[i].w < .015) return ball;
  vec3 p = P[i].xyz, t = d - p * best; float l = length(t);
  return l < 1e-3 ? ball + P[i].w : ball + P[i].w * rise(acos(min(best, 1.)) / patch_(i, p, t / l));
}

vec4 grain(vec3 unused) {
  int i = int(place.x); if (i >= int(count)) return vec4(0);
  vec3 p = P[i].xyz; if (p.z < -.75) return vec4(0);
  vec3 u = normalize(Q[i].xyz - p * dot(Q[i].xyz, p)), v = cross(p, u);
  float g = place.y / lines * 6.28318, high = P[i].w;
  vec3 t = u * cos(g) + v * sin(g);
  float edge = patch_(i, p, t);
  /* so far along the line from its foot, measured over the goo, so they're as close on a long spine as on a short one */
  float along_ = place.z + fract(creep + place.y * .618), want = along_ * gap, gone = 0., a = edge, r0 = ball, len = 0.; bool there = false;
  for (int k = 1; k <= 14; k++) {
    float x = 1. - float(k) / 14.; x *= x * .35 + .65; float b = x * edge, r1 = ball + high * rise(x), step_ = length(vec2((a - b) * (r0 + r1) * .5, r1 - r0));
    if (gone + step_ >= want) { a = mix(a, b, (want - gone) / max(step_, 1e-5)); there = true; break; }
    gone += step_; a = b; r0 = r1;
  }
  if (!there) return vec4(0);
  /* lines close up as they climb, so every other one stops, and every other one of those */
  float room = sin(a) * (ball + high * rise(a / edge)) * 6.28318 / lines / gap, turn_ = mod(place.y, 8.), step2 = turn_ == 0. ? 8. : mod(turn_, 4.) == 0. ? 4. : mod(turn_, 2.) == 0. ? 2. : 1.;
  float fits = turn_ == 0. ? 1. : smoothstep(.62, .86, room * step2);
  if (fits < .02) return vec4(0);
  vec3 q = at_(p, t, a, edge, high), along = at_(p, t, a - .012, edge, high) - at_(p, t, a + .012, edge, high), t2 = u * cos(g + .06) + v * sin(g + .06), t3 = u * cos(g - .06) + v * sin(g - .06);
  vec3 side_ = at_(p, t2, a, patch_(i, p, t2), high) - at_(p, t3, a, patch_(i, p, t3), high), n = normalize(cross(along, side_));
  vec3 d = p * cos(a) + t * sin(a); if (dot(n, d) < 0.) n = -n;
  float tip = smoothstep(.16, .0, a / edge) * step(.02, high) * smoothstep(-.5, -.2, p.z);   /* not on the far side, where its tip would show alone */
  if (n.z < -.05 && tip < .5) return vec4(0);
  float clear_ = 1.;
  for (int k = 1; k <= 7; k++) { vec3 w = q + n * .03 + vec3(0, 0, float(k * k) * .018 + .025); float l = length(w), h = max(l - ball, 0.); w.y += limp * (.95 * h * h + .26 * h); l = length(w); if (w.z > 0. && l > ball + tall || clear_ < .02) break; clear_ = min(clear_, smoothstep(-.07 - limp * .06, -.02 - limp * .06, l - out_(w / l))); }
  clear_ *= mix(1., smoothstep(-.45, -.1, p.z), limp * smoothstep(.5, .25, a / edge));   /* hanging, the far ones would show as crumbs between the near ones */
  if (clear_ < .02) return vec4(0);
  float lamp = dot(n, vec3(-.54, .6, .59)) * .5 + .5, tone = lit > 0. ? smoothstep(.2, .95, lamp) : smoothstep(.86, .08, lamp);
  tone = mix(tone, 1., tip * .7);
  float up = high > .001 ? smoothstep(0., .5, rise(a / edge) * min(1., high * 4.)) : 0.;
  float big = mix(lit > 0. ? .56 : .7, lit > 0. ? 1.55 : 1.55, tone) * mix(.84, 1., up);
  big *= mix(1., .8, tip) * sqrt(fits);
  return vec4(q.xy / (1. - q.z * .1), big * dot_, clear_ * fits * smoothstep(-.05, .2, n.z + tip) * smoothstep(-.2, .5, along_) * min(1., born * 2.));
}`;

const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const apart = (size) => clamp(1.95 + size * 0.0052, 2.1, 3.1), BALL = 0.8, LONGEST = 0.5;    // a ball near the others' size, with room left in the frame for its spines

/** The grains: for each spine so many lines, and so many on each, enough for the longest it gets. */
export function sown(size) {
  const n = size > 150 ? 39 : size > 50 ? 26 : 16, gap = apart(size) / (size / 2.7), wide = Math.sqrt(4 / n) * 1.45, out = [];
  const lines = Math.max(8, Math.round((TURN * wide * BALL) / gap / 8) * 8), each = Math.ceil((1.03 * BALL + LONGEST) / gap);
  for (let i = 0; i < n; i++) for (let l = 0; l < lines; l++) for (let k = 0; k < each; k++) out.push(i, l, k);
  return { n, gap, lines, places: new Float32Array(out) };
}

const PER = 6;                                                  // what's sent for each: x, y, half its length, half its width, which way it lies, how solid
const cusp = (x) => (Math.exp(-SHARP * Math.sqrt(x * x + 0.0016)) - FOOT) / (1 - FOOT);

/** One line of a spine, walked from its foot to its tip: where each grain on it goes, how much room there is, and which way the goo faces there. */
export function line({ P, Q, n, lines, gap, creep, ball, limp }, i, l, each) {
  const p = P.slice(i * 4, i * 4 + 3), high = P[i * 4 + 3], q = Q.slice(i * 4, i * 4 + 3), c = dot(q, p), u = q.map((v, a) => v - p[a] * c), long = Math.hypot(...u), v = cross(p, u), g = (l / lines) * TURN;
  const t = u.map((w, a) => (w * Math.cos(g) + v[a] * Math.sin(g)) / long);
  let edge = 9;
  for (let j = 0; j < n; j++) { if (j === i) continue; const o = [P[j * 4], P[j * 4 + 1], P[j * 4 + 2]], s = dot(t, o); if (s > 0.001) edge = Math.min(edge, (1 - dot(p, o)) / s); }
  edge = Math.min(Math.atan(edge), 1.4);
  const step = l % 8 === 0 ? 8 : l % 4 === 0 ? 4 : l % 2 === 0 ? 2 : 1, off = (creep + l * 0.618) % 1;
  let want = off * gap, gone = 0, a = edge, r = ball;
  for (let k = 1; k <= 14; k++) {
    const x = 1 - k / 14, b = x * (x * 0.35 + 0.65) * edge, r1 = ball + high * cusp(b / edge), far = Math.hypot(((a - b) * (r + r1)) / 2, r1 - r);
    for (; gone + far >= want; want += gap) {
      const at = mix(a, b, (want - gone) / Math.max(far, 1e-5)), R = mix(r, r1, (want - gone) / Math.max(far, 1e-5)), fits = step === 8 ? 1 : smooth(0.62, 0.86, ((Math.sin(at) * R * TURN) / lines / gap) * step);
      if (fits < 0.02) continue;
      const cos = Math.cos(at), sin = Math.sin(at), rate = -(r1 - r) / Math.max(a - b, 1e-4), h = Math.max(0, R - ball), drop = limp * (0.95 * h * h + 0.26 * h), in_ = 1 - (limp * h * 0.22);
      const d = p.map((w, m) => w * cos + t[m] * sin), across = p.map((w, m) => t[m] * cos - w * sin), face = d.map((w, m) => w * R - across[m] * rate), f = Math.hypot(...face);
      each(d.map((w, m) => w * R * in_ - (m === 1 ? drop : 0)), face.map((w) => w / f), fits * Math.min(1, 0.4 + want / gap), smooth(0.16, 0, at / edge) * (high > 0.02 ? 1 : 0));
    }
    gone += far; a = b; r = r1;
  }
}

function flat(front, goo, s, k, px, size) {
  const sent = new Float32Array(goo.places.length * 2);
  let m = 0;
  for (let i = 0; i < goo.n; i++) {
    if (goo.P[i * 4 + 2] < -0.75) continue;
    for (let l = 0; l < goo.lines; l++) line(goo, i, l, (q, face, fits, tip) => {
      const solid = clamp((face[2] + tip + 0.05) * 4) * (q[2] < 0 ? clamp((Math.hypot(q[0], q[1]) / goo.ball - 0.97) * 12) : 1) * fits;
      if (solid < 0.02 || m >= sent.length) return;
      const lamp = clamp(dot(face, LIGHT) * 0.5 + 0.5), tone = mix(k.lit > 0 ? lamp : 1 - lamp, 1, tip * 0.7), f = near(q[2] * 0.5) * s;
      sent[m] = q[0] * f; sent[m + 1] = -q[1] * f; sent[m + 2] = sent[m + 3] = size * mix(k.lit > 0 ? 0.5 : 0.66, 1.5, tone) * mix(1, 0.8, tip); sent[m + 5] = solid * Math.min(1, k.born * 2);
      m += PER;
    });
  }
  return drawGrains(front, px, sent.subarray(0, m), m / PER);
}

export function make(size) {
  const { n, gap, lines, places } = sown(size), long = new Array(n).fill(0);
  const P = new Float32Array(MOST * 4), Q = new Float32Array(MOST * 4), first = Array.from({ length: n }, (_, i) => { const d = spread(i, n), c = cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]), l = Math.hypot(...c); return c.map((v) => v / l); });
  /* the ones near its middle, in order round it: thinking, they stand in two rows, evenly */
  const belt = Array.from({ length: n }, (_, i) => i).filter((i) => Math.abs(spread(i, n)[1]) < 0.62).sort((a, b) => Math.atan2(spread(a, n)[2], spread(a, n)[0]) - Math.atan2(spread(b, n)[2], spread(b, n)[0]));
  if (belt.length % 2) belt.pop();
  const goo = { P, Q, n, lines, gap, places, creep: 0, ball: BALL, limp: 0 };

  /* how long a spine is, by which way it's facing */
  const length = (d, i, k) => {
    if (k.state === "listening") return 0.05 + Math.max(0, (d[0] * k.voice[0] + d[1] * k.voice[1]) * 1.15 + 0.1) * (0.26 + 0.3 * k.lv);   // some of them even in silence: it's waiting to hear
    if (k.state === "searching") return 0.04 + 0.56 * Math.max(0, Math.cos(Math.atan2(d[1], d[0]) - k.t * 3)) ** 3 * (1 - Math.abs(d[2]) * 0.4);
    if (k.state === "speaking") return (0.16 + k.lv * (0.3 + 0.2 * (i % 2))) * (0.75 + 0.25 * Math.sin(k.t * 12 + chance(i) * 9));
    if (k.state === "done") return 0.15;
    if (k.state === "error") return 0.42 + 0.1 * chance(i + 3);
    return 0;
  };

  return {
    goo,
    step(dt, k) {
      const quick = { speaking: 18, listening: 18, searching: 10 }[k.state] ?? 6, { thinking, done } = k.w;
      goo.creep = (goo.creep + dt * (0.5 + 2.2 * k.lv + 1.4 * thinking + 1.2 * k.w.searching) * (1 - 0.8 * done)) % 1;
      if (k.still) goo.creep = 0.5;
      goo.ball = BALL + 0.12 * done + 0.02 * thinking - 0.08 * k.w.error;
      goo.limp = k.w.error * mix(0.55, 1, smooth(0.42, 1, k.open));
      /* thinking, most of them slide in to a belt round its middle, and the belt tumbles; the few left over lie flat at either end */
      const roll = thinking * (k.still ? 0.5 : 0.5 + 0.75 * Math.sin(k.t * 0.8)), pitch = thinking * (k.still ? -0.2 : 0.34 * Math.sin(k.t * 0.57 + 1) - 0.1), cr = Math.cos(roll), sr = Math.sin(roll);
      const face = (v) => { const [x, y, z] = tilted(spun(v, k.turn), 0.42 + pitch); return [x * cr - y * sr, x * sr + y * cr, z]; };
      for (let i = 0; i < n; i++) {
        const at = spread(i, n), slot = belt.indexOf(i), y = at[1], a = Math.atan2(at[2], at[0]);
        let to = Math.sign(y) * mix(0.34, 1, (Math.abs(y) - 0.62) / 0.38), turned = 0;
        if (slot >= 0) { to = slot % 2 ? 0.15 : -0.15; turned = (slot / belt.length) * TURN - Math.PI - a; turned -= Math.round(turned / TURN) * TURN; }
        const up = mix(y, to, thinking), wide = Math.sqrt(Math.max(0, 1 - up * up)), round = a + turned * thinking;
        const d = face([Math.cos(round) * wide, up, Math.sin(round) * wide]), row = slot >= 0 ? thinking * (0.34 + 0.12 * Math.sin(round * 3 - k.t * 5)) : 0;
        const close = Math.max(0, d[0] * k.finger[0] + d[1] * k.finger[1] + d[2] * k.finger[2]);
        const want = length(d, i, k) + 0.34 * k.press * close ** 14;                                   // a pointer is a magnet
        long[i] += (want - long[i]) * ease(dt, k.state === "done" ? 4 + 9 * (0.5 + 0.5 * d[1]) : quick);   // done, they settle from the top down
        P.set([...d, Math.min(LONGEST, long[i] * 0.95 + row)], i * 4); Q.set(face(first[i]), i * 4);
      }
    },
    draw(front, _back, s, k, px) {
      const size_ = (px / size) * (0.25 + 0.125 * apart(size)) * 1.04;
      let how = drawCloth(front, "urchin", GRAINS, px, places, { P, Q, count: n, lines, gap, creep: goo.creep, ball: goo.ball, limp: goo.limp, lit: k.lit, born: k.born, dot_: size_, tall: long.reduce((m, v) => Math.max(m, v), 0.02) + 0.5 * k.w.thinking, scale: s, turn: 0 });
      if (how === "waiting") return how;
      if (how === "none") how = flat(front, goo, s, k, px, size_);
      tint(front, px, k.ink);
      return how;
    },
  };
}
