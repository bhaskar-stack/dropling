/* The overview: what the kit is for, then every component, live where it's
   built and listed by kind where it isn't yet. Each card names the
   relationship its goo shows; that's the story. */

import type { Metadata } from "next";
import Link from "next/link";
import { CATEGORIES, PLANNED, READY } from "../../registry/entries";
import { DEMOS } from "./_demos";
import { Page, RelationshipTags } from "./_shell/page-parts";

export const metadata: Metadata = { title: "Overview" };

export default function Overview() {
  return (
    <Page>
      <header className="flex flex-col gap-4">
        <h1 className="text-4xl font-semibold tracking-tight text-balance">
          Things that belong together <span className="text-muted">stick together</span>.
        </h1>
        <p className="max-w-2xl text-lg text-muted text-pretty">
          Each component here uses goo to show one relationship: a group that moves as one, a target reaching for what you carry,
          a value growing out of the control that set it. Things that come apart stretch, thin and snap.
        </p>
        <div className="flex gap-3 pt-1 text-sm">
          <Link href="/docs/installation" className="rounded-full bg-fg px-4 py-1.5 font-medium text-bg hover:opacity-90">Install</Link>
          <a href="#components" className="rounded-full border border-line px-4 py-1.5 font-medium hover:bg-line/40">See them all</a>
        </div>
      </header>

      <section id="components" aria-label="Components" className="flex scroll-mt-24 flex-col gap-4">
        {READY.map((e) => {
          const Hero = DEMOS[e.slug]?.Hero;
          return (
            <article key={e.slug} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface">
              {Hero && <div className="flex justify-center border-b border-line px-6 pt-10 pb-8"><Hero /></div>}
              <div className="flex flex-col gap-1.5 p-5">
                <RelationshipTags names={e.relationships} />
                <h2 className="pt-1 text-lg font-semibold">
                  <Link href={`/docs/${e.slug}`} className="underline-offset-4 hover:underline">{e.title} <span aria-hidden>→</span></Link>
                </h2>
                <p className="text-sm text-muted">{e.summary}</p>
              </div>
            </article>
          );
        })}

        <h2 className="pt-6 text-lg font-semibold">Coming next</h2>
        {CATEGORIES.map((kind) => {
          const planned = PLANNED.filter((e) => e.category === kind);
          if (!planned.length) return null;
          return (
            <div key={kind} className="flex flex-col gap-3">
              <h3 className="pt-2 text-sm font-medium text-muted">{kind}</h3>
              <ul className="grid gap-3 sm:grid-cols-2">
                {planned.map((e) => (
                  <li key={e.slug} className="flex flex-col gap-1.5 rounded-2xl border border-dashed border-line p-5">
                    <div className="flex items-start justify-between gap-2">
                      <RelationshipTags names={e.relationships} />
                      <span className="text-xs text-muted">Soon</span>
                    </div>
                    <h4 className="pt-1 font-semibold">{e.title}</h4>
                    <p className="text-sm text-muted">{e.summary}</p>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>
    </Page>
  );
}
