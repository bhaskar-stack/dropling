/*
  The creature: a drop of goo with a curl on top and a face that lies on its
  skin. Mascot is this, posed by what an agent is doing; Blob has the
  same light, face and way of moving on bodies of its own (blob.js). What brings it to life is in alive.js.

  It has a real surface, like the solid orbs: the card walks a line in from
  every pixel until it meets the goo, and shades it in flat tones (lit, turning
  away, in shade, and a shine). So it can lean, wind up, melt or turn its back
  and still be lit as one body.

  A pose is a handful of numbers, and every one has a spring of its own: the
  body heavy, the curl loose, the eyes quick. Nothing is cut between; one mood
  is squeezed into the next.
*/

import { clamp, mix } from "./orb-math.js";
import { drawShader, drawShaders } from "./orb-gpu.js";

/** Its canvas is this much bigger than its box, for the arms, the ear and the hop. */
export const ROOM = 1.4;

/* What every character shares: its face and its tones, and ways of joining goo to goo. */
export const GOO = `#version 300 es
precision highp float;out vec4 o;
uniform vec2 res;uniform float t,sy,melt,ear,lv,breath,small;
uniform vec2 talk;           /* how much it's talking, and how far its mouth is open */
uniform vec3 kin;            /* its own build: how wide, how long its curl, how far apart its eyes are */
uniform vec4 popA,popB;      /* two drops knocked off its head: where, and how big */
uniform vec4 eyeL,eyeR;      /* slide x, slide y, how open, how big */
uniform vec3 mood;           /* smiling eyes (or shut ones, below nothing), worried brows, grin */
uniform vec2 lips;           /* mouth curve, width */
uniform vec3 ink,mid,side,glint,dark,shine;
float smin(float a,float b,float k){k*=1.5;float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*h*k/6.;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float ell(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/max(b,1e-4);}
float cone(vec3 p,vec3 a,vec3 b,float ra,float rb){vec3 ab=b-a;float h=clamp(dot(p-a,ab)/dot(ab,ab),0.,1.);return length(p-a-ab*h)-mix(ra,rb,h);}
`;

/* The creature's own: how it stands. */
const HEAD = GOO + `uniform float hop,lean,arms;
uniform float side_;         /* which side the ear is on: 1 right, -1 left */
uniform vec3 swirl;          /* how wound up the top is, how far round, and the bubble at its end */
uniform vec3 turn;           /* round an upright line: its head, its middle, its foot */
uniform vec3 tip;            /* where the curl points: x, height, z */
uniform vec2 look;           /* where it's looking, over the skin: round, up */
const float F=-.74;
/* its tail is bigger as it gets smaller, like its eyes: it's how you know a back from a face with nothing on it */
#define TAIL (.135+.06*small)
/* undo the pose: where p would be on the creature standing still */
vec3 still(vec3 p){p.y-=hop;float h=max(p.y-F,0.);p.x-=lean*h*(.35+.65*h);p.y=(p.y-F)/sy+F;p.xz*=sqrt(sy);return p;}
`;

