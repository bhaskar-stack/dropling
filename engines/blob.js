/*
  Blob: a small creature for every name. It has the Mascot's light, face and way
  of moving (creature.js, alive.js), on a body of its own.

  A seed always gives the same Blob. What does the most is the shape of it,
  because at the size of an avatar an outline is what you know someone by:
  there are twelve, from a ball to a heart, every one puffed up and round at
  the corners, with an antenna, and some with two. Then its face, how long the
  antenna is and which way it falls, and a shade of the accent. A whole family comes from a
  list of names without drawing any.

  It breathes, blinks and turns toward the pointer, each on its own clock so a
  row never moves together. Hovered, it's happy; come at in a hurry, its eyes
  go wide; poked, it squashes and two drops jump off its head. Left alone it
  looks about, and hops now and then. It can turn its back, for someone who's
  away or busy, and from behind it has a tail.

  Change the seed and it grows into the next one. An outline is held as a sum
  of waves round its middle (how far out the edge is at every angle), so any
  shape is sixteen numbers, a corner is never sharper than goo would be, and
  halfway between two of them is a shape as well.

    const { api } = mount(root, gooBlob, { seed: "Ada", watch: true });
    api.setSeed("Bea");

  At the size of an avatar it's simpler: bigger eyes, and no mouth.
*/

import { alive, FACING } from "./alive.js";
import { REST, creature, dice, seen } from "./creature.js";
import { mix } from "./orb-math.js";
import { pitch, voice } from "./voice.js";

const FLOOR = -0.74;
const WAVES = 16;
const DEPTH = 0.42;               // half its thickness, front to back
const SHADES = [0, 14, 28, 42];   // how far toward the muted grey, in percent
const MOUTH_FROM = 56;            // px across, before it has a mouth

/* ---- the twelve shapes: how far out the edge is, going round from straight up ---- */

/* a shape with corners: out along the angle until it meets a side */
const corners = (points) => (a) => {
  const x = Math.sin(a), y = Math.cos(a);
  let far = 0;
  points.forEach(([px, py], i) => {
    const [qx, qy] = points[(i + 1) % points.length], ex = qx - px, ey = qy - py, across = x * ey - y * ex;
    if (Math.abs(across) < 1e-9) return;
    const out = (px * ey - py * ex) / across, along = (px * y - py * x) / across;
    if (out > 0 && along >= -1e-6 && along <= 1 + 1e-6) far = Math.max(far, out);
  });
  return far;
};
const box = (w, h) => corners([[-w, h], [w, h], [w, -h], [-w, -h]]);
/* round petals: out along the angle to the far side of the furthest one it crosses */
const petals = (count, from, size) => (a) => Math.max(...Array.from({ length: count }, (_, i) => {
  const by = a - (i / count) * Math.PI * 2, off = from * Math.sin(by);
  return Math.abs(off) < size ? from * Math.cos(by) + Math.sqrt(size * size - off * off) : 0;
}));
const ring = (count, at) => corners(Array.from({ length: count }, (_, i) => at((i / count) * Math.PI * 2, i)));

/* each with where its face goes, up or down from the middle; how close together its eyes have to be; how sharp its corners are
   (soft, higher for sharper); and how much antenna it needs to clear its own head */
const SHAPES = {
  ball: { edge: () => 0.54 },
  egg: { edge: ring(48, (a) => [Math.sin(a) * (0.47 - 0.07 * Math.cos(a)), Math.cos(a) * 0.57]), face: -0.03, near: 0.92 },
  square: { edge: box(0.49, 0.49) },
  tower: { edge: box(0.37, 0.59), face: 0.12, near: 0.86 },
  loaf: { edge: box(0.66, 0.41), near: 1.12 },
  triangle: { edge: corners([[0, 0.74], [0.72, -0.44], [-0.72, -0.44]]), face: -0.1, near: 0.92 },
  dome: { edge: corners([...Array.from({ length: 25 }, (_, i) => { const a = -Math.PI / 2 + (i / 24) * Math.PI; return [Math.sin(a) * 0.6, Math.cos(a) * 0.82 - 0.38]; }), [0.6, -0.46], [-0.6, -0.46]]), face: -0.08 },
  hexagon: { edge: ring(6, (a) => [Math.cos(a) * 0.63, Math.sin(a) * 0.63]) },
  diamond: { edge: corners([[0, 0.65], [0.66, 0], [0, -0.65], [-0.66, 0]]), near: 0.94 },
  flower: { edge: petals(5, 0.3, 0.275), soft: 30 },
  star: { edge: ring(10, (a, i) => [Math.sin(a) * (i % 2 ? 0.42 : 0.72), Math.cos(a) * (i % 2 ? 0.42 : 0.72)]), face: -0.02, near: 0.9, soft: 12 },
  heart: { edge: ring(60, (a) => [0.6 * Math.sin(a) ** 3, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 0.0395 + 0.06]), face: 0.05, soft: 10, stalk: 0.2 },
};

