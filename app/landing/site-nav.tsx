"use client";

/* The site's pages as a Segmented Control: the same track, ink and motion, but each option is a link, so it opens in a
   new tab, can be copied, and is read out as the way round the site. Point at one and the bead runs to it. The ink leaves
   as you press, not once the page has come, so it's always the first thing to answer. */

import { SiteLink } from "../docs/_shell/site-link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { mount } from "../../core/mount.js";
import { segmentedControl } from "../../engines/segmented-control.js";
import "../../components/segmented-control/segmented-control.css";

const PREFIX = "dl-segmented-control";
const PAGES = [["/", "Home"], ["/overview", "Components"], ["/docs/installation", "How to use"]] as const;

export function SiteNav() {
  const path = usePathname();
  const [going, setGoing] = useState<string | null>(null);
  const [was, setWas] = useState(path);
  if (was !== path) { setWas(path); setGoing(null); }   // arrived, or gone back
  const at = going ?? path;
  const root = useRef<HTMLElement>(null);
  const api = useRef<ReturnType<typeof segmentedControl> | null>(null);

  useEffect(() => {
    const nav = root.current!;
    const { api: engine, unmount } = mount(nav, segmentedControl, {
      variant: "pill", item: `.${PREFIX}-item`, prefix: PREFIX,
      chosen: () => [...nav.querySelectorAll<HTMLElement>(`.${PREFIX}-item`)].findIndex((a) => a.dataset.at !== undefined),
    });
    api.current = engine;
    return () => { unmount(); api.current = null; setGoing(null); };
  }, []);
  useEffect(() => { api.current?.update(); }, [at]);

  const press = (e: MouseEvent, href: string) => {
    if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) && href !== path) setGoing(href);   // those open it somewhere else
  };
  return (
    <nav ref={root} aria-label="Site" className={`${PREFIX} land-nav`}>
      <svg className={`${PREFIX}-goo`} aria-hidden><g><line className={`${PREFIX}-neck`} /><rect className={`${PREFIX}-tail`} /><rect className={`${PREFIX}-indicator`} /></g></svg>
      {PAGES.map(([href, name]) => (
        <SiteLink key={href} href={href} className={`${PREFIX}-item`} data-at={at === href ? "" : undefined} aria-current={path === href ? "page" : undefined} onClick={(e) => press(e, href)}>{name}</SiteLink>
      ))}
    </nav>
  );
}
