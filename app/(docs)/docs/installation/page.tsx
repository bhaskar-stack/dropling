/* How to get the components: the command, the colours and an example, in the order you'd do them, then making it your own.
   registry.json is what the command reads (registry/build.mjs). */

import { Fragment } from "react";
import type { Metadata } from "next";
import { SiteLink } from "../../../docs/_shell/site-link";
import { GUIDE_COMMAND } from "../../../../registry/address.js";
import { CodeBlock } from "../../../docs/_shell/code-block";
import { PICKS } from "../../../docs/_shell/picks";
import { TickToc, type TocItem } from "../../../docs/_shell/tick-toc";
import { Page, Section } from "../../../docs/_shell/page-parts";
import { Code, Steps } from "./steps";

export const metadata: Metadata = { title: "Installation", description: "Add a component to a React project, and make it yours.", alternates: { types: { "text/markdown": "/docs/installation.md" } } };

const SECTIONS: TocItem[] = [
  { id: "before", title: "What you need" },
  { id: "add", title: "1. Add a component" },
  { id: "tokens", title: "2. Bring in the colours" },
  { id: "use", title: "3. Use it" },
  { id: "yours", title: "Make it yours" },
  { id: "agents", title: "For coding agents" },
  { id: "licence", title: "Licence" },
];

const text = "text-sm text-muted text-pretty";
const link = "font-medium text-fg underline decoration-line underline-offset-2 hover:decoration-fg";

/* what's worth changing first, and what each one reaches */
const TOKENS = [
  ["--dl-color-accent", "What a component highlights with, like a switch that’s on."],
  ["--dl-color-accent-contrast", "Text and marks on that highlight."],
  ["--dl-color-ink", "What it draws its main shape in, like a slider’s thumb."],
  ["--dl-color-ink-contrast", "Text on that ink."],
];

export default function Installation() {
  return (
    <Page aside={<TickToc items={SECTIONS} />}>
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Installation</h1>
        <p className="text-base text-muted text-pretty">Three steps to the first component. After that, it’s one command each.</p>
      </header>

      <Section id="before" title="What you need">
        <ul className={`list-disc space-y-1.5 pl-5 ${text}`}>
          <li>React 19. Next.js needs no other setup.</li>
          <li>Anywhere else, an <Code>@/</Code> import alias and, with TypeScript, <Code>&quot;allowJs&quot;: true</Code>.</li>
        </ul>
      </Section>

      <Steps picks={PICKS} />

      <Section id="yours" title="Make it yours">
        <p className={text}>
          Light and dark follow the system. To keep one, set <Code>data-dl-theme=&quot;light&quot;</Code> or <Code>&quot;dark&quot;</Code> on any element, and everything inside it follows. To use your own colours, set these on <Code>:root, [data-dl-theme]</Code> after the import:
        </p>
        <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr] sm:gap-y-2.5">
          {TOKENS.map(([name, does]) => <Fragment key={name}><dt className="font-mono text-[12.5px] leading-5">{name}</dt><dd className="mb-2 text-muted sm:mb-0">{does}</dd></Fragment>)}
        </dl>
        <p className={text}>
          Beyond colour, change the files themselves. When a component you add later shares one you’ve edited, the command asks before replacing it.
        </p>
      </Section>

      <Section id="agents" title="For coding agents">
        <p className={text}>A guide for Claude Code, Cursor and others: which component fits, how to install it, and an example of each.</p>
        <CodeBlock label="Add the guide" code={GUIDE_COMMAND} />
      </Section>

      <Section id="licence" title="Licence">
        <p className={text}>
          Free to use, in personal and commercial work, but not to resell. Keep the <Code>dropling/LICENSE</Code> file that comes with them. The details are in the <SiteLink href="/terms" className={link}>Terms of Use</SiteLink>.
        </p>
      </Section>
    </Page>
  );
}
