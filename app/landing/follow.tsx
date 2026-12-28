"use client";

/* On a phone the way in goes with you: once the first screen's button has gone up out of sight, the same button slides up
   from the bottom edge and stays there. The closing words have one of their own, the same size, and when that has come up
   to where this one stands, this one gives way to it. There's always one to press, and never two. */

import { SiteLink } from "../docs/_shell/site-link";
import { useEffect, useRef } from "react";

const BAR_PX = 57;    // under the bar at the top is out of sight too
const EDGE_PX = 16;   // how far it stands off the bottom edge (landing.css)

export function Follow() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const land = box.current!.closest<HTMLElement>(".land")!, [first, last] = land.querySelectorAll(".land-ways > .land-go:first-child");
    let there = true, met = false;
    const show = () => { if (there) delete land.dataset.follow; else land.dataset.follow = met ? "met" : "up"; };
    const top = new IntersectionObserver(([e]) => { there = e.intersectionRatio >= 0.5; show(); }, { rootMargin: `-${BAR_PX}px 0px 0px`, threshold: 0.5 });
    const end = new IntersectionObserver(([e]) => { met = e.intersectionRatio >= 0.98; show(); }, { rootMargin: `-${BAR_PX}px 0px -${EDGE_PX}px`, threshold: 0.98 });
    top.observe(first); end.observe(last);
    return () => { top.disconnect(); end.disconnect(); delete land.dataset.follow; };
  }, []);
  return <div ref={box} className="land-follow"><SiteLink className="land-go" href="/overview">Browse components</SiteLink></div>;
}
