/*
  Persona: the agent as a whole figure. Left alone it's a head and nothing
  more, floating; put to work, a body pours out from under its chin, neck,
  shoulders and two arms, and acts out what it's doing:

    idle       a head on its own, breathing, turning toward the pointer
    listening  leans in and cups a hand behind its ear
    thinking   its chin in its hand, the other arm folded under
    speaking   talks with its hands, which rise with the voice
    done       both arms up, grinning
    error      melts into its own shoulders
    sleeping   slumps onto its folded arms, rising and falling

  There are three of them, and it's one piece of goo whichever it is:

    person     a smooth head with a sweep of goo for hair
    mascot     the Mascot, grown up: its curl, on a body with arms
    portrait   close up. The face fills the frame, and what the others do with
               their hands shows on its head: an ear swells out, a thought
               rolls over its crown, it slumps, it bounces

  Ask for another and it melts into it, as the goo orbs do (orb-melt.js): it
  gives first at the upper left and runs across from there, swelling a little
  and stirred round as it goes. Its face sinks in as the goo starts to move,
  and comes up again on whoever it has become.

    const { api } = mount(root, gooPersona, { figure: "person", state: "thinking" });
    api.setState("speaking"); api.setFigure("portrait");

  Its face, tones and joins are the creature's (creature.js), and so is the way
  it breathes, blinks and gets from one pose to the next (alive.js).
*/

import { alive } from "./alive.js";
import { MELTS } from "./character-melt.js";
import { FACE, GOO, light, tones } from "./creature.js";
import { babble } from "./mascot.js";
import { clamp, ease, mix } from "./orb-math.js";

/** @typedef {import("./creature.js").Mood} PersonaState */
/** @typedef {"person" | "mascot" | "portrait"} Figure */

/** @type {readonly Figure[]} */
export const FIGURES = ["person", "mascot", "portrait"];

/* ---- its shape ---- */

