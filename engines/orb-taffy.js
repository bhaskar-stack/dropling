/*
  Taffy: a ball of goo that's been pulled, its skin one close cloth of fine
  grains. The grains lie in rows, and the rows run up and down over every pleat,
  so you see the pull in them. It's always that ball; how the pleats lie is what
  it's doing. Listening, they ring out from the voice's side; thinking, it's
  wrung, the pleats winding round it like twisted sweets; searching, one comb of
  them sweeps across; speaking, they stand up all round the edge with its voice.
  Done, the cloth lies smooth. Failed, it eats itself: one side folds in on a
  mouth, and the cloth pours over the rim and down its throat, gulp by gulp,
  until it chokes and pops back out, and starts again.

  The graphics card moves the grains. Without one they're set down one by one,
  over plainer pleats.
*/

import { TURN, chance, clamp, mix, near, seen } from "./orb-math.js";
import { drawCloth, drawGrains, tint } from "./orb-gpu.js";

export const layers = { back: 0, goo: [] };

const BALL = 0.97, MOUTH = [0.44, 0.32, 0.84].map((v) => v / Math.hypot(0.44, 0.32, 0.84)), LIGHT = [-0.54, 0.6, 0.59];

const CLOTH = `
uniform vec2 pt;
uniform float tm, lv, listen, think, seek, speak, done, inward, outward, sweep, flow, lit, poke, born, fine, dot_, ball;
uniform vec3 from, axis, beside;

float off(vec3 d, vec3 to) { return acos(clamp(dot(d, to), -.9999, .9999)); }
/* a pleat, soft on both sides: a flute, as in a skirt */
float flute(float x) { return .5 * sin(x * 6.28318 + .55 * sin(x * 6.28318)); }
vec3 pulled(vec3 d, float by) { return normalize(d + by * sin(d.yzx * 2.3 + vec3(tm * .31, 2. - tm * .23, 4. + tm * .27))); }

/* how it lies when it's left alone: even flutes from top to bottom, a little wound, as if combed */
float combed(vec3 d, float wound) {
  const vec3 A = vec3(.24, .93, .28);
  vec3 u = normalize(cross(A, vec3(0, 0, 1))), v = cross(A, u);
  float up = dot(d, A), round_ = atan(dot(d, v), dot(d, u)) / 6.28318;
  return flute(round_ * floor(15. * fine + .5) + up * wound) * smoothstep(1.02, .6, abs(up));
}

float skin(vec3 d) {
  float h = .014 * sin(d.x * 3. + d.y * 2. + tm * .7) + .01 * sin(d.y * 4.1 - d.z * 2. - tm * .5), out_ = length(d.xy);
  if (listen > .01) { float a = off(pulled(d, .2), from); h += listen * (.075 + .1 * lv) * flute(a * 2.9 * fine - inward) * exp(-a * a * .12) * smoothstep(.1, .55, a) * smoothstep(3., 2., a); }
  if (think > .01) {
    vec3 k = pulled(d, .16), u = beside, v = cross(axis, u);
    float up = dot(k, axis), round_ = atan(dot(k, v), dot(k, u)) / 6.28318;
    float f = fract(round_ * floor(9. * fine + .5) + up * (2.6 + .7 * sin(tm * .8)) - flow);
    h += think * .17 * (smoothstep(0., .72, f) * (1. - smoothstep(.72, 1., f)) - .5) * smoothstep(1., .72, abs(up));
  }
  if (seek > .01) { float b = off(pulled(d, .1), vec3(.86, .5, .1)) - sweep; h += seek * (.15 * flute(b * 3.2 * fine) * exp(-b * b * 3.2) + .03 * combed(pulled(d, .06), .9) * (1. - exp(-b * b * 3.))); }
  if (speak > .01) {
    float g = atan(d.y, d.x), loud = .4 + .6 * pow(.5 + .5 * sin(g * 3. + 1.3 * sin(g * 2. - outward * .8) + outward * 1.7), 1.5);
    float f = g / 6.28318 * floor(15. * fine) + .45 * sin(g * 2. + outward) + out_ * .9 - outward * .2;
    h += speak * (.09 + .2 * lv * loud) * (sqrt(pow(sin(f * 3.14159), 2.) + .015) - .62) * smoothstep(.1, .8, out_);   /* round lobes with a tuck between, as a ruffle has */
    h += speak * (.02 + .07 * lv) * sin(out_ * 9. - outward * 6.) * smoothstep(1., .5, out_);
  }
  if (done > .01) h += done * .06 * combed(pulled(d, .05), 1.1);
  float r = length(d.xy - pt);
  return h + poke * step(0., d.z) * (-.3 * exp(-r * r * 11.) + .06 * exp(-(r - .5) * (r - .5) * 40.));
}`;