/* Mascot's: a drop with a curl, and everything it can turn into. */
const DROP = `/* where its tail is; the foot carries it, so it's the last part round */
vec3 tail(float w){return vec3(-sin(turn.z)*.66*w,-.36,-cos(turn.z)*.66*w);}
float goo(vec3 p){
  vec3 q=still(p);
  float up=1.-.72*melt,w=1.+.025*breath;
  /* the drop: a wide seat, shoulders that run up into a curl */
  /* wound up on the way round, it's pinched at the waist */
  w*=kin.x*(1.-.07*min(abs(turn.x-turn.z),2.)*smoothstep(-.7,-.1,q.y)*(1.-melt));
  float d=ell(q-vec3(0,mix(-.24,-.5,melt),0),vec3(.62*w,mix(.5,.3,melt),.57*w)*(1.+vec3(.1,0,.06)*melt));
  /* up from the shoulders it narrows to a curl, bending further the higher it goes */
  float lo=mix(-.16,-.55,melt),hi=F+(.6+tip.y*kin.y)*up,u=clamp((q.y-lo)/(hi-lo),0.,1.);
  vec2 curl=mat2(cos(turn.x),-sin(turn.x),sin(turn.x),cos(turn.x))*vec2(tip.x,tip.z),bend=curl*u*u*(.4+.9*u)*(1.-.85*melt);
  /* thinking: it winds up like soft serve, the turns climbing as it goes round */
  if(swirl.x>.01){float g=(q.y-lo)*15.-swirl.y;bend+=swirl.x*.1*vec2(cos(g),sin(g))*smoothstep(.04,.4,u)*(1.-.55*u);}
  float girth=mix(.088,mix(.43,.2,melt),(1.-u)*(1.-u)*(1.+2.*u));
  /* talking: each word is a swell that runs up the curl */
  if(talk.x>.01){float g=u*7.-t*7.5;girth+=talk.x*(.012+.06*lv)*pow(.5+.5*cos(g),2.)*smoothstep(.25,.6,u);}
  float top=(length(vec2(length(q.xz-bend),max(max(q.y-hi,lo-q.y),0.)))-girth)*mix(.82,.62,swirl.x);
  d=smin(d,top,mix(.24,.17,swirl.x));
  if(popA.w>.01)d=smin(d,min(length(q-popA.xyz)-popA.w,length(q-popB.xyz)-popB.w),.1);
  /* asleep: a bubble on the end of the curl, bigger with every breath out */
  if(swirl.z>.01){vec3 r=vec3(1./sqrt(sy),sy,1./sqrt(sy));d=smin(d,length((q-vec3(curl.x*1.3,hi,curl.y*1.3))*r-vec3(.7,.25,.2)*swirl.z)-swirl.z,.05);}
  /* its tail: a round bobble low on its back, the same as the one its curl ends in */
  if(melt<.95)d=smin(d,length(q-tail(w))-TAIL*(1.-melt),.045);
  /* the ear it cups toward a sound */
  if(ear>.01){vec3 E=vec3(.62*w,.2,0.);vec3 m=vec3(q.x*side_,q.yz);float s=ear*(1.+.16*lv);float r=ell(m-E,vec3(.21,.3,.15)*s);
    r=smax(r,-ell(m-E-vec3(.03,.0,.155)*s,vec3(.125,.2,.14)*s),.05);d=smin(d,r,.13*ear);}
  /* arms, up */
  if(arms>.01)for(float s=-1.;s<2.;s+=2.){vec3 A=vec3(s*.46,-.2,.06),B=mix(A,vec3(s*.83,.2+.03*s,.1),arms);d=smin(d,cone(q,A,B,.14,.115),.14);}
  if(melt>.01){float g=atan(q.z,q.x),R=1.+.09*sin(g*3.+.6)+.07*sin(g*5.-1.);
    d=smin(d,ell(q-vec3(.03,F+.015,.06),vec3(mix(.5,1.02,melt)*R,.1,mix(.5,.86,melt)*R)),.2*melt);}
  return smax(d,F-q.y,.1);
}
/* where on its face this bit of skin is, or nowhere on it: the face goes round with the head, and lies flat on a puddle */
bool skin(vec3 q,out vec2 f){float a=atan(q.x,q.z)-look.x-turn.x;a-=6.28318*floor(a/6.28318+.5);
  f=vec2(mix(a*mix(.5,length(q.xz),.6),q.x-(look.x+sin(turn.x))*.55,melt),q.y-look.y);return abs(a)<1.5;}
`;

