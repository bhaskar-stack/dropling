"use client";

/*
  The logo: a big drop with a little one rising off its side, still joined. It's goo, and a small d for Dropling. The back
  is kept nearly straight so it reads as the letter before it reads as anything else. The tab's icon is the same shape
  (app/icon.svg).

  It's also alive. Press it and it does one of three things, in turn: wakes up as one of the kit's creatures, the little
  drop its curl; throws the little drop in the air and catches it; or lets it run a lap round the big one. A press in the
  middle of one goes straight on to the next, from wherever it had got to.
*/

import { useLayoutEffect, useRef } from "react";
import { animate, onFrame, reduced, spring } from "../../../core/spring.js";
import { paintAttr } from "../../../core/paint.js";

/* The big drop and the little one, x, y and radius each, and the hollows either side of the join: how round the front one
   is, and how curved (one over the radius) the back one is, so nearly straight is nearly nothing. */
const REST = { ax: 5.9, ay: 14.1, R: 5.9, bx: 9.446, by: 3.177, r: 3.177, back: 0.044 };
const FRONT = 1.986, FLOOR = 20, LAP = Math.PI * 2;
/* awake: rounder and wider, with the little drop sunk to a curl on its head */
const AWAKE = { ax: 6.3, ay: 12.7, R: 7.3, bx: 9.7, by: 4.7, r: 2, back: 0.35 };

type Shape = typeof REST;
const n = (v: number) => +v.toFixed(2);
/* rounded once, so the width is exactly twice the radius: a hair out and the two halves meet with flat sides */
const circle = (x: number, y: number, r: number) => { const q = n(r), w = n(2 * q); return `M${n(x - q)} ${n(y)}a${q} ${q} 0 1 1 ${w} 0a${q} ${q} 0 1 1 ${-w} 0Z`; };

/* The outline: round each drop, and in along one hollow arc on each side, every one of them meeting the next without a
   corner. Pulled far enough apart the hollows meet in the middle, and there the neck snaps and they're two drops. */
function outline({ ax, ay, R, bx, by, r, back }: Shape) {
  const dx = bx - ax, dy = by - ay, far = Math.hypot(dx, dy);
  if (far <= Math.abs(R - r) + 0.01) return R > r ? circle(ax, ay, R) : circle(bx, by, r);
  const ux = dx / far, uy = dy / far;
  const hollow = (f: number, side: 1 | -1) => {
    const p = R + f, q = r + f, along = (far * far + p * p - q * q) / (2 * far), out = p * p - along * along;
    if (out <= 0) return null;
    const o = Math.sqrt(out) * side, x = ax + ux * along - uy * o, y = ay + uy * along + ux * o;
    return { f, x, y, a: [ax + ((x - ax) * R) / p, ay + ((y - ay) * R) / p], b: [bx + ((x - bx) * r) / q, by + ((y - by) * r) / q] };
  };
  const front = hollow(FRONT, -1), rear = hollow(1 / Math.max(back, 0.02), 1);
  if (!front || !rear || Math.hypot(front.x - rear.x, front.y - rear.y) < front.f + rear.f + 0.5) return circle(ax, ay, R) + circle(bx, by, r);
  /* the long way round or the short: whichever keeps to the side of the drop that faces away from the other */
  const turn = (cx: number, cy: number, from: number[], to: number[]) => (Math.atan2(to[1] - cy, to[0] - cx) - Math.atan2(from[1] - cy, from[0] - cx) + LAP * 2) % LAP > Math.PI ? 1 : 0;
  const at = (p: number[]) => `${n(p[0])} ${n(p[1])}`, arc = (rad: number, long: number, sweep: number, to: number[]) => `A${n(rad)} ${n(rad)} 0 ${long} ${sweep} ${at(to)}`;
  return `M${at(front.b)}${arc(r, turn(bx, by, front.b, rear.b), 1, rear.b)}${arc(rear.f, 0, 0, rear.a)}${arc(R, turn(ax, ay, rear.a, front.a), 1, front.a)}${arc(front.f, 0, 0, front.b)}Z`;
}

type Cue = [at: number, does: () => void];

/* Everything about it that moves. It isn't tied to the page's logo: pressed in the docs, it's carried over to the landing's
   (which stands in the same place) and finishes there. */
