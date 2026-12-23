"use client";

/* The headline's full stop, on its way down the page. Near the middle of each section it lands as the ink of what's
   there, and hands over to the component, which then works as it always does. Scroll on and it leaves again, as a drop.
   Asked for less motion, it's simply in the next place. */

import { useEffect, useRef } from "react";
import { reduced } from "../../core/index.js";
import { BAR, trip } from "./pages";

/* the part of each stop that's made of the drop */
const PARTS = ".land-dot, .gk-switch-knob, .gk-slider-thumb, .gk-tabs-indicator, .land-body, .land-go";
const HOLD = 0.06;    // how much of the way between two stops it stays put, at either end
const SMALL = 30;     // how big it is on the road, whatever it's leaving or becoming
/* Mascot isn't swapped in for the drop: the drop is Mascot, melted. Its own live outline is blurred until only a round
   body is left and cut hard again, so it arrives as a ball of plain ink; as the blur goes, its curl grows out of it, and
   the light and the face come up last. Going away, the same thing backwards. */
const MELTED = 38;    // the blur that leaves nothing but a ball, at Mascot's full size
const BALL = 178;     // how wide that ball is, at full size
const part = (t: number, from: number, to: number) => smooth(Math.max(0, Math.min(1, (t - from) / (to - from))));
const smooth = (t: number) => t * t * (3 - 2 * t);

