/*
  Knot: one thick rope of goo, tied, with no ends to find. Listening, it
  fattens and leans to the voice's side; thinking, it turns over and over and
  rolls through itself; searching, a lump runs along it, like something
  swallowed; speaking, its loops open and it ripples. Done, it's pulled tight.
  Failed, it snaps low at the front, and the two ends hang; they reach for each
  other, and fall back.

  The rope is a smooth curve through a few dozen places. With no card, it's
  drawn flat, over and under itself.
*/

import { TURN, ease, mix, seen } from "./orb-math.js";
import { drawShader } from "./orb-gpu.js";
import { common, layers, seenAt, solid } from "./orb-solid.js";

export { layers };
const LONG = 46;
export const SIZE = 0.79;

/** @type {import("./orb-solid.js").Part} */
export const PART = { size: SIZE, pace: 0.9, gathers: true, loosens: true, uniforms: `uniform vec4 P[${LONG}]; uniform float cut;`, goo: `      /* each place on it, and how thick it is there; and whether it's snapped */
/* the bits this pixel's line goes near: only these need looking at */
int close_[${LONG}];
int many = 0;
/* find them, and where the line first comes near the rope and last leaves it. wide: how near counts */
void gather(vec3 from, vec3 way, float wide, inout float first, inout float last) {
  float z = born * ${SIZE.toFixed(3)};
  for (int i = 0; i < ${LONG}; i++) {
    if (i == ${LONG - 1} && cut > .5) break;
    vec4 A = P[i], B = i == ${LONG - 1} ? P[0] : P[i + 1];
    vec3 q = (A.xyz + B.xyz) * .5 * z - from; float a = dot(q, way), room = (max(A.w, B.w) + distance(A.xyz, B.xyz) * .5 + wide) * z, off = dot(q, q) - a * a;
    if (off < room * room) { float h = sqrt(room * room - off); first = min(first, a - h); last = max(last, a + h); close_[many++] = i; }
  }
}
vec4 bit(int i) { return cut > .5 ? P[clamp(i, 0, ${LONG - 1})] : P[(i + ${LONG}) % ${LONG}]; }
/* how far apart two places are along the rope */
float apart_(float a, float b) { float g = abs(a - b); return cut > .5 ? g : min(g, ${LONG}. - g); }
float loose = 0.;
/* how much further from the rope its distance has to be exact: firm, nobody looks past its skin */
float further() { return .5 * min(loose * 8., 1.); }
/* go to the nearest bit, then slide along the curve, from bit to bit if need be, to the very nearest place. where: how far along the rope that is. skip: a place to stay away from, to find the next strand */
float near_(vec3 p, float skip, out float where) {
  float best = 1e3, h = 0.; int which = 0; where = 0.;
  for (int n = 0; n < many; n++) {
    int i = close_[n];
    if (skip >= 0. && apart_(float(i) + .5, skip) < 6.) continue;
    vec4 a = P[i], b = i == ${LONG - 1} ? P[0] : P[i + 1]; float k, d = rod(p, a.xyz, b.xyz, k) - mix(a.w, b.w, k); if (d < best) { best = d; which = i; h = k; }
  }
  where = float(which) + h;
  if (best > .07 + further()) return best - .03;
  vec4 C;
  for (int j = 0; j < 6; j++) {
    vec4 a = bit(which - 1), b = bit(which), c = bit(which + 1), e = bit(which + 2);
    vec4 c1 = .5 * (c - a), c2 = a - 2.5 * b + 2. * c - .5 * e, c3 = 1.5 * (b - c) + .5 * (e - a);
    C = b + h * (c1 + h * (c2 + h * c3));
    if (j == 5) break;
    /* how it bends counts too: on the inside of a tight loop, going by its direction alone never settles */
    vec4 T = c1 + h * (2. * c2 + 3. * h * c3); vec3 off = C.xyz - p; float tt = dot(T.xyz, T.xyz);
    h -= (dot(off, T.xyz) - T.w * length(off)) / max(tt + dot(off, 2. * c2.xyz + 6. * h * c3.xyz), .3 * tt + 1e-5);
    if (h < 0.) { if (cut > .5 && which == 0) h = 0.; else { which = (which + ${LONG - 1}) % ${LONG}; h = max(h + 1., 0.); } }
    else if (h > 1.) { if (cut > .5 && which == ${LONG - 2}) h = 1.; else { which = (which + 1) % ${LONG}; h = min(h - 1., 1.); } }
  }
  where = float(which) + h;
  return length(p - C.xyz) - C.w;
}
/* where two strands press together, they melt a little; not where one strand only bends back beside itself. Gone soft, they run into each other from further off */
float goo(vec3 p) {
  float one, two, a = near_(p, -1., one), k = .07 + .23 * loose; if (a > .08 + further()) return a;
  float b = near_(p, one, two); return smin(a, b + 1.15 * k * smoothstep(12., 7.5, apart_(one, two)), k);
}`,
  begin: "{ float first = 9., last = -9.; gather(from, way, .1, first, last); if (many == 0) { o = vec4(0); return; } s = max(s, first); end = min(end, last); at = s; }",
};
const KNOT = solid(PART);

