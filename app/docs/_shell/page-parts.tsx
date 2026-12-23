/* The pieces every docs page is made of, so each page reads the same way. */

import type { ReactNode } from "react";

/* The page reads down the middle of everything right of the sidebar. The
   contents rail is pinned to the window's right edge and takes no width, so
   it never pulls the page off centre; the page's own padding keeps clear of it.
   Wide is for the overview's grid, which reads across as well as down. */
export function Page({ children, aside, wide = false }: { children: ReactNode; aside?: ReactNode; wide?: boolean }) {
  return (
    <>
      {/* clipped at the sides: a figure's canvas can be wider than what's drawn on it, and on a small phone that would let the page slide */}
      <div className={`overflow-x-clip px-4 py-10 sm:px-8 lg:py-14 ${wide ? "" : "lg:px-12"}`}>
        <article className={`mx-auto flex flex-col gap-14 ${wide ? "max-w-6xl" : "max-w-[880px]"}`}>{children}</article>
      </div>
      {aside && <aside className="fixed top-14 right-0 bottom-0 z-20 hidden w-12 lg:block">{aside}</aside>}
    </>
  );
}

export function Section({ id, title, action, children }: { id: string; title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex scroll-mt-24 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={`${id}-title`} className="text-lg font-semibold tracking-tight">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
