/* The docs' top bar. The landing's window has it too (landing/window.tsx), without the menu, which would open over the
   whole landing, and without the motion switch, which belongs with the components it's for. */

import Link from "next/link";
import type { NavGroup } from "../../../registry/entries";
import { MobileNav } from "./mobile-nav";
import { MotionSwitch, ThemeSwitch } from "./preferences";

/* two drops joined by a neck: the whole idea, small */
export function Mark() {
  return (
    <svg width="26" height="16" viewBox="0 0 26 16" aria-hidden className="text-fg">
      <circle cx="7" cy="8" r="6" fill="currentColor" />
      <circle cx="20" cy="8" r="4.25" fill="currentColor" />
      <path d="M11 6.2C14 7.4 15 7.4 17 6.6v2.8c-2-.8-3-.8-6 .4Z" fill="currentColor" />
    </svg>
  );
}

export function DocsBar({ menu }: { menu?: NavGroup[] }) {
  return (
    <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
      <Link href="/" className="flex items-center gap-2 whitespace-nowrap rounded-md font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-fg">
        <Mark /> Dropling
      </Link>
      <span className="rounded-full border border-line px-2 text-xs leading-5 text-muted max-[359px]:hidden">Docs</span>
      <div className="ml-auto flex items-center gap-2">
        {menu && <MotionSwitch />}
        <ThemeSwitch />
        {menu && <MobileNav groups={menu} />}
      </div>
    </div>
  );
}
