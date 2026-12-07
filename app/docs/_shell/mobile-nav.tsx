"use client";

/* Below the desktop breakpoint the sidebar folds into a menu under the top
   bar. It closes when you pick a page or press Escape. The panel is portalled
   to <body>: the top bar's backdrop blur would otherwise trap a fixed panel
   inside the bar's own 56px. */

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { NavGroup } from "../../../registry/entries";
import { SideNav } from "./side-nav";
import { MotionSwitch } from "./preferences";

export function MobileNav({ groups }: { groups: NavGroup[] }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <div className="lg:hidden">
      <button type="button" aria-expanded={open} aria-controls="docs-menu" onClick={() => setOpen((o) => !o)}
        className="grid size-8 place-items-center rounded-full border border-line bg-surface text-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg">
        <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
          {open ? <path d="M4 4l8 8M12 4l-8 8" /> : <path d="M2.5 5h11M2.5 11h11" />}
        </svg>
      </button>
      {open && createPortal(
        <div id="docs-menu" className="fixed inset-x-0 top-14 bottom-0 z-40 font-sans lg:hidden no-scrollbar overflow-y-auto overscroll-contain border-t border-line bg-bg px-4 pt-5 pb-10">
          <MotionSwitch className="mb-6 sm:hidden" />
          <SideNav groups={groups} onNavigate={() => setOpen(false)} />
        </div>,
        document.body,
      )}
    </div>
  );
}
