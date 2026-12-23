"use client";

/* A frame round the components page, which is the real one: every card works, every link goes somewhere, and it scrolls.
   While only its top is showing a scroll brings the rest of it up; once most of it is there the scroll is its own, and at
   its end the landing carries on. By touch it's always the landing that moves: on a phone the frame is nearly the whole
   screen, and there'd be nowhere to put a finger to get past it. */

import { useEffect, useRef, type ReactNode } from "react";
import { SideNav } from "../docs/_shell/side-nav";
import type { NavGroup } from "../../registry/entries";
import { useAt } from "./rise";
import "./window.css";

const MOST = .9;     // this much of it on the screen is enough to be using it

export function Window({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const frame = root.current!;
    const io = new IntersectionObserver(([e]) => frame.toggleAttribute("data-scrolls", e.intersectionRatio >= MOST), { threshold: MOST });
    io.observe(frame);
    return () => io.disconnect();
  }, []);
  return <div ref={root} className="window">{children}</div>;
}

/* the docs' sidebar, on whichever page the window is showing or on its way to */
export function WindowNav({ groups }: { groups: NavGroup[] }) {
  return <SideNav groups={groups} at={useAt()} />;
}
