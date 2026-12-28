"use client";

/*
  The sidebar: the guides, then every component filed by kind. What isn't
  built yet is listed but can't be opened, so the shape of the whole kit shows
  from the start.

  The rail down the left is the kit's idea used on the site itself: the page
  you're on is a goo blob, and when you move to another page it travels on a
  neck, pinches off the old dot (letting go) and lands on the new one. Built on
  core's springs, goo filter and neck, so it follows reduced motion too: then
  the blob just appears in its new place. Styles are in side-nav.css.
*/

import { SiteLink } from "./site-link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { spring, onFrame } from "../../../core/spring.js";
import { ensureGooFilter } from "../../../core/filter.js";
import { neck } from "../../../core/neck.js";
import type { NavGroup } from "../../../registry/entries";
import "./side-nav.css";

const GUIDES = [
  { href: "/overview", title: "Overview" },
  { href: "/docs/installation", title: "Installation" },
];

const HEAD_R = 4;          // the blob, over a 5px dot
const NECK_PX = 4;
const SNAP_PX = 30;        // the neck is gone by the time the blob is this far from the old dot
const TRAVEL = { stiffness: 320, damping: 26 };
const LET_GO = { stiffness: 140, damping: 20 };   // the old dot's share of the blob melting back
const RAIL_GOO = { blur: 2, alpha: 18, bias: -7, crisp: false, region: [150, 150] as [number, number] };
/* the wash behind the page you're on: sharp at rest, soft only where it stretches between two items */
const WASH_GOO = { blur: 4, alpha: 22, bias: -9, crisp: true, region: [20, 60] as [number, number] };
const WASH_R = 8;

const item = "flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-sm";

