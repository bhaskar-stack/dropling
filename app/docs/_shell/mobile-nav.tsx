"use client";

/* Below the desktop breakpoint the sidebar is a menu that lives to the left of
   the page. Opening it pushes the page aside, all but a strip of it, so you can
   see where you were and touch it to go back. It can be pushed shut with a
   finger too: the page stays under it, and goes the way it was let go.

   The page isn't one thing that can be moved: the bar is fixed, and would lose
   its place inside anything that's moved. So the bar and what's under it are
   moved alike, and the menu with them, on one spring. The strip's round corners
   are drawn over the page, by the button that covers it. */

import { SiteLink } from "./site-link";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { onFrame, spring } from "../../../core/spring.js";
import type { NavGroup } from "../../../registry/entries";
import { GITHUB, GitHubMark } from "./github";
import { Mark } from "./mark";
import { SideNav } from "./side-nav";

const SLIDE = { stiffness: 260, damping: 33 };   // no bounce: a whole page is moving
const CORNER_PX = 28;
const FADE = 0.5;                                // how far the strip steps back
const DRAG_PX = 8;                               // less than this is still a press
const FLICK = 0.35;                              // px a ms: faster than this, the way it's going decides

const ring = "focus-visible:outline-2 focus-visible:outline-fg";

export function MobileNav({ groups }: { groups: NavGroup[] }) {
  const [shown, setShown] = useState(false);
  const button = useRef<HTMLButtonElement>(null), layer = useRef<HTMLDivElement>(null);
  const shut = useRef<() => void>(() => {});
  const close = useCallback(() => shut.current(), []);

  useLayoutEffect(() => {
    if (!shown) return;
    const from = button.current!, bar = from.closest("header")!, page = bar.nextElementSibling as HTMLElement, frame = bar.parentElement!;
    const root = layer.current!, rig = root.firstElementChild as HTMLElement;
    const menu = rig.querySelector<HTMLElement>("[data-menu]")!, list = menu.querySelector<HTMLElement>("[data-menu-list]")!;
    const strip = rig.querySelector<HTMLElement>("[data-menu-strip]")!, veil = strip.firstElementChild as HTMLElement;
    const at = spring(0, SLIDE);
    let wide = menu.offsetWidth, closing = false;

    const done = () => {
      for (const el of [bar, page]) { el.style.transform = ""; el.inert = false; }
      frame.style.overflowX = "";
    };
    const paint = () => {
      const t = `translateX(${(at.x * wide).toFixed(2)}px)`;
      for (const el of [bar, page, rig]) el.style.transform = t;
      strip.style.borderRadius = `${(Math.min(1, at.x * 3) * CORNER_PX).toFixed(1)}px 0 0 ${(Math.min(1, at.x * 3) * CORNER_PX).toFixed(1)}px`;
      veil.style.opacity = (at.x * FADE).toFixed(3);
      if (closing && at.x * wide < 0.5) {   // the last of a spring is long and can't be seen, and the page would be out of reach for it
        const back = root.contains(document.activeElement);
        done();
        setShown(false);
        if (back) from.focus({ preventScroll: true });
      }
    };
    shut.current = () => { closing = true; at.set(0); };

    for (const el of [bar, page]) el.inert = true;
    frame.style.overflowX = "clip";   // what's pushed off the side isn't there to scroll to
    menu.focus({ preventScroll: true });
    // open at the page you're on, however far down the list it is
    const here = list.querySelector<HTMLElement>("[aria-current]");
    if (here) list.scrollTop += here.getBoundingClientRect().top - list.getBoundingClientRect().top - list.clientHeight / 2;
    paint();
    const stop = onFrame(paint);
    at.set(1);

    /* a finger pushing it shut */
    let down: { id: number; x: number; y: number; was: number } | null = null, held = false, lastX = 0, lastT = 0, speed = 0;
    const press = (e: PointerEvent) => {
      if (!e.isPrimary || e.button) return;
      down = { id: e.pointerId, x: e.clientX, y: e.clientY, was: at.x };
      held = false; speed = 0; lastX = e.clientX; lastT = e.timeStamp;
    };
    const move = (e: PointerEvent) => {
      if (!down || e.pointerId !== down.id) return;
      const dx = e.clientX - down.x;
      if (!held) {
        if (Math.abs(dx) < DRAG_PX || Math.abs(dx) < Math.abs(e.clientY - down.y)) return;
        held = true; closing = false; down.x = e.clientX; down.was = at.x;   // from here, so it doesn't jump by what it took to tell
        rig.setPointerCapture(e.pointerId);
        return;
      }
      if (e.timeStamp > lastT) speed = speed * 0.4 + ((e.clientX - lastX) / (e.timeStamp - lastT)) * 0.6;
      lastX = e.clientX; lastT = e.timeStamp;
      at.jump(Math.max(0, Math.min(1, down.was + dx / wide)));
    };
    const release = (e: PointerEvent) => {
      if (!down || e.pointerId !== down.id) return;
      down = null;
      if (!held) return;
      if (e.timeStamp - lastT > 80) speed = 0;   // stopped, then let go
      closing = Math.abs(speed) > FLICK ? speed < 0 : at.x < 0.5;
      at.set(closing ? 0 : 1);
      if (at.target !== at.x) at.v = (speed * 1000) / wide;
    };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    const wheel = (e: WheelEvent) => { if (!list.contains(e.target as Node)) e.preventDefault(); };   // or the page would scroll under it
    const lift = (e: DragEvent) => e.preventDefault();                                                // a link pulled along by a mouse
    const size = new ResizeObserver(() => { wide = menu.offsetWidth; if (!wide) { closing = true; at.jump(0); } else paint(); });   // no width: the sidebar is back
    size.observe(menu);
    rig.addEventListener("pointerdown", press);
    rig.addEventListener("pointermove", move);
    rig.addEventListener("pointerup", release);
    rig.addEventListener("pointercancel", release);
    rig.addEventListener("dragstart", lift);
    root.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", key);
    return () => { stop(); size.disconnect(); window.removeEventListener("keydown", key); shut.current = () => {}; done(); };
  }, [shown, close]);
  /* Next keeps a page you've left as it was, to have it ready if you come back. The menu shouldn't be: gone through the
     name at its top, it would be standing open when you returned */
  useLayoutEffect(() => () => setShown(false), []);

  return (
    <div className="lg:hidden">
      <button ref={button} type="button" aria-haspopup="dialog" aria-expanded={shown} onClick={() => setShown(true)}
        className={`grid size-8 place-items-center rounded-full border border-line bg-surface text-muted hover:text-fg focus-visible:outline-offset-2 ${ring}`}>
        <span className="sr-only">Open menu</span>
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden><path d="M2.5 5h11M2.5 11h7" /></svg>
      </button>
      {shown && createPortal(
        <div ref={layer} role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-60 overflow-clip font-sans lg:hidden">
          <div className="absolute inset-0">
            <div data-menu tabIndex={-1} className="absolute inset-y-0 right-full z-1 flex w-[min(86vw,336px)] flex-col bg-bg outline-none select-none">
              <div className="flex h-14 shrink-0 touch-pinch-zoom items-center px-5">
                <SiteLink href="/" onClick={close} className={`flex items-center gap-2 rounded-md font-semibold tracking-tight focus-visible:outline-offset-4 ${ring}`}><Mark /> Dropling</SiteLink>
              </div>
              <div data-menu-list className="no-scrollbar min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain px-4 pt-4 pb-8 [mask-image:linear-gradient(transparent,#000_20px,#000_calc(100%-32px),transparent)]">
                <SideNav groups={groups} onNavigate={close} />
              </div>
              <div className="shrink-0 touch-pinch-zoom px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
                <a href={GITHUB} target="_blank" rel="noopener noreferrer" aria-label="GitHub, opens in a new tab"
                  className={`flex h-11 items-center justify-center gap-2 rounded-[13px] bg-[light-dark(#171717,#e0e0e0)] text-sm font-medium text-[light-dark(#fff,#0a0a0a)] hover:bg-[light-dark(#333,#f5f5f5)] focus-visible:outline-offset-2 ${ring}`}>
                  <GitHubMark /> GitHub
                </a>
              </div>
            </div>
            {/* not a shadow to look at: it's the page's colour, filling in what the round corners leave */}
            <button data-menu-strip type="button" aria-label="Close menu" onClick={close}
              className={`absolute inset-0 touch-pinch-zoom border-l border-line shadow-[0_0_0_40px_var(--color-bg)] focus-visible:-outline-offset-4 ${ring}`}>
              <span aria-hidden className="absolute inset-0 rounded-[inherit] bg-bg opacity-0" />
            </button>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
