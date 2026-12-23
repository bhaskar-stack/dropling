/*
  One solid orb melting into another. Each says how far any place is from its
  goo, so the goo of one on its way to being the other is just somewhere between
  the two answers: what only the old one has draws in, what only the new one has
  fills out, and the skin never breaks between.

  It gives first at the upper left, as the dot orbs' grains do, and runs across
  from there; it swells a little in the middle, and is stirred round as it goes,
  so it reads as goo being worked and not as a picture fading. Each goes soft
  before it goes: Glaze's goo floods the bare ball, Knot's strands and Huddle's
  segments run into each other. Coming, they firm up last.
*/

import { mix } from "./orb-math.js";
import { drawShader, readied } from "./orb-gpu.js";
import { SHARED, common, sized } from "./orb-solid.js";

/** How long it takes, in seconds. */
export const MELTS = 1.15;
const STIR = 0.9;          // how far round it's stirred, in radians
const MOST = 540;          // real pixels across it's worked out in: two bodies at once is a lot to ask, and a big one would stutter
const FAR = 0.34;          // past this far from its goo, one body has no more say in where the other's goes

/** A body's part of the shader with everything it declares under a name of its own, so two can share one. */
export function named(part, by) {
  const all = `${part.uniforms}\n${part.goo}\n${sized(part)}`, own = new Set();
  for (const [, list] of all.matchAll(/uniform \w+ ([^;]+);/g)) for (const n of list.split(",")) own.add(n.trim().replace(/\[.*/, ""));
  for (const [, n] of all.matchAll(/^(?:float|int|vec[234]|void) (\w+)/gm)) own.add(n);
  const rename = (text) => text.replace(/\b[A-Za-z_]\w*\b/g, (n) => (own.has(n) ? by + n : n));
  return { own, code: rename(all), shut: rename(part.shut ?? "0."), skin: rename(part.skin ?? "") };
}

/** The shader for two bodies and everything between them. */
export function between(one, two) {
  const parts = [one, two].map((part, i) => ({ ...part, by: "ab"[i], ...named(part, `${"ab"[i]}_`) }));
  return `${SHARED}
uniform float go, back;                  /* how far along it is; back is 1 when it's going from the second to the first */
uniform vec4 stir;                       /* how far round each has been stirred */
${parts.map((p) => p.code).join("\n")}
float now = 0., front = 0.;                       /* how much of the second there is, just here */
vec3 a_way(vec3 p) { return vec3(p.x * stir.x - p.y * stir.y, p.x * stir.y + p.y * stir.x, p.z); }
vec3 b_way(vec3 p) { return vec3(p.x * stir.z - p.y * stir.w, p.x * stir.w + p.y * stir.z, p.z); }
void here(vec3 p) {
  float v = clamp(go * 1.55 - .55 * clamp(.5 + .4 * (p.x - p.y), 0., 1.), 0., 1.);
  v = v * v * (3. - 2. * v);
  now = mix(v, 1. - v, back); front = 0.;
  ${parts.map((p) => (p.loosens ? `${p.by}_loose = smoothstep(0., .5, ${p.by === "a" ? "now" : "1. - now"}); front = max(front, ${p.by}_loose * (1. - ${p.by}_loose));` : "")).join(" ")}
}
float between(vec3 p) {
  here(p);
  float a = 0., b = 0.;
  if (now < 1.) a = min(a_at_(a_way(p)), ${FAR});
  if (now > 0.) b = min(b_at_(b_way(p)), ${FAR});
  return mix(a, b, now) - .2 * now * (1. - now);
}
void main() {
  vec2 uv = (gl_FragCoord.xy / res * 2. - 1.) * 1.35;
  vec3 from = vec3(uv, 2.6), way = normalize(vec3(-uv * .089, -1.));
  float b = dot(from, way), inside = b * b - dot(from, from) + reach * reach;
  if (inside < 0.) { o = vec4(0); return; }
  inside = sqrt(inside);
  float s = -b - inside, end = -b + inside, px = 2.7 / res.x, closest = 9., at = s, cover = 0., x_ = 9., y_ = -9.;
  ${parts.map((p) => (p.gathers ? `${p.by}_gather(${p.by}_way(from), ${p.by}_way(way), ${(FAR / p.size + 0.03).toFixed(3)}, x_, y_);` : "")).join(" ")}
  float was = s;
  for (int i = 0; i < 240; i++) {
    float d = between(from + way * s);
    if (d < closest) { closest = d; at = s; }
    if (d < .002) {
      cover = 1.; float in_ = s;
      for (int j = 0; j < 6; j++) { float m = (was + in_) * .5; if (between(from + way * m) < .001) in_ = m; else was = m; }
      at = in_; break;
    }
    if (s > end) break;
    /* as far as is safe for the two of them; and where one gives way to the other it's steeper still, most of all at the edge of the goo as it floods */
    was = s; s += max(d / (mix(${(1 / one.pace).toFixed(3)}, ${(1 / two.pace).toFixed(3)}, now) + 2. * now * (1. - now) + 14. * front), .003);
  }
  cover = max(cover, clamp(1.2 - closest / px, 0., 1.));
  if (cover <= 0.) { o = vec4(0); return; }
  vec3 q = from + way * at; here(q);
  /* its skin is felt more broadly the more it's between the two, so small folds don't flicker as they close */
  vec2 e = vec2(mix(.01, .05, smoothstep(0., .5, min(now, 1. - now))), 0);
  vec3 g = vec3(between(q + e.xyy) - between(q - e.xyy), between(q + e.yxy) - between(q - e.yxy), between(q + e.yyx) - between(q - e.yyx)), m = normalize(g);
  float l = dot(m, normalize(vec3(-.5, .75, .55))), w = clamp(fwidth(l), .002, .08), up = .05 * born;
  /* between the two it isn't evenly steep, so a crease is judged by how steep it is just here; at either end, as that one judges its own */
  float shut = 2.5 * max(0., .94 - between(q + m * up * 1.7) / (up * 1.7) * 2. * e.x / max(length(g), .002)), k;
  here(q); k = now;
  ${parts.map((p) => `if (${p.by === "a" ? "k < .25" : "k > .75"}) { vec3 p = ${p.by}_way(q), n = ${p.by}_way(m); shut = mix(${p.shut}, shut, smoothstep(0., .25, ${p.by === "a" ? "k" : "1. - k"})); }`).join("\n  ")}
  vec3 c = tones(l, w, shut);
  ${parts.map((p) => (p.skin ? `{ vec3 p = ${p.by}_way(q); ${p.skin} }` : "")).join(" ")}
  o = vec4(c * cover, cover);
}`;
}

const shaders = /** @type {Record<string, string>} */ ({});
/* the same shader for there and back, so there's only one to make ready for each two */
const pair = (from, to) => { const [one, two] = [from, to].sort((a, b) => (a.name < b.name ? -1 : 1)), kind = `${one.name} to ${two.name}`; return { one, two, kind, code: (shaders[kind] ??= between(one.part, two.part)) }; };

/**
 * Draw one on its way to being another.
 * @param {CanvasRenderingContext2D} to
 * @param {{ name: string, part: import("./orb-solid.js").Part, body: any }} from
 * @param {{ name: string, part: import("./orb-solid.js").Part, body: any }} into
 * @param {number} p  how far along, 0 to 1
 * @param {any} k
 * @param {number} px
 * @returns {"goo" | "waiting" | "none"}
 */
export function melt(to, from, into, p, k, px) {
  const { one, two, kind, code } = pair(from, into), back = one !== from;
  /* the one it's turning into is drawn by itself as soon as it's there, so that has to be ready as well */
  if (p === 0 && [readied(kind, code), readied(into.name, into.body.code)].includes("waiting")) return "waiting";
  const go = p * p * (3 - 2 * p), at = { [from.name]: STIR * go, [into.name]: STIR * (go - 1) }, all = {}, shared = common(k);
  let reach = 1.33;
  [one, two].forEach((side, i) => {
    const has = side.body.gives(k);
    if (has.reach) reach = Math.max(reach, has.reach);
    for (const [name, v] of Object.entries(has)) if (name !== "reach") all[`${"ab"[i]}_${name}`] = v;
  });
  const glint = (side) => side.body.glint?.(k) ?? k.rgb.glint, [g, h] = [glint(from), glint(into)];
  return drawShader(to, kind, code, px, {
    ...shared, ...all, reach: Math.min(1.9, reach + 0.05), glint: g.map((v, i) => mix(v, h[i], go)), go: p, back: back ? 1 : 0,
    stir: Float32Array.of(Math.cos(at[one.name]), Math.sin(at[one.name]), Math.cos(at[two.name]), Math.sin(at[two.name])),
  }, Math.min(px, MOST));
}
