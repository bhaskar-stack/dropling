/* The rules in plain words. The licence is the one that counts for the code, so it's shown here from the file itself and
   can't drift from what installs with the components. */

import { readFileSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { Page, Section } from "../../docs/_shell/page-parts";
import { REPO } from "../../../registry/address.js";

export const metadata: Metadata = { title: "Terms of Use", description: "What you can do with the components and this site." };

const LICENCE = readFileSync(path.join(process.cwd(), "LICENSE"), "utf8");
const text = "max-w-[62ch] text-sm leading-relaxed text-pretty";
const list = `list-disc space-y-1.5 pl-5 marker:text-muted ${text}`;
const link = "font-medium underline decoration-line underline-offset-2 hover:decoration-fg";

export default function Terms() {
  return (
    <Page>
      <header className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Terms of Use</h1>
        <p className="text-base text-muted text-pretty">Free to use, in personal and commercial work. Not to be resold.</p>
        <p className="text-sm text-muted">Last changed 23 December 2026</p>
      </header>

      <Section id="components" title="The components">
        <p className={text}>You can:</p>
        <ul className={list}>
          <li>use them in your own projects, your clients&apos; and products you charge for</li>
          <li>change them however you like</li>
          <li>share your project with them inside it</li>
        </ul>
        <p className={text}>You can&apos;t:</p>
        <ul className={list}>
          <li>sell them, on their own or in a bundle</li>
          <li>sell a kit, template pack or tool that is mostly them</li>
          <li>take out the licence notice that installs with them</li>
        </ul>
        <p className={text}>That&apos;s the licence in short. If the two ever differ, the full licence is the one that counts.</p>
      </Section>

      <Section id="licence" title="The full licence">
        <pre tabIndex={0} aria-label="The full licence" className="max-h-96 overflow-auto rounded-xl border border-line bg-surface p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg">{LICENCE}</pre>
      </Section>

      <Section id="site" title="This site">
        <p className={text}>The people, companies and figures in the demos are made up. The photos, the 3D model and other third-party work belong to their makers, and the licence above doesn&apos;t cover them.</p>
        <p className={text}>Links to other sites are there because they&apos;re useful. What&apos;s on them is up to whoever runs them.</p>
      </Section>

      <Section id="warranty" title="No warranty">
        <p className={text}>The components and the site come as they are, without a promise that they&apos;re free of faults or right for a particular job. Test them in your project before you rely on them.</p>
      </Section>

      <Section id="changes" title="Changes and questions">
        <p className={text}>These terms may change, and the date above will change with them. What you&apos;ve already installed keeps the licence it came with. For questions, <a className={link} href={`https://github.com/${REPO}/issues`} target="_blank" rel="noopener noreferrer">open an issue on GitHub</a>. What the site knows about you is under <Link className={link} href="/privacy">Privacy</Link>.</p>
      </Section>
    </Page>
  );
}
