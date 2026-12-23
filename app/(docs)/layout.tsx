/*
  The docs frame: a top bar, the sidebar against the left edge, the page in
  the middle and, on pages that have one, its index against the right edge.
  The sidebar is built from the registry entries, so a new component appears
  in it, under its kind, as soon as its entry is added. The overview and the
  docs share it, so going from one to the other leaves the sidebar where it is.
*/

import Link from "next/link";
import { navGroups } from "../../registry/entries";
import { SideNav } from "../docs/_shell/side-nav";
import { MobileNav } from "../docs/_shell/mobile-nav";
import { MotionSwitch, ThemeSwitch } from "../docs/_shell/preferences";

/* two drops joined by a neck: the whole idea, small */
function Mark() {
  return (
    <svg width="26" height="16" viewBox="0 0 26 16" aria-hidden className="text-fg">
      <circle cx="7" cy="8" r="6" fill="currentColor" />
      <circle cx="20" cy="8" r="4.25" fill="currentColor" />
      <path d="M11 6.2C14 7.4 15 7.4 17 6.6v2.8c-2-.8-3-.8-6 .4Z" fill="currentColor" />
    </svg>
  );
}

export default function DocsLayout({ children }: LayoutProps<"/">) {
  const groups = navGroups();
  return (
    <div className="flex flex-1 flex-col font-sans">
      <header className="sticky top-0 z-50 border-b border-line bg-bg/85 backdrop-blur">
        <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 rounded-md font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-fg">
            <Mark /> Goo Kit
          </Link>
          <span className="rounded-full border border-line px-2 text-xs leading-5 text-muted">Docs</span>
          <div className="ml-auto flex items-center gap-2">
            <MotionSwitch />
            <ThemeSwitch />
            <MobileNav groups={groups} />
          </div>
        </div>
      </header>
      <div className="flex w-full flex-1">
        <aside className="sticky top-14 hidden no-scrollbar h-[calc(100dvh-3.5rem)] w-64 shrink-0 overflow-y-auto border-r border-line px-4 py-8 lg:block">
          <SideNav groups={groups} />
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