/* The face, painted on the skin: every character has the same eyes and mouth. */
export const FACE = `/* how much of a pixel is inside, for something drawn on the skin */
float edge(float d,float w){return 1.-smoothstep(-w,w,d);}
float eye(vec2 f,vec4 E,float s,out float gl){
  vec2 c=f-vec2(s*.185*kin.z+E.x,.005+E.y);float z=E.w*mix(1.,1.34,small);gl=9.;
  /* smiling, an arch; shut, the same one hanging; otherwise a tall drop that the lid comes down over */
  vec2 m=c/z;m.y+=5.2*m.x*m.x*(mood.x<0.?-1.:1.);if(mood.x<0.)m.y+=.05;
  float happy=(length(vec2(max(abs(m.x)-.075,0.)*1.1,m.y-.03))-.032)*z;
  float open=max(E.z,.12);vec2 r=vec2(.078,.118*open)*z;float drop=(length(c/r)-1.)*min(r.x,r.y);
  /* worried: the lid slants down to the outside */
  if(mood.y>.01)drop=smax(drop,(c.y-.04*z)+s*c.x*.36-(1.-mood.y)*.2,.035);
  if(abs(mood.x)<.4&&mood.y<.4&&open>.6)gl=length(c-vec2(-.022,.045*open)*z)-.024*z;
  return mix(drop,happy,smoothstep(.3,.7,abs(mood.x)));
}
/* f: where on the face; fw: how wide a pixel is there; low: how far under the eyes its mouth is */
vec3 face(vec3 c,vec2 f,float fw,float low){
  float gl,gr;float el=eye(f,eyeL,-1.,gl),er=eye(f,eyeR,1.,gr);
  float E=min(el,er),G=min(gl,gr);
  c=mix(c,dark,edge(E,fw));c=mix(c,shine,edge(G,fw)*(1.-small)*step(0.,shine.x));
  vec2 m=f-vec2(.5*(eyeL.x+eyeR.x),low+min(eyeL.y,eyeR.y)*1.05);
  float line=length(vec2(max(abs(m.x)-lips.y,0.),m.y-lips.x*(m.x*m.x/(lips.y*lips.y+1e-4)-.5)*lips.y))-.0165;
  c=mix(c,dark,edge(line,fw)*smoothstep(.004,.016,lips.y)*(1.-smoothstep(.3,.6,mood.z))*(1.-smoothstep(.2,.6,talk.x)));
  /* talking: a round mouth, as open as the voice is loud */
  vec2 mr=vec2(.056+.03*talk.y,.016+.095*talk.y);float say=(length((m+vec2(0,.012))/mr)-1.)*min(mr.x,mr.y);c=mix(c,dark,edge(say,fw)*smoothstep(.2,.6,talk.x));
  /* the grin: open, flat along the top, a tongue in it */
  vec2 g=m-vec2(0,.035);float top=g.y-.10*g.x*g.x*8.;float grin=smax(length(g*vec2(.86,1.))-.135*mood.z,top,.03);
  c=mix(c,dark,edge(grin,fw)*smoothstep(.3,.6,mood.z));
  float tongue=max(grin+.016,length((g-vec2(.0,-.125))*vec2(.8,1.))-.075);return mix(c,side,edge(tongue,fw)*smoothstep(.6,.9,mood.z));
}
`;

/* Then the light on it. A body says how far off it is (goo), where its tail is, and where its face lies (skin). */
/* What's particular about how it's coloured in: nothing under the shine, a shine all over, and a face that goes over the
   edge with its skin. fw: a pixel's width; seen: how much of the face there is. */
const DRESS = `vec3 under(vec3 c,vec3 p){return c;}
float gloss(vec3 p){return 1.;}
float folds(){return 1.;}
vec3 dress(vec3 c,vec3 p,float facing,float fw,float seen){vec2 f;
  /* going over the edge it's drawn too thin to see cleanly, so it fades there */
  return seen>0.&&skin(still(p),f)?mix(c,face(c,f,fw*1.1,-.185),seen*max(melt,smoothstep(.1,.3,facing))):c;}
`;
const LIGHT = FACE + DRESS + `void main(){
  vec2 uv=(gl_FragCoord.xy/res*2.-1.)*1.06;
  float cp=cos(.2),sp=sin(.2);mat3 cam=mat3(1,0,0, 0,cp,-sp, 0,sp,cp);
  vec3 ro=cam*vec3(uv,3.),rd=normalize(cam*vec3(-uv*.03+uv*.09,-1.));
  float bb=dot(ro-vec3(0,-.05+hop,0),rd),bc=dot(ro-vec3(0,-.05+hop,0),ro-vec3(0,-.05+hop,0))-2.;if(bb*bb<bc){o=vec4(0);return;}
  float s=1.2,px=2.5/res.x,near=9.,at=s,was=s,hit=0.;
  for(int i=0;i<150;i++){float d=goo(ro+rd*s);if(d<near){near=d;at=s;}
    if(d<.0015){hit=1.;float a=s;for(int j=0;j<6;j++){float m=(was+a)*.5;if(goo(ro+rd*m)<.001)a=m;else was=m;}at=a;break;}
    if(s>4.8)break;was=s;s+=max(d*.62,.004);}
  float cover=max(hit,clamp(1.1-near/px,0.,1.));if(cover<=0.){o=vec4(0);return;}
  vec3 p=ro+rd*at;vec2 e=vec2(.012,0);
  vec3 n=vec3(goo(p+e.xyy)-goo(p-e.xyy),goo(p+e.yxy)-goo(p-e.yxy),goo(p+e.yyx)-goo(p-e.yyx));float steep=clamp(length(n)/.024,.3,1.);n=normalize(n);
  float l=dot(n,normalize(vec3(-.5,.75,.6))),w=clamp(fwidth(l),.002,.08);
  float shut=max(0.,.94-goo(p+n*.05)/(.05*steep));
  vec3 c=mix(side,mid,smoothstep(.02-w,.02+w,l));c=mix(c,ink,smoothstep(.34-w,.34+w,l));/* the shine has a light of its own, further round, so it never runs into an eye */
  /* the tail throws a small shadow on the back it sits on, or from behind it would be goo on goo */
  vec3 q=still(p);{vec3 v=tail(kin.x)-q,L=normalize(vec3(-.5,.75,.6));float k=dot(v,L),off=length(v-L*k)-TAIL,e=px*1.4,rim=smoothstep(TAIL+.015,TAIL+.04,length(v));
    c=mix(c,mix(c,side,.75),max(edge(off,e)*step(0.,k)*step(length(v),.42),small*(1.-smoothstep(TAIL+.07,TAIL+.09,length(v))))*rim*(1.-smoothstep(0.,.5,melt)));}
  float g2=dot(n,normalize(vec3(-.74,.72,.34)))-shut,w2=clamp(fwidth(g2),.002,.05);c=mix(c,glint,smoothstep(.968-w2,.968+w2,g2));
  /* the face lies on the skin and goes round with it */
  c=dress(c,p,-dot(n,rd),px,1.);
  o=vec4(c*cover,cover);
}`;

