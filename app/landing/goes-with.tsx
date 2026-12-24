"use client";

/* The headline, doing what it says. Each "what" has a line under it, and now and then the two lines reach for each other,
   meet, hold a while, and let go. Point at either and they go straight to it. */

import { useEffect, useRef, type CSSProperties } from "react";
import { ensureGooFilter, onFrame, reduced, requestPaint, spring } from "../../core/index.js";

const HOLD = 3600, REST = 2600;     // ms joined, and apart
const REACH = { stiffness: 90, damping: 15 };

/* a word on its own, so on a first visit they can arrive one after another (landing.css). at: its turn */
const Word = ({ at, children }: { at: number; children: string }) => <span className="land-word" style={{ "--at": at } as CSSProperties}>{children}</span>;

export function GoesWith() {
  const root = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const h = root.current!, [a, b] = h.querySelectorAll("b"), svg = h.querySelector("svg")!, g = svg.querySelector("g")!, bars = [...svg.querySelectorAll("rect")];
    const reach = spring(0, REACH);
    let timer = 0, seen = false, held = false;
    const put = (r: Element, x: number, y: number, w: number, t: number) => { for (const [k, v] of Object.entries({ x, y: y - t / 2, width: Math.max(0, w), height: t, rx: t / 2 })) r.setAttribute(k, v.toFixed(2)); };
    const paint = () => {
      const row = a.offsetTop === b.offsetTop, em = parseFloat(getComputedStyle(h).fontSize);
      svg.style.display = row ? "" : "none";
      if (!row) return;
      g.setAttribute("filter", ensureGooFilter("land-goes-with", { blur: em * .032, alpha: 20, bias: -8, crisp: false, region: [5, 400] }));
      const in_ = em * .05, y = a.offsetTop + a.offsetHeight + em * .1, thick = em * .078, thin = em * .058;
      const a0 = a.offsetLeft + in_, a1 = a.offsetLeft + a.offsetWidth - in_, b0 = b.offsetLeft + in_, b1 = b.offsetLeft + b.offsetWidth - in_;
      const far = Math.max(0, reach.x) * (b0 - a1) / 2;
      put(bars[0], a0, y, a1 - a0, thick); put(bars[1], b0, y, b1 - b0, thick);
      put(bars[2], a1 - thick, y, far + thick, thin); put(bars[3], b0 - far, y, far + thick, thin);
    };
    const turn = () => {
      clearTimeout(timer);
      const join = held || reduced() || reach.target < .5;
      reach.set(join ? 1.02 : 0);
      if (seen && !held && !reduced()) timer = window.setTimeout(turn, join ? HOLD : REST);
    };
    const hold = () => { held = true; turn(); }, free = () => { held = false; clearTimeout(timer); timer = window.setTimeout(turn, 900); };
    const stop = onFrame(paint), ro = new ResizeObserver(() => requestPaint());
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; clearTimeout(timer); if (seen) timer = window.setTimeout(turn, 900); });
    ro.observe(h); io.observe(h); paint();
    for (const el of [a, b]) { el.addEventListener("pointerenter", hold); el.addEventListener("pointerleave", free); }
    return () => { stop(); clearTimeout(timer); ro.disconnect(); io.disconnect(); for (const el of [a, b]) { el.removeEventListener("pointerenter", hold); el.removeEventListener("pointerleave", free); } };
  }, []);
  return <h1 ref={root} className="land-goes"><Word at={0}>Make</Word> <Word at={1}>it</Word> <Word at={2}>obvious</Word> <span className="land-row"><b><Word at={3}>what</Word></b> <i><Word at={4}>goes</Word> <Word at={5}>with</Word></i> <b><Word at={6}>what</Word></b><i><Word at={6}>.</Word></i></span><svg aria-hidden><g><rect /><rect /><rect /><rect /></g></svg></h1>;
}
