/* How to get the components: one command each, straight from the repo, and the
   tokens once. registry.json is what the command reads (registry/build.mjs). */

import type { Metadata } from "next";
import Link from "next/link";
import { GUIDE_COMMAND, addCommand } from "../../../../registry/address.js";
import { CodeBlock } from "../../../docs/_shell/code-block";
import { TickToc, type TocItem } from "../../../docs/_shell/tick-toc";
import { Page, Section } from "../../../docs/_shell/page-parts";

export const metadata: Metadata = { title: "Installation", description: "Add the components to a React project." };

const SECTIONS: TocItem[] = [
  { id: "requirements", title: "Requirements" },
  { id: "component", title: "1. A component" },
  { id: "tokens", title: "2. Tokens" },
  { id: "theming", title: "Theming" },
  { id: "agents", title: "For coding agents" },
  { id: "licence", title: "Licence" },
];

const step = "text-sm leading-relaxed";
const code = "rounded bg-line/50 px-1 py-px font-mono text-[0.85em]";

export default function Installation() {
  return (
    <Page aside={<TickToc items={SECTIONS} />}>
      <header className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Installation</h1>
        <p className="text-base text-muted text-pretty">
          The components are source you own, not a package. Add the ones you need and change anything you like.
        </p>
      </header>

      <Section id="requirements" title="Requirements">
        <ul className={`list-disc space-y-1.5 pl-5 ${step} marker:text-muted`}>
          <li>React 19 and a bundler that imports CSS files (Next.js, Vite and the like).</li>
          <li>With TypeScript, <code className={code}>&quot;allowJs&quot;: true</code>: the engines are plain JS with their types in comments. Next.js has it on already.</li>
          <li>No Tailwind and no animation library. The motion runs on one small spring loop that sleeps when nothing moves.</li>
        </ul>
      </Section>

      <Section id="component" title="1. A component">
        <p className={step}>
          Each component&apos;s command is under Installation on its page. It brings in all the component needs, into one <code className={code}>goo/</code> folder. For example,{" "}
          <Link href="/docs/slider#installation" className="font-medium underline decoration-line underline-offset-2 hover:decoration-fg">Slider</Link>:
        </p>
        <CodeBlock label="Command" code={addCommand("slider")} />
        <CodeBlock label="Use it" code={`import { Slider } from "@/goo/components/slider/slider";\n\n<Slider aria-label="Volume" defaultValue={40} />`} />
      </Section>

      <Section id="tokens" title="2. Tokens">
        <p className={step}>
          Import the tokens once, at the root of your styles. Every colour the components use comes from here, as a{" "}
          <code className={code}>--gk-*</code> custom property.
        </p>
        <CodeBlock label="Root stylesheet" code={`@import "./goo/theme/tokens.css";`} />
      </Section>

      <Section id="theming" title="Theming">
        <p className={step}>
          Light and dark follow the system on their own. To pin one, set <code className={code}>data-gk-theme=&quot;light&quot;</code> or{" "}
          <code className={code}>&quot;dark&quot;</code> on any element, and everything inside it follows. To change the colour, set{" "}
          <code className={code}>--gk-color-accent</code> (what a component highlights with, like a switch that&apos;s on) and{" "}
          <code className={code}>--gk-color-ink</code> (what it draws its main shape in, like a slider&apos;s thumb), with{" "}
          <code className={code}>--gk-color-ink-contrast</code> for text on that ink.
        </p>
        <p className={step}>
          Reduced motion is respected without any setup: when the system asks for it, things move straight to their places.
        </p>
      </Section>

      <Section id="agents" title="For coding agents">
        <p className={step}>
          A guide for Claude Code, Cursor and others: which component fits, how to install it, and a working example of each.
        </p>
        <CodeBlock label="Command" code={GUIDE_COMMAND} />
      </Section>

      <Section id="licence" title="Licence">
        <p className={step}>
          Free to use, in personal and commercial work, but not to resell. Keep the <code className={code}>goo/LICENSE</code> file that installs with them. The details are in the{" "}
          <Link href="/terms" className="font-medium underline decoration-line underline-offset-2 hover:decoration-fg">Terms of Use</Link>.
        </p>
      </Section>
    </Page>
  );
}