/** A whole creature, given a body for it. @param {string} body */
export const creature = (body) => HEAD + body + LIGHT;
const MASCOT = creature(DROP);

/** @typedef {"idle" | "listening" | "thinking" | "speaking" | "done" | "error" | "sleeping"} Mood */

/** Standing still, looking ahead. */
export const REST = Object.freeze({
  sy: 1, hop: 0, lean: 0, melt: 0, ear: 0, arms: 0,
  tx: 0.17, ty: 0.74, tz: 0.02,                                  // where the curl points
  swirl: 0, bubble: 0, talk: 0, open: 0,
  lx: 0, ly: 0,                                                  // where the face is, over the skin
  lax: 0, lay: 0, lao: 1, las: 1, rax: 0, ray: 0, rao: 1, ras: 1,   // each eye: moved, how open, how big
  smile: 0, worry: 0, grin: 0, mc: 0.42, mw: 0.05,               // mc, mw: how the mouth curves, and how wide it is
});

/** Stiffness and damping: heavy goo below, a loose curl on top, quick eyes. */
export const FEEL = Object.freeze({
  tx: [90, 7], ty: [150, 11], tz: [90, 7], sy: [260, 14], lean: [90, 12], melt: [26, 9], ear: [210, 14], arms: [240, 15],
  swirl: [60, 12], bubble: [90, 14], talk: [160, 24], open: [700, 44], lx: [120, 17], ly: [120, 17], other: [260, 26],
});

/** Done: seconds off the ground, and when each hop leaves it. */
export const HOP = 0.52, HOPS = Object.freeze([0.2, 1.16]);

/**
 * What each mood asks of it.
 * @param {Mood} mood
 * @param {{ t: number, lv: number, hard: number, side: number, up: number, gaze: [number, number], glance: number }} now
 *   t: seconds since it began; lv: the voice; hard: how hard it's working; side, up: where the input is; gaze: the pointer; glance: where it has idly looked
 * @returns {Partial<Record<keyof typeof REST, number>>}
 */
