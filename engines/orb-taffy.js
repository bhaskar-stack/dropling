/*
  Taffy: a ball of goo that's been pulled, calm in the middle and finely pleated
  where it turns away from you, lit from within. It's always that ball; how the
  pleats lie is what it's doing. Listening, they ring out from the voice's side;
  thinking, they're pulled and folded round it, over and over; searching, one comb
  of them sweeps across; speaking, its voice goes out through the edge, which
  stands up in a fringe. Done, they lie combed and even. Failed, they do but for
  one snag, which puckers the skin and drags them towards it, its colour gone; it
  nearly smooths out, and catches again.

  A pleat rises slowly on one side and drops off on the other. Facing you, that
  hardly shows; near the edge the drop turns away and catches the light as a white
  hair. So they crowd at the rim, fade out on the way in, and leave the middle to
  the colours: two neighbours drifting about, and a warmer light folded between.
  Where a pleat runs off the edge it leaves a notch, so the outline is feathered.

  An accent gives it those colours. In black and white it's black glass with white
  hairs, on a light page and a dark one. With no graphics card it's drawn flat,
  with its pleats as lines.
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

/* a pleat: a slow rise, then a drop, some of them close together and some far apart */
float pleat(float x, float soft) { x += .75 * sin(x * .9); float f = fract(x); return f * (1. - smoothstep(1. - soft, 1., f)) - .45; }
float off(vec3 d, vec3 to) { return acos(clamp(dot(d, to), -.9999, .9999)); }
/* the skin pulled out of true, so no pleat runs straight */
vec3 pulled(vec3 d, float by) { return normalize(d + by * sin(d.yzx * 2.3 + vec3(tm * .31, 2. - tm * .23, 4. + tm * .27))); }
/* where they show and where they fade, along their length */
float patchy(vec3 d, vec3 by) { return smoothstep(-.8, .7, sin(dot(d, by) * 2.7 + tm * .24)); }
/* a set of them, lying along the lines where f is even: broad ones, and finer ones between */
float folds(float f, float soft) { return pleat(f, soft) + .22 * pleat(f * 2.3 + .4, soft * 1.5); }

/* how far the skin stands out from a plain ball, this way */
float skin(vec3 d) {
  float busy = max(max(max(listen, think), max(seek, speak)), max(done, err)), out_ = length(d.xy);
  /* the middle is calm: pleats only stand up as they near the edge, some of them reaching further in than others */
  float edge = smoothstep(.3, .95, out_ + .2 * sin(dot(d, axis.yzx) * 3.1 + tm * .3)), h = .012 * sin(d.x * 3. + d.y * 2. + tm * .7) + .008 * sin(d.y * 4.1 - d.z * 2. - tm * .5);
  if (busy < .99) h += (1. - busy) * .04 * edge * folds(dot(pulled(d, .5), axis) * 5. * fine - flow, .3) * patchy(d, axis.zxy);
  /* rings from the voice, dying away as they cross */
  if (listen > .01) { float a = off(pulled(d, .26), from); h += listen * (.03 + .07 * lv) * folds(a * 5.5 * fine - inward, .2) * exp(-a * a * .4) * smoothstep(.1, .4, a) * smoothstep(2.7, 1.9, a) * mix(.3, 1., edge) * mix(.4, 1., patchy(d, vec3(2., .3, .4))); }
  /* pulled and folded over itself, round one side and then another */
  if (think > .01) {
    vec3 k = pulled(d, .5);
    float m = smoothstep(-.5, .5, sin(dot(k, axis.zxy) * 2.2 + flow));
    h += think * .06 * edge * mix(folds(dot(k, axis) * 5.5 * fine - flow * 1.6, .18), folds(dot(k, axis.yzx) * 5. * fine + flow, .18), m) * abs(m * 2. - 1.) * mix(.35, 1., patchy(k, axis));
  }
  /* one comb of them, from end to end */
  if (seek > .01) { float b = off(pulled(d, .1), vec3(.86, .5, .1)) - sweep; h += seek * .06 * folds(b * 8. * fine, .2) * exp(-b * b * 7.) * mix(.45, 1., edge); }
  /* its voice goes out through the edge, which stands up in a fringe, higher here and lower there, like a sound drawn round it */
  if (speak > .01) {
    float g = atan(d.y, d.x), many = floor(40. * fine);
    float loud = .2 + .8 * pow(.5 + .5 * sin(g * 3. + 1.3 * sin(g * 2. - outward * .8) + outward * 1.7), 1.5);
    float f = fract(g / 6.28318 * many + .9 * sin(g * 2. + outward) + .6 * sin(g * 5. - outward * 1.3) + out_ * 2.4);
    h += speak * (.03 + .16 * lv * loud) * (f * (1. - smoothstep(.6, 1., f)) - .3) * smoothstep(.35, 1., out_);
  }
  /* combed, all the way round the edge */
  if (done > .01) h += done * .045 * folds(off(pulled(d, .12), vec3(.16, .22, .962)) * 7. * fine + .1, .18) * smoothstep(.45, .95, out_);
  /* combed the same, but caught at one place: they're dragged towards it, and it's puckered round, like cloth on a pulled thread */
  if (err > .01) {
    vec3 c = vec3(.16, .22, .962), t = normalize(cross(SNAG, vec3(0, 1, 0))), v = cross(t, SNAG);
    float a = off(d, SNAG), near = exp(-a * a * 4.) * open, b = off(pulled(d, .12), c) - .5 * near, g = atan(dot(d, v), dot(d, t));
    h += err * (.045 * folds(b * 7. * fine + .1, .18) * smoothstep(.45, .95, out_ + near * .5)
      + open * (.035 * sin(g * 9. + 2. * sin(g * 2.)) * smoothstep(.05, .22, a) * exp(-a * a * 6.) - .13 * exp(-a * a * 36.)));
  }
  /* a finger on it: a dent, and a ring round it */
  float r = length(d.xy - pt);
  return h + poke * step(0., d.z) * (-.2 * exp(-r * r * 16.) + .03 * exp(-(r - .4) * (r - .4) * 70.));
}

