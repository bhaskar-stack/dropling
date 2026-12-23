/* The landing page. What the kit is for, then the components page itself, whole and working, then what you get when you
   take one. The components do the showing; nothing here is a picture of them. */

import Link from "next/link";
import registry from "../../registry.json";
import { READY, navGroups } from "../../registry/entries";
import { DocsBar } from "../docs/_shell/docs-bar";
import { Overview } from "../docs/_shell/overview";
import { Field } from "./field";
import { GoesWith } from "./goes-with";
import { Window, WindowNav } from "./window";
import { Yours } from "./yours";

/* a few to look through, with the files the command really brings (registry.json is what it reads) */
const KEPT = ["slider", "tabs", "select", "switch", "stepper", "dial"].map((name) => ({
  name, title: READY.find((e) => e.slug === name)!.title, files: registry.items.find((i) => i.name === name)!.files.map((f) => f.path),
}));

export function Home({ count }: { count: number }) {
  return (
    <main>
      <section className="land-first">
        {/* two facts that go together, so they're joined, the way things in the kit are */}
        <p className="land-chip"><span>{count} components</span><svg width="22" height="28" viewBox="0 0 22 28" aria-hidden><path d="M0 .46A10 10 0 0 1 5.66 5Q9.1 11 11 11T16.34 5A10 10 0 0 1 22 .46V27.54A10 10 0 0 1 16.34 23Q12.9 17 11 17T5.66 23A10 10 0 0 1 0 27.54Z" /></svg><span>Free to use</span></p>
        <GoesWith />
        <p>React components that show people where they are, what they picked and where it went.</p>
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
      <section className="land-take"><div>
        <div className="land-text">
          <h2>You get the code, <i>not a package.</i></h2>
          <p>Everything a component needs, copied into your project.</p>
          <ol className="land-steps">
            <li><h3>Add it</h3><p>Its files go into one <code>goo</code> folder. Nothing joins your package.json.</p></li>
            <li><h3>Bring in the colours, once</h3><p>Import <code>goo/theme/tokens.css</code> in your main stylesheet.</p></li>
            <li><h3>Make it fit</h3><p>Change how it looks or moves. No update will undo it.</p></li>
          </ol>
          <Link className="land-guide" href="/docs/installation">Read the installation guide</Link>
        </div>
        <Yours items={KEPT} />
      </div></section>
      <section className="land-last">
        <h2>Fewer things <i>to explain.</i></h2>
        <Link className="land-go" href="/overview">See all {count}</Link>
      </section>
    </main>
  );
}