export function pose(mood, { t, lv, hard, side, up, gaze, glance }) {
  if (mood === "listening") {
    return { ear: 1, lean: (0.17 + 0.03 * lv) * side, lx: 0.12 * side, ly: 0.02 + 0.07 * up, tx: (-0.24 - 0.05 * lv) * side, ty: 0.76, las: 1.08, ras: 1.12, mc: 0.1, mw: 0.028, sy: 1.03 };
  }
  if (mood === "thinking") {
    return { swirl: 0.8 + 0.4 * hard, ty: 0.9, tx: 0.05, lx: 0.2 + 0.1 * Math.sin(t * 0.9), ly: 0.075, mc: -0.12, mw: 0.03, lao: 0.92, rao: 0.92, sy: 1 + 0.02 * Math.sin(t * (3 + 3 * hard)), lean: 0.03 * Math.sin(t * 1.3) };
  }
  if (mood === "speaking") {
    return { talk: 1, open: lv, ty: 0.72 + 0.07 * lv, tx: 0.17 + 0.09 * Math.sin(t * 2.3), sy: 1 + 0.045 * lv, lx: 0.1 * Math.sin(t * 0.8), lean: 0.03 * Math.sin(t * 1.6), ly: 0.01 };
  }
  if (mood === "done") {
    const to = { grin: 1, smile: 1, ly: 0.015, lx: 0.08 * Math.sin(t * 1.3), lean: 0.02 * Math.sin(t * 1.5) };
    for (const at of HOPS) {
      const x = (t - at) / HOP;
      if (x > -0.38 && x < 0) return { ...to, sy: 0.75, arms: at === HOPS[0] ? 0 : 1 };
      if (x >= 0 && x < 1) return { ...to, hop: 4 * x * (1 - x) * 0.36, sy: 1.14, arms: 1, ty: 0.66 };
    }
    /* down for good: a wave from side to side, then its arms melt back in */
    const since = t - HOPS[1] - HOP;
    if (since > 0 && since < 0.14) return { ...to, sy: 0.77, arms: 1, ty: 0.9 };
    return { ...to, arms: since < 1.5 ? 1 : 0, lean: since > 0 && since < 1.5 ? 0.05 * Math.sin(since * 7.5) : to.lean };
  }
  if (mood === "error") {
    return { melt: 0.97 + 0.03 * Math.sin(t * 1.1), tx: 0.22, ty: 0.6, tz: 0.1, lean: -0.03, lx: 0.05, ly: -0.2, lax: -0.01, lay: -0.055 + 0.012 * Math.sin(t * 1.1), lao: 0.84, las: 1.06,
      rax: 0.03, ray: -0.125 + 0.02 * Math.sin(t * 0.9 + 1), rao: 0.8, ras: 0.96, worry: 1, mc: -0.6, mw: 0.055 };
  }
  if (mood === "sleeping") {
    /* a slow breath: it sinks as the bubble fills */
    const out = 0.5 - 0.5 * Math.cos(t * 1.5);
    return { sy: 0.74 - 0.05 * out, tx: 0.36, ty: 0.44, tz: 0.12, bubble: 0.09 + 0.14 * out, smile: -1, lx: -0.1, ly: -0.07, mc: 0.1, mw: 0.022, lean: -0.03 };
  }
  return { lx: 0.3 * glance + 0.4 * gaze[0], ly: 0.09 * gaze[1], tx: 0.2 - 0.2 * glance + 0.02 * Math.sin(t * 1.7), lean: 0.05 * glance };
}

/**
 * Its own build: everything that makes it itself, whatever mood it's in. All of it numbers, so one can grow into another.
 * way: which side the curl on its head falls to, 1 or -1; foot: how wide it stands
 * @typedef {{ apart: number, eyes: number, way: number, foot: number, [more: string]: number }} Kin
 */

/** The kit's own Mascot, as plain as it comes. wide: its body; curl: how long that is. */
export const PLAIN = Object.freeze({ wide: 1, curl: 1, apart: 1, eyes: 1, way: 1, foot: 0.6 });

/** Numbers from 0 to 1 out of a seed, always the same ones in the same order. @param {string | number} seed */
export function dice(seed) {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
}

const NONE = [[0, 0, 0, 0], [0, 0, 0, 0]];
/** How light a colour is, 0 to 1. */
export const light = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b;

/** Its flat tones, from the colour it is and the colour of its eyes. Each is three numbers, 0 to 1. */
export function tones(ink, eye) {
  /* near black, its shade is a step lighter, so there's still a form to see; any other colour is darker in the shade */
  const dark = light(ink) < 0.16, to = (c, k) => ink.map((v, i) => mix(v, c[i], k)), black = [0.02, 0.02, 0.03], white = [1, 1, 1];
  const side = dark ? to(white, 0.34) : to(black, 0.42);
  return { ink, side, mid: ink.map((v, i) => mix(v, side[i], 0.42)), glint: to(white, dark ? 0.76 : 0.6), dark: eye, shine: light(eye) < light(ink) ? [1, 1, 1] : [-1, -1, -1] };
}