export function Traveller() {
  const svg = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const el = svg.current!, main = el.parentElement!, [line, tail, rect] = [...el.querySelectorAll("line, circle, rect")];
    const blur = el.querySelector("#land-ink feGaussianBlur")!, stops = [...main.querySelectorAll<HTMLElement>("[data-land]")];
    const face = main.querySelector<HTMLElement>(".land-face")!, faceAt = stops.findIndex((s) => s.contains(face));
    const [soft, cut, tone] = ["feGaussianBlur", "[data-cut] feFuncA", "[data-tone] feFuncA"].map((q) => el.querySelector(`#land-form ${q}`)!);
    let form = 0;
    const p = { x: 0, y: 0, w: 0, h: 0, r: 0 }, q = { x: 0, y: 0 };
    let first = true, raf = 0, was = performance.now(), u = 0;      // u: how far along it is, in stops
    const set = (n: Element, o: Record<string, number>) => { for (const k in o) n.setAttribute(k, o[k].toFixed(2)); };
    const measure = (s: HTMLElement) => {
      const part = s.querySelector(PARTS);
      if (!part) return null;
      const r = part.getBoundingClientRect(), b = s.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, r: Math.min(part.matches(".land-go") ? 10 : 999, r.width / 2, r.height / 2), mid: b.top + b.height / 2 };
    };
    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      const dt = Math.min(0.034, Math.max(0.001, (now - was) / 1000));
      was = now;
      trip.step?.(dt);
      const at = stops.map(measure).filter((a) => a !== null);
      if (at.length < stops.length) return;
      main.dataset.live = "";
      const vh = innerHeight, max = document.documentElement.scrollHeight - vh, still = reduced();
      const Y = at.map((a, i) => (i ? Math.min(max, a.mid + scrollY - (vh + BAR) / 2) : 0));
      let i = 0;
      while (i < Y.length - 2 && scrollY >= Y[i + 1]) i++;
      const going = i + Math.max(0, Math.min(1, ((scrollY - Y[i]) / Math.max(1, Y[i + 1] - Y[i]) - HOLD) / (1 - 2 * HOLD)));
      /* the page is already moving smoothly, so the drop is placed exactly on its way and never trails the thing it's
         going to. Where the page scrolls freely a wheel moves it in jumps, and those are evened out */
      u = trip.paged || first || still ? going : u + (going - u) * (1 - Math.exp(-dt / 0.05));
      if (Math.abs(going - u) < 0.0005) u = going;
      i = Math.min(Y.length - 2, Math.floor(u));
      let e = smooth(u - i);
      if (still) e = Math.round(e);
      const a = at[i], b = at[i + 1], mid = Math.sin(Math.PI * e), mix = (k: "x" | "y" | "w" | "h" | "r") => a[k] + (b[k] - a[k]) * e;
      const to = { x: mix("x"), y: mix("y"), w: mix("w") + (SMALL - mix("w")) * mid * 0.85, h: mix("h") + (SMALL * 1.2 - mix("h")) * mid * 0.85, r: 0 };
      to.r = Math.min(mix("r") + mid * 40, to.w / 2, to.h / 2);
      Object.assign(p, to);
      if (first || still) { q.x = to.x; q.y = to.y; first = false; }
      const lag = 1 - Math.exp(-dt / 0.07);
      q.x += (p.x - q.x) * lag; q.y += (p.y - q.y) * lag;

      // between the drop and Mascot: 0 a drop on the road, 1 itself
      const want = i === faceAt ? Math.max(0, 1 - e * 2) : i + 1 === faceAt ? Math.max(0, e * 2 - 1) : 0;
      form = want;
      const forming = form > 0 && form < 1;
      face.style.visibility = form > 0 ? "visible" : "hidden";
      face.style.filter = forming ? "url(#land-form)" : "";
      if (forming) {
        const home = at[faceAt], small = SMALL / BALL, size = small + (1 - small) * part(form, 0, 0.8), held = 1 - part(form, 0.3, 1);
        // held to the drop's path at first, then settling where it lives
        face.style.transform = `translate(${((p.x - home.x) * held).toFixed(1)}px, ${((p.y - home.y) * held).toFixed(1)}px) scale(${size.toFixed(4)})`;
        // cut as hard as the blur is deep, so the edge is always about a pixel of ink
        const blurred = MELTED * (1 - part(form, 0.3, 0.88)), steep = Math.max(5, 2.6 * blurred * size);
        soft.setAttribute("stdDeviation", blurred.toFixed(2));
        cut.setAttribute("slope", steep.toFixed(2)); cut.setAttribute("intercept", (0.5 - steep * 0.5).toFixed(2));
        tone.setAttribute("slope", part(form, 0.7, 1).toFixed(3));
      } else face.style.transform = "";

      const on = e < 0.002 ? i : e > 0.998 ? i + 1 : -1;
      stops.forEach((s, k) => { const landed = k === on; if (landed !== s.hasAttribute("data-in")) s.toggleAttribute("data-in", landed); });
      el.style.opacity = on > 0 && stops[on].hasAttribute("data-in") ? "0" : "1";

      /* what it leaves behind is a tail, not a second drop: never longer than the drop can hold, and drawn back in as it
         lands or starts to be Mascot */
      const s = Math.min(p.w, p.h, SMALL * 1.2) / 2, reach = s * 2.3 * Math.min(1, mid * 1.8) * (1 - part(form, 0, 0.3));
      const away = Math.hypot(q.x - p.x, q.y - p.y), far = Math.min(away, reach), tx = p.x + ((q.x - p.x) / (away || 1)) * far, ty = p.y + ((q.y - p.y) / (away || 1)) * far;
      const trails = far > 2;
      const gone = form > 0;
      set(rect, { x: p.x - p.w / 2, y: p.y - p.h / 2, width: gone ? 0 : p.w, height: gone ? 0 : p.h, rx: p.r });
      set(tail, { cx: tx, cy: ty, r: trails ? s * (0.8 - 0.16 * (far / s)) : 0 });
      set(line, { x1: p.x, y1: p.y, x2: tx, y2: ty, "stroke-width": trails ? s * (1.5 - 0.32 * (far / s)) : 0 });
      blur.setAttribute("stdDeviation", Math.max(0.5, Math.min(5, s * 0.3)).toFixed(2));
    };
    raf = requestAnimationFrame(step);
    // by keyboard, whatever is reached comes to the middle, so the drop is there too
    const focus = (e: FocusEvent) => { const t = e.target as Element; if (t.matches(":focus-visible")) t.closest("[data-land]")?.scrollIntoView({ block: "center", behavior: reduced() ? "auto" : "smooth" }); };
    main.addEventListener("focusin", focus);
    return () => { cancelAnimationFrame(raf); main.removeEventListener("focusin", focus); delete main.dataset.live; face.removeAttribute("style"); stops.forEach((s) => s.removeAttribute("data-in")); };
  }, []);
  return (
    <svg ref={svg} className="land-ink" aria-hidden="true">
      <filter id="land-ink" colorInterpolationFilters="sRGB" x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="3" /><feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" />
      </filter>
      <filter id="land-form" colorInterpolationFilters="sRGB" x="-25%" y="-25%" width="150%" height="150%">
        {/* its body alone: the shadow on the floor is thinner than ink, and isn't part of the drop */}
        <feComponentTransfer in="SourceAlpha"><feFuncA type="linear" slope="6" intercept="-5" /></feComponentTransfer>
        <feGaussianBlur stdDeviation="0" />
        <feComponentTransfer data-cut="" result="outline"><feFuncA type="linear" slope="5" intercept="-2" /></feComponentTransfer>
        <feFlood floodColor="currentColor" /><feComposite operator="in" in2="outline" result="ink" />
        <feComponentTransfer data-tone="" in="SourceGraphic" result="lit"><feFuncA type="linear" slope="0" /></feComponentTransfer>
        <feMerge><feMergeNode in="ink" /><feMergeNode in="lit" /></feMerge>
      </filter>
      <g filter="url(#land-ink)" fill="currentColor" stroke="currentColor" strokeLinecap="round"><line strokeWidth="0" /><circle r="0" /><rect strokeWidth="0" /></g>
    </svg>
  );
}
