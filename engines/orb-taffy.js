/*
  Taffy: a ball of goo that's been pulled, soft in the middle and finely pleated
  where it turns away from you. It's always that ball; how the pleats lie is what
  it's doing. Listening, they ring out from the voice; thinking, they're pulled
  and folded, over and over; searching, one comb of them sweeps across; speaking,
  its voice shakes the whole skin into dimples. Done, they lie combed and even.
  Failed, they do but for one snag, which puckers the skin and drags them towards
  it, its colour gone; it nearly smooths out, and catches again.

  A pleat is smooth on one side and drops off on the other. Facing you, that
  hardly shows; near the edge the drop turns away and catches the light as a thin
  white line. That's why the lines gather at the rim and the middle stays calm.
  The rim itself melts into the page. Inside, two neighbouring colours drift
  about with a warmer light between them, which leans towards what's going on.

  An accent gives it those colours. In black and white it's only that: black,
  with the pleats white, or the other way round on a dark page. With no graphics card it's drawn flat, with its pleats as lines.
*/

import { TURN, clamp } from "./orb-math.js";
import { drawShader } from "./orb-gpu.js";

export const layers = { back: 0, goo: [] };

const FRAGMENT = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 res, pt;
uniform float tm, lv, listen, think, seek, speak, done, err, inward, outward, sweep, flow, lit, poke, born, fine, plain, open;
uniform vec3 one, two, warm, line_, from, axis;

const vec3 SNAG = vec3(.55, .4, .733);     /* where it catches: up to the right */

/* a pleat: a slow rise, then a softer or sharper drop */
float pleat(float x, float soft) { float f = fract(x); return f * (1. - smoothstep(1. - soft, 1., f)) - .4; }
float off(vec3 d, vec3 to) { return acos(clamp(dot(d, to), -.9999, .9999)); }
/* the skin pulled out of true, so no pleat runs straight */
vec3 pulled(vec3 d, float by) { return normalize(d + by * sin(d.yzx * 2.3 + vec3(tm * .31, 2. - tm * .23, 4. + tm * .27))); }
/* pleats lying round a point: bunched here, spread there, and smoothed away at the point itself, or they'd close up into a target */
float round_(vec3 d, vec3 to, float many, float moved) {
  float a = off(d, to), open = sin(a);
  return pleat(a * many * fine + .55 * sin(a * 2.7 + 1.) - moved, .4 + .2 * sin(a * 5. + d.x * 3.)) * smoothstep(.3, .8, open);
}
/* where they show and where they fade, along their length */
float patchy(vec3 d, vec3 by) { return smoothstep(-.7, .6, sin(dot(d, by) * 2.7 + tm * .24)); }

/* fine dimples, never the same twice */
vec3 stray(vec3 p) { uvec3 q = uvec3(ivec3(p) + 512) * uvec3(1597334673u, 3812015801u, 2798796415u); uint h = q.x ^ q.y ^ q.z; return vec3(uvec3(h, h * 16807u, h * 48271u) >> 8u) / 8388608. - 1.; }
float dimples(vec3 p) {
  vec3 i = floor(p), f = p - i, u = f * f * (3. - 2. * f);
  vec2 e = vec2(0, 1);
  return mix(mix(mix(dot(stray(i), f), dot(stray(i + e.yxx), f - e.yxx), u.x), mix(dot(stray(i + e.xyx), f - e.xyx), dot(stray(i + e.yyx), f - e.yyx), u.x), u.y),
             mix(mix(dot(stray(i + e.xxy), f - e.xxy), dot(stray(i + e.yxy), f - e.yxy), u.x), mix(dot(stray(i + e.xyy), f - e.xyy), dot(stray(i + 1.), f - 1.), u.x), u.y), u.z);
}