/**
 * One character as it is this moment: its shader, everything the shader is told, and the shadow under it. It can be drawn, or
 * handed to another that's taking its place (character-melt.js).
 * @typedef {{
 *   kind: string, fragment: string, px: number, fine: number, set: Record<string, any>,
 *   lens: [tilt: number, spread: number], floor: { y: number, rx: number, ry: number, there: number, colour: string },
 * }} Seen
 *   fine: how many pixels across it's worked out in; lens: how far down it's looked at from, and how much its lines of sight spread;
 *   floor: the shadow, as shares of half the canvas
 *
 * @typedef {{ t: number, lv: number, lid: number, spin: number, breath: number, side: number, turn: number[], small: number, kin: Kin, pops?: number[][], tones: ReturnType<typeof tones>, floor: string }} Look
 */

/**
 * @param {number} px  the canvas's width in real pixels
 * @param {string} kind  a name for the body, and its shader (from creature())
 * @param {string} fragment
 * @param {typeof REST} x  the pose it's in
 * @param {Look} look
 * @param {Record<string, number | number[]>} build  what the body itself needs to know
 * @returns {Seen}
 */
export function seen(px, kind, fragment, x, { t, lv, lid, spin, breath, side, turn, small, kin, pops = NONE, tones: c, floor }, build) {
  const k = 1 / 1.06 / 1.18, spread = ((kin.foot + 0.46 * clamp(x.melt)) * (1 - 0.6 * Math.min(1, x.hop / 0.4))) / Math.sqrt(x.sy);
  return {
    kind, fragment, px, fine: Math.min(px, 900), lens: [0.2, 0.06],
    floor: { y: k * 0.715, rx: k * spread * 1.02, ry: k * spread * 0.215, there: 1, colour: floor },
    set: {
      t, sy: x.sy, hop: x.hop, lean: x.lean, melt: clamp(x.melt), ear: Math.max(0, x.ear), lv, arms: Math.max(0, x.arms), breath, small, side_: side,
      swirl: [Math.max(0, x.swirl), spin, Math.max(0, x.bubble)], talk: [clamp(x.talk), clamp(x.open)], turn, popA: pops[0], popB: pops[1],
      tip: [x.tx * kin.way, x.ty, x.tz], look: [x.lx, x.ly], eyeL: [x.lax, x.lay, x.lao * lid, x.las * kin.eyes], eyeR: [x.rax, x.ray, x.rao * lid, x.ras * kin.eyes],
      mood: [x.smile, x.worry, x.grin], lips: [x.mc, x.mw], ...c, ...build,
    },
  };
}

/** The flat shadow, under what's already drawn. @param {CanvasRenderingContext2D} to @param {number} px @param {Seen["floor"]} floor */
export function ground(to, px, { y, rx, ry, there, colour }) {
  if (there < 0.02) return;
  /* never over the edge: one that came from a figure standing a little lower would be sliced flat along the bottom */
  const half = px / 2, down = Math.min(half * y, half - half * ry - 1);
  to.save();
  to.globalCompositeOperation = "destination-over";
  to.globalAlpha = there;
  to.fillStyle = colour;
  to.beginPath();
  to.ellipse(half, half + down, half * rx, half * ry, 0, 0, Math.PI * 2);
  to.fill();
  to.restore();
}

/** Draw one, over its shadow. @param {CanvasRenderingContext2D} to @param {Seen} is @returns {"goo" | "waiting" | "none"} */
export function draw(to, is) {
  const got = drawShader(to, is.kind, is.fragment, is.px, is.set, is.fine);
  if (got === "goo") ground(to, is.px, is.floor);
  return got;
}

/** Draw everyone at once, each over its own shadow: a row of them costs about what one does. @param {{ to: CanvasRenderingContext2D, is: Seen }[]} all */
export function drawAll(all) {
  const got = drawShaders(all.map(({ to, is }) => ({ to, ...is })));
  got.forEach((how, i) => { if (how === "goo") ground(all[i].to, all[i].is.px, all[i].is.floor); });
  return got;
}

/** Mascot, as it is. @param {number} px @param {typeof REST} x @param {Look} look */
export const seeCreature = (px, x, look) => seen(px, "creature", MASCOT, x, look, { kin: [look.kin.wide, look.kin.curl, look.kin.apart] });