const FIGURE = GOO + `
uniform float body,arm,peak,big;
uniform vec3 at,rot;             /* its head: where, and how it's turned (round, nodding, tilted) */
uniform vec3 hL,hR,eL,eR;        /* its hands, and which way each arm bends to get there */
uniform float tx;                /* how far the tip of its hair or its curl has swung */
uniform vec3 who;                /* how much person, mascot and portrait it is */
uniform vec3 gone,come;           /* melting: which it was, and which it's becoming */
uniform float go;                /* and how far along that is; 1 when it's simply the one */
uniform vec4 build;              /* shoulders: how wide, how thick; its neck: how thick, how long */
uniform vec3 belly;uniform vec2 limb;
uniform vec4 mane;               /* its hair: what it leans toward, and how far */
uniform vec4 lay;                /* how its face lies: how big, how high, how round the head is there, how low its mouth */
#define FLOOR mix(-.96,-3.,who.z)

/* into the head: undo where it is, its turn about the top of the neck, its size and its squash */
vec3 toHead(vec3 p){p-=at;float n=build.w;p.y+=n;
  float c=cos(rot.z),s=sin(rot.z);p.xy=mat2(c,-s,s,c)*p.xy;
  c=cos(rot.y);s=sin(rot.y);p.yz=mat2(c,-s,s,c)*p.yz;
  c=cos(rot.x);s=sin(rot.x);p.xz=mat2(c,s,-s,c)*p.xz;
  p.y/=sy;p.xz*=sqrt(sy);p.y-=n;return p/big;}

/* a person: a round skull with a soft chin, ears, and hair, one sweep of goo up off the forehead and over */
float hair(vec3 p){
  float h=ell(p-vec3(-.01,.21,-.1),vec3(.43,.325,.39));
  vec3 T=vec3(.4+tx*.3,.43-abs(tx)*.08+.012*sin(t*1.7),.1);
  h=smin(h,cone(p,vec3(-.2,.32,.2),vec3(.1,.46,.17),.135,.165),.2);return smin(h,cone(p,vec3(.1,.46,.17),T,.165,.07),.14);}
float person(vec3 p){
  float d=ell(p-vec3(0,.06,-.01),vec3(.405,.37,.4));
  d=smin(d,ell(p-vec3(0,-.15,.03),vec3(.3,.26,.3)),.2);
  vec3 m=vec3(abs(p.x),p.yz);d=smin(d,ell(m-vec3(.4,-.05,-.03),vec3(.055,.085,.065)),.045);
  return smin(d,hair(p),.02);}

/* the Mascot's head: a drop, and the curl it runs up into. It winds up to think, and words run up it */
float grown(vec3 p){
  float d=ell(p-vec3(0,-.03,0),vec3(.49,.385,.45));
  float u=clamp((p.y-.02)/.56,0.,1.);vec2 bend=vec2(.15+tx*.5,.02)*u*u*(.4+.9*u);
  if(peak>.01){float g=(p.y-.02)*17.-t*4.;bend+=peak*.07*vec2(cos(g),sin(g))*smoothstep(.04,.4,u)*(1.-.55*u);}
  float v=1.-u,girth=mix(.07,.33,v*v*(1.+2.*u));
  if(talk.x>.01)girth+=talk.x*(.01+.04*lv)*pow(.5+.5*cos(u*7.-t*7.5),2.)*smoothstep(.25,.6,u);
  return smin(d,(length(vec2(length(p.xz-bend),max(max(p.y-.58,.02-p.y),0.)))-girth)*mix(.82,.65,peak),.18);}

/* close up: the whole picture is its face */
float close(vec3 p){
  float d=ell(p-vec3(0,mix(0.,-.42,melt),0),vec3(mix(1.13,1.4,melt),mix(1.12,.92,melt),1.)*(1.+.01*breath));
  if(melt>.01)d=smin(d,ell(p-vec3(.04,-.62,.1),vec3(1.9,.34+.02*sin(t),1.1)*melt),.3*melt);
  if(ear>.01){vec3 E=p-vec3(1.16,.12,.0);float e=smax(ell(E,vec3(.2,.32,.17)*ear*(1.+.1*lv)),-ell(E-vec3(.03,0,.16),vec3(.11,.2,.13)*ear),.05);d=smin(d,e,.12);}
  /* a thought: a swell that rolls over its crown, from one side to the other */
  if(peak>.01){float k=-.75+1.5*(.5-.5*cos(t*1.1));d=smin(d,length(p-vec3(sin(k)*1.1,cos(k)*1.09,.1))-.2*peak,.24);}
  return d;}

float one(vec3 w,vec3 p){return w.x>.5?person(p):w.y>.5?grown(p):close(p);}
/* melting, how much of the new one there is just here, and each of them stirred round on its way */
float here(vec3 p){float x=(p.x-p.y)*mix(1.3,.55,max(gone.z,come.z)),v=clamp(go*1.5-.5*(.5+.5*x/sqrt(1.+x*x)),0.,1.);return v*v*v*(v*(v*6.-15.)+10.);}
vec3 stirred(vec3 p,float a){float c=cos(a),s=sin(a);p.xy=mat2(c,-s,s,c)*p.xy;return p;}
vec3 before(vec3 p){return stirred(p,.8*go*go);}
vec3 after(vec3 p){return stirred(p,-.8*(1.-go)*(1.-go));}
float skull(vec3 p){
  float d;
  if(go>.999)d=one(come,p);
  else{float v=here(p),a=0.,b=0.;if(v<1.)a=one(gone,before(p));if(v>0.)b=one(come,after(p));d=mix(a,b,v)-.16*v*(1.-v);}
  if(popA.w>.001)d=smin(d,min(length(p-popA.xyz)-popA.w,length(p-popB.xyz)-popB.w),.08);
  return d;}

/* an arm is one soft curve with no elbow in it, thinning to the wrist, and a round mitten on the end. It's melted right
   into the body at the shoulder, and less and less on the way out, so a hand held against a chest is still a hand */
float reach(float body,vec3 p,vec3 s,vec3 e,vec3 h){
  vec3 a=p-s,b=e-s,c=h-e,A=s-2.*e+h,B=2.*b;
  /* the nearest point on the curve, looked for from both of its halves, or it would crack inside the bend */
  vec2 k=vec2(clamp(dot(a,b)/dot(b,b),0.,1.)*.5,.5+.5*clamp(dot(p-e,c)/dot(c,c),0.,1.));
  for(int i=0;i<3;i++){
    vec3 q=(A*k.x+B)*k.x-a,g=2.*A*k.x+B;k.x=clamp(k.x-dot(q,g)/(dot(g,g)+max(dot(q,2.*A),0.)+1e-4),0.,1.);
    q=(A*k.y+B)*k.y-a;g=2.*A*k.y+B;k.y=clamp(k.y-dot(q,g)/(dot(g,g)+max(dot(q,2.*A),0.)+1e-4),0.,1.);}
  float in_=length(a),out_=length(p-h);
  float d=min(length((A*k.x+B)*k.x-a),length((A*k.y+B)*k.y-a))-limb.x*mix(.82,1.1,smoothstep(.1,.6,out_));
  return smin(body,smin(d,out_-limb.y,.07)+(1.-arm)*.1,mix(.19,.045,smoothstep(.12,.55,in_)));}

float goo(vec3 p){
  vec3 h=toHead(p);float d=skull(h)*big*min(1.,sy);
  if(body>.01){
    float b=body,F=FLOOR;vec3 q=p;q.x-=at.x*.35*smoothstep(-.9,-.1,p.y);
    float low=-.2*melt,w=1.+.015*breath,SY=-.5;
    /* it's poured out from under the chin: a drop that comes down, then spreads into shoulders */
    float y=mix(at.y-.2,SY+low,b);
    float s=cone(q,vec3(-build.x*b,y,0),vec3(build.x*b+1e-3,y,0),build.y*b*w,build.y*b*w);
    s=smin(s,ell(q-vec3(0,mix(at.y-.2,-.78,b),0),vec3(belly.x*mix(1.,1.25,melt),belly.y,belly.z)*max(b,.05)*w),.2*b);
    /* where it meets the floor it's settled a little, and it's a pool once it melts */
    float g=atan(q.z,q.x),R=1.+melt*(.06*sin(g*3.+.6)+.05*sin(g*5.-1.));
    s=smin(s,ell(q-vec3(0,F+.03,.02),vec3(belly.x*mix(1.1,1.75,melt)*R,.12,belly.z*mix(1.25,1.5,melt)*R)*max(b*b,.05)),.26*b);
    vec3 top=at+vec3(0,-build.w*.6,0);
    float n=cone(q,vec3(0,y,-.02),top-vec3(at.x*.35,0,.02),build.z*b+.02,build.z*.92*b+.01);
    s=smin(s,n,.15*b);d=smin(d,s,mix(.05,.16,melt));
    /* they grow out of the shoulders, and draw back into them: a hand never hangs in the air on its own */
    if(arm>.02&&b>.05){vec3 S=vec3((build.x+.01)*b,y,0),Z=S*vec3(-1,1,1);
      d=reach(reach(d,p,Z,mix(Z,eL,arm),mix(Z,hL,arm)),p,S,mix(S,eR,arm),mix(S,hR,arm));}
  }
  return smax(d,FLOOR-p.y,.05);
}
` + FACE + `
/* its hair is the same goo a step deeper, so there's a hairline whichever way the light falls */
vec3 under(vec3 c,vec3 p){vec3 q=toHead(p);
  if(who.x>.01&&skull(q)<.03){float h=go>.999||gone.x<.5?hair(after(q)):hair(before(q)),v=go>.999?1.:gone.x>.5?1.-here(q):here(q);
    c=mix(c,mane.rgb,mane.a*v*(1.-smoothstep(.006,.006+4.5/(res.x*big),h)));}
  return c;}
/* the shine is for its head: on the small round of a shoulder or a wrist it would only be a speck */
float gloss(vec3 p){return 1.-smoothstep(.004,.012,skull(toHead(p)));}
float folds(){return 1.-who.x;}
/* its face, out of sight while the goo under it is on the move from one figure to another */
vec3 dress(vec3 c,vec3 p,float facing,float fw,float seen){
  vec3 q=toHead(p);seen*=go>.999?1.:smoothstep(.3,.45,abs(go-.45));float own=skull(q);q=go<.45?before(q):after(q);float a=atan(q.x,q.z);
  if(own<.02&&abs(a)<1.4&&seen>0.)c=mix(c,face(c,vec2(a*lay.z,q.y-lay.y)/lay.x,fw*1.1/(lay.x*big),lay.w),seen*smoothstep(.1,.3,facing));
  return c;}
void main(){
  vec2 uv=(gl_FragCoord.xy/res*2.-1.)*1.06;
  float cp=cos(.1),sp=sin(.1);mat3 cam=mat3(1,0,0,0,cp,-sp,0,sp,cp);
  vec3 ro=cam*vec3(uv,3.),rd=normalize(cam*vec3(uv*.05,-1.));
  float s=1.2,px=2.5/res.x,near=9.,hitAt=s,was=s,hit=0.;
  for(int i=0;i<120;i++){float d=goo(ro+rd*s);if(d<near){near=d;hitAt=s;}
    if(d<.0015){hit=1.;float a=s;for(int j=0;j<5;j++){float m=(was+a)*.5;if(goo(ro+rd*m)<.001)a=m;else was=m;}hitAt=a;break;}
    if(s>4.6)break;was=s;s+=max(d*(go>.999?.72:.5),.004);}
  float cover=max(hit,clamp(1.1-near/px,0.,1.));if(cover<=0.){o=vec4(0);return;}
  vec3 p=ro+rd*hitAt;vec2 e=vec2(.01,0);
  vec3 n=vec3(goo(p+e.xyy)-goo(p-e.xyy),goo(p+e.yxy)-goo(p-e.yxy),goo(p+e.yyx)-goo(p-e.yyx));float steep=clamp(length(n)/.02,.3,1.);n=normalize(n);
  vec3 L=normalize(vec3(-.5,.75,.6));float l=dot(n,L),w=clamp(fwidth(l),.002,.08);
  /* what's in front throws a flat shadow on what's behind, so a hand reads against a chest and the chin against a neck */
  float sh=1.;if(who.z<.99){float k=.05;for(int i=0;i<20;i++){float d=goo(p+n*.012+L*k);sh=min(sh,.5+.5*d/(.018*k+.003));if(sh<0.||k>1.1)break;k+=clamp(d,.025,.12);}
    sh=mix(smoothstep(0.,1.,sh),1.,who.z);}
  vec3 c=mix(side,mid,smoothstep(.02-w,.02+w,l));c=mix(c,ink,smoothstep(.34-w,.34+w,l));c=mix(mix(c,side,.8),c,sh);
  c=under(c,p);
  float shut=max(0.,.94-goo(p+n*.05)/(.05*steep))*folds();
  float g=dot(n,normalize(vec3(-.74,.72,.34)))-shut,w2=clamp(fwidth(g),.002,.05);c=mix(c,glint,smoothstep(.968-w2,.968+w2,g)*sh*gloss(p));
  c=dress(c,p,-dot(n,rd),px,1.);
  o=vec4(c*cover,cover);
}`;