/* one point of it, colour and cover */
vec4 at(vec2 uv, float px) {
  /* the outline is wherever the skin gets to out at the edge, so every pleat that runs off it leaves its own notch */
  float far = length(uv), out_ = .965 + (lit > 0. ? mix(.4, .9, speak) : 1.15) * (1. - .85 * max(done, err)) * skin(vec3(uv / max(far, 1e-4), 0));
  float cover = clamp((out_ - far) / px + .5, 0., 1.) * smoothstep(-.01, lit > 0. ? .075 : .035, out_ - far);
  if (cover <= 0.) return vec4(0);
  vec2 on = uv / .97; float l = min(length(on), .9995); on *= l / max(length(on), 1e-4);
  vec3 d = vec3(on, sqrt(1. - l * l));
  /* which way the skin faces here. Felt out no finer than a pixel, so small ones blur their pleats rather than sparkle */
  vec2 e = vec2(1, -1) * max(.004, px * .7);
  vec3 slope = (e.xyy * skin(normalize(d + e.xyy)) + e.yyx * skin(normalize(d + e.yyx)) + e.yxy * skin(normalize(d + e.yxy)) + e.xxx * skin(normalize(d + e.xxx))) / (4. * e.x * e.x);
  vec3 n = normalize(d - (slope - dot(slope, d) * d)), q = pulled(d, .5);

  /* the colours inside, drifting: lit from within, so no side of it is dark */
  float blend = .5 + .5 * sin(q.x * 1.9 - q.y * 1.5 + 1.1 * sin(q.y * 2. + tm * .35) + tm * .22);
  vec3 c = mix(one, two, smoothstep(.1, .9, blend));
  /* and the light between them, folded over: sharp on one side, trailing off on the other */
  float s = q.x * .8 + q.y * .55 + .45 * sin(q.y * 2.2 - tm * .4) + .3 * sin(tm * .3);
  float streak = exp(-s * s * (s > 0. ? 22. : 4.5)) * (.4 + .4 * sin(q.y * 2. + tm * .5));
  float b = off(d, vec3(.86, .5, .1)) - sweep;
  float light = streak * (1. - .85 * max(max(seek, listen), max(speak, done)))
    + listen * (.5 + .5 * lv) * exp(-pow(off(d, from), 2.) * 1.3)
    + seek * .8 * exp(-(b - .12) * (b - .12) * (b > .12 ? 6. : 26.))
    + speak * (.15 + .8 * lv) * exp(-dot(uv, uv) * 3.4)
    + done * .6 * exp(-dot(uv - vec2(.16, .22), uv - vec2(.16, .22)) * 2.6);
  light += poke * .8 * exp(-dot(d.xy - pt, d.xy - pt) * 11.);
  c = mix(c, warm, clamp(light * mix(1., .62, plain), 0., .92));
  float grey = dot(c, vec3(.3, .55, .15));
  c = mix(c, plain > .5 ? vec3(mix(grey, .4, .5)) : grey * vec3(.98, .97, 1.02), err * mix(.3, .95, exp(-pow(off(d, SNAG), 2.) * 2.) * min(open, 1.)));

  /* white where the skin turns right away. Facing you a pleat never turns that far, so the middle stays calm, and they come out as hairs towards the edge */
  float turned = 1. - clamp(n.z, 0., 1.), rim = 1. - sqrt(max(0., 1. - dot(d.xy, d.xy)));
  float glow = pow(turned, mix(2., 2.7, plain));
  c = mix(c, line_, clamp(glow * 1.4, 0., 1.));
  /* and the rim melts into the page, further where a pleat falls away, which leaves it feathered */
  float a = 1. - smoothstep(.6, 1., rim) * mix(.35, 1., smoothstep(.55, 1., turned));
  return vec4(c * a, a) * cover;
}

