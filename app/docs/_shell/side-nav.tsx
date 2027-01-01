"use client";

/* The site's sidebar: the guides, then every component filed by kind. It's the kit's own Side Nav. What isn't built yet
   is listed but can't be opened, so the shape of the whole kit shows from the start. */

import { usePathname } from "next/navigation";
import { useMemo } from "react";
import { SideNav as Nav, type SideNavGroup } from "../../../components/side-nav/side-nav";
import type { NavGroup } from "../../../registry/entries";
import { SiteLink } from "./site-link";

const GUIDES: SideNavGroup = {
  title: "Get started",
  items: [{ href: "/overview", label: "Overview" }, { href: "/docs/installation", label: "Installation" }],
};

/* `at` is the page to show as the one you're on, where that isn't the address: in the landing's window */
export function SideNav({ groups, onNavigate, at }: { groups: NavGroup[]; onNavigate?: () => void; at?: string }) {
  const path = usePathname();
  const all = useMemo(() => [GUIDES, ...groups.map(({ name, items }): SideNavGroup => ({
    title: name,
    items: items.map((i) => ({ href: `/docs/${i.slug}`, label: i.title, badge: i.ready ? (i.isNew ? "NEW" : undefined) : "Soon", disabled: !i.ready })),
  }))], [groups]);
  return <Nav aria-label="Docs" className="site-side-nav" link={SiteLink} groups={all} current={at ?? path} onNavigate={onNavigate} />;
}