/* ---- the three of them, in numbers, so any can grow into any other ---- */

const PERSON = Object.freeze({
  person: 1, mascot: 0, portrait: 0,
  shoulders: 0.33, thick: 0.2, neck: 0.125, long: 0.34, bx: 0.46, by: 0.4, bz: 0.3, arm: 0.108, hand: 0.128,
  face: 0.86, high: -0.02, round: 0.41, mouth: -0.235, apart: 1, eyes: 1, way: 1, foot: 0.6,
});
const KIN = Object.freeze({
  person: PERSON,
  mascot: Object.freeze({ ...PERSON, person: 0, mascot: 1, shoulders: 0.25, thick: 0.175, neck: 0.15, long: 0.36, bx: 0.42, by: 0.4, bz: 0.32, arm: 0.11, hand: 0.132, high: -0.07, round: 0.46, mouth: -0.185 }),
  portrait: Object.freeze({ ...PERSON, person: 0, portrait: 1, long: 0.9, face: 2.4, high: 0.12, round: 1.05, mouth: -0.215 }),
});
/** Its build. @param {Figure} figure @returns {import("./creature.js").Kin} */
export const personaKin = (figure) => KIN[figure];
/** Somewhere between two of them. */
const between = (a, b, go) => { const v = go * go * (3 - 2 * go); return Object.fromEntries(Object.keys(a).map((k) => [k, mix(a[k], b[k], v)])); };

