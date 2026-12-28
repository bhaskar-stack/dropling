"use client";

/* The Blobs out to play along the top of the window. Two turn a rope for a third, then one of them has a go; two throw a
   drop to each other; and one hides behind the edge, looks out, bounds along it and dives back in. They're the kit's own
   Blob (engines/blob.js), posed here a frame at a time. Whatever they play with is made of what they are: the rope is
   drawn back into whoever's holding it, and the drop goes into the one who catches it.

   They notice the pointer when it's close, and jump if they're poked, which is the only time they make a sound. Nothing's drawn while they can't be seen, and with
   motion reduced they stand still. */

import { useEffect, useRef } from "react";
import { reduced } from "../../core/index.js";
import { blobKin, seeBlob, type BlobShape } from "../../engines/blob.js";
import { join, part } from "../../engines/alive.js";
import { FEEL, REST, drawAll, tones } from "../../engines/creature.js";
import { square } from "../../engines/orb-gpu.js";
import { SAYS, pitch, voice } from "../../engines/voice.js";

const FOOT = .5 + (1 / 1.06 / 1.18) * .74 / 2;       // how far down its picture a Blob's foot is
const TURN = 1.12, TURNS = 8;                         // seconds the rope takes to go round, and how many times before a swap
const AIR = .2;                                       // of a turn, either side of the rope passing under, spent off the ground
const JUMP = .5;                                      // seconds in the air when it's poked

type Rgb = number[];
type Pose = Record<keyof typeof REST, number>;

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };
const arc = (t: number) => 4 * clamp(t) * (1 - clamp(t));

class Player {
  readonly to = document.createElement("canvas").getContext("2d")!;
  readonly made;
  pose = { ...REST } as Pose;
  speed: Record<string, number> = Object.fromEntries(Object.keys(REST).map((k) => [k, 0]));
  tone = tones([0, 0, 0], [1, 1, 1]);
  /* where it is: along the edge, how far off it, how far head over heels, and whether it's behind the edge */
  x = 0; up = 0; flip = 0; behind = false;
  /* what it's asked for this frame */
  face = 0; look = 0; high = 0; tall = 1; glad = 0; big = 1;
  round = [0, 0, 0];
  lid = 1; blink = Math.random() * 4; t = Math.random() * 20; poked = 9; row = 0; wasX = 0; wasUp = 0; out = 0;
  constructor(readonly seed: string, shape: BlobShape) { this.made = blobKin(seed, shape); }

  stand() { this.up = this.flip = this.face = this.look = this.high = this.glad = 0; this.tall = this.big = 1; this.behind = false; }

  step(dt: number, px: number) {
    const { pose, speed } = this, way = this.made.kin.way, vx = (this.x - this.wasX) / px / Math.max(dt, .008), vy = (this.up - this.wasUp) / px / Math.max(dt, .008);
    this.wasX = this.x; this.wasUp = this.up; this.t += dt; this.poked += dt;
    if ((this.blink -= dt) < 0) this.blink = 2 + Math.random() * 3.4;
    this.lid = 1 - .94 * Math.max(0, 1 - Math.abs(this.blink - .08) / .07);
    /* its antenna trails: back as it goes along, down as it goes up */
    const want: Partial<Pose> = {
      sy: this.tall, lx: this.look, ly: this.high, smile: this.poked < .7 ? 1 : this.glad, lean: clamp(vx * .02, -.12, .12), mw: 0,
      tx: way * clamp(-vx * .09, -.5, .5) + .14 + .03 * Math.sin(this.t * 1.7), ty: clamp(.74 - vy * .03, .5, .9),
    };
    for (const k of Object.keys(REST) as (keyof Pose)[]) {
      const [pull, drag] = (FEEL as Record<string, readonly number[]>)[k] ?? FEEL.other, goal = want[k] ?? REST[k];
      for (let n = 0, h = dt / 4; n < 4; n++) { speed[k] += ((goal - pose[k]) * pull - speed[k] * drag) * h; pose[k] += speed[k] * h; }
    }
    this.round = this.round.map((r, i) => r + (this.face - r) * (1 - Math.exp(-dt * (16 - i * 3.5))));   // round it goes, head first
  }

