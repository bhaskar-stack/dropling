/*
  Bead and Lava: a whole ball covered in goo, drawn by the graphics card.

    bead   rows of drops, swelling until they run together
    lava   round globs that rise, join and pinch apart

  They share one idea. tone() says how much goo there is at a place on the ball,
  from the light and from what the state is doing; each surface then says how
  far a place is from the edge of its goo at that much of it.

    listening  rings of goo come in from the side the voice is on
    thinking   the light goes round it and the goo churns
    searching  a front sweeps round it, over and over
    speaking   rings go back out toward the voice, and the outline shakes
    done       the goo closes over into one whole ball
    error      it closes, all but one place. Bead has a patch that won't fill;
               Lava's lowest glob has slipped off, and dangles from the rest

  The goo is one flat colour: the shader draws only where it is, in white, and
  it's coloured in after. All the depth comes from the marks shrinking and
  flattening as the ball turns away. With no card, both are drawn as drops
  (orb-drops.js).
*/

import { drawShader } from "./orb-gpu.js";
import { drawDrops } from "./orb-drops.js";
import { clamp, ease, TURN } from "./orb-math.js";

export const layers = { back: 0, goo: [] };


const COMMON = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 res, pt;
uniform float M, turn, tm, phase, front, lit, wave, lv, sweep, flood, fail, open, base, rough, boil, poke, born;
uniform vec3 L, from;
const float PI = 3.14159265;

mat3 rx(float a) { float c = cos(a), s = sin(a); return mat3(1, 0, 0, 0, c, s, 0, -s, c); }
mat3 ry(float a) { float c = cos(a), s = sin(a); return mat3(c, 0, -s, 0, 1, 0, s, 0, c); }
vec3 h3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }

/* and how much when it's failed: each has its own way */
float failed(vec3 n);

/* how much goo there is here, 0 to a little over 1 */
float tone(vec3 n) {
  float lam = dot(n, L) * .5 + .5;
  /* goo lighter than the page gathers in the light, darker goo in the shade, so the ball is lit from the same side either way */
  float t = .92 * smoothstep(.1, 1.05, lit > 0. ? lam : 1. - lam);
  /* the voice: rings across the ball, from the side it's on */
  float d = acos(clamp(dot(n, from), -1., 1.)) / (PI * .5);
  t += wave * sin(d * 8.5 - phase) * (.14 + .42 * lv);
  t = mix(t, t * .8 + .08, wave);
  /* searching: a front sweeps round, sharp ahead and trailing off behind */
  float a = mod(atan(n.x, n.z) - front + PI, 2. * PI) - PI;
  t = mix(t, .14 + 1.05 * exp(-a * a * (a < 0. ? 2.2 : 26.)), sweep);
  t = mix(t, t * .35 + .8, flood);
  t = mix(t, failed(n), fail);
  t += poke * exp(-dot(n.xy - pt, n.xy - pt) * 7.);
  return clamp((t + base) * born, 0., 1.15);
}

/* how far q is from the edge of the goo, along the ball; below 0 is inside it. n is the same place as you see it, V turns q into n */
float goo(vec3 q, vec3 n, mat3 V);

void main() {
  vec2 p = (gl_FragCoord.xy / res * 2. - 1.) * 1.24;
  /* and its own voice shakes the outline: three waves of different lengths, so it never repeats itself */
  float a = atan(p.y, p.x);
  p /= 1. + rough * (.012 + .05 * lv) * (sin(a * 3. + tm * 4.1) + .7 * sin(a * 5. - tm * 5.3) + .5 * sin(a * 2. + tm * 2.7));
  float r = length(p), px = 2.48 / res.x;
  if (r > 1. + px) { o = vec4(0); return; }
  vec3 n = vec3(p, sqrt(max(0., 1. - r * r)));
  mat3 V = rx(.42) * ry(turn);
  float sd = goo(transpose(V) * n, n, V);
  /* by the edge the ball turns away, so a pixel covers more of it */
  float w = max(fwidth(sd), 1e-4), ink = w > .5 ? step(sd, 0.) : clamp(.5 - sd / w, 0., 1.);
  float ball = clamp((1. - r) / px + .5, 0., 1.);
  /* the ball itself is there faintly, so it's whole even where the goo has drawn back */
  o = vec4(max(ink, .09) * ball);
}
`;

const BEAD = `
/* flooded, but for a patch up to the right: its drops swell, nearly meet, and shrink back. Wider on a small ball, whose drops are bigger */
float failed(vec3 n) { float w = .4 * smoothstep(9., 5., M); return 1.15 - 1.06 * min(1., .42 + .6 * open) * (1. - smoothstep(.4 + w, 1.05 + w, acos(clamp(dot(n, vec3(.499, .419, .758)), -1., 1.)))); }

float goo(vec3 q, vec3 n, mat3 V) {
  float la = asin(clamp(q.y, -1., 1.)), lo = atan(q.x, q.z), st = PI / M, k = st * .2, s = 0., row = floor(la / st + .5 * M);
  for (float i = -1.; i <= 1.; i++) {
    float r = row + i;
    if (r < 0. || r >= M) continue;
    /* fewer drops in the rows by the poles, and every other row set between the last one's */
    float lt = (r + .5 - .5 * M) * st, N = max(3., floor(2. * M * cos(lt) + .5)), dl = 2. * PI / N, off = mod(r, 2.) * .5 * dl, c = floor((lo - off) / dl + .5);
    for (float j = -1.; j <= 1.; j++) {
      float g = (c + j) * dl + off;
      vec3 at = vec3(sin(g) * cos(lt), sin(lt), cos(g) * cos(lt));
      s += exp(-(distance(q, at) - st * (.07 + (.43 + .2 * max(flood, fail)) * tone(V * at))) / k);
    }
  }
  return -k * log(s);
}`;

const LAVA = `
/* joined up, down to a ragged edge below the middle, where the last glob should be */
float edge(vec3 n) { return n.y + .02 + .07 * sin(n.x * 7. + tm * .7) + .04 * sin(n.x * 13. - tm); }
float failed(vec3 n) { return 1.15 * smoothstep(-.12, .12, edge(n)); }