/** Standing still: its arms hang, and its face looks ahead. */
export const REST = Object.freeze({
  body: 1, arm: 0, melt: 0, peak: 0, ear: 0, big: 1, sy: 1, hop: 0, tx: 0,
  x: 0, y: 0, z: 0, yaw: 0, nod: 0, tilt: 0,
  lhx: -0.53, lhy: -0.76, lhz: 0.14, lex: -0.68, ley: -0.6, lez: 0.02,      // its left hand as you see it, and the bend of that arm
  rhx: 0.53, rhy: -0.76, rhz: 0.14, rex: 0.68, rey: -0.6, rez: 0.02,
  lx: 0, ly: 0, open: 1, wide: 1, drop: 0,                                 // its eyes: moved, how open, how big, and how far one has slid
  smile: 0, worry: 0, grin: 0, talk: 0, mouth: 0, mc: 0.42, mw: 0.05,
});

/** A body that pours, arms with some swing in them, a loose tip, quick eyes. */
const FEEL = Object.freeze({
  body: [46, 11], melt: [30, 9], big: [60, 12], sy: [260, 14], tx: [90, 7], mouth: [700, 44], peak: [60, 12], arm: [120, 18],
  ...Object.fromEntries(["lhx", "lhy", "lhz", "lex", "ley", "lez", "rhx", "rhy", "rhz", "rex", "rey", "rez"].map((k) => [k, [110, 14]])),
  other: [130, 16],
});