const PLACE = `
uniform float err, fold, throat, gone, seeds, stride;
uniform vec3 mouth;
vec3 A, U, V;                                 /* out through the mouth, and the two ways across it */

/* where a grain goes, which way it faces there, whether anything hides it, and how far out of a crease it is */
void lying(vec3 d, out vec3 p, out vec3 n, out float clear_, out float deep) {
  vec2 e = vec2(1, -1) * .012;
  float h = skin(d);
  vec3 slope = (e.xyy * skin(normalize(d + e.xyy)) + e.yyx * skin(normalize(d + e.yyx)) + e.yxy * skin(normalize(d + e.yxy)) + e.xxx * skin(normalize(d + e.xxx))) / (4. * e.x * e.x);
  slope -= dot(slope, d) * d;
  n = normalize(d - slope); p = d * (ball + h);
  /* pulled tight, they gather along the crests */
  p += slope * .035 / (1. + length(slope));
  /* and one that's behind a pleat can't be seen */
  clear_ = d.z < -.35 ? 0. : 1.;
  for (int i = 1; i <= 5; i++) { vec3 q = p + n * .02 + vec3(0, 0, float(i) * .06); float l = length(q); if (l < 1.3) clear_ = min(clear_, smoothstep(-.035, -.012, l - ball - skin(q / l))); }
  deep = smoothstep(-.12, .1, h);
}

/* one side of the ball folded in through the rest, "fold" being how far from the middle it turns back (1 is not at all), with a throat down the middle of it */
float pit(float l) { return throat * exp(-l * l * 13.); }
vec3 gulped(vec3 d) {
  float far = dot(d, A), g = atan(dot(d, V), dot(d, U)), pleat = g * 11. / 6.28318 + .2 * sin(g * 2.);
  float rim = exp(-pow((far - fold) * 4., 2.)) * smoothstep(1., .8, fold);
  vec3 p = d * (ball + .012 * sin(d.x * 3. + d.y * 2. + tm * .7) + .03 * combed(d, 1.1) + .1 * rim * flute(pleat));
  float over = dot(p, A) - fold * ball;
  p -= (over + sqrt(over * over + .004)) * A;                             /* turned back round a soft edge, not a crease */
  float l = length(p - A * dot(p, A));
  return p + A * smoothstep(fold - .25, fold + .25, far) * (.075 * flute(pleat + .12 * l) * smoothstep(.04, .3, l) - pit(l));
}
void eaten(out vec3 p, out vec3 n, out float clear_, out float deep) {
  /* the cloth lies round the mouth as seeds do in a sunflower: pushed along, that's the same pattern again, so it can pour in for ever */
  uint i = uint(gl_InstanceID);
  p = vec3(0); n = vec3(0, 0, -1); clear_ = deep = 0.;
  if (float(i) >= seeds) return;
  float g = float((i * uint(stride)) % uint(seeds)) / seeds * 6.28318, k = 1. - 2. * fract((float(i) + .5) / seeds - gone);
  A = mouth; U = normalize(cross(vec3(0, 1, 0), A)); V = cross(A, U);
  vec3 d = normalize(A * k + (U * cos(g) + V * sin(g)) * sqrt(max(0., 1. - k * k)));
  vec3 a = normalize(cross(d, abs(d.y) < .9 ? vec3(0, 1, 0) : vec3(1, 0, 0))) * .012, b = cross(d, a);
  p = gulped(d);
  n = normalize(cross(gulped(normalize(d + a)) - gulped(normalize(d - a)), gulped(normalize(d + b)) - gulped(normalize(d - b))));
  if (dot(n, k < fold ? d : A) < 0.) n = -n;
  /* what's between it and you: the ball, less what's been folded away */
  clear_ = 1.;
  for (int j = 1; j <= 14; j++) {
    vec3 q = p + n * .035 + vec3(0, 0, float(j * j) * .0085 + .02); float up = dot(q, A); vec3 m = q + A * pit(length(q - A * up)); m -= 2. * (dot(m, A) - fold * ball) * A;
    clear_ = min(clear_, smoothstep(.055, .015, min(min(.94 - length(q), fold * ball - up), length(m) - 1.)));
  }
  deep = k < fold ? 1. : mix(1., smoothstep(0., .62, length(p - A * dot(p, A))), .85);        /* dimmer down the throat */
  /* and it still gives under a finger */
  vec2 f = p.xy - pt; float push = poke * .3 * exp(-dot(f, f) * 11.);
  p.z -= push; n = normalize(n - vec3(f * 22. * push, 0));
}

/* its x, y from the middle, its size, and how solid it is */
vec4 grain(vec3 d) {
  /* going from one lie to the other the ball stays whole: each grain in its own time shrinks away where it was and comes up in its new place */
  float turn_ = clamp(err * 2.4 - 1.4 * fract(sin(float(gl_InstanceID) * 12.9898) * 43758.5453), 0., 1.), grown = abs(turn_ * 2. - 1.);
  vec3 p, n; float clear_, deep;
  if (turn_ < .5) lying(d, p, n, clear_, deep); else eaten(p, n, clear_, deep);
  if (n.z < -.02 || clear_ < .01) return vec4(0);
  float lamp = dot(n, vec3(-.54, .6, .59)) * .5 + .5, tone = lit > 0. ? smoothstep(.16, .98, lamp) : smoothstep(.86, .06, lamp);
  float big = mix(lit > 0. ? .36 : .66, lit > 0. ? 1.42 : 1.5, tone) * mix(lit > 0. ? mix(.62, .5, err) : mix(.78, .7, err), 1.08, deep);   /* down in a pleat it's darker */
  return vec4(p.xy / (1. - p.z * .2 * .5), big * dot_ * mix(.55, 1., grown), clear_ * min(1., grown * 4.) * smoothstep(-.02, .22, n.z) * min(1., born * 2.));
}`;