/** The shapes a Blob can be. @type {readonly BlobShape[]} */
export const BLOB_SHAPES = /** @type {any} */ (Object.freeze(Object.keys(SHAPES)));
/** @typedef {"ball" | "egg" | "square" | "tower" | "loaf" | "triangle" | "dome" | "hexagon" | "diamond" | "flower" | "star" | "heart"} BlobShape */

/* how far out the edge is at an angle, from its waves */
const reach = (waves, a) => waves.reduce((sum, w, k) => sum + w * Math.cos(k * a), 0);

/* how high the top of it is, this far out from the middle */
function height(waves, x) {
  let a = 0;
  while (a < 1.5 && reach(waves, a) * Math.sin(a) < x) a += 0.01;
  return reach(waves, a) * Math.cos(a);
}

/* a shape as waves, with where it stands: worked out once, the first time it's wanted */
const known = {};
function outline(shape) {
  if (known[shape]) return known[shape];
  const { edge, soft = 9 } = /** @type {{ edge: (a: number) => number, soft?: number }} */ (SHAPES[shape]), n = 360, waves = [];
  for (let k = 0; k < WAVES; k++) {
    let sum = 0;
    for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI; sum += edge(a) * Math.cos(k * a); }
    /* the finest waves are turned down, which is what rounds the corners */
    waves.push(((k ? 2 : 1) * sum / n) * Math.exp(-((k / soft) ** 2)));
  }
  let low = 0, foot = 0;
  for (let i = 0; i <= 180; i++) { const a = (i / 180) * Math.PI; low = Math.min(low, reach(waves, a) * Math.cos(a)); }
  for (let i = 0; i <= 180; i++) { const a = (i / 180) * Math.PI, y = reach(waves, a) * Math.cos(a); if (y < low + 0.3) foot = Math.max(foot, reach(waves, a) * Math.sin(a)); }
  return (known[shape] = { waves, middle: FLOOR - low, top: FLOOR - low + reach(waves, 0), foot: foot * 0.94 });
}

/**
 * Everything about the Blob for a seed.
 * @param {string | number} seed
 * @param {BlobShape} [shape]  the shape to be, instead of the seed's own
 * @returns {{ kin: import("./creature.js").Kin, waves: number[], shape: BlobShape, shade: number, smile: number }}
 */
export function blobKin(seed, shape) {
  const next = dice(`blob ${seed}`);
  next();                                                        // the first is much alike for names that are much alike
  const own = BLOB_SHAPES[Math.floor(next() * BLOB_SHAPES.length)], is = shape ?? own;
  const { waves, middle, top, foot } = outline(is), { face = 0, near = 1, stalk = 0 } = /** @type {{ face?: number, near?: number, stalk?: number }} */ (SHAPES[is]);
  const kin = {
    ...Object.fromEntries(waves.map((w, i) => [`w${i}`, w])), middle, top, foot, face: middle + face + 0.11,
    apart: near * mix(0.92, 1.14, next()), eyes: mix(0.94, 1.14, next()), way: next() < 0.5 ? -1 : 1,
    twin: 0, feet: 0, fan: 0, root: top,
    long: Math.min(mix(0.24, 0.36, next()), 0.74 - top) + stalk, ball: mix(0.095, 0.125, next()),
  };
  const shade = SHADES[Math.floor(next() * SHADES.length)], smile = [0.42, 0.24, 0.5, 0.02][Math.floor(next() * 4)];
  /* two in five have a pair: apart on a broad head, and from one spot on a pointed one */
  if (next() < 0.4) {
    let feet = 0.2;
    while (feet > 0.05 && height(waves, feet) < height(waves, 0) - 0.07) feet -= 0.01;
    const root = middle + height(waves, feet), fan = Math.max(0.1, 0.28 - feet);
    Object.assign(kin, { twin: 1, feet, fan, root, long: Math.min((kin.long - stalk) * 0.92, 0.74 - root) });
  }
  return { kin, waves, shape: is, shade, smile };
}

/* ---- its body, for the graphics card ---- */

