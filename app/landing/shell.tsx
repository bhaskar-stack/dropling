"use client";

/* What the public pages share: the bar and the footer. */

import Image from "next/image";
import { SiteLink } from "../docs/_shell/site-link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { GITHUB, GitHubMark } from "../docs/_shell/github";
import { Mark } from "../docs/_shell/mark";
import { MotionSwitch, ThemeSwitch } from "../docs/_shell/preferences";
import { Field } from "./field";
import { SiteNav } from "./site-nav";
import bhaskar from "./bhaskar.webp";
import "./landing.css";

const X = "https://x.com/bhaskarrbuilds";

/* The line under the bar is there to part it from what's passing behind it, so while nothing is, there's no line. It comes
   as the first thing on the page reaches the bar, and goes once that's clear of it again. */
function useLine() {
  const bar = useRef<HTMLElement>(null), path = usePathname();
  useEffect(() => {
    const head = bar.current!, tall = head.offsetHeight, first = [...document.querySelectorAll(".land-chip, .land-reading h1")].find((e) => e.getClientRects().length);
    if (!first) return;
    const io = new IntersectionObserver(([e]) => { head.toggleAttribute("data-over", e.intersectionRatio < 1 && e.boundingClientRect.top < tall); }, { rootMargin: `-${tall}px 0px 0px`, threshold: 1 });
    io.observe(first);
    return () => { io.disconnect(); head.removeAttribute("data-over"); };
  }, [path]);
  return bar;
}

export function Shell({ children }: { children: ReactNode }) {
  const bar = useLine();
  return (
    <div className="land pt-[57px]">
      {/* the docs' own bar, to the pixel, so the logo and the theme switch stay where they are from one to the other;
          and fixed like it, not sticky, which an iPhone puts back in place a moment late on every frame of a scroll, so it shivers */}
      <header ref={bar} className="land-head fixed inset-x-0 top-0 z-50 border-b bg-bg md:bg-bg/85 md:backdrop-blur">
        <div className="land-bar h-14 px-4 sm:px-6">
          <div className="flex items-center gap-3 justify-self-start"><SiteLink href="/" className="flex items-center whitespace-nowrap gap-2 rounded-md font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-fg"><Mark /> <span>Dropling</span></SiteLink><span aria-hidden className="land-docs rounded-full border border-line px-2 text-xs leading-5 text-muted">Docs</span></div>
          <SiteNav />
          <div className="land-right flex items-center justify-end gap-2">
            {/* GitHub, and what it turns into on the way to the docs (pour.ts) */}
            <div className="land-swap">
              <span aria-hidden className="land-swap-pane" />
              <div inert className="land-swap-next"><MotionSwitch /></div>
              <svg aria-hidden className="land-swap-ink"><g><rect /><rect /><rect /></g></svg>
              <a href={GITHUB} target="_blank" rel="noopener noreferrer" aria-label="GitHub, opens in a new tab" className="land-github"><GitHubMark /><span>GitHub</span></a>
            </div>
            <ThemeSwitch />
          </div>
        </div>
      </header>
      {children}
      <footer className="land-foot">
        <Field />
        <p>© 2027 Bhaskar Tiwari. Free to use, not to resell.</p>
        <a className="land-by" href={X} target="_blank" rel="noopener noreferrer" aria-label="Built by Bhaskar, on X, opens in a new tab"><Image src={bhaskar} alt="" width={28} height={28} unoptimized />Built by Bhaskar</a>
        <nav aria-label="More"><SiteLink href="/overview">Components</SiteLink><SiteLink href="/docs/installation">How to use</SiteLink><SiteLink href="/privacy">Privacy</SiteLink><SiteLink href="/terms">Terms of Use</SiteLink><a className="land-foot-github" href={GITHUB} target="_blank" rel="noopener noreferrer" aria-label="GitHub, opens in a new tab">GitHub</a></nav>
      </footer>
    </div>
  );
}

/* a page that's only read: one quiet column */
export function Reading({ children }: { children: ReactNode }) {
  return <main><article className="land-reading">{children}</article></main>;
}
