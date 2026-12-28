/*
  The docs frame: a top bar, the sidebar against the left edge, the page in
  the middle and, on pages that have one, its index against the right edge.
  The sidebar is built from the registry entries, so a new component appears
  in it, under its kind, as soon as its entry is added. The overview and the
  docs share it, so going from one to the other leaves the sidebar where it is.
*/

import { navGroups } from "../../registry/entries";
import { DocsBar } from "../docs/_shell/docs-bar";
import { SideNav } from "../docs/_shell/side-nav";

export default function DocsLayout({ children }: LayoutProps<"/">) {
  const groups = navGroups();
  return (
    <div className="flex flex-1 flex-col pt-[57px] font-sans">
      {/* fixed, with its height left above the page: sticky, an iPhone lets it shiver as you scroll.
          Solid on a phone, since Safari colours the strip behind the clock from it, and keeps the old theme's if it's see-through */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-line bg-bg md:bg-bg/85 md:backdrop-blur">
        <DocsBar menu={groups} />
      </header>
      <div className="flex w-full flex-1">
        <aside data-docs-side="" className="sticky top-14 hidden no-scrollbar h-[calc(100dvh-3.5rem)] w-64 shrink-0 overflow-y-auto border-r border-line px-4 py-8 lg:block">
          <SideNav groups={groups} />
        </aside>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
