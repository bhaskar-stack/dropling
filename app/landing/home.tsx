/* The landing page. What the kit is for, then the components page itself, whole and working, then what you get when you
   take one. The components do the showing; nothing here is a picture of them. */

import { SiteLink } from "../docs/_shell/site-link";
import { navGroups } from "../../registry/entries";
import { DocsBar } from "../docs/_shell/docs-bar";
import { Overview } from "../docs/_shell/overview";
import { PICKS } from "../docs/_shell/picks";
import { Field } from "./field";
import { Follow } from "./follow";
import { Play } from "./play";
import { GoesWith } from "./goes-with";
import { Window, WindowNav } from "./window";
import { Yours } from "./yours";


export function Home({ count }: { count: number }) {
  return (
    <main>
      <section className="land-first">
        {/* two facts that go together, so they're joined, the way things in the kit are */}
        <p className="land-chip"><span>{count} components</span><svg width="22" height="28" viewBox="0 0 22 28" aria-hidden><path d="M0 .46A10 10 0 0 1 5.66 5Q9.1 11 11 11T16.34 5A10 10 0 0 1 22 .46V27.54A10 10 0 0 1 16.34 23Q12.9 17 11 17T5.66 23A10 10 0 0 1 0 27.54Z" /></svg><span>Free to use</span></p>
        <GoesWith />
        <p>React components that show people where they are, what they picked and where it went.</p>
        <div className="land-ways"><SiteLink className="land-go" href="/overview">Browse components</SiteLink><SiteLink className="land-go" data-quiet="" href="/docs/installation">How to use</SiteLink></div>
        <Field />
        <Play />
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
          <h2>Add one, then <i>make it yours.</i></h2>
          <p>The code is copied into your project, not installed as a package.</p>
          <ol className="land-steps">
            <li><h3>Add it</h3><p>Its files go into one <code>dropling</code> folder. A few also add HugeIcons, for their icons.</p></li>
            <li><h3>Bring in the colours, once</h3><p>Import <code>dropling/theme/tokens.css</code> where your app starts.</p></li>
            <li><h3>Make it fit</h3><p>Change how it looks or moves. No update will undo it.</p></li>
          </ol>
          <SiteLink className="land-guide" href="/docs/installation">Read the installation guide</SiteLink>
        </div>
        <Yours picks={PICKS.map(({ name, title, files, prompt }) => ({ name, title, files, prompt }))} />
      </div></section>
      <section className="land-last">
        <h2>Fewer things <i>to explain.</i></h2>
        <div className="land-ways"><SiteLink className="land-go" href="/overview">See all {count} components</SiteLink><SiteLink className="land-go" data-quiet="" href="/docs/installation">See how it works</SiteLink></div>
      </section>
      <Follow />
    </main>
  );
}