  /* how it looks now, for its own small canvas */
  seen(wide: number, small: number) {
    const { canvas } = this.to;
    square(canvas, wide);
    const is = seeBlob(wide, this.pose as typeof REST, { t: this.t, lv: 0, lid: this.lid, spin: 0, breath: Math.sin(this.t * 1.9), side: 1, turn: this.round, small, kin: this.made.kin, tones: this.tone, floor: "" });
    is.floor.there = 0;                                  // what it's standing on is an edge, and there's no shadow on that
    return { to: this.to, is };
  }
}

/* ---- skipping ---- */

class Rope {
  at = 0; phase: "out" | "turning" | "in" | "swap" = "out"; clock = 0; turned = .25; side = 1;
  constructor(public who: Player[]) {}                 // left, middle, right
  /* how much of it is out, and from which end */
  get length() { return this.phase === "turning" ? 1 : this.phase === "out" ? ease(this.clock / .34) : this.phase === "in" ? 1 - ease(this.clock / .3) : 0; }
  next(phase: Rope["phase"]) { this.phase = phase; this.clock = 0; }

  step(dt: number, u: number) {
    const [left, middle, right] = this.who, wide = 62 * u;
    this.clock += dt;
    this.who.forEach((w, i) => { w.stand(); w.x = this.at + (i - 1) * wide; });
    left.face = .55; right.face = -.55; left.look = .12; right.look = -.12;

    if (this.phase === "turning") {
      /* it gathers speed, and slows again to a stop behind them */
      const end = TURNS + .25, rate = Math.min(1, .35 + (this.turned - .25) * 1.6, .3 + (end - this.turned) * 1.6);
      this.turned += (dt / TURN) * rate;
      const n = Math.round(this.turned), f = this.turned - n, air = (f + AIR) / (AIR * 2), trick = n === 4 ? 1 : n === TURNS ? 2 : 0, sway = Math.cos(this.turned * Math.PI * 2);
      if (n > 0) {
        middle.up = arc(air) * (trick ? 25 : 16) * u;
        middle.tall = f > -.33 && f < -AIR ? .8 : air > 0 && air < 1 ? 1.12 : f > AIR && f < .3 ? .82 : 1;
        middle.glad = trick || n === TURNS ? 1 : 0;
        if (trick === 1) middle.face = Math.PI * 2 * ease(air);
        if (trick === 2) middle.flip = Math.PI * 2 * ease(air);
      }
      if (trick === 1 && air >= 1) middle.round = middle.round.map((r) => r - (r > 3 ? Math.PI * 2 : 0));
      if (trick === 1 && air >= 1) middle.face = 0;
      for (const w of [left, right]) { w.tall = 1 - .05 * sway; w.high = -.03 - .06 * sway + middle.up / u * .004; w.glad = trick && air > .3 ? 1 : 0; }
      if (this.turned >= end) this.next("in");
    } else if (this.phase === "in") {
      if (this.clock > .5) this.next("swap");
    } else if (this.phase === "swap") {
      /* the one who's been jumping goes over the top, and the one whose turn it is goes under */
      const go = clamp((this.clock - .16) / .6), other = this.side > 0 ? right : left;
      middle.x = this.at + this.side * wide * ease(go); middle.up = arc(go) * 44 * u; middle.flip = this.side * Math.PI * 2 * ease(go);
      middle.tall = this.clock < .16 ? .76 : go < 1 ? 1.1 : .8;
      other.x = this.at + this.side * wide * (1 - ease(go)); other.up = arc(go * 2 % 1) * (go < 1 ? 5 : 0) * u; other.tall = go > 0 && go < 1 ? .86 : 1; other.face = -.62 * this.side * (go < 1 ? 1 : 0);
      if (this.clock > .86) {
        this.who = this.side > 0 ? [left, right, middle] : [middle, left, right];
        this.side *= -1; this.turned = .25; this.next("out");
      }
    } else if (this.clock > .5) this.next("turning");
  }