const apart = (size) => clamp(1.95 + size * 0.0058, 2.1, 3.2);

/** The cloth: rows round the ball, each a half step on from the last, as knitting lies. */
export function woven(size) {
  const R = size / 2.7, gap = apart(size) / R, rows = Math.max(9, Math.round(Math.PI / (gap * 0.9))), out = [];
  for (let r = 0; r < rows; r++) {
    const lat = ((r + 0.5) / rows - 0.5) * Math.PI, n = Math.max(1, Math.round((TURN * Math.cos(lat)) / gap));
    for (let i = 0; i < n; i++) { const a = ((i + (r % 2) / 2) / n) * TURN; out.push(Math.cos(lat) * Math.cos(a), Math.sin(lat), Math.cos(lat) * Math.sin(a)); }
  }
  return new Float32Array(out);
}

const GOLD = (Math.sqrt(5) - 1) / 2;
/** How many of n grains to lay as a sunflower's seeds, and the step from one to the next: the count whose golden turn comes nearest to whole, so the last seed meets the first. */
export function sown(n) {
  let best = n, miss = 1;
  for (let c = n; c > n * 0.96; c--) { const e = Math.abs(c * GOLD - Math.round(c * GOLD)); if (e < miss) { best = c; miss = e; } }
  return [best, Math.round(best * GOLD)];
}

const soft = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const LOOP = 4.8, GULPS = [0.2, 0.95, 1.7];
/**
 * Where it is in eating itself, "since" seconds after it began: three gulps, each folding it further in; it chokes, trembling;
 * and pops back, bringing some up. How far from the middle it's folded, how much has gone down, how deep the throat is, and how it swells.
 */
export function gulp(since) {
  const v = since % LOOP, down = GULPS.map((a) => soft(a, a + 0.55, v)), back = soft(3.25, 3.4, v), after = v - 3.4;
  const choke = v > 2.4 && v < 3.25 ? Math.sin(v * 62) : 0, open = GULPS.reduce((s, a, i) => s + (0.1 + 0.05 * i) * Math.sin(Math.PI * clamp((v - a) / 0.62)), 0);
  return {
    fold: 0.74 - (0.18 * down[0] + 0.18 * down[1] + 0.16 * down[2]) * (1 - back) + 0.014 * choke + (after > 0 ? 0.1 * Math.exp(-after * 5) * Math.sin(after * 16) : 0),
    gone: Math.floor(since / LOOP) * 0.17 + 0.06 * down[0] + 0.08 * down[1] + 0.1 * down[2] - 0.09 * back + 0.02 * soft(3.8, 4.7, v),
    throat: 0.3 + open - 0.16 * soft(2.35, 2.5, v) * (1 - back),
    swell: 1 + (after > 0 ? 0.07 * Math.exp(-after * 5) * Math.sin(after * 20) : 0.008 * choke),
  };
}
const STILL = 2.1;                                              // held with its mouth full

