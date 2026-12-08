/* The frame every demo sits in: a title, a line on what to try, the live component. */

import type { ReactNode } from "react";

export function DemoCard({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-6 rounded-2xl border border-line bg-surface p-6">
      <header>
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="text-sm text-muted">{note}</p>
      </header>
      <div className="flex justify-center py-2">{children}</div>
    </section>
  );
}