  draw(on: CanvasRenderingContext2D, floor: number, u: number, front: boolean, ink: string) {
    const round = this.turned * Math.PI * 2, near = -Math.sin(round);
    if (near >= 0 !== front || this.length < .02) return;
    /* it goes back into the one who's staying put */
    const from = this.side > 0 ? this.who[0] : this.who[2], till = this.side > 0 ? this.who[2] : this.who[0], hand = (15 - 2 * Math.cos(round)) * u, top = (26 - 24.5 * Math.cos(round)) * u, len = this.length;
    const point = (s: number) => [mix(from.x, till.x, .07 + .86 * s), floor - mix(hand, top, Math.sin(Math.PI * s) ** .9 * len)] as const;   // its ends are inside them, so it's one curve from skin to skin
    on.beginPath();
    for (let i = 0; i <= 28; i++) on.lineTo(...point((i / 28) * len));
    on.strokeStyle = on.fillStyle = ink; on.lineWidth = (2.8 + .7 * near) * u; on.lineCap = on.lineJoin = "round";
    on.stroke();
    if (len < 1) { on.beginPath(); on.arc(...point(len), 3.4 * u, 0, 7); on.fill(); }
  }
}

/* ---- catch ---- */

class Catch {
  at = 0; clock = -.6; from = 0; count = 0;
  drop = { x: 0, y: 0, r: 0, tilt: 0, long: 1 };
  constructor(public who: Player[]) {}
  step(dt: number, u: number) {
    const wide = 46 * u, high = this.count % 4 === 3, air = high ? 1.06 : .78, [thrower, catcher] = this.from ? [this.who[1], this.who[0]] : this.who;
    this.clock += dt;
    this.who.forEach((w, i) => { w.stand(); w.x = this.at + (i - .5) * 2 * wide; w.face = i ? -.45 : .45; });
    const c = this.clock, go = (c - .24) / air, dir = this.from ? -1 : 1, crown = 32 * u;
    /* it's in the one who has it, who's fuller for it, till it's thrown off the top of their head */
    thrower.big = go < 0 ? 1.07 : mix(1.07, 1, clamp(go * 8)); catcher.big = go > .97 ? 1.07 : 1;
    thrower.tall = c < 0 ? 1 : c < .24 ? .74 : go < .16 ? 1.2 : 1;
    if (high) { thrower.up = arc(go / .42) * 13 * u; thrower.glad = go > 0 && go < .5 ? 1 : 0; }
    /* and the other goes up to meet it */
    catcher.up = arc((go - .74) / .4) * 7 * u; catcher.tall = go > 1.24 ? 1 : go > .97 ? .78 : go > .62 && go < .74 ? .86 : 1; catcher.glad = go > .95 ? 1 : 0;
    const flying = go > 0 && go < 1, x = thrower.x + dir * wide * 2 * clamp(go), y = crown * .8 + arc(go) * (high ? 62 : 30) * u;
    const slope = Math.atan2(-(4 - 8 * go) * (high ? 62 : 30), dir * wide * 2 / u);
    this.drop = { x, y, r: flying ? 5 * u * Math.min(1, go * 9, (1 - go) * 9) : 0, tilt: slope, long: 1 + .28 * Math.abs(1 - 2 * go) };
    const watch = clamp(go, 0, 1);
    thrower.look = dir * mix(-.02, .2, watch); catcher.look = -dir * mix(.2, -.02, watch);
    thrower.high = catcher.high = flying ? .1 * arc(go) : 0;
    if (c > .24 + air + .42) { this.clock = 0; this.from = 1 - this.from; this.count++; }
  }
  draw(on: CanvasRenderingContext2D, floor: number, ink: string, glint: string) {
    const { x, y, r, tilt, long } = this.drop;
    if (r <= 0) return;
    on.save(); on.translate(x, floor - y); on.rotate(tilt);
    on.beginPath(); on.ellipse(0, 0, r * long, r / long, 0, 0, 7); on.fillStyle = ink; on.fill();
    on.rotate(-tilt); on.beginPath(); on.ellipse(-r * .34, -r * .38, r * .24, r * .16, -.7, 0, 7); on.fillStyle = glint; on.fill();
    on.restore();
  }
}

/* ---- hide and seek ---- */