const left = ([x, y, z], [ex, ey, ez]) => ({ lhx: x, lhy: y, lhz: z, lex: ex, ley: ey, lez: ez });
const right = ([x, y, z], [ex, ey, ez]) => ({ rhx: x, rhy: y, rhz: z, rex: ex, rey: ey, rez: ez });
const { abs, sin } = Math;
/* two bounces as it hears the good news, then it's only pleased */
const cheer = (t) => 0.05 * abs(sin(t * 5)) * clamp(2.2 - t);

/**
 * What each state asks of a figure with a body.
 * @param {PersonaState} state
 * @param {Now} now
 * @param {boolean} mascot  its head is wider and sits lower, so its hands go round it
 * @returns {Partial<typeof REST>}
 */
function stand(state, { t, lv, hard, gaze, glance }, mascot) {
  const y = mascot ? 0.35 : 0.3, out = mascot ? 0.07 : 0;
  if (state === "listening") {
    return { y: y - 0.02, x: 0.05, tilt: -0.17, yaw: 0.14, nod: 0.04, tx: -0.12 - 0.1 * lv, arm: 1, wide: 1.08, mc: 0.1, mw: 0.03,
      ...right([0.52 + out, y - 0.09 + 0.02 * lv, 0.1], [1.06, -0.5, 0.2]) };
  }
  if (state === "thinking") {
    const tap = 0.014 * sin(t * (4 + 3 * hard)) * (sin(t * 0.8) > 0 ? 1 : 0);
    return { y: y + 0.02, tilt: 0.1, yaw: -0.24 + 0.07 * sin(t * 0.9), nod: -0.1, tx: 0.05 * sin(t * 0.9), arm: 1, peak: 0.7 + 0.4 * hard, lx: -0.02, ly: 0.03, open: 0.92, mc: -0.12, mw: 0.03,
      ...right([0.12, y - 0.47 + tap, 0.38], [0.66, -0.92, 0.42]), ...left([0.3, -0.74, 0.4], [-0.72, -1.02, 0.5]) };
  }
  if (state === "speaking") {
    return { y: y + 0.02 * lv, yaw: 0.14 * sin(t * 0.8), nod: 0.05 * lv, tilt: 0.05 * sin(t * 1.3), tx: 0.08 * sin(t * 2.3), arm: 1, talk: 1, mouth: lv,
      ...right([0.7 + 0.05 * sin(t * 2.1), -0.3 + 0.13 * lv, 0.3], [0.72, -0.84, 0.16]),
      ...left([-0.72 - 0.04 * sin(t * 1.7), -0.4 + 0.12 * sin(t * 1.9 + 1) * lv, 0.3], [-0.7, -0.84, 0.16]) };
  }
  if (state === "done") {
    return { y: y + 0.03 + cheer(t), nod: -0.06, yaw: 0.06 * sin(t * 1.3), tilt: 0.05 * sin(t * 1.9), tx: 0.1 * sin(t * 1.9 - 0.6), arm: 1, grin: 1, smile: 1,
      ...right([0.8, 0.24 + 0.04 * sin(t * 6), 0.12], [0.84, -0.46, 0.06]), ...left([-0.8, 0.24 + 0.04 * sin(t * 6 + 1), 0.12], [-0.84, -0.46, 0.06]) };
  }
  if (state === "error") {
    return { y: (mascot ? -0.3 : -0.33) + 0.01 * sin(t * 1.1), z: 0.08, tilt: 0.12 + 0.02 * sin(t), nod: 0.1, yaw: -0.05, tx: 0.16, melt: 1, worry: 1, open: 0.86, mc: -0.6, mw: 0.055, drop: 0.04 };
  }
  if (state === "sleeping") {
    return { y: -0.4 + 0.014 * sin(t * 1.5), x: -0.03, z: 0.26, tilt: 0.42, nod: 0.16, yaw: -0.1, tx: 0.2, melt: 0.3, arm: 1, smile: -1, mc: 0.1, mw: 0.022,
      ...right([-0.22, -0.82, 0.52], [0.86, -0.84, 0.48]), ...left([0.24, -0.82, 0.44], [-0.86, -0.84, 0.42]) };
  }
  return { body: 0, big: 1.36, y: 0.02 * sin(t * 1.3) - 0.02, yaw: 0.45 * gaze[0] + 0.3 * glance, nod: 0.22 * -gaze[1], tilt: 0.05 * sin(t * 0.7), tx: -0.14 * glance + 0.03 * sin(t * 1.7) };
}

