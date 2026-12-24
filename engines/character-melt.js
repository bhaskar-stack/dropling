/*
  One character melting into another. Mascot, Blob and Persona are the same
  goo, so when one takes another's place on the page it doesn't replace it. It
  starts as the old one, just as that was a moment ago, and turns into itself.

  It's how one goo orb becomes the next (orb-melt.js). Each says how far any
  place is from its goo, and the goo of one on its way to being the other is
  somewhere between the two answers. It gives first at the upper left and runs
  across from there, swelling a little and twisted round as it goes, with its
  foot staying where it is. The colour runs across with it. The old face sinks
  in at the start, and the new one comes up at the end.

  The old one is held as it last was, and the new one is already alive under
  it, so when the goo arrives it's simply there, in the middle of a breath.

  It only happens in the same breath, in near enough the same spot and at near
  enough the same size.
*/

import { draw, ground } from "./creature.js";
import { drawShader, readied } from "./orb-gpu.js";
import { mix } from "./orb-math.js";

/** How long it takes, in seconds: as long as a goo orb does. */
export const MELTS = 1.15;
const TWIST = 0.6;               // how far round it's twisted, in radians
const MOST = 420;                // real pixels across it's worked out in: two bodies at once is a lot to ask, and a big one would stutter
const SOON = 150;                // milliseconds: any later, and it's a new one, not the next one

/** @typedef {{ is: import("./creature.js").Seen, box: DOMRect }} Left  one that's gone: how it looked, and where it was */

/* the ones that have just left the page, for whoever takes their place */
let gone = /** @type {(Left & { when: number })[]} */ ([]);

/** Going. @param {Left} left */
export function leave(left) {
  const now = performance.now();
  gone = [...gone.filter((g) => now - g.when < SOON), { ...left, when: now }];
}

/** Coming: the one that was here, if there was one. @param {DOMRect} box */
export function take(box) {
  const now = performance.now(), away = (g) => Math.hypot(g.box.x + g.box.width / 2 - box.x - box.width / 2, g.box.y + g.box.height / 2 - box.y - box.height / 2);
  gone = gone.filter((g) => now - g.when < SOON);
  const from = gone.filter((g) => away(g) < box.width / 2 && Math.abs(Math.log2(g.box.width / box.width)) < 0.8).sort((a, b) => away(a) - away(b))[0];
  if (!from) return null;
  gone = gone.filter((g) => g !== from);
  return { from, go: 0, ready: false, sheet: /** @type {HTMLCanvasElement | null} */ (null) };
}

