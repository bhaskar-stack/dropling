"use client";

/* The landing's window is the components page, only not opened yet. Go there and it opens: it rises from where it stands,
   takes the whole screen, and its bar comes to rest under the landing's. Then the page itself, which is the same picture,
   takes over beneath. Come back and it goes down into its place again.

   It's the real window that moves, laid out afresh on every frame, so nothing in it stretches or stops on the way. */

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useSyncExternalStore } from "react";
import { reduced } from "../../core/index.js";
import { pour } from "./pour";

const MS = 640, CORNER = 12;
const DOCS = /^\/(overview|docs)(\/|$)/;
/* gone at once, then a long soft arrival */
const travel = (t: number) => 1 - (1 - t ** 1.35) ** 3.6;
const between = (n: number) => Math.max(0, Math.min(1, n));

/* the page the window's sidebar shows as the one you're on. It moves to where you're going while the window is moving */
let at = "/overview";
const heard = new Set<() => void>();
const setAt = (to: string) => { at = to; heard.forEach((fn) => fn()); };
export const useAt = () => useSyncExternalStore((fn) => { heard.add(fn); return () => { heard.delete(fn); }; }, () => at, () => "/overview");

type Router = ReturnType<typeof useRouter>;
let router: Router, path = "", busy = false, frame = 0;
let arrived: (() => void) | null = null;                     // told when the page that was asked for is there
let keep = { page: 0, side: 0 };                              // how far each side was scrolled, to be the same in the next one
let stage: ReturnType<typeof setStage> | null = null;

const all = (s: string, root: ParentNode = document) => [...root.querySelectorAll<HTMLElement>(s)];

function setStage() {
  const win = document.querySelector<HTMLElement>(".land .window");
  if (!win) return null;
  const land = win.closest<HTMLElement>(".land")!, slot = win.parentElement!, [side, page] = all(".window-body > *", win), bar = land.querySelector<HTMLElement>(".land-bar")!, head = bar.parentElement!;
  const room = getComputedStyle(slot), pad = parseFloat(room.paddingTop), aside = parseFloat(room.paddingLeft), narrow = innerWidth < 1024, thin = side.offsetWidth, tall = slot.offsetHeight;
  const leaving = all(".land-first > *", land), nav = bar.querySelector<HTMLElement>(".land-nav")!, inner = all(":scope > header > *", win), docs = bar.querySelector<HTMLElement>(".land-docs")!, name = bar.firstElementChild as HTMLElement;
  const swap = pour(bar.querySelector<HTMLElement>(".land-swap")!);
  let below = false;
  const touched = [win, side, nav, docs, name, ...inner, ...leaving];
  slot.style.height = `${tall}px`;                                                     // its place stays open for it while it's away
  land.toggleAttribute("data-moving", true);
  return {
    side, page,
    /* scrolled past, it isn't on the screen to rise from, so it comes up from the bottom edge */
    lift() { const r = slot.getBoundingClientRect(); below = r.bottom < 160 || r.top > innerHeight; },
    put(p: number, t: number) {
      const r = slot.getBoundingClientRect(), W = innerWidth, H = innerHeight, mix = (a: number, b: number) => a + (b - a) * p, top = mix(below ? H : r.top + pad, -1);
      /* a pixel past the screen on every side, so its border is gone when it gets there */
      Object.assign(win.style, {
        position: "fixed", zIndex: "40", left: `${mix(r.left + aside, -1)}px`, top: `${top}px`,
        width: `${mix(r.width - aside * 2, W + 2)}px`, height: `${mix(r.height - pad * 2, H + 2)}px`, borderRadius: `${CORNER * (1 - p)}px`,
      });
      if (!narrow && thin < 256) side.style.width = `${mix(224, 256)}px`;
      for (const e of leaving) { e.style.opacity = String(between(1 - p * 1.5)); e.style.translate = `0 ${-28 * p}px`; }
      nav.style.opacity = String(between(1 - p * 2.4));
      for (const e of inner) e.style.opacity = String(between(1 - p * 1.7));     // its own bar gives way to the one it's coming up under
      docs.style.opacity = String(between(p * 2.4 - 1.4)); docs.style.visibility = "visible";
      if (narrow) name.style.translate = `${44 * p}px 0`;                            // the menu button will be to the left of it
      head.toggleAttribute("data-met", top < head.offsetHeight);
      swap.put(t);
    },
    clear() {
      for (const e of touched) for (const k of ["position", "z-index", "left", "top", "width", "height", "border-radius", "opacity", "translate", "visibility"]) e.style.removeProperty(k);
      slot.style.height = ""; swap.clear(); head.removeAttribute("data-met"); land.removeAttribute("data-moving");
    },
  };
}