const ACROSS = [MOUTH[2], 0, -MOUTH[0]].map((v) => v / Math.hypot(MOUTH[0], MOUTH[2])), UP = [MOUTH[1] * ACROSS[2], MOUTH[2] * ACROSS[0] - MOUTH[0] * ACROSS[2], -MOUTH[1] * ACROSS[0]];
/** The i-th seed of a mouthful, and where it's got to. */
export function eaten(i, [seeds, stride], { fold, gone, throat }) {
  const u = (i + 0.5) / seeds - gone, g = ((i * stride) % seeds) / seeds * TURN, far = 1 - 2 * (u - Math.floor(u)), s = Math.sqrt(Math.max(0, 1 - far * far)), pleat = 0.5 * Math.sin(g * 11 + 1.2 * Math.sin(g * 2));
  const R = BALL + 0.1 * pleat * Math.exp(-(((far - fold) * 4) ** 2)) * (1 - soft(0.8, 1, fold)), over = far * R - fold * BALL, l = s * R, in_ = soft(fold - 0.25, fold + 0.25, far);
  const up = far * R - (over + Math.sqrt(over * over + 0.004)) + in_ * (0.075 * pleat * soft(0.04, 0.3, l) - throat * Math.exp(-l * l * 13));
  return { at: [0, 1, 2].map((a) => MOUTH[a] * up + (ACROSS[a] * Math.cos(g) + UP[a] * Math.sin(g)) * l), inside: far > fold, l, pleat };
}

/** How far the skin stands out this way, as it's drawn without a card: the same pleats, running straight. */
export function plain(d, k, at) {
  const { w, lv } = k, [x, y, z] = d, wide = Math.hypot(x, y), dot = (a) => clamp(x * a[0] + y * a[1] + z * a[2], -1, 1), flute = (v) => 0.5 * Math.sin(v * TURN), combed = 0.06 * flute((Math.atan2(x, z) / TURN) * 15 * at.fine + y) * (1 - y ** 4);
  let h = 0.012 * Math.sin(x * 3 + y * 2 + k.t * 0.7);
  if (w.listening > 0.01) { const a = Math.acos(dot(at.from)); h += w.listening * (0.075 + 0.1 * lv) * flute(a * 2.9 * at.fine - at.inward) * clamp(a * 2 - 0.2) * clamp(3 - a); }
  if (w.thinking > 0.01) h += w.thinking * 0.15 * flute((Math.atan2(x, z) / TURN) * Math.round(9 * at.fine) + y * 2.8 - at.flow) * (1 - y ** 4);
  if (w.searching > 0.01) { const b = Math.acos(dot([0.86, 0.5, 0.1])) - at.sweep; h += w.searching * (0.15 * flute(b * 3.2 * at.fine) * Math.exp(-b * b * 3.2) + combed * 0.5); }
  if (w.speaking > 0.01) h += w.speaking * (0.09 + 0.14 * lv) * (Math.abs(Math.sin((Math.atan2(y, x) / TURN) * Math.floor(15 * at.fine) * Math.PI - at.outward * 0.6)) - 0.62) * clamp(wide * 1.4 - 0.15);
  h += w.done * combed;
  const r = (x - k.pt[0]) ** 2 + (y - k.pt[1]) ** 2;
  return h - (z > 0 ? k.press * 0.3 * Math.exp(-r * 11) : 0);
}

const PER = 6;                                                  // what's sent for each: x, y, half its length, half its width, which way it lies, how solid