/** The same, of a face with nothing but itself to do it with. @param {PersonaState} state @param {Now} now @returns {Partial<typeof REST>} */
function closeUp(state, { t, lv, hard, gaze, glance }) {
  const y = -0.4, bare = { body: 0 };
  if (state === "listening") return { ...bare, y: y - 0.02, x: -0.32, tilt: -0.12, yaw: -0.2, ear: 1, wide: 1.08, mc: 0.1, mw: 0.03 };
  if (state === "thinking") return { ...bare, y: y - 0.06, yaw: 0.22 + 0.08 * sin(t * 0.9), nod: -0.12, tilt: 0.06, peak: 0.8 + 0.4 * hard, ly: 0.02, open: 0.92, mc: -0.12, mw: 0.03 };
  if (state === "speaking") return { ...bare, y: y + 0.03 * lv, yaw: 0.12 * sin(t * 0.8), nod: 0.04 * lv, talk: 1, mouth: lv };
  if (state === "done") return { ...bare, y: y + 0.03 + cheer(t) * 1.4, tilt: 0.05 * sin(t * 1.9), nod: -0.06, grin: 1, smile: 1 };
  if (state === "error") return { ...bare, y: y + 0.2, melt: 1, worry: 1, open: 0.86, mc: -0.6, mw: 0.055, nod: 0.06, drop: 0.05 };
  if (state === "sleeping") return { ...bare, y: y - 0.02 + 0.02 * sin(t * 1.5), tilt: 0.24, nod: 0.12, smile: -1, mc: 0.1, mw: 0.022 };
  return { ...bare, y, yaw: 0.36 * gaze[0] + 0.2 * glance, nod: -0.16 * gaze[1] };
}