function run(up: boolean, done: () => void) {
  const s = stage!, from = performance.now(), { page, side } = keep;
  cancelAnimationFrame(frame);
  const step = (now: number) => {
    const t = between((now - from) / MS), p = up ? travel(t) : 1 - travel(t);
    s.put(p, up ? t : 1 - t);
    if (!up) { s.page.scrollTop = page * p; s.side.scrollTop = side * p; }
    if (t < 1) frame = requestAnimationFrame(step); else done();
  };
  frame = requestAnimationFrame(step);
}

/* the change of page itself. The two are the same picture but for a face caught in another mood, so one melts into the other */
function change(href: string) {
  const go = () => new Promise<void>((there) => { arrived = there; router.push(href, { scroll: false }); setTimeout(there, 3500); });
  if (typeof document.startViewTransition !== "function") return go();
  const html = document.documentElement;
  html.setAttribute("data-land-change", "");
  const view = document.startViewTransition(go);
  view.ready.catch(() => {});
  return view.finished.catch(() => {}).then(() => html.removeAttribute("data-land-change"));
}

function open(href: string, to: string) {
  stage = setStage();
  if (!stage) return;
  busy = true;
  router.prefetch(href);
  setAt(to);
  keep = { page: to === "/overview" ? stage.page.scrollTop : 0, side: stage.side.scrollTop };
  stage.lift();
  run(true, () => change(href).then(() => { busy = false; }));
}

function close() {
  busy = true;
  change("/").then(() => settle());
}
const settle = () => {
  if (!stage) { busy = false; return; }
  setAt("/overview");
  run(false, () => { stage!.clear(); stage = null; busy = false; });
};

/* on every new page, before it's seen */
function arrive(to: string) {
  const was = path;
  path = to;
  if (was && was !== to) document.documentElement.setAttribute("data-been", "");     // the landing only makes an entrance once (landing.css)
  /* A page you go to opens at its top. While a new one is still coming it's too short to scroll, so it looks as if it's there
     already, and then the browser puts it as far down as the page you left. Going back or forward still finds your place */
  if (was && was !== to && back !== to && !location.hash) scrollTo({ top: 0, behavior: "instant" });
  back = "";
  const asked = arrived;
  arrived = null;
  if (DOCS.test(to) && was === "/") {
    if (stage) {
      cancelAnimationFrame(frame); stage.clear(); stage = null;
      scrollTo(0, keep.page);
      const side = document.querySelector("[data-docs-side]");
      if (side) side.scrollTop = keep.side;
    }
    setAt("/overview");
  } else if (to === "/" && DOCS.test(was) && !reduced()) {
    /* back: it's the whole screen still, and then goes down. By the browser's own Back button there was no warning, so
       what was noted last is what's used */
    if (asked) scrollTo(0, 0);
    setAt(was);
    stage = setStage();
    if (stage) { stage.put(1, 1); stage.page.scrollTop = keep.page; stage.side.scrollTop = keep.side; }
    if (!asked) { busy = true; requestAnimationFrame(settle); }
  } else if (to === "/") {
    for (const e of all(".window-body > *")) e.scrollTop = 0;
  }
  asked?.();
}

let back = "";   // where the browser's Back or Forward button is taking you
const popped = () => { note(); back = location.pathname; };
const note = () => { if (DOCS.test(path)) keep = { page: path === "/overview" ? scrollY : 0, side: document.querySelector("[data-docs-side]")?.scrollTop ?? 0 }; };

function onClick(e: MouseEvent) {
  const a = (e.target as Element).closest?.<HTMLAnchorElement>("a[href]");
  if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.origin !== location.origin) return;
  if (busy) { e.preventDefault(); return; }
  if (reduced()) return;
  const to = a.pathname;
  if (path === "/" && DOCS.test(to) && document.querySelector(".land .window")) { e.preventDefault(); open(to + a.hash, to); }
  else if (DOCS.test(path) && to === "/") { e.preventDefault(); note(); close(); }
}

/* in the root layout, since it's there on both sides of the change */
export function Rise() {
  const here = usePathname(), route = useRouter();
  useLayoutEffect(() => { arrive(here); }, [here]);
  useEffect(() => {
    router = route;
    addEventListener("click", onClick, true); addEventListener("popstate", popped, true);
    return () => { removeEventListener("click", onClick, true); removeEventListener("popstate", popped, true); };
  }, [route]);
  return null;
}