/* `at` is the page to show as the one you're on, where that isn't the address: in the landing's window */
export function SideNav({ groups, onNavigate, at }: { groups: NavGroup[]; onNavigate?: () => void; at?: string }) {
  const here = usePathname(), path = at ?? here;
  const navRef = useRef<HTMLElement>(null);
  const rail = useRef<((href: string) => void) | null>(null);

  /* the goo layer: the blob, the old dot's melting share of it, and the neck between */
  useEffect(() => {
    const nav = navRef.current;
    const g = nav?.querySelector<SVGGElement>(".side-nav-goo g");
    if (!nav || !g) return;
    g.setAttribute("filter", ensureGooFilter("site-side-nav-goo", RAIL_GOO));
    const head = g.querySelector<SVGCircleElement>(".side-nav-head")!;
    const tail = g.querySelector<SVGCircleElement>(".side-nav-tail")!;
    const line = g.querySelector<SVGLineElement>("line")!;
    const y = spring(0, TRAVEL), tailR = spring(0, LET_GO);
    let x = 0, tailY = 0, at: string | null = null;
    // the wash behind the current link: it travels with the dot, leaving a share on the old one that melts back
    const wg = nav.querySelector<SVGGElement>(".side-nav-wash g");
    wg?.setAttribute("filter", ensureGooFilter("site-side-nav-wash", WASH_GOO));
    const wHead = wg?.querySelector<SVGRectElement>(".side-nav-wash-head"), wTail = wg?.querySelector<SVGRectElement>(".side-nav-wash-tail");
    const wNeck = wg?.querySelector<SVGLineElement>("line");
    const wy = spring(0, TRAVEL), wShare = spring(0, LET_GO);
    let wBox = { x: 0, w: 0, h: 0 }, wTailY = 0;
    const linkOf = (href: string) => {
      const a = nav.querySelector(`[data-href="${CSS.escape(href)}"] a`);
      if (!a) return null;
      const n = nav.getBoundingClientRect(), b = a.getBoundingClientRect();
      return { x: b.left - n.left, y: b.top - n.top, w: b.width, h: b.height };
    };
    const box = (el: SVGRectElement | null | undefined, x0: number, y0: number, w: number, h: number) => {
      if (!el) return;
      el.setAttribute("x", x0.toFixed(2)); el.setAttribute("y", y0.toFixed(2));
      el.setAttribute("width", Math.max(0, w).toFixed(2)); el.setAttribute("height", Math.max(0, h).toFixed(2));
      el.setAttribute("rx", Math.min(WASH_R, w / 2, h / 2).toFixed(2));
    };

    const dotOf = (href: string) => {
      const dot = nav.querySelector(`[data-href="${CSS.escape(href)}"] .side-nav-dot`);
      if (!dot) return null;
      const n = nav.getBoundingClientRect(), d = dot.getBoundingClientRect();
      return { x: d.left + d.width / 2 - n.left, y: d.top + d.height / 2 - n.top };
    };
    const paint = () => {
      const r = Math.max(0, tailR.x);
      head.setAttribute("cx", x.toFixed(2));
      head.setAttribute("cy", y.x.toFixed(2));
      head.setAttribute("r", at ? String(HEAD_R) : "0");
      tail.setAttribute("cx", x.toFixed(2));
      tail.setAttribute("cy", tailY.toFixed(2));
      tail.setAttribute("r", r.toFixed(2));
      const stretch = Math.max(0, 1 - Math.abs(y.x - tailY) / SNAP_PX);
      neck(line, { x, y: tailY }, { x, y: y.x }, NECK_PX * stretch * Math.min(1, r / HEAD_R));
      const { x: wx, w: ww, h: wh } = wBox, k = Math.max(0, wShare.x);
      box(wHead, wx, wy.x, at ? ww : 0, at ? wh : 0);
      box(wTail, wx + ww * (1 - k) / 2, wTailY + wh * (1 - k) / 2, ww * k, wh * k);
      if (wNeck) neck(wNeck, { x: wx + ww / 2, y: wTailY + wh / 2 }, { x: wx + ww / 2, y: wy.x + wh / 2 }, k > 0.05 ? wh * 0.6 * k : 0);
    };
    const stopPaint = onFrame(paint);

    /* first time, or after a resize: be there; after that, travel */
    const go = (href: string, travel = true) => {
      const to = dotOf(href), lk = linkOf(href);
      if (!to || !lk) { at = null; tailR.jump(0); wShare.jump(0); paint(); return; }
      x = to.x;
      wBox = { x: lk.x, w: lk.w, h: lk.h };
      if (at && travel && href !== at) {
        tailY = y.x;
        tailR.jump(HEAD_R);
        tailR.set(0);
        y.set(to.y);
        wTailY = wy.x;
        wShare.jump(1);
        wShare.set(0);
        wy.set(lk.y);
      } else {
        y.jump(to.y);
        tailR.jump(0);
        wy.jump(lk.y);
        wShare.jump(0);
      }
      at = href;
      paint();
    };
    rail.current = go;
    nav.setAttribute("data-goo", "");
    const ro = new ResizeObserver(() => { if (at) go(at, false); });
    ro.observe(nav);
    return () => {
      ro.disconnect();
      stopPaint();
      nav.removeAttribute("data-goo");
      rail.current = null;
    };
  }, []);

  useEffect(() => { rail.current?.(path); }, [path]);

  const link = (href: string, title: string) => {
    const here = path === href;
    return (
      <li key={href} data-href={href} data-current={here ? "" : undefined} className="side-nav-item flex items-center">
        <span className="side-nav-mark" aria-hidden><span className="side-nav-dot" /></span>
        <SiteLink href={href} onClick={onNavigate} aria-current={here ? "page" : undefined}
          className={`${item} transition-colors ${here ? "bg-fg/[0.06] font-medium text-fg" : "text-fg/75 hover:bg-fg/[0.04] hover:text-fg"}`}>
          {title}
        </SiteLink>
      </li>
    );
  };
  const group = (name: string, children: React.ReactNode) => (
    <section key={name} aria-labelledby={`nav-${name}`} className="flex flex-col gap-1">
      <h2 id={`nav-${name}`} className="px-1 pb-1 text-xs font-medium text-muted">{name}</h2>
      <ul className="side-nav-list flex flex-col gap-0.5">{children}</ul>
    </section>
  );

  return (
    <nav ref={navRef} aria-label="Docs" className="side-nav flex flex-col gap-7 text-sm">
      {/* under the links: the wash behind the page you're on, one goo shape that travels between them */}
      <svg className="side-nav-wash" aria-hidden>
        <g><line /><rect className="side-nav-wash-tail" /><rect className="side-nav-wash-head" /></g>
      </svg>
      {group("Get started", GUIDES.map((g) => link(g.href, g.title)))}
      {groups.map((g) => group(g.name, g.items.map((i) => i.ready ? link(`/docs/${i.slug}`, i.title) : (
        <li key={i.slug} className="side-nav-item flex items-center">
          <span className="side-nav-mark" aria-hidden><span className="side-nav-dot" /></span>
          <span aria-disabled="true" className={`${item} cursor-default text-muted/70`}>
            {i.title}
            <span className="rounded-full border border-line px-1.5 text-[10px] leading-4 font-medium">Soon</span>
          </span>
        </li>
      ))))}
      <svg className="side-nav-goo" aria-hidden>
        <g><line /><circle className="side-nav-tail" r="0" /><circle className="side-nav-head" r="0" /></g>
      </svg>
    </nav>
  );
}