function creature() {
  const soft = { stiffness: 260, damping: 17 }, quick = { stiffness: 420, damping: 26 };
  const s = Object.fromEntries((Object.keys(REST) as (keyof Shape)[]).map((k) => [k, spring(REST[k], soft)])) as Record<keyof Shape, ReturnType<typeof spring>>;
  const press = spring(0, { stiffness: 420, damping: 13 }), hop = spring(0, { stiffness: 240, damping: 15 }), perk = spring(0, quick);
  const lids = spring(0, { stiffness: 620, damping: 34 }), look = spring(0, quick), lap = spring(0, { stiffness: 46, damping: 11.5 }), near = spring(1, quick);
  const go = (to: Partial<Shape>) => { for (const k in to) s[k as keyof Shape].set(to[k as keyof Shape]!); };
  const rest = () => { go(REST); press.set(0); hop.set(0); lids.set(0); look.set(0); near.set(1); if (lap.x > 5) lap.jump(lap.x - LAP); lap.set(0); };

  const tricks: Cue[][] = [
    [ // wakes up, looks at its name, looks away, blinks, hops, and nods off
      [0, () => press.set(0.17)], [110, () => { press.set(0); press.kick(-3); go(AWAKE); }], [330, () => lids.set(1)],
      [620, () => look.set(1.5)], [1150, () => look.set(-1.5)], [1600, () => { look.set(0); lids.set(0.08); }], [1710, () => lids.set(1)],
      [1950, () => press.set(0.13)], [2050, () => { press.set(0); hop.kick(95); }], [2330, () => press.kick(3.4)],
      [2720, () => lids.set(0)], [2800, rest],
    ],
    [ // throws the little drop up, and catches it
      [0, () => press.set(0.2)], [120, () => { press.set(0); press.kick(-3.5); go({ back: 0.5, bx: 8.2, by: -7.2, r: 2.8 }); }],
      [400, () => go({ bx: REST.bx, by: REST.by, r: REST.r })], [560, () => press.kick(4.2)], [600, rest],
    ],
    [ // the little drop runs a lap round the big one
      [0, () => press.set(0.14)], [110, () => { press.set(0); near.set(0.7); go({ back: 0.4, ay: 11.6, ax: 6.4, r: 2.7 }); lap.set(LAP); }], [800, rest],
    ],
  ];

  let turn = 0, since = 0, cues: Cue[] = [];
  return {
    perk,
    get busy() { return cues.length > 0; },
    play() {
      if (reduced()) return;
      if (cues.length) rest();
      const idle = !cues.length;
      cues = [...tricks[turn++ % tricks.length]]; since = 0;
      if (idle) animate((dt) => { since += dt * 1000; while (cues.length && cues[0][0] <= since) cues.shift()![1](); return cues.length > 0; });
    },
    paint(svg: SVGSVGElement) {
      const [body, goo, eyes] = [svg.firstElementChild!, ...svg.firstElementChild!.children];
      const now = Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v.x])) as Shape;
      /* the little one is placed from the big one: how far off, and how far round */
      const c = Math.cos(lap.x) * near.x, d = Math.sin(lap.x) * near.x, x = now.bx - now.ax, y = now.by - now.ay - perk.x;
      paintAttr(goo, "d", outline({ ...now, bx: now.ax + x * c - y * d, by: now.ay + x * d + y * c }));
      const w = press.x;
      paintAttr(body, "transform", w || hop.x ? `translate(${n(now.ax)} ${n(FLOOR - hop.x)}) scale(${(1 + w * 0.8).toFixed(3)} ${(1 - w).toFixed(3)}) translate(${n(-now.ax)} ${-FLOOR})` : "");
      const open = Math.max(0, lids.x);
      [...eyes.children].forEach((eye, i) => {
        paintAttr(eye, "cx", String(n(now.ax + (i ? 2.35 : -2.35) + look.x)));
        paintAttr(eye, "cy", String(n(now.ay - 0.9)));
        paintAttr(eye, "rx", String(n(open ? 0.95 * Math.min(1, 0.5 + open * 0.5) : 0)));
        paintAttr(eye, "ry", String(n(1.45 * open)));
      });
    },
  };
}

let carried: { it: ReturnType<typeof creature>; at: number } | null = null;

export function Mark() {
  const svg = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const el = svg.current!, link = el.closest("a"), bar = !!el.closest("header.fixed");
    const took = bar && carried && performance.now() - carried.at < 1500 ? carried.it : null;
    if (took) carried = null;
    const it = took ?? creature(), stop = onFrame(() => it.paint(el));
    if (took) it.paint(el);
    /* under a mouse the little drop stands up a touch, which is all the hint there is */
    const over = (e: PointerEvent) => { if (e.pointerType === "mouse" && !reduced()) it.perk.set(1.1); }, out = () => it.perk.set(0);
    link?.addEventListener("click", it.play); link?.addEventListener("pointerenter", over); link?.addEventListener("pointerleave", out);
    return () => {
      stop(); link?.removeEventListener("click", it.play); link?.removeEventListener("pointerenter", over); link?.removeEventListener("pointerleave", out);
      if (bar && it.busy) { out(); carried = { it, at: performance.now() }; }
    };
  }, []);
  return (
    <svg ref={svg} width="13" height="20" viewBox="0 0 13 20" aria-hidden className="shrink-0 overflow-visible text-fg">
      <g>
        <path d={outline(REST)} fill="currentColor" />
        <g className="fill-bg">{[0, 1].map((i) => <ellipse key={i} cx="0" cy="0" rx="0" ry="0" />)}</g>
      </g>
    </svg>
  );
}