/* how far the skin stands out from a plain ball, this way */
float skin(vec3 d) {
  float busy = max(max(max(listen, think), max(seek, speak)), max(done, err));
  /* there are always a few pleats, drifting round */
  float h = .045 * round_(pulled(d, .26), axis, 6., flow * .4) * patchy(d, axis.zxy) * (1. - .8 * busy) * (1. - speak) + .012 * sin(d.x * 3. + d.y * 2. + tm * .7);
  /* rings from the voice, dying away as they cross */
  if (listen > .01) h += listen * (.045 + .05 * lv) * round_(pulled(d, .14), from, 6., inward) * exp(-off(d, from) * .3) * mix(1., patchy(d, vec3(1.4, .5, .3)), .6);
  /* pulled and folded: lying one way here and another there, and turning */
  if (think > .01) {
    vec3 k = pulled(d, .42);
    float m = smoothstep(-.35, .35, sin(dot(k, axis.zxy) * 2.4 + flow));
    h += think * .075 * mix(round_(k, axis, 6.5, flow * 1.4), round_(k, axis.yzx, 5.5, -flow), m) * (.35 + .65 * abs(m * 2. - 1.));
  }
  /* one comb of them, from end to end */
  if (seek > .01) { float b = off(pulled(d, .07), vec3(.86, .5, .1)) - sweep; h += seek * .085 * pleat(b * 8. * fine, .42) * exp(-b * b * 6.); }
  /* its own voice shakes it all over */
  if (speak > .01) h += speak * (.045 + .085 * lv) * dimples(pulled(d, .1) * (3. + 4.6 * fine) + vec3(0, 0, outward));
  /* combed, all the way round the edge */
  if (done > .01) { vec3 c = vec3(.2, .3, .933); h += done * .07 * round_(pulled(d, .08), c, 7., .1) * smoothstep(.5, 1.05, off(d, c)); }
  /* combed the same, but caught at one place: they're dragged towards it, and it's puckered round, like cloth on a pulled thread */
  if (err > .01) {
    vec3 c = vec3(.2, .3, .933), t = normalize(cross(SNAG, vec3(0, 1, 0))), v = cross(t, SNAG);
    float a = off(d, SNAG), near = exp(-a * a * 4.5) * open, b = off(pulled(d, .08), c) - .42 * near, g = atan(dot(d, v), dot(d, t));
    h += err * (.07 * pleat(b * 7. * fine + .55 * sin(b * 2.7 + 1.) - .1, .4) * smoothstep(.5, 1.05, off(d, c) + near)
      + open * (.05 * sin(g * 9. + 2. * sin(g * 2.)) * smoothstep(.05, .22, a) * exp(-a * a * 6.) - .16 * exp(-a * a * 36.)));
  }
  /* a finger on it: a dent, and a ring round it */
  float r = length(d.xy - pt);
  return h + poke * step(0., d.z) * (-.2 * exp(-r * r * 16.) + .03 * exp(-(r - .4) * (r - .4) * 70.));
}

float away(vec3 p) { float l = length(p); return l - .97 - skin(p / max(l, 1e-4)); }

