/* The landing page. The components page comes first, whole and working; then each section is a question people have while
   they're using something, and a component that answers it without being asked. Every one is the real thing, to be tried. */

import Link from "next/link";
import { navGroups } from "../../registry/entries";
import { DocsBar } from "../docs/_shell/docs-bar";
import { Overview } from "../docs/_shell/overview";
import { Field } from "./field";
import { GoesWith } from "./goes-with";
import { Listening, Party, Sorting, Tip, Where } from "./scenes";
import { Ask } from "./shell";
import { Window, WindowNav } from "./window";

export function Home({ count }: { count: number }) {
  return (
    <main>
      <section className="land-first">
        <GoesWith />
        <p>{count} React components that show how things are connected.</p>
        <div className="land-ways"><Link className="land-go" href="/overview">Browse components</Link><Link className="land-go" data-quiet="" href="/docs/installation">How to use</Link></div>
        <Field />
      </section>
      <section className="land-kit" aria-label="The components page">
        <Window>
          <header><DocsBar /></header>
          <div className="window-body">
            <aside className="hidden w-64 shrink-0 border-r border-line px-4 py-8 no-scrollbar lg:block"><WindowNav groups={navGroups()} /></aside>
            <div className="window-page no-scrollbar"><Overview inside /></div>
          </div>
        </Window>
      </section>
      <Ask question="Which one am I on?" answer="The marker stays joined to the last tab until you’ve seen it move."><Where /></Ask>
      <Ask question="Where will it land?" answer="Pick up an email. The place for it reaches out before you let go."><Sorting /></Ask>
      <Ask question="Will we sit together?" answer="Move them anywhere. They hold together as one."><Party /></Ask>
      <Ask question="What’s this number for?" answer="It never leaves the thumb you’re holding."><Tip /></Ask>
      <Ask question="Is it listening?" answer="You can tell without reading a word."><Listening /></Ask>
      <section className="land-last">
        <h2>Fewer things <i>to explain.</i></h2>
        <Link className="land-go" href="/overview">See all {count}</Link>
      </section>
    </main>
  );
}