/** One character's shader up to where it draws, with everything it declares under a name of its own, so two can share one. */
export function named(fragment, by) {
  const code = fragment.slice(fragment.indexOf("uniform"), fragment.indexOf("void main()")).replace(/\/\*[\s\S]*?\*\//g, ""), own = new Set();
  for (const [, list] of code.matchAll(/uniform \w+ ([^;]+);/g)) for (const n of list.split(",")) own.add(n.trim().replace(/\[.*/, ""));
  for (const [, n] of code.matchAll(/(?:^|[;}\n])\s*(?:float|int|bool|vec[234])\s+(\w+)\s*\(/g)) own.add(n);
  for (const [, n] of code.matchAll(/(?:#define|const float) (\w+)/g)) own.add(n);
  return { own, code: code.replace(/(?<!\.)\b[A-Za-z_]\w*\b/g, (n) => (own.has(n) ? by + n : n)) };
}

/** The shader for two bodies and everything between them. */
export function between(one, two) {
  return `#version 300 es
precision highp float;out vec4 o;
uniform vec2 at;uniform vec4 fit;        /* the new one's canvas, and how a place on it is a place on the old one's: across, up, how much bigger, how much closer */
uniform vec4 lens;                       /* how far down each is looked at from, how the new one's lines of sight spread, and how far out the old one's edge is */
uniform float along;uniform vec2 casts;  /* how far along it is, and how much of a shadow each throws on itself */
${named(one, "a_").code}
${named(two, "b_").code}
mat3 tip(float a){float c=cos(a),s=sin(a);return mat3(1,0,0,0,c,-s,0,s,c);}
/* how much of the new one there is, just here */
float here(vec3 p){float x=(p.x-p.y)*.95,v=clamp(along*1.5-.5*(.5+.5*x/sqrt(1.+x*x)),0.,1.);return v*v*v*(v*(v*6.-15.)+10.);}
/* twisted round, more the higher up it is: its foot stays put */
vec3 stirred(vec3 p,float a){a*=smoothstep(-.8,.1,p.y);float c=cos(a),s=sin(a);p.y+=.1;p.xy=mat2(c,-s,s,c)*p.xy;p.y-=.1;return p;}
vec3 a_in(vec3 p){p=stirred(p,${TWIST}*along*along);return tip(lens.x)*vec3((p.xy-fit.xy)*fit.z,p.z*fit.w);}
vec3 b_in(vec3 p){return tip(lens.y)*stirred(p,-${TWIST}*(1.-along)*(1.-along));}
/* a portrait is cut off by its tile, and the tile is gone: its edge rounds over and draws in like the goo it is */
float cut(vec2 p){float r=.1+.6*smoothstep(0.,.5,along);vec2 d=abs(p)-lens.w+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
float both(vec3 p){
  float v=here(p),a=0.,b=0.;
  if(v<1.){a=a_goo(a_in(p));if(casts.x<.5)a=a_smax(a,cut((p.xy-fit.xy)*fit.z),.02+.3*along);a=min(a/fit.w,.5);}if(v>0.)b=min(b_goo(b_in(p)),.5);
  return mix(a,b,v)-.16*v*(1.-v);}
vec3 toned(float l,float w,float sh,vec3 ink,vec3 mid,vec3 side){
  vec3 c=mix(side,mid,smoothstep(.02-w,.02+w,l));c=mix(c,ink,smoothstep(.34-w,.34+w,l));return mix(mix(c,side,.8),c,sh);}
void main(){
  vec2 uv=(gl_FragCoord.xy/at*2.-1.)*1.06;
  vec3 ro=vec3(uv,3.),rd=normalize(vec3(uv*lens.z,-1.));
  float s=1.2,px=2.5/at.x,near=9.,hitAt=s,was=s,hit=0.;
  for(int i=0;i<130;i++){float d=both(ro+rd*s);if(d<near){near=d;hitAt=s;}
    if(d<.002){hit=1.;float a=s;for(int j=0;j<5;j++){float m=(was+a)*.5;if(both(ro+rd*m)<.001)a=m;else was=m;}hitAt=a;break;}
    if(s>4.7)break;was=s;s+=max(d*.55,.005);}
  float cover=max(hit,clamp(1.1-near/px,0.,1.));if(cover<=0.){o=vec4(0);return;}
  vec3 p=ro+rd*hitAt;float v=here(p);
  /* between the two its skin is felt more broadly, so small folds don't flicker as they close */
  vec2 e=vec2(mix(.011,.03,smoothstep(0.,.5,min(v,1.-v))),0);
  vec3 n=vec3(both(p+e.xyy)-both(p-e.xyy),both(p+e.yxy)-both(p-e.yxy),both(p+e.yyx)-both(p-e.yyx));float steep=clamp(length(n)/(2.*e.x),.3,1.);n=normalize(n);
  float down=mix(lens.x,lens.y,v);vec3 L=normalize(vec3(-.5,.75,.6))*tip(down),G=normalize(vec3(-.74,.72,.34))*tip(down);
  float deep=mix(casts.x,casts.y,v),sh=1.;
  if(deep>.02){float k=.05;for(int i=0;i<14;i++){float d=both(p+n*.012+L*k);sh=min(sh,.5+.5*d/(.018*k+.003));if(sh<0.||k>1.)break;k+=clamp(d,.035,.14);}sh=mix(1.,smoothstep(0.,1.,sh),deep);}
  float l=dot(n,L),w=clamp(fwidth(l),.002,.08);
  vec3 c=mix(toned(l,w,sh,a_ink,a_mid,a_side),toned(l,w,sh,b_ink,b_mid,b_side),v),A=a_in(p),B=b_in(p);
  float gone=1.-smoothstep(0.,.4,v),come=smoothstep(.6,1.,v);
  if(gone>0.)c=mix(c,a_under(c,A),gone);if(come>0.)c=mix(c,b_under(c,B),come);
  float shut=max(0.,.94-both(p+n*.05)/(.05*steep))*mix(a_folds(),b_folds(),v);
  float g=dot(n,G)-shut,w2=clamp(fwidth(g),.002,.05),on=mix(mix(1.,a_gloss(A),gone),mix(1.,b_gloss(B),come),v);
  c=mix(c,mix(a_glint,b_glint,v),smoothstep(.968-w2,.968+w2,g)*sh*on);
  float facing=-dot(n,rd);
  c=a_dress(c,A,facing,px*fit.w,1.-smoothstep(.1,.26,along));c=b_dress(c,B,facing,px,smoothstep(.68,.9,along));
  o=vec4(c*cover,cover);
}`;
}

const shaders = /** @type {Record<string, string>} */ ({});

/**
 * A frame of one on its way to being another. Until the card is ready to draw the two as one, it's still the old one.
 * @param {CanvasRenderingContext2D} to  the new one's canvas
 * @param {NonNullable<ReturnType<typeof take>>} melt
 * @param {import("./creature.js").Seen} is  the new one, as it is now
 * @param {DOMRect} box  where it is
 * @returns {"goo" | "waiting" | "none"}
 */
export function turning(to, melt, is, box) {
  const { is: was, box: there } = melt.from, kind = `${was.kind} to ${is.kind}`, code = (shaders[kind] ??= between(was.fragment, is.fragment));
  const k = box.width / there.width, x = there.x + there.width / 2 - box.x - box.width / 2, y = there.y + there.height / 2 - box.y - box.height / 2;
  /* the one shadow under both, v of the way from the old one's to the new one's */
  const f = was.floor, g = is.floor, under = (v) => ground(to, is.px, { y: mix(f.y / k + (2 * y) / box.width, g.y, v), rx: mix(f.rx / k, g.rx, v), ry: mix(f.ry / k, g.ry, v), there: mix(f.there, g.there, v), colour: g.colour });
  /* the new one is drawn by itself as soon as it's there, so that has to be ready as well */
  if (!melt.ready && [readied(kind, code), readied(is.kind, is.fragment)].includes("waiting")) {
    const sheet = (melt.sheet ??= document.createElement("canvas")), scale = is.px / box.width, wide = there.width * scale;
    if (sheet.width !== was.px) sheet.width = sheet.height = was.px;
    const got = drawShader(/** @type {CanvasRenderingContext2D} */ (sheet.getContext("2d")), was.kind, was.fragment, was.px, was.set, was.fine);
    if (got !== "goo") return got;
    to.clearRect(0, 0, is.px, is.px);
    to.drawImage(sheet, is.px / 2 + x * scale - wide / 2, is.px / 2 + y * scale - wide / 2, wide, wide);
    under(0);
    return "goo";
  }
  melt.ready = true;
  const go = melt.go, far = 1 + 3 * is.lens[1], closer = (k * (1 + 3 * was.lens[1])) / far, all = {};
  for (const [by, side] of /** @type {const} */ ([["a_", was], ["b_", is]])) for (const [name, v] of Object.entries(side.set)) all[by + name] = v;
  const fine = Math.min(is.px, MOST), casts = (s) => (s.set.who ? 1 - s.set.who[2] : 0);
  const got = drawShader(to, kind, code, is.px, {
    ...all, a_res: [was.fine, was.fine], b_res: [fine, fine], at: [fine, fine], along: go, casts: [casts(was), casts(is)],
    fit: [((x * 2.12) / box.width) * far, ((-y * 2.12) / box.width) * far, closer, k], lens: [was.lens[0], is.lens[0], is.lens[1], 1.06 * (1 + 3 * was.lens[1])],
  }, fine);
  if (got !== "goo") { melt.go = 1; return draw(to, is); }
  under(go * go * (3 - 2 * go));
  return got;
}
