/* One page per component, all from its docs entry. It opens on the component
   itself: a name, a line on what the goo means, and the demo stage right
   under it. What it feels like, how to get it, and the props, keys and
   fallbacks follow.

   The slug is read inside a Suspense boundary, not at the top, so one shared
   shell serves every component link and moving between pages is instant. The
   components listed in generateStaticParams are prerendered whole, so the
   skeleton only ever shows for an address that isn't one of them. */

import { Fragment, Suspense } from "react";
import type { Metadata } from "next";
import { SiteLink } from "../../../docs/_shell/site-link";
import { notFound } from "next/navigation";
import { READY, entryBySlug } from "../../../../registry/entries";
import { DEMOS } from "../../../docs/_demos";
import { CodeBlock } from "../../../docs/_shell/code-block";
import { Command, Files } from "../../../docs/_shell/get";
import { pick } from "../../../docs/_shell/picks";
import { TickToc, type TocItem } from "../../../docs/_shell/tick-toc";
import { Page, Section } from "../../../docs/_shell/page-parts";

export function generateStaticParams() {
  return READY.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/docs/[slug]">): Promise<Metadata> {
  const entry = entryBySlug((await params).slug);
  return entry ? { title: entry.title, description: entry.summary, alternates: { types: { "text/markdown": `/docs/${entry.slug}.md` } } } : { title: "Page not found" };
}

/* the page's sections, in order; States only where there are states to list */
const sections = (hasStates: boolean): TocItem[] => [
  { id: "demo", title: "Demo" },
  { id: "when-to-use", title: "When to use" },
  ...(hasStates ? [{ id: "states", title: "States" }] : []),
  { id: "installation", title: "Installation" },
  { id: "props", title: "Props" },
  { id: "keyboard", title: "Keyboard" },
  { id: "accessibility", title: "Accessibility" },
  { id: "reduced-motion", title: "Reduced motion" },
];

export default function ComponentDocs({ params }: PageProps<"/docs/[slug]">) {
  return (
    <Page aside={<Suspense fallback={null}><Toc params={params} /></Suspense>}>
      <Suspense fallback={<Skeleton />}>
        <Entry params={params} />
      </Suspense>
    </Page>
  );
}

async function Toc({ params }: { params: PageProps<"/docs/[slug]">["params"] }) {
  const entry = entryBySlug((await params).slug);
  return entry ? <TickToc items={sections(!!entry.states)} /> : null;
}

function Skeleton() {
  const bar = "rounded-md bg-line/60 motion-safe:animate-pulse";
  return (
    <div aria-hidden className="flex flex-col gap-3">
      <div className={`h-5 w-20 rounded-full ${bar}`} />
      <div className={`h-10 w-64 ${bar}`} />
      <div className={`h-6 w-full max-w-xl ${bar}`} />
      <div className={`mt-5 h-[30rem] w-full rounded-2xl ${bar}`} />
    </div>
  );
}

async function Entry({ params }: { params: PageProps<"/docs/[slug]">["params"] }) {
  const { slug } = await params;
  const entry = entryBySlug(slug);
  const demos = DEMOS[slug];
  if (!entry || !demos) notFound();
  const { Demos } = demos;
  const { name, files, code } = pick(slug);

  return (
    <>
      <div className="flex flex-col gap-8">
        <header className="flex flex-col gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">{entry.title}</h1>
          <p className="text-sm text-balance text-muted">{entry.summary}</p>
        </header>
        <section id="demo" aria-label="Demo" className="scroll-mt-24">
          <Demos />
        </section>
      </div>

      {/* the demo shows how it feels; this says when to reach for it, and when not to */}
      <Section id="when-to-use" title="When to use">
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-pretty marker:text-muted">{entry.whenToUse.map((u) => <li key={u}>{u}</li>)}</ul>
        {entry.notFor && <p className="text-pretty text-sm text-muted"><span className="font-medium text-fg">Not for: </span>{entry.notFor}</p>}
      </Section>

      {entry.states && (
        <Section id="states" title="States">
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 text-sm">
            {entry.states.map((st) => (
              <Fragment key={st.name}>
                <dt className="flex items-center gap-2 font-medium">
                  <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: st.color }} />
                  {st.name}
                </dt>
                <dd>{st.does}</dd>
              </Fragment>
            ))}
          </dl>
        </Section>
      )}

      <Section id="installation" title="Installation">
        <p className="text-sm text-muted text-pretty">
          If it’s your first, there’s one import to add as well: see{" "}
          <SiteLink href="/docs/installation" className="font-medium text-fg underline decoration-line underline-offset-2 hover:decoration-fg">Installation</SiteLink>.
        </p>
        <Command name={name} />
        <Files name={name} files={files} />
        <CodeBlock label="Example" code={code} />
      </Section>

      <Section id="props" title="Props">
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface text-muted"><tr><th className="px-4 py-2.5 font-medium">Prop</th><th className="px-4 py-2.5 font-medium">Type</th><th className="px-4 py-2.5 font-medium">Default</th><th className="px-4 py-2.5 font-medium">What it does</th></tr></thead>
            <tbody>
              {entry.props.map((p) => (
                <tr key={p.name} className="border-t border-line align-top">
                  <td className="px-4 py-2.5 font-mono text-xs whitespace-nowrap text-fg">{p.name}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-muted">{p.type}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-muted">{p.default ?? "–"}</td>
                  <td className="min-w-56 px-4 py-2.5">{p.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="keyboard" title="Keyboard">
        <dl className="grid gap-x-6 gap-y-2.5 text-sm sm:grid-cols-[auto_1fr]">
          {entry.keyboard.map((k) => (
            <Fragment key={k.keys}>
              <dt><kbd className="rounded-md border border-line bg-surface px-1.5 py-0.5 font-mono text-xs whitespace-nowrap">{k.keys}</kbd></dt>
              <dd className="mb-2 sm:mb-0">{k.action}</dd>
            </Fragment>
          ))}
        </dl>
      </Section>

      <Section id="accessibility" title="Accessibility">
        <ul className="list-disc space-y-1.5 pl-5 text-sm marker:text-muted">{entry.accessibility.map((a) => <li key={a}>{a}</li>)}</ul>
      </Section>

      <Section id="reduced-motion" title="Reduced motion">
        <p className="text-sm">{entry.reducedMotion}</p>
        <p className="motion-hint text-sm text-muted">Use the Reduce motion switch in the header to try it.</p>
      </Section>
    </>
  );
}