class Seek {
  lanes: [number, number][] = [[0, 0]]; lane = 0; clock = 0; wait = 1.6; act: "hidden" | "look" | "out" | "along" | "dive" = "hidden"; hops = 0; dir = 1; x = 0; looked = 0;
  constructor(public who: Player) {}
  next(act: Seek["act"]) { this.act = act; this.clock = 0; }
  step(dt: number, u: number) {
    const w = this.who, deep = 44 * u, reach = 32 * u, c = (this.clock += dt);
    w.stand();
    if (this.act === "hidden") {
      w.up = -deep; w.behind = true;
      if (c > this.wait) {
        this.lane = (this.lane + 1) % this.lanes.length;
        const [a, b] = this.lanes[this.lane];
        this.x = mix(a, b, Math.random()); this.dir = this.x < (a + b) / 2 ? 1 : -1; this.next("look");
      }
    } else if (this.act === "look") {
      /* up as far as its eyes, one way, the other, and down again; or, having looked, out */
      const [a, b] = this.lanes[this.lane], room = b - a > reach * 3, go = room && this.looked > 0, stay = 1.9;
      w.behind = true; w.up = mix(-deep, -11 * u, ease(c / .3) * (1 - ease((c - stay) / .2)));
      w.look = c < .45 ? 0 : c < 1.05 ? -.24 * this.dir : .24 * this.dir; w.face = w.look * 1.6; w.high = .03;
      if (c > stay + .25) { if (go) { this.looked = 0; this.next("out"); } else { this.looked++; this.wait = .5 + Math.random() * .9; this.next("hidden"); } }
    } else if (this.act === "out") {
      const go = clamp(c / .7);
      w.behind = go < .45; w.x = this.x; this.x += this.dir * reach * 1.4 * dt / .7 * (go < 1 ? 1 : 0);
      w.up = go < .5 ? mix(-deep, 40 * u, 1 - (1 - go * 2) ** 2) : 40 * u * (1 - (go * 2 - 1) ** 2);
      w.flip = this.dir * Math.PI * 2 * ease((go - .2) / .75); w.tall = go < 1 ? 1.12 : .74; w.glad = 1;
      if (c > .84) { this.hops = 0; this.next("along"); }
    } else if (this.act === "along") {
      /* off it goes, turning back if it's running out of edge */
      const beat = .5, go = clamp((c - .12) / .36), [a, b] = this.lanes[this.lane];
      if (c - dt <= .12 && (this.x + this.dir * reach > b || this.x + this.dir * reach < a)) this.dir *= -1;
      w.face = .62 * this.dir; w.look = .1 * this.dir; w.up = arc(go) * 15 * u; w.tall = c < .12 ? .8 : go < 1 ? 1.1 : .84;
      if (c > .12) this.x += this.dir * reach * Math.min(dt, Math.max(0, beat - .02 - c + dt)) / .36 * (go < 1 ? 1 : 0);
      if (c > beat) { this.clock = 0; if (++this.hops > 5) this.next("dive"); }
    } else {
      /* a look round at whoever's watching, and in, head first */
      const go = clamp((c - .75) / .62);
      w.glad = c > .3 ? 1 : 0; w.tall = c > .58 && c < .75 ? .74 : go > 0 ? 1.1 : 1;
      w.up = go < .4 ? 26 * u * (1 - (1 - go / .4) ** 2) : mix(26 * u, -deep, ((go - .4) / .6) ** 2);
      w.flip = this.dir * Math.PI * ease((go - .1) / .6); w.behind = go > .4;
      if (go > 0 && go < 1) this.x += this.dir * 20 * u * dt / .62;
      if (go >= 1) { this.wait = 1.2 + Math.random() * 1.6; this.next("hidden"); }
    }
    w.x = this.x;
  }
}