const BODY = creature(`
uniform vec4 form[4];        /* its outline: waves round its middle */
uniform vec4 stand;          /* where its middle is, its top, its face, how thick it is */
uniform vec4 pair;           /* two antennas: how far apart they stand and lean, where they start, and which way one alone would fall */
uniform vec3 stalk;          /* its antenna: how long, the drop on the end, how far apart its eyes are */
#define kin vec3(1,1,stalk.z)
/* it goes round head first, with its foot trailing, so it winds up on the way; and looking to the side takes the whole of it a little way too */
float way(float y){float h=clamp((y-F)/(stand.y-F),0.,1.);return mix(mix(turn.z,turn.y,min(1.,h*2.)),turn.x,max(0.,h*2.-1.))+look.x*(.35+.45*h);}
vec3 round_(vec3 q){float a=way(q.y),s=sin(a),c=cos(a);return vec3(c*q.x-s*q.z,q.y,s*q.x+c*q.z);}
vec3 tail(float w){float a=way(F+.3);return vec3(-sin(a)*stand.w*.98,F+.3,-cos(a)*stand.w*.98);}
/* how far out its edge is, x being the cosine of the angle from straight up */
float edgeAt(float x){float a=0.,b=0.;for(int k=15;k>0;k--){float n=2.*x*a-b+form[k/4][k%4];b=a;a=n;}return form[0][0]+x*a-b;}
float goo(vec3 p){
  vec3 q=still(p),l=round_(q);
  /* puffed up like a cushion: full in the middle, and round over the edge */
  vec2 m=vec2(l.x,l.y-stand.x);float r=max(length(m),1e-3),w=1.+.02*breath;
  float d=(pow(pow(r/(edgeAt(m.y/r)*w),2.6)+pow(abs(l.z)/(stand.w*w),2.6),1./2.6)-1.)*.33;
  /* its antenna: a thin stalk that bends more the higher it goes, and a drop on the end; or a pair, which are one and the same until they part */
  float s=(pair.z-.16-l.y)*.75;                      /* well below them, how far up they are is all that matters */
  if(s<.2){s=9.;for(int i=0;i<2;i++){if(i==1&&pair.y<.001)break;float o=i==0?-1.:1.;vec3 e=l-vec3(o*pair.x,pair.z,0.);float u=clamp(e.y/stalk.x,0.,1.);
    vec2 bend=(vec2(tip.x-pair.w,tip.z)*stalk.x*1.7+vec2(o*pair.y,0.))*u*(.3+.7*u);
    float b=length(vec2(length(e.xz-bend),max(max(e.y-stalk.x,-.1-e.y),0.)))-mix(.062-.12*pair.y,.042,u);
    s=min(s,smin(b*.75,(length(e-vec3(bend.x,stalk.x,bend.y))-stalk.y*(1.+.25*small))*.8,.03));}}
  d=smin(d,s,mix(.1,.035,min(1.,pair.y*11.)));     /* a pair joins on more tightly, or goo would fill in between them */
  d=smin(d,length(q-tail(1.))-TAIL,.045);
  if(popA.w>.01)d=smin(d,min(length(q-popA.xyz)-popA.w,length(q-popB.xyz)-popB.w),.1);
  return smax(d,F-q.y,.06);
}
/* its face lies flat on its front */
bool skin(vec3 q,out vec2 f){vec3 l=round_(q);f=vec2(l.x-look.x*.12,l.y-stand.z-look.y);return l.z>0.;}
`);

/** A Blob, as it is. @param {number} px @param {typeof REST} x @param {import("./creature.js").Look} look */
export const seeBlob = (px, x, look) => seen(px, "blob", BODY, x, look, {
  form: Array.from({ length: WAVES }, (_, i) => look.kin[`w${i}`]), stand: [look.kin.middle, look.kin.top, look.kin.face, DEPTH], stalk: [look.kin.long, look.kin.ball, look.kin.apart],
  pair: [look.kin.feet, look.kin.fan, look.kin.root, REST.tx * look.kin.way * look.kin.twin],
});

/* ---- the still: the same Blob drawn flat, for the first paint and for where there's no graphics card ---- */

const K = 70 / 1.06 / 1.18;     // the drawing is 140 across, and this is how far one of the creature's own units goes on it
const X = (x) => 70 + x * K, Y = (y) => 70 - y * K * 0.98, n = (v) => v.toFixed(1);

/**
 * @param {ReturnType<typeof blobKin>} blob
 * @param {import("./alive.js").Facing} [facing]
 * @returns {{ body: string, stalk: string, drops: { x: string, y: string, r: string }[], eyes: { x: string, y: string, rx: string, ry: string }[] }}
 */