/**
 * The pose a state asks for.
 * @param {Figure} figure @param {PersonaState} state @param {Now} now @returns {Partial<typeof REST>}
 *
 * @typedef {{ t: number, lv: number, hard: number, gaze: [number, number], glance: number }} Now
 *   t: seconds since it began; lv: the voice; hard: how hard it's working; gaze: the pointer; glance: where it has idly looked
 */
export const pose = (figure, state, now) => (figure === "portrait" ? closeUp(state, now) : stand(state, now, figure === "mascot"));

/* a lone head, whatever it's doing: with its body kept in, it does what it can from where it floats when idle */
const alone = (x) => ({ ...x, body: 0, arm: 0, melt: 0, big: 1.36, x: 0, y: -0.02 + (x.melt ? -0.1 : 0), z: 0 });

/** The moment each state is held at when nothing may move. */
const HELD = Object.freeze({ idle: 0, listening: 1, thinking: 0, speaking: 1, done: 2.4, error: 0, sleeping: 0 });
/** A state, held still. @param {Figure} figure @param {PersonaState} state @param {boolean} [body] */
export function held(figure, state, body = true) {
  const x = { ...REST, ...pose(figure, state, { t: HELD[state], lv: state === "speaking" || state === "listening" ? 0.6 : 0, hard: 0.5, gaze: [0, 0], glance: 0 }) };
  return body || figure === "portrait" ? x : alone(x);
}

/**
 * Its tones. A black accent makes a black Mascot, but on a person it goes to the hair, with the skin a pale grey under it and
 * a face drawn in ink; any other colour is the skin's, and the hair is the same a step deeper.
 * @param {ReturnType<typeof tones>} c @param {number} person  how much of a person it is
 */
export function wears(c, person) {
  if (light(c.ink) >= 0.16) return { ...c, mane: [...c.side, 0.5] };
  const pale = tones(c.ink.map((v) => mix(v, 1, 0.66)), c.ink), part = (k) => c[k].map((v, i) => mix(v, pale[k][i], clamp(person)));
  return { ink: part("ink"), mid: part("mid"), side: part("side"), glint: part("glint"), dark: part("dark"), shine: person > 0.9 ? pale.shine : c.shine, mane: [...c.ink, 0.84] };
}

/**
 * One, as it is this moment.
 * @param {number} px @param {typeof REST} x @param {import("./creature.js").Look & { was?: import("./creature.js").Kin, go?: number }} look
 *   was, go: what it's melting from, and how far along it is
 * @returns {import("./creature.js").Seen}
 */