export function Play() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!, on = canvas.getContext("2d")!;
    const rope = new Rope([new Player("Pim", "loaf"), new Player("Odo", "ball"), new Player("Wren", "tower")]);
    const toss = new Catch([new Player("Bea", "star"), new Player("Kit", "egg")]), seek = new Seek(new Player("Fig", "flower"));
    const all = [...toss.who, ...rope.who, seek.who];
    let out = false, wide = 0, high = 0, dpr = 1, u = 1, was = 0, later = 0, ink = "", glint = "", frame = 0;
    /* softer than they can be: nobody turned this on */
    const mouths = new Map(all.map((w) => [w, voice({ sound: .7, k: () => pitch(w.seed, 40 * u) })]));
    const pointer = { x: -1e4, y: -1e4 };

    const fit = () => {
      wide = canvas.clientWidth; high = canvas.clientHeight; dpr = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(wide * dpr); canvas.height = Math.round(high * dpr);
      u = parseFloat(getComputedStyle(canvas).getPropertyValue("--blob")) / 40;
      const narrow = wide < 700, a = toss.at = wide * (narrow ? .2 : .17), b = rope.at = wide * (narrow ? .72 : .74), clear = 42 * u;
      seek.lanes = [[a + 46 * u + clear, b - 62 * u - clear], [b + 62 * u + clear, wide - clear]].filter(([l, r]) => r - l > 4) as [number, number][];
      if (!seek.lanes.length) seek.lanes = [[wide / 2, wide / 2]];
      seek.x = clamp(seek.x, seek.lanes[0][0], seek.lanes.at(-1)![1]);
    };
    /* the css hands over three colours: what they're made of, what their eyes are, and the grey some of them lean to */
    const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    probe.canvas.width = probe.canvas.height = 1;
    const read = (c: string): Rgb => { probe.clearRect(0, 0, 1, 1); probe.fillStyle = c; probe.fillRect(0, 0, 1, 1); return [...probe.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v / 255); };
    const tint = () => {
      const css = getComputedStyle(canvas), body = read(css.color), eye = read(css.outlineColor), grey = read(css.caretColor), say = (c: Rgb) => `rgb(${c.map((v) => Math.round(v * 255)).join(" ")})`;
      for (const w of all) w.tone = tones(body.map((v, i) => mix(v, grey[i], w.made.shade / 100)), eye);
      const own = tones(body, eye); ink = say(own.mid as Rgb); glint = say(own.glint as Rgb);
    };

    /* one of them, its foot on the edge; what's below the edge is behind the window */
    const place = (w: Player, floor: number) => {
      const across = 56 * u * w.big, foot = across * FOOT, middle = 17 * u;
      on.save();
      if (w.behind || w.out < 1) { on.beginPath(); on.rect(0, 0, wide, floor); on.clip(); }
      on.translate(w.x, floor - w.up + (1 - ease(w.out)) * 44 * u - middle); on.rotate(w.flip);
      on.drawImage(w.to.canvas, -across / 2, middle - foot, across, across);
      on.restore();
    };
    const looks = () => all.filter((w) => w.up > -43 * u).map((w) => w.seen(Math.round(56 * u * dpr), clamp((72 - 40 * u) / 36)));
    /* the scene, once each of them has been drawn */
    const paint = (got: string[]) => {
      if (got.some((how) => how !== "goo")) return false;
      const floor = high - 6;
      on.setTransform(dpr, 0, 0, dpr, 0, 0); on.clearRect(0, 0, wide, high);
      place(seek.who, floor);
      toss.draw(on, floor, ink, glint); place(toss.who[0], floor); place(toss.who[1], floor);     // it leaves from behind a head and lands behind one
      const there = rope.who.every((w) => w.out >= 1);
      if (there) rope.draw(on, floor, u, false, ink);
      if (rope.phase !== "swap") place(rope.who[1], floor);
      if (there) rope.draw(on, floor, u, true, ink);
      place(rope.who[0], floor); place(rope.who[2], floor);
      if (rope.phase === "swap") place(rope.who[1], floor);
      return true;
    };

    const go = () => { clearTimeout(later); if (reduced()) still(); else { was = 0; join(me); } };
    const still = () => {
      /* standing about: the rope held up, one looking out from behind */
      for (const w of all) { w.stand(); w.out = 1; w.pose = { ...REST, mw: 0 }; w.lid = 1; w.round = [0, 0, 0]; }
      rope.next("turning"); rope.turned = .5; rope.who.forEach((w, i) => { w.x = rope.at + (i - 1) * 62 * u; w.round = w.round.map(() => [.5, 0, -.5][i]); });
      toss.clock = 0; toss.drop.r = 0; toss.who.forEach((w, i) => { w.x = toss.at + (i ? 46 : -46) * u; w.round = w.round.map(() => (i ? -.45 : .45)); });
      seek.x = seek.who.x = mix(...seek.lanes[0], .5); seek.who.up = -11 * u; seek.who.behind = true; seek.next("look");
      paint(drawAll(looks()));
      later = window.setTimeout(go, 400);                                                   // in case motion's allowed again
    };
    const step = (now: number) => {
      if (reduced()) { part(me); still(); return []; }
      if (canvas.style.opacity === "0") return [];                                          // faded out as the window opens (rise.tsx): nobody's watching
      dt = was ? Math.min(.033, (now - was) / 1000) : .016;
      const box = frame++ % 6 ? null : canvas.getBoundingClientRect();
      if (box) { left = box.left; top = box.top; }
      was = now;
      const up = (who: Player[]) => (who.every((w) => w.out >= 1) ? dt : 0);                    // nobody plays till they're all up
      rope.step(up(rope.who), u); toss.step(up(toss.who), u); seek.step(up([seek.who]), u);
      all.forEach((w) => {
        /* close by, the pointer's more interesting than the game */
        const dx = pointer.x - left - w.x, dy = top + high - 24 * u - w.up - pointer.y, near = 1 - ease((Math.hypot(dx, dy) - 50 * u) / (90 * u));
        if (near > 0 && w.up > -20 * u) { w.look = mix(w.look, clamp(dx / 90, -1, 1) * .34, near); w.high = mix(w.high, clamp(dy / 90, -1, 1) * .1, near); }
        if (w.poked < JUMP) w.up += arc(w.poked / JUMP) * 20 * u;
        w.step(dt, 22 * u);
      });
      return looks();
    };
    const me = { step, drawn: (got: string[]) => { if (paint(got) && out) all.forEach((w, i) => { w.out = Math.min(1, w.out + dt / (.45 + i * .11)); }); } };           // up from behind the edge, one after another
    let dt = 0, left = 0, top = 0;

    const onMove = (e: PointerEvent) => { if (e.pointerType === "mouse") { pointer.x = e.clientX; pointer.y = e.clientY; } };
    const onDown = (e: PointerEvent) => {
      if (reduced() || canvas.style.opacity === "0" || (e.target as Element).closest?.("a, button")) return;
      const box = canvas.getBoundingClientRect(), edge = box.bottom - 6;
      for (const w of all) {
        if (Math.abs(e.clientX - box.left - w.x) > 18 * u || Math.abs(e.clientY - (edge - w.up - 17 * u)) > 22 * u || (w.behind && e.clientY > edge)) continue;   // behind the window it can't be got at
        w.row = w.poked < JUMP ? Math.min(4, w.row + 1) : 0;
        w.poked = 0; w.speed.sy -= 5.5; w.speed.tx += 2.4;
        /* squashed, let go, and down again as its foot is */
        mouths.get(w)!.say([...SAYS.poke(w.row).slice(0, 2), ...SAYS.land(0).map((b) => ({ ...b, at: b.at + JUMP }))]);
      }
    };

    fit(); tint();
    /* on a first visit the words come first (landing.css), and these when the buttons are in */
    Promise.allSettled(canvas.parentElement!.querySelector(".land-ways")!.getAnimations().map((a) => a.finished)).then(() => { out = true; });
    const ro = new ResizeObserver(fit), mo = new MutationObserver(tint);
    const io = new IntersectionObserver(([e]) => { part(me); clearTimeout(later); if (e.isIntersecting) go(); });
    ro.observe(canvas); io.observe(canvas); mo.observe(document.documentElement, { attributeFilter: ["data-dl-theme"] });
    addEventListener("pointermove", onMove, { passive: true }); addEventListener("pointerdown", onDown, { passive: true });
    return () => {
      part(me); clearTimeout(later); mouths.forEach((m) => m.quit()); ro.disconnect(); io.disconnect(); mo.disconnect();
      removeEventListener("pointermove", onMove); removeEventListener("pointerdown", onDown);
    };
  }, []);
  return <canvas ref={ref} aria-hidden className="land-play" />;
}