void main() {
  float room = 1.35 / (.4 + .6 * born), px = 2. * room / res.x;
  vec2 uv = (gl_FragCoord.xy / res * 2. - 1.) * room;
  if (length(uv) > 1.3) { o = vec4(0); return; }
  /* looked at four times over: some of these lines are finer than a pixel */
  o = (at(uv + px * vec2(.125, .375), px) + at(uv + px * vec2(-.375, .125), px) + at(uv + px * vec2(-.125, -.375), px) + at(uv + px * vec2(.375, -.125), px)) * .25 * min(1., born * 1.4);
}`;

const grey = (v) => [v, v, v];

/** The three colours in it, from the accent: itself and a neighbour, and a warmer one for the light. Deeper on a dark page, where pale ones go milky. Black and white is black glass, with a grey light. */
export function tones([r, g, b], dark) {
  const top = Math.max(r, g, b), low = Math.min(r, g, b), vivid = top - low;
  if (vivid < 0.08) return { one: grey(0.02), two: grey(0.1), warm: grey(top > 0.5 ? 0.78 : 0.62), plain: true };
  const hue = 60 * (top === r ? ((g - b) / vivid + 6) % 6 : top === g ? (b - r) / vivid + 2 : (r - g) / vivid + 4);
  const l = (top + low) / 2, s = Math.min(1, (vivid / (1 - Math.abs(2 * l - 1) || 1)) * 1.3);
  const at = (h, light) => [0, 8, 4].map((n) => { const j = (n + (h + 360) / 30) % 12; return light - s * Math.min(light, 1 - light) * Math.max(-1, Math.min(j - 3, 9 - j, 1)); });
  const mid = dark ? clamp(l + 0.08, 0.54, 0.62) : clamp(l + 0.16, 0.66, 0.74);
  return { one: at(hue, mid), two: at(hue - 20, mid), warm: at(hue + 42, dark ? 0.72 : 0.79), plain: false };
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
      sweep = w.searching < 0.02 ? -0.3 : sweep > Math.PI + 0.2 ? -0.3 : sweep + dt * 1.7;   // off one end, and on again at the other
    },
    draw(front, _back, s, k, px) {
      const { w } = k, out = Math.hypot(1, 0.12), { one, two, warm, plain } = tones(k.rgb.ink, k.lit > 0);
      const line = [1, 1, 1];
      const lean = 0.9 + 0.35 * Math.sin(roll * 0.7);
      const how = drawShader(front, "taffy", FRAGMENT, px, {
        tm: k.t, lv: k.lv, listen: w.listening, think: w.thinking, seek: w.searching, speak: w.speaking, done: w.done, err: w.error, inward, outward, sweep, flow, fine, open: k.open,
        from: [k.voice[0] / out, k.voice[1] / out, -0.12 / out], axis: [Math.sin(lean) * Math.cos(roll), Math.sin(lean) * Math.sin(roll), Math.cos(lean)],
        lit: k.lit, poke: k.press, pt: k.pt, born: k.born, one, two, warm, line_: line, plain: plain ? 1 : 0,
      });
      if (how !== "none") return how;

      /* flat, without a card: the same ball and colours, its pleats as pale lines */
      const wide = 0.97, shake = w.speaking * (0.01 + 0.03 * k.lv);
      const css = (c) => { const g = c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15; return `rgb(${c.map((v) => Math.round(255 * (v + (g - v) * 0.5 * w.error)))})`; };
      const paint = front.createLinearGradient(-s * 0.8, -s * 0.6, s * 0.8, s * 0.6);
      paint.addColorStop(0, css(two)); paint.addColorStop(0.45, css(plain ? grey(0.3) : warm)); paint.addColorStop(0.75, css(one));
      front.save();
      front.beginPath();
      for (let i = 0; i <= 240; i++) { const a = (i / 240) * TURN, q = 1 + shake * Math.sin(a * 40 + outward) * (0.6 + 0.4 * Math.sin(a * 3 + outward * 1.7)); front.lineTo(Math.cos(a) * wide * q * s, Math.sin(a) * wide * q * s); }
      front.fillStyle = paint; front.fill(); front.clip();
      /* the hairs fade on their way in from the edge */
      const hair = front.createRadialGradient(0, 0, s * 0.3, 0, 0, s * wide), rgb = line.map((v) => Math.round(v * 255));
      hair.addColorStop(0, `rgba(${rgb},0.1)`); hair.addColorStop(1, `rgba(${rgb},0.95)`);
      front.strokeStyle = hair; front.lineWidth = Math.max(0.75, s * 0.014);
      const ring = (x, y, q) => { if (q <= 0) return; front.beginPath(); front.arc(x * s, -y * s, q * s, 0, 7); front.stroke(); };
      for (let i = 0; i < 8; i++) {
        if (w.listening > 0.5) ring(k.voice[0], k.voice[1], ((i + (inward % 1)) / 8) * 1.5);
        if (w.searching > 0.5) ring(1.9, 1.1, 1 + sweep * 0.62 + i * 0.05);
      }
      if (w.speaking > 0.5) for (let i = 0; i < 40; i++) { const a = (i / 40) * TURN + 0.12 * Math.sin(outward + i), q = 0.72 - 0.2 * k.lv * (1 + Math.sin(i * 0.9 + outward * 2)); front.beginPath(); front.moveTo(Math.cos(a - 0.12) * q * s, Math.sin(a - 0.12) * q * s); front.lineTo(Math.cos(a) * s, Math.sin(a) * s); front.stroke(); }
      if (w.thinking > 0.5) for (let i = -5; i <= 5; i++) { front.beginPath(); for (let j = 0; j <= 30; j++) { const x = j / 15 - 1; front.lineTo(x * s, (i * 0.22 + x * 0.6 + 0.16 * Math.sin(x * 4 + i * 0.8 + flow * 4)) * s); } front.stroke(); }
      if (w.done > 0.5 || w.error > 0.5) for (let i = 0; i < 6; i++) {
        const q = 0.5 + i * 0.085;
        front.beginPath();
        for (let j = 0; j <= 90; j++) {                           // rings round the edge; in an error, all drawn to the snag
          const a = (j / 90) * TURN, x = Math.cos(a) * q + 0.1 * (1 - i / 6), y = Math.sin(a) * q - 0.12 * (1 - i / 6), near = w.error > 0.5 ? 0.8 * Math.exp(-((x - 0.55) ** 2 + (y + 0.4) ** 2) * 6) * Math.min(1, k.open) : 0;
          front.lineTo((x + (0.55 - x) * near) * s, (y + (-0.4 - y) * near) * s);
        }
        front.stroke();
      }
      front.restore();
      return "flat";
    },
  };
}