void main() {
  vec2 uv = (gl_FragCoord.xy / res * 2. - 1.) * 1.35 / (.4 + .6 * born);
  float px = 2.7 / res.x, far = 1.2, tall = far * far - dot(uv, uv);
  if (tall < 0.) { o = vec4(0); return; }
  vec3 p = vec3(uv, sqrt(tall));
  float top = p.z, near = 9., at = p.z, cover = 0.;
  for (int i = 0; i < 56; i++) {
    float d = away(p);
    if (d < near) { near = d; at = p.z; }
    if (d < .001) { cover = 1.; break; }
    p.z -= max(d * .55, .002);
    if (p.z < -.5) break;
  }
  cover = max(cover, clamp(1. - near / (px * 1.5), 0., 1.));
  if (cover <= 0.) { o = vec4(0); return; }
  p.z = at;
  /* the outline is the real, pleated one, but the pleats are lit as if drawn on the plain ball: behind a real one the next line would come and go */
  float in_ = .97 * .97 - dot(uv, uv);
  if (in_ > 0.) p.z = sqrt(in_);
  /* felt out no finer than a pixel, so small ones blur their pleats rather than sparkle */
  vec2 e = vec2(1, -1) * max(.006, px * .9);
  vec3 n = normalize(e.xyy * away(p + e.xyy) + e.yyx * away(p + e.yyx) + e.yxy * away(p + e.yxy) + e.xxx * away(p + e.xxx));
  vec3 d = normalize(p), q = pulled(d, .5);

  /* the colours inside, drifting */
  float blend = .5 + .5 * sin(q.x * 2.1 - q.y * 1.4 + 1.2 * sin(q.y * 2.2 + tm * .35) + tm * .22);
  vec3 c = mix(one, two, smoothstep(.1, .9, blend));
  /* and the light between them, a soft streak with one sharper side */
  float s = q.x * .8 + q.y * .55 + .3 * sin(q.y * 2.6 - tm * .4) + .25 * sin(tm * .3);
  float streak = exp(-s * s * (s > 0. ? 34. : 7.)) * (.45 + .4 * sin(q.y * 2. + tm * .5));
  float b = off(d, vec3(.86, .5, .1)) - sweep;
  float light = streak * (1. - .75 * max(seek, max(speak, done)))
    + listen * (.25 + .6 * lv) * exp(-pow(off(d, from), 2.) * 1.5)
    + seek * .85 * exp(-(b - .12) * (b - .12) * 16.)
    + speak * (.25 + .7 * lv) * exp(-dot(uv, uv) * 3.2)
    + done * .6 * exp(-dot(uv - vec2(.16, .22), uv - vec2(.16, .22)) * 2.4);
  /* it gathers under a finger too */
  light += poke * .8 * exp(-dot(d.xy - pt, d.xy - pt) * 11.);
  c = mix(c, warm, clamp(light, 0., .95));
  float grey = dot(c, vec3(.3, .55, .15));
  c = mix(c, plain > .5 ? vec3(mix(grey, .55, .7)) : grey * vec3(.98, .97, 1.02), err * mix(.3, .95, exp(-pow(off(d, SNAG), 2.) * 2.) * min(open, 1.)));

  /* white where the skin turns away (dark, on a white ball): that's every pleat's far side, and the rim */
  float turned = 1. - clamp(n.z, 0., 1.), rim = 1. - sqrt(max(0., 1. - dot(d.xy, d.xy)));
  float shine = smoothstep(.22, .95, turned), melt = smoothstep(.6, 1., rim);
  /* each pleat and dimple has a lit side and a shaded one */
  c *= 1. + clamp(dot(n - d, vec3(-.35, .75, .3)), -.35, .3) * (.45 + .4 * speak);
  c = mix(c, lit < 0. || plain > .5 ? line_ : mix(line_, one, .5 * melt), shine * (lit < 0. ? 1. : .9) * (1. - .75 * speak));
  /* and when it speaks, warm light along the dimples */
  c = mix(c, mix(warm, line_, plain * step(0., -lit)), speak * .8 * smoothstep(.1, .38, turned - rim * .8));
  /* and the rim melts away */
  float a = 1. - melt * (.6 + .4 * smoothstep(.3, .95, turned)) * .95;
  a *= mix(smoothstep(-.03, .02, in_), 1., speak);
  /* speaking, the goo draws in and leaves a pale skin round it, with colour caught along the edges of its dimples */
  float shell = speak * smoothstep(.8, .9, length(d.xy) + (turned - rim) * .12);
  if (shell > 0.) {
    float line = smoothstep(.55, .95, turned);
    vec3 pale = lit < 0. ? mix(vec3(1), warm, .3) : mix(two, one, .5);
    c = mix(c, mix(pale, mix(two, warm, .25), line), shell);
    a = mix(a, mix(lit < 0. ? .62 : .42, .95, line), shell);
  }
  o = vec4(c * a, a) * cover * min(1., born * 1.4);
}`;

const grey = (v) => [v, v, v];

/** The three colours in it, from the accent: itself and a neighbour, and a paler, warmer one for the light. Black and white stay black and white: greys near the ink, and a softer one. */
export function tones([r, g, b]) {
  const top = Math.max(r, g, b), low = Math.min(r, g, b), vivid = top - low;
  if (vivid < 0.08) return top > 0.5 ? { one: grey(0.95), two: grey(0.78), warm: grey(1), plain: true } : { one: grey(0.07), two: grey(0.2), warm: grey(0.5), plain: true };
  const hue = 60 * (top === r ? ((g - b) / vivid + 6) % 6 : top === g ? (b - r) / vivid + 2 : (r - g) / vivid + 4);
  const l = (top + low) / 2, s = Math.min(1, (vivid / (1 - Math.abs(2 * l - 1) || 1)) * 1.05);
  const at = (h, light) => [0, 8, 4].map((n) => { const j = (n + (h + 360) / 30) % 12; return light - s * Math.min(light, 1 - light) * Math.max(-1, Math.min(j - 3, 9 - j, 1)); });
  const mid = clamp(l + 0.12, 0.54, 0.69);
  return { one: at(hue, mid), two: at(hue - 24, mid + 0.02), warm: at(hue + 26, 0.83), plain: false };
}

export function make(size) {
  const fine = size > 110 ? 1 : size > 50 ? 0.75 : 0.5;          // fewer, broader pleats on a small one
  let inward = 0, outward = 0, sweep = 0, flow = 0, roll = 0.6;
  return {
    step(dt, k) {
      if (k.still) { inward = 0.3; outward = 0.4; sweep = 1.4; flow = 0.2; roll = 0.6; return; }
      const { w } = k;
      inward += dt * (0.7 + 0.9 * k.lv) * (0.15 + w.listening);
      outward += dt * (0.5 + 1.3 * k.lv) * (0.15 + w.speaking);
      flow += dt * (0.12 + 0.5 * w.thinking);
      roll += dt * (0.14 + 0.5 * w.thinking) * (1 - 0.7 * w.done);
      sweep = w.searching < 0.02 ? -0.3 : sweep > Math.PI + 0.5 ? -0.5 : sweep + dt * 1.7;   // off one end, and on again at the other
    },
    draw(front, _back, s, k, px) {
      const { w } = k, out = Math.hypot(1, 0.35), { one, two, warm, plain } = tones(k.rgb.ink);
      const line = plain && k.lit > 0 ? k.rgb.page : [1, 1, 1];       // on a white ball the pleats are the page's dark
      const lean = 0.9 + 0.35 * Math.sin(roll * 0.7);
      const how = drawShader(front, "taffy", FRAGMENT, px, {
        tm: k.t, lv: k.lv, listen: w.listening, think: w.thinking, seek: w.searching, speak: w.speaking, done: w.done, err: w.error, inward, outward, sweep, flow, fine, open: k.open,
        from: [k.voice[0] / out, k.voice[1] / out, 0.35 / out], axis: [Math.sin(lean) * Math.cos(roll), Math.sin(lean) * Math.sin(roll), Math.cos(lean)],
        lit: k.lit, poke: k.press, pt: k.pt, born: k.born, one, two, warm, line_: line, plain: plain ? 1 : 0,
      });
      if (how !== "none") return how;

      /* flat, without a card: the same ball and colours, its pleats as pale lines */
      const wide = 0.97, shake = w.speaking * (0.01 + 0.02 * k.lv);
      const css = (c) => { const g = c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15; return `rgb(${c.map((v) => Math.round(255 * (v + (g - v) * 0.5 * w.error)))})`; };
      const paint = front.createLinearGradient(-s * 0.8, -s * 0.6, s * 0.8, s * 0.6);
      paint.addColorStop(0, css(two)); paint.addColorStop(0.45, css(warm)); paint.addColorStop(0.75, css(one));
      front.save();
      front.beginPath();
      for (let i = 0; i <= 160; i++) { const a = (i / 160) * TURN, q = 1 + shake * (Math.sin(a * 23 + outward * 5) + Math.sin(a * 14 - outward * 3)); front.lineTo(Math.cos(a) * wide * q * s, Math.sin(a) * wide * q * s); }
      front.fillStyle = paint; front.fill(); front.clip();
      front.strokeStyle = `rgb(${line.map((v) => Math.round(v * 255))})`; front.globalAlpha = 0.85; front.lineWidth = Math.max(1, s * 0.025);
      const ring = (x, y, q) => { if (q <= 0) return; front.beginPath(); front.arc(x * s, -y * s, q * s, 0, 7); front.stroke(); };
      const across = (n, y) => { for (let i = -n; i <= n; i++) { front.beginPath(); for (let j = 0; j <= 30; j++) { const x = j / 15 - 1; front.lineTo(x * s, y(x, i) * s); } front.stroke(); } };
      for (let i = 0; i < 6; i++) {
        if (w.listening > 0.5) ring(k.voice[0], k.voice[1], ((i + (inward % 1)) / 6) * 2.2);
        if (w.searching > 0.5) ring(1.9, 1.1, 1 + sweep * 0.62 + i * 0.07);
      }
      if (w.speaking > 0.5) {
        for (let i = 0; i < 46; i++) { const a = i * 2.4, q = Math.sqrt(i / 46) * 0.8, x = Math.cos(a) * q * s, y = Math.sin(a) * q * s, t = i * 1.7 + Math.sin(outward * 2 + i); front.beginPath(); front.arc(x, y, s * 0.07, t, t + 2.2); front.stroke(); }
        front.lineWidth = s * 0.2; front.globalAlpha = 0.6; ring(0, 0, 0.97);
      }
      if (w.thinking > 0.5) across(4, (x, i) => i * 0.3 + x * 0.6 + 0.13 * Math.sin(x * 4 + i * 0.8 + flow * 4));
      if (w.done > 0.5) across(3, (x, i) => i * 0.27 + 0.2 * x * x - 0.1);
      if (w.error > 0.5) across(3, (x, i) => { const y = i * 0.27 + 0.2 * x * x - 0.1, near = Math.exp(-((x - 0.5) ** 2 + (y + 0.4) ** 2) * 3); return y + (-0.4 - y) * 0.95 * near * Math.min(1, k.open); });   // all drawn to the snag
      front.restore();
      return "flat";
    },
  };
}
