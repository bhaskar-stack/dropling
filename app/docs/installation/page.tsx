/* How to get the components today, said plainly: copy the files. The one-line
   install comes with the registry, and the page says so rather than showing a
   command that doesn't work yet. */

import type { Metadata } from "next";
import Link from "next/link";
import { CodeBlock } from "../_shell/code-block";
import { TickToc, type TocItem } from "../_shell/tick-toc";
import { Page, Section } from "../_shell/page-parts";

export const metadata: Metadata = { title: "Installation", description: "Add the components to a React project." };

const SECTIONS: TocItem[] = [
  { id: "requirements", title: "Requirements" },
  { id: "tokens", title: "1. Tokens" },
  { id: "core", title: "2. Core" },
  { id: "component", title: "3. A component" },
  { id: "theming", title: "Theming" },
  { id: "registry", title: "One-line install" },
];

const step = "text-sm leading-relaxed";
const code = "rounded bg-line/50 px-1 py-px font-mono text-[0.85em]";

export default function Installation() {
  return (
    <Page aside={<TickToc items={SECTIONS} />}>
      <header className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Installation</h1>
        <p className="text-base text-muted text-pretty">
          The components are source you own, not a package. Copy them in once and change anything you like.
        </p>
      </header>

      <Section id="requirements" title="Requirements">
        <ul className={`list-disc space-y-1.5 pl-5 ${step} marker:text-muted`}>
          <li>React 19 and a bundler that imports CSS files (Next.js, Vite and the like).</li>
          <li>No Tailwind and no animation library. The motion runs on one small spring loop that sleeps when nothing moves.</li>
        </ul>
      </Section>

      <Section id="tokens" title="1. Tokens">
        <p className={step}>
          Copy the tokens file and import it once, at the root of your styles. Every colour the components use comes from here, as a{" "}
          <code className={code}>--gk-*</code> custom property.
        </p>
        <CodeBlock label="theme/tokens.css" code={`@import "./theme/tokens.css";`} />
      </Section>

      <Section id="core" title="2. Core">
        <p className={step}>
          Copy the <code className={code}>core/</code> folder: the springs, the goo filter and the mount helper that lets an engine be undone cleanly.
          Every component shares it, so it only comes in once.
        </p>
        <CodeBlock label="core/" code={["spring.js", "filter.js", "mount.js", "neck.js", "reach.js", "lifecycle.js", "index.js"].join("\n")} />
      </Section>

      <Section id="component" title="3. A component">
        <p className={step}>
          Each component is a React file, its CSS, and the plain-JS engine that runs its motion. The full list is under Installation on the
          component&apos;s page. For example, <Link href="/docs/goo-slider#installation" className="font-medium underline decoration-line underline-offset-2 hover:decoration-fg">Goo Slider</Link>:
        </p>
        <CodeBlock label="Goo Slider" code={["components/goo-slider/goo-slider.tsx", "components/goo-slider/goo-slider.css", "engines/goo-slider.js"].join("\n")} />
        <CodeBlock label="Use it" code={`import { GooSlider } from "@/components/goo-slider/goo-slider";\n\n<GooSlider aria-label="Volume" defaultValue={40} />`} />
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

      <Section id="registry" title="One-line install">
        <p className={step}>
          A shadcn registry is on the way, so a single command can add a component with its core and tokens. Until then, copy the files as above.
        </p>
      </Section>
    </Page>
  );
}
