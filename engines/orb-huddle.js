/*
  Huddle: twelve lobes of goo that stick together, a ball by keeping close.
  How they hold on to each other is how it feels. Listening, the ones on the
  voice's side swell toward it; thinking, two rings of them squeeze past each
  other, a place at a time; searching, one goes round the outside on a neck,
  looking; speaking, they puff apart and press back with every word. Done, they
  pack in tight. Failed, one drops out and hangs by its neck; it's hauled nearly
  home, and drops again.

  With no card, the same lobes are drawn flat, a lit side on each.
*/

import { TURN, ease, mix, seen } from "./orb-math.js";
import { drawShader } from "./orb-gpu.js";
import { common, layers, seenAt, smooth, solid, unit } from "./orb-solid.js";

export { layers };
export const SIZE = 0.84;

const HUDDLE = solid("uniform vec4 B[13], N[2]; uniform float soft;", `
/* every lobe at once, melted together where they press: how soft the seams are is how much */
float goo(vec3 p) {
  float sum = 0., h;
  for (int i = 0; i < 13; i++) sum += exp(-(length(p - B[i].xyz) - B[i].w) / soft);
  float d = rod(p, N[0].xyz, N[1].xyz, h), thin = mix(N[0].w, N[1].w, h) * (1. - .45 * sin(h * 3.14159));   /* a neck, thinnest half way */
  sum += exp(-(d - thin) / soft);
  return -soft * log(max(sum, 1e-20));
}`, { size: SIZE, pace: 0.8 });

export function make() {
  /* one on top, two rings of five, one underneath: how far round, how high, whether it's in a ring, and which way that goes */
  const home = [[0, 1, 0, 0], ...Array.from({ length: 5 }, (_, i) => [i / 5, 0.447, 1, 1]), ...Array.from({ length: 5 }, (_, i) => [(i + 0.5) / 5, -0.447, 1, -1]), [0, -1, 0, 0]];
  const far = new Array(12).fill(0.5), big = new Array(12).fill(0.36);
  const goo = { B: new Float32Array(52), N: new Float32Array(8), soft: 0.04 }, { B, N } = goo;   // the lobes, with the middle last, and the neck to the one that's out
  let churn = 0;

  return {
    goo,
    step(dt, k) {
      const w = k.w;
      /* thinking, the two rings of five go opposite ways, a place at a time, and squeeze past each other */
      if (k.still) churn = 0.45 * w.thinking;
      else { churn += dt * 0.85 * w.thinking; churn += (Math.round(churn) - churn) * ease(dt, 5) * (1 - w.thinking); }
      const whole = Math.floor(churn), place = (whole + smooth(0.1, 0.9, churn - whole)) * (TURN / 5), pass = Math.sin((churn - whole) * Math.PI) * w.thinking;
      goo.soft = 0.034 + 0.03 * w.speaking + 0.012 * w.done + 0.02 * w.error + 0.015 * w.searching;
      N.fill(0); N[3] = N[7] = 0.02;
      home.forEach(([a, y, ring, way], i) => {
        let d = seen(ring ? [Math.cos(a * TURN + place * way) * 0.894, y, Math.sin(a * TURN + place * way) * 0.894] : [0, y, 0], k.turn, 0.42);
        const hear = Math.max(0, d[0] * k.voice[0] + d[1] * k.voice[1]) ** 2, press = k.press * Math.max(0, d[0] * k.finger[0] + d[1] * k.finger[1] + d[2] * k.finger[2]) ** 6;
        const syl = 0.5 + 0.5 * Math.sin(k.t * 9 + i * 2.4);
        let f = 0.55, r = 0.36;
        if (k.state === "listening") { f = 0.47 + hear * (0.2 + 0.2 * k.lv); r = 0.31 + hear * (0.07 + 0.08 * k.lv); }
        if (k.state === "thinking") { f = 0.54 + 0.12 * pass * (way || 0.4); r = 0.36 - 0.05 * pass; }
        if (k.state === "searching") { f = 0.47; r = 0.35; }
        if (k.state === "speaking") { f = 0.55 + k.lv * (0.1 + 0.15 * syl); r = 0.335 - 0.03 * k.lv; }
        if (k.state === "done") { f = 0.58; r = 0.41; }
        if (k.state === "error") { f = 0.5; r = 0.36; }
        const quick = ease(dt, k.state === "speaking" || k.state === "listening" ? 16 : 6);
        far[i] += (f - 0.05 * press - far[i]) * quick; big[i] += (r - big[i]) * quick;
        let p = d.map((v) => v * far[i]), size = big[i];
        const out = i === 0 ? w.searching : i === 11 ? w.error : 0;
        if (out > 0.01) {
          const s = k.t * 2.4, to = i === 0 ? [Math.cos(s) * 0.88, Math.sin(s) * 0.88, 0.3 * Math.sin(s * 0.5)] : [0.12 * Math.sin(k.t * 1.7), -0.62 - 0.32 * Math.min(1.05, k.open), 0.22];
          p = p.map((v, j) => mix(v, to[j], out)); size = mix(size, i === 0 ? 0.25 : 0.27, out);
          const root = unit(p).map((v) => v * 0.45); N.set([...root, 0.2 * out], 0); N.set([...p, (i === 0 ? 0.12 : 0.05 + 0.13 * (1 - k.open)) * out + 0.01], 4);
        }
        B.set([...p, size], i * 4);
      });
      B.set([0, 0, 0, 0.42], 48);
    },
    draw(front, _back, s, k, px) {
      const how = drawShader(front, "huddle", HUDDLE, px, { ...common(k), ...goo });
      if (how !== "none") return how;

      /* flat, without a card: furthest first */
      const z = s * SIZE, dot = (x, y, d, r, ink) => { const f = z * seenAt(d * SIZE); front.fillStyle = ink; front.beginPath(); front.arc(x * f, -y * f, Math.max(0, r) * f, 0, TURN); front.fill(); };
      if (N[3] > 0.03) for (let i = 0; i <= 12; i++) { const h = i / 12; dot(mix(N[0], N[4], h), mix(N[1], N[5], h), mix(N[2], N[6], h), mix(N[3], N[7], h) * (1 - 0.45 * Math.sin(h * Math.PI)), k.side); }
      for (const i of Array.from({ length: 13 }, (_, n) => n).sort((a, b) => B[a * 4 + 2] - B[b * 4 + 2])) {
        const [x, y, d, r] = B.subarray(i * 4, i * 4 + 4);
        dot(x, y, d, r, k.side); dot(x - r * 0.12, y + r * 0.16, d, r * 0.8, k.ink);
      }
      return "flat";
    },
  };
}