/** The same cloth with no card to move it. */
function flat(front, cloth, s, k, px, dot, at, seeds, mouthful) {
  const sent = new Float32Array(cloth.length * 2), err = soft(0.01, 0.99, k.w.error), { fold } = mouthful;
  let m = 0;
  const put = (x, y, z, n, dim, solid) => {
    const l = Math.hypot(...n) || 1, lamp = clamp(((n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / l) * 0.5 + 0.5), f = near(z * 0.5) * s;
    sent[m] = x * f; sent[m + 1] = -y * f; sent[m + 2] = sent[m + 3] = dot * dim * mix(k.lit > 0 ? 0.4 : 0.66, 1.4, k.lit > 0 ? lamp : 1 - lamp); sent[m + 5] = solid * Math.min(1, k.born * 2);
    m += PER;
  };
  for (let i = 0; i < cloth.length; i += 3) {
    const turn = clamp(err * 2.4 - 1.4 * chance(i)), grown = clamp(Math.abs(turn * 2 - 1) * 4);
    if (turn < 0.5) {
      const d = seen([cloth[i], cloth[i + 1], cloth[i + 2]], k.turn);
      if (d[2] < -0.1) continue;
      const h = plain(d, k, at), e = 0.03, right = (plain([d[0] + e, d[1], d[2]], k, at) - h) / e, up = (plain([d[0], d[1] + e, d[2]], k, at) - h) / e, R = BALL + h;
      put(d[0] * R, d[1] * R, d[2], [d[0] - right, d[1] - up, d[2]], 1, clamp((d[2] + 0.1) * 5) * grown);
    } else if (i / 3 < seeds[0]) {
      const { at: p, inside, l, pleat } = eaten(i / 3, seeds, mouthful), out = p[0] * MOUTH[0] + p[1] * MOUTH[1] + p[2] * MOUTH[2];
      /* in the bowl it faces back toward the mouth; and there the rim may be in the way */
      const n = inside ? MOUTH.map((v, a) => 2 * fold * BALL * v - p[a]) : p, way = (fold * BALL - out) / MOUTH[2], over = Math.hypot(p[0], p[1], p[2] + way);
      const solid = clamp((n[2] + 0.02) * 5) * (inside ? clamp((1.02 - over) * 12) : 1);
      if (solid > 0) put(p[0], p[1], p[2], n, (inside ? mix(0.5, 1, soft(0, 0.62, l)) : 1) * (1 + 0.5 * pleat), solid * grown);
    }
  }
  return drawGrains(front, px, sent.subarray(0, m), m / PER);
}

export function make(size) {
  const fine = size > 110 ? 1 : size > 50 ? 0.78 : 0.6, cloth = woven(size), [seeds, stride] = sown(cloth.length / 3);
  let since = STILL, inward = 0, outward = 0, sweep = 0, flow = 0, roll = 0.6;
  return {
    step(dt, k) {
      if (k.still) { since = STILL; inward = 0.3; outward = 0.4; sweep = 1.4; flow = 0.2; roll = 0.6; return; }
      const { w } = k;
      if (k.state === "error") since += dt; else if (w.error < 0.02) since = 0;      // left halfway, it lets go from there
      inward += dt * (0.5 + 0.8 * k.lv) * (0.15 + w.listening);
      outward += dt * (0.5 + 1.3 * k.lv) * (0.15 + w.speaking);
      flow += dt * (0.1 + 0.55 * w.thinking);
      roll += dt * (0.14 + 0.3 * w.thinking) * (1 - 0.7 * w.done);
      sweep = w.searching < 0.02 ? -0.3 : sweep > Math.PI + 0.3 ? -0.4 : sweep + dt * 1.7;
    },
    draw(front, _back, s, k, px) {
      const { w } = k, out = Math.hypot(1, 0.35), lean = 0.95 + 0.25 * Math.sin(roll * 0.7), c = Math.cos(lean), v = Math.sin(lean), dot = (px / size) * (0.25 + 0.125 * apart(size));
      const err = soft(0.01, 0.99, w.error), now = gulp(since), mouthful = { fold: mix(1.1, now.fold, err), gone: now.gone, throat: now.throat * err }, { fold, gone, throat } = mouthful, big = s * mix(1, now.swell, err);
      const from = [k.voice[0] / out, k.voice[1] / out, 0.35 / out];
      let how = drawCloth(front, "taffy", CLOTH + PLACE, px, cloth, {
        tm: k.t, lv: k.lv, listen: w.listening, think: w.thinking, seek: w.searching, speak: w.speaking, done: w.done, err, fold, throat, gone: gone % 1, seeds, stride, mouth: MOUTH, inward, outward, sweep, flow, fine,
        from, axis: [v * Math.cos(roll), v * Math.sin(roll), c], beside: [c * Math.cos(roll), c * Math.sin(roll), -v],
        lit: k.lit, poke: k.press, pt: k.pt, born: k.born, dot_: dot, ball: BALL, scale: big, turn: k.turn,
      });
      if (how === "waiting") return how;
      if (how === "none") how = flat(front, cloth, big, k, px, dot, { fine, inward, outward, sweep, flow, from }, [seeds, stride], mouthful);
      tint(front, px, k.ink);
      return how;
    },
  };
}
