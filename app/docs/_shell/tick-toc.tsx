"use client";

/*
  The page's contents as a column of dashes (styles and the full picture in
  tick-toc.css). The long dash follows you as you read; pick a name and the
  page glides there on a spring, and that section stays the current one until
  you scroll yourself. Any hand on the page (wheel, touch, keys) takes the
  scroll straight back.
*/

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { spring, onFrame } from "../../../core/spring.js";
import "./tick-toc.css";

export type TocItem = { id: string; title: string; depth?: 2 | 3 };

/* where a section lands under the sticky top bar; matches scroll-mt-24 */
const LAND_OFFSET_PX = 96;
const CLOSE_DELAY_MS = 140;
const GLIDE = { stiffness: 120, damping: 22 };

export function TickToc({ items }: { items: TocItem[] }) {
  const nav = useRef<HTMLElement>(null);
  const glideTo = useRef<(i: number) => void>(() => {});
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(0);

  /* follow the reading, and glide when asked */
  useEffect(() => {
    const sections = items.map((i) => document.getElementById(i.id));
    const top = (el: HTMLElement | null) => (el ? el.getBoundingClientRect().top + scrollY : Infinity);
    const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const scroll = spring(scrollY, GLIDE);
    let driving = false, held = -1, heldAt = 0;

    /* which section you're reading: the last whose top has passed a line a third of the way down, a line
       that sweeps to the bottom over the last stretch of the page, so short sections at the end still get a turn */
    const reading = () => {
      const s = scrollY, v = innerHeight, max = maxScroll();
      if (held >= 0) { if (driving || Math.abs(s - heldAt) <= 2) return held; held = -1; }
      if (s < 4) return 0;
      const reach = Math.min(max, v * .8), ramp = Math.max(0, Math.min(1, (s - (max - reach)) / reach));
      const line = s + v * .33 + ramp * v * .67;
      let at = 0;
      sections.forEach((el, k) => { if (top(el) <= line) at = k; });
      return at;
    };
    const follow = () => { if (!driving) setCurrent(reading()); };

    glideTo.current = (i) => {
      held = i;
      heldAt = Math.max(0, Math.min(top(sections[i]) - LAND_OFFSET_PX, maxScroll()));
      scroll.jump(scrollY);
      driving = true;
      scroll.set(heldAt);
    };
    const stopPaint = onFrame(() => {
      if (!driving) return;
      scrollTo(0, scroll.x);
      if (scroll.settled) driving = false;
    });
    const letGo = () => { driving = false; };
    const hands = ["wheel", "touchstart", "keydown"] as const;

    addEventListener("scroll", follow, { passive: true });
    hands.forEach((e) => addEventListener(e, letGo, { passive: true }));
    const first = requestAnimationFrame(follow);
    return () => {
      cancelAnimationFrame(first);
      removeEventListener("scroll", follow);
      hands.forEach((e) => removeEventListener(e, letGo));
      stopPaint();
      driving = false;
    };
  }, [items]);

  /* open on hover, focus or a tap; fold back a beat after leaving */
  const closeTimer = useRef(0);
  const show = (on: boolean) => { clearTimeout(closeTimer.current); setOpen(on); };
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!nav.current?.contains(e.target as Node)) show(false); };
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape") show(false); };
    document.addEventListener("pointerdown", outside);
    addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); removeEventListener("keydown", escape); };
  }, [open]);
  useEffect(() => () => clearTimeout(closeTimer.current), []);

  const pick = (e: MouseEvent, i: number) => {
    e.preventDefault();
    if (!open) return;
    setCurrent(i);
    glideTo.current(i);
    history.replaceState(null, "", `#${items[i].id}`);
    // from the keyboard, take focus along to the section, so reading carries on from there
    if (e.detail === 0) {
      const el = document.getElementById(items[i].id);
      if (el) { if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1"); el.focus({ preventScroll: true }); }
    }
  };

  return (
    <nav ref={nav} aria-label="On this page" className="tick-toc" data-open={open ? "" : undefined}
      onPointerEnter={(e) => { if (e.pointerType !== "touch") show(true); }}
      onPointerLeave={(e) => { if (e.pointerType !== "touch") closeTimer.current = window.setTimeout(() => setOpen(false), CLOSE_DELAY_MS); }}
      onFocus={() => show(true)}
      onBlur={(e) => { if (!nav.current?.contains(e.relatedTarget as Node)) show(false); }}
      onClickCapture={(e) => { if (!open) { e.preventDefault(); e.stopPropagation(); show(true); } }}>
      <div className="tick-toc-panel">
        <ul className="tick-toc-list">
          {items.map((item, i) => (
            <li key={item.id}>
              <a href={`#${item.id}`} className="tick-toc-link" data-depth={item.depth ?? 2} style={{ "--k": i } as CSSProperties}
                aria-current={i === current ? "location" : undefined} onClick={(e) => pick(e, i)}>
                <span className="tick-toc-name">{item.title}</span>
                <span className="tick-toc-mark" aria-hidden><span className="tick-toc-dash" /></span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
