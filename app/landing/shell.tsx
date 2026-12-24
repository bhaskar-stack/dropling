"use client";

/* What the public pages share: the bar and the footer. */

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { Mark } from "../docs/_shell/docs-bar";
import { REPO } from "../../registry/address";
import { MotionSwitch, ThemeSwitch } from "../docs/_shell/preferences";
import { Field } from "./field";
import { SiteNav } from "./site-nav";
import bhaskar from "./bhaskar.webp";
import "./landing.css";

function GitHubMark() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.247 2.195c-.407-.204-.85-.214-1.198-.18c-.381.044-.756.132-1.117.262c-.661.238-1.296.545-1.893.916q-1.017-.143-2.043-.134-1.024 0-2.037.151c-.585-.37-1.207-.679-1.856-.921c-.364-.135-.743-.225-1.129-.267c-.367-.034-.807-.012-1.216.19-.472.233-.747.645-.907 1c-.16.377-.263.776-.305 1.183c-.079.743-.05 1.493.087 2.227c-.441.987-.657 2.059-.633 3.14c.003 1.722.574 3.339 1.964 4.504q1.005.842 2.477 1.279c-.298.638-.449 1.336-.441 2.04v.736c-.519.126-1.055.163-1.586.109c-.121-.044-.229-.116-.316-.211c-.095-.115-.167-.247-.214-.389c-.031-.08-.059-.16-.093-.257l-.024-.07c-.048-.14-.102-.278-.16-.414c-.132-.299-.343-.67-.737-.957l-.008-.006c-.533-.381-1.165-.599-1.82-.626c-.546-.014-1.001.413-1.024.958-.023.546.396 1.008.941 1.04c.263.011.517.098.733.25l.018.021c.025.041.048.083.067.127c.031.07.062.154.103.27l.02.055c.033.098.075.218.12.335.114.29.283.655.585.993.311.35.72.625 1.251.806c.065.022.132.038.2.046c.646.082 1.301.068 1.944-.039V21c0 .552.448 1 1 1 .552 0 1-.448 1-1v-3.431c-.006-.587.177-1.161.524-1.635Q11.225 16 12 16q.774 0 1.477-.066c.344.472.53 1.045.523 1.635V21c0 .552.448 1 1 1 .552 0 1-.448 1-1v-3.414c.008-.704-.142-1.402-.44-2.04q1.47-.436 2.476-1.28c1.39-1.164 1.961-2.78 1.964-4.502c.027-1.088-.19-2.168-.634-3.162c.132-.743.152-1.501.06-2.25c-.046-.4-.148-.791-.303-1.163c-.146-.333-.407-.759-.876-.993Z" />
    </svg>
  );
}

const GITHUB = `https://github.com/${REPO}`, X = "https://x.com/bhaskarrbuilds";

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
      <header ref={bar} className="land-head fixed inset-x-0 top-0 z-50 border-b bg-bg/85 backdrop-blur">
        <div className="land-bar h-14 px-4 sm:px-6">
          <div className="flex items-center gap-3 justify-self-start"><Link href="/" className="flex items-center whitespace-nowrap gap-2 rounded-md font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-fg"><Mark /> <span>Dropling</span></Link><span aria-hidden className="land-docs rounded-full border border-line px-2 text-xs leading-5 text-muted">Docs</span></div>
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
        <p>© 2026 Bhaskar Tiwari. Free to use, not to resell.</p>
        <a className="land-by" href={X} target="_blank" rel="noopener noreferrer" aria-label="Built by Bhaskar, on X, opens in a new tab"><Image src={bhaskar} alt="" width={28} height={28} unoptimized />Built by Bhaskar</a>
        <nav aria-label="More"><Link href="/overview">Components</Link><Link href="/docs/installation">How to use</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms of Use</Link><a className="land-foot-github" href={GITHUB} target="_blank" rel="noopener noreferrer" aria-label="GitHub, opens in a new tab">GitHub</a></nav>
      </footer>
    </div>
  );
}

/* a page that's only read: one quiet column */
export function Reading({ children }: { children: ReactNode }) {
  return <main><article className="land-reading">{children}</article></main>;
}
