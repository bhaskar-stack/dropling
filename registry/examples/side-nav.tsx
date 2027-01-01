"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SideNav } from "@/dropling/components/side-nav/side-nav";

export function Sidebar() {
  return (
    <SideNav
      aria-label="Studio"
      link={Link}
      current={usePathname()}
      groups={[
        { items: [{ href: "/", label: "Today" }, { href: "/classes", label: "Classes", meta: 3 }] },
        { title: "Shop", items: [{ href: "/orders", label: "Orders" }, { href: "/gift-cards", label: "Gift cards", badge: "Soon", disabled: true }] },
      ]}
    />
  );
}