export function seePersona(px, x, { t, lv, lid, breath, small, kin, was = kin, go = 1, pops, tones: c, floor }) {
  const k = go < 1 ? between(was, kin, go) : kin, face = go < 0.45 ? was : kin, part = (w) => [w.person, w.mascot, w.portrait];
  const eye = [x.lx, x.ly, x.open * lid, x.wide * k.eyes], over = clamp(k.portrait);
  const pop = (p) => (p && over < 0.5 ? [p[0], p[1] + 0.02, p[2], p[3] * 0.9] : [0, 0, 0, 0]);
  const u = 1 / 1.06, wide = (0.3 + (0.26 + 0.26 * clamp(x.melt)) * clamp(x.body)) * u;
  return {
    kind: "persona", fragment: FIGURE, px, lens: [0.1, 0.05],
    fine: Math.min(px, go < 1 ? 500 : 760),                     // two heads at once is a lot to ask of the card
    floor: { y: 0.95 * u, rx: wide * 1.1, ry: wide * 0.13, there: 1 - over, colour: floor },
    set: {
      t, lv, breath, small, sy: x.sy, tx: x.tx, big: x.big, body: clamp(x.body, 0, 1.1), arm: clamp(x.arm), melt: clamp(x.melt), peak: Math.max(0, x.peak), ear: Math.max(0, x.ear),
      at: [x.x, x.y, x.z], rot: [x.yaw, x.nod, x.tilt], hL: [x.lhx, x.lhy, x.lhz], hR: [x.rhx, x.rhy, x.rhz], eL: [x.lex, x.ley, x.lez], eR: [x.rex, x.rey, x.rez],
      who: part(k), gone: part(was), come: part(kin), go, build: [k.shoulders, k.thick, k.neck, k.long], belly: [k.bx, k.by, k.bz], limb: [k.arm, k.hand], lay: [face.face, face.high, face.round, face.mouth], kin: [1, 1, k.apart],
      popA: pop(pops?.[0]), popB: pop(pops?.[1]), eyeL: eye, eyeR: [eye[0], eye[1] - x.drop, eye[2], eye[3]],
      mood: [x.smile, Math.max(0, x.worry), Math.max(0, x.grin)], talk: [clamp(x.talk), clamp(x.mouth)], lips: [x.mc, x.mw], ...wears(c, k.person),
    },
  };
}

/**
 * @param {HTMLElement} root
 * @param {import("../core/mount.js").Scope} scope
 * @param {{ figure?: Figure, state?: PersonaState, intensity?: number, level?: number | null, body?: boolean, watch?: boolean }} [options]
 */
export function gooPersona(root, scope, { figure: start = "person", state: first = "idle", intensity = 0.5, level = null, body: whole = true, watch = true } = {}) {
  let figure = start, state = first, hard = clamp(intensity), voice = level, body = whole;
  let since = HELD[first], heard = 0;                          // a cold start shows it already in its state, as the still did
  /* what it's melting from, how far along that is, and who's asked for next, if it's asked mid-way */
  let from = start, go = 1, next = /** @type {Figure | null} */ (null);
  const melt = (v) => { from = figure; figure = v; go = 0; next = null; };
  const talks = () => state === "speaking" || state === "listening";

  const life = alive(root, scope, {
    kin: personaKin(figure), watch,
    see: (px, x, look) => seePersona(px, x, { ...look, kin: personaKin(figure), was: personaKin(from), go }),
    rest: REST, feel: FEEL,
    held() { if (next) figure = next; next = null; go = 1; heard = talks() ? 0.6 : 0; return held(figure, state, body); },
    want({ t, dt, gaze, glance, rush }) {
      since += dt;
      /* asked for a third before it's there, it hurries: it always gets where it was going, so nothing jumps */
      if (go < 1 && (go = Math.min(1, go + (dt / MELTS) * (next ? 3 : 1))) === 1 && next) melt(next);
      heard += ((talks() ? voice ?? babble(t * 1000, hard) : 0) - heard) * ease(dt, 22);
      const x = { ...REST, ...pose(figure, state, { t: since, lv: heard, hard, gaze, glance }) };
      if (state === "idle") { x.wide += 0.16 * rush; x.sy += 0.05 * rush; }         // come at in a hurry, it's taken aback
      return body || figure === "portrait" ? x : alone(x);
    },
    more: () => ({ lv: heard, pace: 1.6 + hard }),
  });

  return {
    /** @param {PersonaState} v */
    setState(v) { if (v === state) return; state = v; since = 0; life.changed(); },
    /** Melt into another. @param {Figure} v */
    setFigure(v) { if (v === figure) { next = null; return; } if (go < 1) next = v; else melt(v); life.changed(); },
    /** @param {number} v */
    setIntensity(v) { hard = clamp(v); },
    /** The voice: its mouth and hands when speaking. null lets it babble on its own. @param {number | null} v */
    setLevel(v) { voice = v === null ? null : clamp(v); },
    /** @param {boolean} v */
    setBody(v) { if (v === body) return; body = v; life.changed(); },
    setWatch: life.setWatch,
  };
}
