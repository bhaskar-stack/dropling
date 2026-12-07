/* The pieces every docs page is made of, so each page reads the same way. */

import type { ReactNode } from "react";
import type { Relationship } from "../../../registry/entries/types";

/* The page reads down the middle of everything right of the sidebar. The
   contents rail is pinned to the window's right edge and takes no width, so
   it never pulls the page off centre; the page's own padding keeps clear of it. */
export function Page({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <>
      <div className="px-4 py-10 sm:px-8 lg:px-12 lg:py-14">
        <article className="mx-auto flex max-w-3xl flex-col gap-14">{children}</article>
      </div>
      {aside && <aside className="fixed top-14 right-0 bottom-0 z-20 hidden w-12 lg:block">{aside}</aside>}
    </>
  );
}

/* the relationships a component's goo shows, the main one first */
export function RelationshipTags({ names }: { names: Relationship[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {names.map((n) => <span key={n} className="w-fit rounded-full border border-line px-2.5 py-0.5 text-xs font-medium text-fg">{n}</span>)}
    </div>
  );
}

export function Section({ id, title, action, children }: { id: string; title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex scroll-mt-24 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={`${id}-title`} className="text-xl font-semibold tracking-tight">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