float goo(vec3 q, vec3 n, mat3 V) {
  /* small balls get more globs than their share: two alone look like eyes */
  float F = .9 + M * .11, k = .1, s = 0., T = tone(n);
  vec3 u = q * F + vec3(2.3, 5.1 - tm * (.16 + .2 * boil), 7.7), b = floor(u);
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 c = b + vec3(x, y, z), h = h3(c);
    vec3 at = c + .5 + .3 * sin(tm * (.45 + boil * .7) + 6.28 * h);
    s += exp(-(distance(u, at) - (.17 + .17 * h.x + .36 * T + .55 * flood)) / k);
  }
  float d = -k * log(s) / F;
  if (fail < .01) return d;
  /* the glob, and the neck it hangs by, which thins as it drops and parts at the bottom of its fall */
  float low = .36 + .36 * open, x = .07 * sin(tm * 2.1) * open, neck = .15 * (1. - smoothstep(.5, .97, open));
  float glob = distance(n, normalize(vec3(x, -sin(low), cos(low)))) - .32;
  float to = clamp(-n.y / max(sin(low), .01), 0., 1.);
  float line = n.y < .1 && n.y > -sin(low) ? abs(n.x - x * to) - neck * (.75 + .7 * pow(abs(to * 2. - 1.), 2.)) : 1.;
  if (neck > .004) { float m = clamp(.5 + .5 * (line - glob) / .12, 0., 1.); glob = mix(line, glob, m) - .12 * m * (1. - m); }
  float whole = -edge(n), m = clamp(.5 + .5 * (glob - whole) / .07, 0., 1.);
  return mix(d, mix(glob, whole, m) - .07 * m * (1. - m), fail);
}`;

export const SURFACES = { bead: COMMON + BEAD, lava: COMMON + LAVA };

/* each state is the same few amounts at different settings, eased from one to the next */
const AMOUNTS = {
  listening: { wave: 1, rough: 0.3 }, thinking: { base: -0.07, boil: 1, orbit: 1 }, searching: { sweep: 1 },
  speaking: { wave: 1, rough: 1, base: 0.04 }, done: { flood: 1 }, error: { fail: 1 },
};
export const amounts = (w) => {
  const sum = { wave: 0, rough: 0, base: 0, boil: 0, orbit: 0, sweep: 0, flood: 0, fail: 0 };
  for (const s in w) for (const k in AMOUNTS[s]) sum[k] += AMOUNTS[s][k] * w[s];
  return sum;
};

/** How many rows of goo go round a ball this wide in px: fewer on a small one, so each stays big enough to see. */
export const rows = (size) => Math.round(clamp(4 + size * 0.07, 5, 15));

export const surface = (kind) => ({
  layers,
  make(size) {
    let phase = 0, front = -1.6, round = 0, way = 1, was = "";
    return {
      step(dt, k) {
        const now = amounts(k.w);
        if (k.still) { phase = 1.2; front = 0.15; round = k.state === "thinking" ? 0.9 : 0; return; }
        if (k.state !== was && k.state === "searching") front = -1.6;   // the first sweep starts from the left edge
        was = k.state;
        /* in from the voice while listening, back out to it while speaking */
        if (now.wave > 0.02) way += ((k.state === "speaking" ? -1 : 1) - way) * ease(dt, 5);
        phase += dt * way * (5 + 4 * k.lv);
        front += dt * 2.5 * now.sweep;
        round += dt * 2.2 * now.orbit;
        round += (Math.round(round / TURN) * TURN - round) * ease(dt, 2.5 * (1 - now.orbit));   // done thinking: the light goes home the short way
      },
      draw(to, _back, _s, k, px) {
        const now = amounts(k.w);
        /* the light comes from over your left shoulder, and goes round the ball while it thinks */
        const a = round;
        const L = [-0.55 * Math.cos(a) - 0.6 * Math.sin(a), 0.62, 0.6 * Math.cos(a) - 0.55 * Math.sin(a)], long = Math.hypot(...L);
        /* the voice is a little in front of the ball, so its rings are seen to start */
        const out = Math.hypot(1, 0.35);
        const look = {
          ...now, M: rows(size), turn: k.turn, tm: k.t, phase, front: ((front + 1.9) % 5.2) - 1.9, lit: k.lit, lv: k.lv, born: k.born,
          L: L.map((n) => n / long), from: [k.voice[0] / out, k.voice[1] / out, 0.35 / out], poke: k.press * 0.75, pt: k.pt, open: k.open,
        };
        let how = drawShader(to, kind, SURFACES[kind], px, look);
        if (how === "waiting") return how;
        if (how === "none") { drawDrops(to, px, { ...look, hangs: kind === "lava" }); how = "flat"; }
        /* white goo, coloured in: this way it can be any colour css can */
        to.save();
        to.setTransform(1, 0, 0, 1, 0, 0);
        to.globalCompositeOperation = "source-in";
        to.fillStyle = k.ink;
        to.fillRect(0, 0, px, px);
        to.restore();
        return how;
      },
    };
  },
});