export function make() {
  const P = new Float32Array(LONG * 4), goo = { P, cut: 0 }, lean = { big: 0.62, small: 0.3, fat: 0.18 };
  let roll = 0.2, runs = 0, over = 0, snap = null;

  return {
    goo,
    code: KNOT,
    gives: () => goo,
    step(dt, k) {
      const { w } = k;
      if (k.still) { roll = 0.2; runs = 0.64; over = 0.95 * w.thinking; }
      else {
        roll = (roll + dt * (0.2 + 1.6 * w.thinking)) % TURN; runs = (runs + dt * 0.42 * w.searching) % 1;
        over = (over + dt * 1.5 * w.thinking) % TURN; over += (Math.round(over / TURN) * TURN - over) * ease(dt, 4) * (1 - w.thinking);   // it faces you again afterwards
      }
      const to = { done: [0.55, 0.3, 0.19], speaking: [0.6 + 0.12 * k.lv, 0.3, 0.165], listening: [0.6, 0.29, 0.17] }[k.state] ?? [0.62, 0.3, 0.18];
      ["big", "small", "fat"].forEach((n, i) => { lean[n] += (to[i] - lean[n]) * ease(dt, 7); });
      const turn = 0.4 * Math.sin(k.turn * 1.3 + 0.4) * (1 - w.thinking) + over;
      const on = (v) => { const u = v * TURN, c = 3 * u + roll, r = lean.big + lean.small * Math.cos(c); return seen([Math.cos(2 * u) * r, Math.sin(2 * u) * r, lean.small * Math.sin(c)], turn, 0.28); };

      /* it snaps where it's lowest and nearest you, and stays snapped until it's another state's turn */
      if (k.state === "error" && snap === null) { let best = 9; for (let i = 0; i < 120; i++) { const p = on(i / 120), low = p[1] - 0.6 * p[2]; if (low < best) { best = low; snap = i / 120; } } }
      if (k.state !== "error" && w.error < 0.03) snap = null;
      const apart = snap === null ? 0 : w.error, open = Math.min(1.05, k.open), gap = 0.012 + 0.05 * open;
      goo.cut = snap === null ? 0 : 1;

      for (let i = 0; i < LONG; i++) {
        const f = snap === null ? i / LONG : i / (LONG - 1), v = (snap ?? 0) + (snap === null ? f : mix(f, gap + f * (1 - 2 * gap), apart)), p = on(v), far = Math.hypot(p[0], p[1]) || 1;
        const toward = (p[0] * k.voice[0] + p[1] * k.voice[1]) / far, hear = w.listening * Math.max(0, toward) ** 2;
        const near = k.press * Math.exp(-((p[0] - k.finger[0]) ** 2 + (p[1] - k.finger[1]) ** 2 + (p[2] - k.finger[2]) ** 2) * 5);
        let r = lean.fat + hear * (0.055 + 0.08 * k.lv) - w.listening * 0.035 * Math.max(0, -toward) + 0.05 * near;
        const d = Math.abs((((v - runs) % 1) + 1.5) % 1 - 0.5);
        r += w.searching * (0.15 * Math.exp(-((d * 13) ** 2)) - 0.035) + w.speaking * k.lv * 0.07 * Math.sin(v * TURN * 5 - k.t * 9);
        const push = hear * (0.03 + 0.05 * k.lv); p[0] += k.voice[0] * push; p[1] += k.voice[1] * push;
        if (apart) {
          /* near its ends it hangs, thins, and gathers into a drop */
          const e = Math.min(f, 1 - f), slack = Math.max(0, 1 - e / 0.13) ** 2, side = f < 0.5 ? 1 : 0.6;
          p[1] -= apart * slack * side * (0.1 + 0.34 * open); p[2] += apart * slack * 0.1; p[0] += apart * slack * 0.03 * Math.sin(k.t * 2.6 + f * 4);
          r = mix(r, r * (1 - 0.5 * Math.max(0, 1 - e / 0.1)) + 0.075 * Math.exp(-((e / 0.022) ** 2)), apart);
        }
        P.set([...p, r], i * 4);
      }
    },
    draw(front, _back, s, k, px) {
      const how = drawShader(front, "knot", KNOT, px, { ...common(k), ...goo });
      if (how !== "none") return how;

      /* flat, without a card: a short length at a time, furthest first, each with its shade and then its light */
      const RUN = 4, runsOf = [], last = goo.cut ? LONG - 2 : LONG;
      for (let i = 0; i < last; i += RUN) { const all = Array.from({ length: Math.min(RUN, last - i) + 2 }, (_, n) => P.subarray(((i + n) % LONG) * 4, ((i + n) % LONG) * 4 + 4)); runsOf.push([all.reduce((a, q) => a + q[2], 0) / all.length, all]); }
      runsOf.sort((a, b) => a[0] - b[0]);
      front.lineCap = "round";
      for (const [, all] of runsOf) for (const [ink, thick, off] of [[k.side, 1, 0], [k.ink, 0.66, 0.2]]) {
        front.strokeStyle = ink;
        /* bent round each place from half way before it to half way after, so there are no corners */
        for (let i = 1; i < all.length - 1; i++) {
          const [a, b, c] = [all[i - 1], all[i], all[i + 1]], r = b[3], z = s * SIZE * seenAt(b[2] * SIZE), x = -off * r * 0.7, y = off * r, half = (p, q) => [((p[0] + q[0]) / 2 + x) * z, -((p[1] + q[1]) / 2 + y) * z];
          front.lineWidth = Math.max(0, r * 2 * thick * z);
          front.beginPath(); front.moveTo(...half(a, b)); front.quadraticCurveTo((b[0] + x) * z, -(b[1] + y) * z, ...half(b, c)); front.stroke();
        }
      }
      return "flat";
    },
  };
}