export function blobStill({ kin, waves }, facing = "front") {
  const turned = FACING[facing], c = Math.cos(turned), s = Math.sin(turned);
  /* turned to one side it's narrower, but never thinner than it is deep */
  const wide = Math.hypot(c, s * 0.7);
  const line = Array.from({ length: 60 }, (_, i) => { const a = (i / 60) * Math.PI * 2, r = reach(waves, a); return [X(Math.sin(a) * r * wide), Y(kin.middle + Math.cos(a) * r)]; });
  const halfway = (a, b) => `${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2)}`;
  const body = `M${halfway(line[59], line[0])}${line.map((p, i) => `Q${n(p[0])} ${n(p[1])} ${halfway(p, line[(i + 1) % 60])}`).join("")}Z`;
  /* each antenna: up one side of the stalk and down the other, and its drop */
  const thin = 0.045, sway = REST.tx * kin.way * kin.long * 1.7 * (1 - kin.twin), ends = [];
  const stalk = (kin.twin ? [-1, 1] : [0]).map((o) => {
    const from = o * kin.feet * c, end = from + (o * kin.fan + sway) * c, mid = from + (end - from) * 0.15, foot = Y(kin.root - 0.08), up = Y(kin.root + kin.long * 0.5), high = Y(kin.root + kin.long);
    ends.push({ x: n(X(end)), y: n(high), r: n(kin.ball * 1.1 * K) });
    return `M${n(X(from - thin * 1.4))} ${n(foot)}Q${n(X(mid - thin))} ${n(up)} ${n(X(end - thin))} ${n(high)}L${n(X(end + thin))} ${n(high)}Q${n(X(mid + thin))} ${n(up)} ${n(X(from + thin * 1.4))} ${n(foot)}Z`;
  }).join("");
  const drops = ends;
  if (facing === "left" || facing === "right") drops.push({ x: n(X(-s * DEPTH)), y: n(Y(FLOOR + 0.3)), r: n(0.135 * K) });
  const eyes = facing === "away" ? [] : [-1, 1].map((e) => ({ x: n(X(e * 0.185 * kin.apart * c + s * DEPTH * 0.95)), y: n(Y(kin.face - 0.08)), rx: n(0.088 * kin.eyes * c * K), ry: n(0.132 * kin.eyes * K) }));
  return { body, stalk, drops, eyes };
}

const PLAYING = 30;               // seconds after a poke that it still counts as being played with

/**
 * @param {HTMLElement} root
 * @param {import("../core/mount.js").Scope} scope
 * @param {{ seed: string | number, shape?: BlobShape, watch?: boolean, facing?: import("./alive.js").Facing, sound?: boolean | number }} options
 */
export function gooBlob(root, scope, { seed, shape, watch = true, facing = "front", sound = false }) {
  let made = blobKin(seed, shape), hopped = 0, rest = 5 + Math.random() * 9;
  const says = voice({ sound, k: () => pitch(seed, root.clientWidth) });
  scope.defer(says.quit);
  const mouth = () => (root.clientWidth >= MOUTH_FROM ? { mc: made.smile, mw: 0.05 } : { mw: 0 });
  const life = alive(root, scope, {
    kin: made.kin, see: seeBlob, facing, watch,
    held: () => ({ ...REST, ...mouth() }),
    want({ t, dt, gaze, glance, hover, rush, poked }) {
      const pose = { ...mouth(), lx: 0.3 * glance + 0.42 * gaze[0], ly: 0.08 * gaze[1], lean: 0.05 * glance + 0.07 * gaze[0], tx: 0.17 - 0.16 * glance - 0.12 * gaze[0] + 0.03 * Math.sin(t * 1.7) };
      if (hover && poked > 0.5) Object.assign(pose, { smile: 1, mc: 0.6, sy: 1.04 });
      else if (rush > 0.2) Object.assign(pose, { lao: 1.16, rao: 1.16, las: 1.1, ras: 1.1, sy: 1.05 });
      if (poked < 0.5) Object.assign(pose, { smile: 1 });
      /* left alone it hops, now and then */
      if (watch && !hover && (rest -= dt) < 0) {
        const was = hopped, x = ((hopped += dt) - 0.16) / 0.42, off = (at) => was < at && hopped >= at;
        /* it doesn't make a noise nobody asked for: its hops are only heard for a while after a poke, when it's being played with */
        if (poked < PLAYING) { if (off(0.16)) says.say("hop"); if (off(0.58)) says.say("land"); }
        if (x < 0) pose.sy = 0.8;
        else if (x < 1) Object.assign(pose, { hop: 4 * x * (1 - x) * 0.2, sy: 1.1 });
        else { hopped = 0; rest = 7 + Math.random() * 12; }
      }
      return pose;
    },
    more: () => ({ pace: 1.9 }),
    poked: (up) => says.say("poke", up),
  });
  return {
    /** Who to be. @param {string | number} v @param {BlobShape} [as] */
    setSeed(v, as) { seed = v; made = blobKin(v, as); life.setKin(made.kin); },
    setWatch: life.setWatch,
    setFacing: life.setFacing,
    /** Whether it has a voice, or how loud, 0 to 1. @param {boolean | number} v */
    setSound: says.setSound,
  };
}
