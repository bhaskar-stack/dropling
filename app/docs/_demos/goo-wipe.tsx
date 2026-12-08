"use client";

/*
  A photo frame where the next photo pours in like goo. The photos themselves
  never go through the goo filter (it would melt them); the shape that reveals
  the incoming photo does. That shape is a body with a row of tongues running
  out of its front edge, each a round head on a thinner neck, the kit's own
  goo shape. The tongues reach by the pour's speed: furthest while it's fast,
  falling back into the body as it slows, so it lands as a clean frame. Long
  and short ones alternate, so neighbours never close a pocket (it would show
  as a hole in the photo). Underneath, the old photo drifts back a little and
  the new one drifts in, so it still reads as a slide.

  It pours from the side the page is heading. Change your mind half-way and it
  pours back the way it came. Under reduced motion the spring jumps, so it cuts.
*/

import { useEffect, useId, useRef, useState } from "react";
import { onFrame, spring } from "../../../core/spring.js";
import { ensureGooFilter } from "../../../core/filter.js";

const W = 320, H = 240;
const DRIFT_PX = 36;                                // how far each photo drifts as the other pours over it
/* lands just after the dot, and eases in without overshoot: the frame is only
   covered near the end, so the slowing down is what you see */
const POUR = { stiffness: 120, damping: 21 };
const TONGUES = 6;
const REACH_PX = 76;                                // the most a tongue's head leads the front by
const NECK = 0.75;                                  // the neck's width, as a share of the head's
const FULL_SPEED = 3.2;                             // the pour's speed (share of the frame per second) at which tongues reach all the way
/* round heads, short necks: a blur that joins neck to head but never one tongue to the next */
const WIPE_GOO = { blur: 9, alpha: 24, bias: -10, crisp: false, region: [20, 10] as [number, number] };

type Tongue = { y: number; r: number; lead: number };
/* a new set of tongues for each pour, so no two look the same (seeded, so server and client agree on the first) */
function tongues(seed: number): Tongue[] {
  let x = Math.sin(seed * 9301 + 49297) * 233280;
  const rnd = () => { x = Math.sin(x) * 10000; return x - Math.floor(x); };
  return Array.from({ length: TONGUES }, (_, i) => ({
    y: H * (i + 0.5) / TONGUES + (rnd() - 0.5) * 10,
    r: 12 + rnd() * 8,
    lead: i % 2 ? 0.25 + rnd() * 0.25 : 0.7 + rnd() * 0.3,   // long and short by turns
  }));
}

export function GooWipe({ srcs, page, className = "" }: { srcs: string[]; page: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  const [first] = useState(page);
  const base = useRef<SVGImageElement>(null), next = useRef<SVGImageElement>(null);
  const body = useRef<SVGRectElement>(null), heads = useRef<(SVGCircleElement | null)[]>([]), necks = useRef<(SVGLineElement | null)[]>([]);
  const api = useRef<((to: number) => void) | null>(null);

  useEffect(() => {
    const p = spring(0, POUR);
    let shown = first, coming = -1, dir = 1, set = tongues(first);
    const filter = ensureGooFilter("demo-goo-wipe", WIPE_GOO);
    body.current?.parentElement?.setAttribute("filter", filter);
    const href = (el: SVGImageElement | null, i: number) => el?.setAttribute("href", i < 0 ? "" : srcs[i]);

    const paint = () => {
      // landed: the incoming photo becomes the one shown; poured back: it's dropped
      if (coming >= 0 && !landing && p.settled && p.target === 1) land();
      if (coming >= 0 && p.settled && p.target === 0) { coming = -1; href(next.current, -1); }
      const t = Math.max(0, Math.min(1.08, p.x));
      // how far the tongues reach: with the pour's speed, and only once it's under way
      const reach = REACH_PX * Math.min(1, Math.abs(p.v) / FULL_SPEED) * Math.min(1, t * 2.5);
      const front = t * (W + 20);                       // the body just covers the frame as the pour comes to rest
      const flip = (x: number) => (dir > 0 ? W - x : x); // pour in from the side the page is heading
      body.current?.setAttribute("x", String(Math.min(flip(front), flip(-20))));
      body.current?.setAttribute("width", String(Math.max(0, front + 20)));
      set.forEach((d, i) => {
        const head = heads.current[i], neck = necks.current[i];
        if (!head || !neck) return;
        const r = coming >= 0 ? d.r * Math.min(1, t * 6) : 0, tip = flip(front + d.lead * reach);
        head.setAttribute("cx", tip.toFixed(1));
        head.setAttribute("cy", d.y.toFixed(1));
        head.setAttribute("r", r.toFixed(1));
        neck.setAttribute("x1", flip(front - 6).toFixed(1));
        neck.setAttribute("x2", tip.toFixed(1));
        neck.setAttribute("y1", d.y.toFixed(1));
        neck.setAttribute("y2", d.y.toFixed(1));
        neck.setAttribute("stroke-width", (r * NECK).toFixed(1));
      });
      // the drift: the shown photo backs off as the next one comes over it
      base.current?.setAttribute("x", (-DRIFT_PX - dir * DRIFT_PX * t * 0.6).toFixed(1));
      next.current?.setAttribute("x", (-DRIFT_PX + dir * DRIFT_PX * (1 - t)).toFixed(1));
    };
    /* landed: the poured photo becomes the base. It stays on top until the base has
       its picture, so there's never a blank frame between the two */
    let landing = false;
    const land = () => {
      landing = true;
      const img = base.current, done = () => {
        if (!landing) return;
        landing = false; coming = -1; p.jump(0); href(next.current, -1); paint();
      };
      img?.addEventListener("load", done, { once: true });
      setTimeout(done, 120);   // already cached and no load event: don't wait for one
      shown = coming;
      href(img, shown);
    };
    const stop = onFrame(paint);

    api.current = (to: number) => {
      if (landing) { landing = false; coming = -1; p.jump(0); href(next.current, -1); }
      if (coming < 0) {
        if (to === shown) return;
        coming = to; dir = Math.sign(to - shown) || 1; set = tongues(to * 31 + shown);
        href(next.current, coming);
        p.jump(0); p.set(1);
      } else if (to === shown) {
        p.set(0);                                        // pour back the way it came
      } else if (to === coming) {
        p.set(1);
      } else {
        if (p.x > 0.5) { shown = coming; href(base.current, shown); }
        coming = to; dir = Math.sign(to - shown) || 1; set = tongues(to * 31 + shown);
        href(next.current, coming);
        p.jump(0); p.set(1);
      }
      paint();
    };
    return () => { stop(); api.current = null; };
    // made once; pages arrive through api.current
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { api.current?.(page); }, [page]);

  const img = { y: 0, width: W + DRIFT_PX * 2, height: H, preserveAspectRatio: "xMidYMid slice" };
  return (
    <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <mask id={`${id}-pour`} maskUnits="userSpaceOnUse" x={0} y={0} width={W} height={H}>
          <g fill="#fff">
            <rect ref={body} y={-20} height={H + 40} width={0} />
            {Array.from({ length: TONGUES }, (_, i) => (
              <g key={i}>
                <line ref={(el) => { necks.current[i] = el; }} stroke="#fff" strokeLinecap="round" strokeWidth={0} />
                <circle ref={(el) => { heads.current[i] = el; }} r={0} />
              </g>
            ))}
          </g>
        </mask>
      </defs>
      <image ref={base} href={srcs[first]} x={-DRIFT_PX} {...img} />
      <g mask={`url(#${id}-pour)`}><image ref={next} x={-DRIFT_PX} {...img} /></g>
    </svg>
  );
}
