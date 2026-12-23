"use client";

/* One scroll, one section. A flick or a turn of the wheel goes to the next one and stops there, however hard it was, so
   the drop always ends up settled in something and never hangs halfway. By touch the browser does the same with its own
   snapping, under the finger. On a screen too short for a section to fit, the page scrolls as any other would. */

import { useEffect } from "react";
import { reduced } from "../../core/index.js";

export const BAR = 57;   // the header, which stays on top
const PULL = 7.6;        // how firmly the next section draws the page in: away at once, then a long soft arrival
const REST = 260;        // a pause this long between wheel events and the next one is a new scroll
const AGAIN = 420;       // ms before another scroll can carry on to the section after
const MEANT = 10;        // less than this and it was only a finger resting on the trackpad

/* The page moves inside the drop's own frame (travel.tsx), just before the drop is placed. Run apart, one would always
   be a frame behind the other, and that's what lag looks like. */
export const trip: { step: ((dt: number) => void) | null; paged: boolean } = { step: null, paged: false };

export function Pages() {
  useEffect(() => {
    const root = document.documentElement, stops = [...document.querySelectorAll<HTMLElement>("[data-land]")];
    let paged = false, left = -1e9, y = 0, v = 0, to = 0;
    const measure = () => { paged = trip.paged = stops.every((s) => s.offsetHeight <= innerHeight - BAR + 1); root.toggleAttribute("data-land-paged", paged); };
    const places = () => { const max = root.scrollHeight - innerHeight; return stops.map((s) => Math.min(max, Math.round(s.getBoundingClientRect().top + scrollY - BAR))); };
    const end = () => { trip.step = null; v = 0; root.style.scrollSnapType = ""; };
    const go = (n: number) => {
      const place = places()[Math.max(0, Math.min(stops.length - 1, n))];
      if (Math.abs(place - (trip.step ? to : scrollY)) < 2) return;
      left = performance.now(); to = place;
      if (reduced()) { scrollTo(0, to); return; }
      if (trip.step) return;                   // already on the way: it bends toward the new place without a break
      y = scrollY;
      root.style.scrollSnapType = "none";      // it would pull every step of the way back to where it started
      trip.step = (dt) => {
        const off = y - to, b = v + PULL * off, fade = Math.exp(-PULL * dt);
        y = to + (off + b * dt) * fade; v = (b - PULL * (off + b * dt)) * fade;
        if (Math.abs(y - to) < 0.4 && Math.abs(v) < 8) { scrollTo(0, to); end(); } else scrollTo(0, y);
      };
    };
    const near = () => { const at = places(), here = trip.step ? to : scrollY; return at.reduce((best, p, i) => (Math.abs(p - here) < Math.abs(at[best] - here) ? i : best), 0); };

    /* a trackpad goes on sending events for a second after the fingers have left. Those only ever fade, so a new scroll is
       one that comes after a pause, or picks up speed again, or is a mouse wheel's steady notches. It's speed that's
       watched, not size: when the computer is busy, events come late and lumped together, which looks like a push but isn't */
    let last = 0, spent = false, sum = 0, a = 0, b = 0, speed = 0, slowest = Infinity, rising = 0;
    const wheel = (e: WheelEvent) => {
      if (!paged || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      const d = Math.abs(e.deltaY), gap = e.timeStamp - last, fresh = gap > REST, notches = d >= 50 && d === b && b === a;
      speed += (d / Math.max(6, gap) - speed) * 0.5;
      last = e.timeStamp; a = b; b = d;
      if (performance.now() - left < AGAIN) { spent = true; slowest = Infinity; rising = 0; return; }      // the same flick, still on its way up
      slowest = Math.min(slowest, speed);
      rising = speed > 0.6 && speed > slowest * 2 ? rising + 1 : 0;
      if (fresh || (spent && (rising > 2 || notches))) { spent = false; sum = 0; rising = 0; if (fresh) a = b = 0; }
      if (spent) return;
      sum += e.deltaMode ? e.deltaY * 40 : e.deltaY;
      if (Math.abs(sum) >= MEANT) { spent = true; go(near() + Math.sign(sum)); }
    };
    const key = (e: KeyboardEvent) => {
      if (!paged || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || (e.target as Element).closest("input, textarea, select, button, [role], [contenteditable]")) return;
      const by = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, " ": e.shiftKey ? -1 : 1, Home: -99, End: 99 }[e.key];
      if (!by) return;
      e.preventDefault();
      if (!e.repeat || performance.now() - left > AGAIN) go(near() + by);
    };
    /* a finger, or the scrollbar, takes over at once */
    const stop = () => { if (trip.step) end(); };

    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(root); stops.forEach((s) => watch.observe(s));
    addEventListener("resize", measure);
    addEventListener("wheel", wheel, { passive: false });
    addEventListener("keydown", key);
    addEventListener("pointerdown", stop);
    return () => {
      end(); trip.paged = false; watch.disconnect();
      removeEventListener("resize", measure); removeEventListener("wheel", wheel); removeEventListener("keydown", key); removeEventListener("pointerdown", stop);
      root.removeAttribute("data-land-paged"); root.style.scrollSnapType = "";
    };
  }, []);
  return null;
}
