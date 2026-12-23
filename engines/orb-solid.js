/*
  What the solid orbs (Huddle, Glaze, Knot) are drawn with: goo with a real
  surface, in Spike's four flat tones (lit, turning away, in shade, and a
  glint), so you can see which parts come toward you. An orb says how far any
  place is from its goo; the card walks a line in from every pixel until it
  meets it.
*/

import { clamp, mix, seen } from "./orb-math.js";

export const layers = { back: 0, goo: [] };
export const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
export const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
/** The three ways the ball faces once it's turned and tipped toward you. */
export const facing = (turn, tilt) => ({ X: seen([1, 0, 0], turn, tilt), Y: seen([0, 1, 0], turn, tilt), Z: seen([0, 0, 1], turn, tilt) });

/**
 * What a body of goo is, for the card. Kept apart from how it's drawn, so two of them can be drawn as one (orb-melt.js).
 * @typedef {object} Part
 * @property {string} uniforms
 * @property {string} goo  with a float goo(vec3 p): how far p is from it. Everything it declares starts a line, so it can be told apart from another's
 * @property {number} size  how big it's drawn; 0 when it sees to that itself
 * @property {number} pace  how much of that distance is safe to walk at once
 * @property {string} [begin]  before the walk
 * @property {boolean} [gathers]  it has a gather(), to be told of each line before it's walked
 * @property {boolean} [loosens]  it has a loose, 0 to 1: how soft its goo has gone, for while it's half something else
 * @property {string} [shut]  how far down in a crease p is, where nothing glints
 * @property {string} [skin]  what isn't goo, over the colour in c
 */

/** What every one of them is written with. */
export const SHARED = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 res;
uniform float reach, born, lv, t;
uniform vec3 ink, mid, side, glint, page;
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
/* how far p is from a rod between two places, and how far along it */
float rod(vec3 p, vec3 a, vec3 b, out float h) { vec3 ab = b - a; h = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-5), 0., 1.); return length(p - a - ab * h); }
/* l: how squarely it faces the light; w: how soft the line between two tones is; shut: how far down in a crease, where nothing glints */
vec3 tones(float l, float w, float shut) {
  vec3 c = mix(side, mid, smoothstep(.12 - w, .12 + w, l));
  c = mix(c, ink, smoothstep(.46 - w, .46 + w, l));
  return mix(c, glint, smoothstep(.93 - w, .93 + w, l - shut));
}
`;
export const CREASE = "max(0., .94 - at_(p + n * up) / up)";
/** How far a place on the page is from a body, at the size it's drawn. */
export const sized = ({ size }) => `float at_(vec3 p) { float z = ${size ? `born * ${size.toFixed(3)}` : "1."}; return goo(p / z) * z; }`;

/** The fragment shader for one body of goo. @param {Part} part */
export const solid = (part) => `${SHARED}
${part.uniforms}
${part.goo}
${sized(part)}
void main() {
  vec2 uv = (gl_FragCoord.xy / res * 2. - 1.) * 1.35;
  vec3 from = vec3(uv, 2.6), way = normalize(vec3(-uv * .089, -1.));
  /* nothing sticks out past reach, so look only where the line is inside it */
  float b = dot(from, way), inside = b * b - dot(from, from) + reach * reach;
  if (inside < 0.) { o = vec4(0); return; }
  inside = sqrt(inside);
  float s = -b - inside, end = -b + inside, px = 2.7 / res.x, closest = 9., at = s, cover = 0.;
  ${part.begin ?? ""}
  float was = s;
  /* enough steps that a line skimming along the goo still gets past it */
  for (int i = 0; i < 200; i++) {
    float d = at_(from + way * s);
    if (d < closest) { closest = d; at = s; }
    if (d < .002) {
      /* it may have stepped in under the skin: halve its way back out */
      cover = 1.; float in_ = s;
      for (int j = 0; j < 6; j++) { float m = (was + in_) * .5; if (at_(from + way * m) < .001) in_ = m; else was = m; }
      at = in_; break;
    }
    if (s > end) break;
    was = s; s += max(d * ${part.pace.toFixed(2)}, .004);
  }
  /* a line that only just missed is the edge: how near it came is how much of the pixel is goo */
  cover = max(cover, clamp(1.2 - closest / px, 0., 1.));
  if (cover <= 0.) { o = vec4(0); return; }
  vec3 p = from + way * at; vec2 e = vec2(.01, 0);
  vec3 n = normalize(vec3(at_(p + e.xyy) - at_(p - e.xyy), at_(p + e.yxy) - at_(p - e.yxy), at_(p + e.yyx) - at_(p - e.yyx)));
  float l = dot(n, normalize(vec3(-.5, .75, .55))), w = clamp(fwidth(l), .002, .08);
  float up = .05 * born, shut = ${part.shut ?? "0."};
  vec3 c = tones(l, w, shut); ${part.skin ?? ""}
  o = vec4(c * cover, cover);
}`;

/** How much bigger something looks than it is, from how near it is: the card's lines spread from your eye, so the flat drawings do too. */
export const seenAt = (z) => 1 / (1 - 0.089 * (2.6 - z));

/** The numbers every one of them needs. */
export const common = (k, reach = 1.33) => ({
  reach, born: Math.max(0.05, k.born), lv: k.lv, t: k.t,
  ink: k.rgb.ink, mid: k.rgb.ink.map((v, i) => mix(v, k.rgb.side[i], 0.42)), side: k.rgb.side, glint: k.rgb.glint, page: k.rgb.page,
});
