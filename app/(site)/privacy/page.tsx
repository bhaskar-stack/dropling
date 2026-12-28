/* What the site knows about whoever's reading it, which is next to nothing. It's a promise, so anything added later that
   counts visits, sends a form or loads from someone else's server has to be said here first. */

import type { Metadata } from "next";
import { Section } from "../../docs/_shell/page-parts";
import { Reading } from "../../landing/shell";
import { REPO } from "../../../registry/address.js";

export const metadata: Metadata = { title: "Privacy", description: "What this site keeps, and what it doesn’t." };

const text = "text-base leading-relaxed text-pretty";
const link = "font-medium underline decoration-line underline-offset-2 hover:decoration-fg";

export default function Privacy() {
  return (
    <Reading>
      <header>
        <h1>Privacy</h1>
        <p className="land-lead">No accounts, no cookies, no analytics and no ads.</p>
        <p className="land-when">Last changed 28 December 2026</p>
      </header>

      <Section id="browser" title="What stays in your browser">
        <p className={text}>Two choices are saved so the site looks the same next time: light or dark, and the demo colour you picked. They aren’t sent anywhere, and clearing this site’s data removes them.</p>
        <p className={text}>The same goes for the demos. A file you drop or a code you type in one is never uploaded, and it’s gone when you leave the page.</p>
      </Section>

      <Section id="host" title="What our host may see">
        <p className={text}>This site is hosted by Vercel. Like any host, it may keep standard logs of requests, such as your IP address, your browser and the page you asked for, to run the site and keep it secure. What it does with them is in <a className={link} href="https://vercel.com/legal/privacy-notice" target="_blank" rel="noopener noreferrer">Vercel’s privacy notice</a>.</p>
      </Section>

      <Section id="installing" title="Installing a component">
        <p className={text}>The install command comes from npm, and fetches the code from this site, so our host may log that request like any other. The guide for coding agents comes from GitHub. npm and GitHub each have a privacy policy of their own. The components don’t report anything back to us from your project.</p>
      </Section>

      <Section id="changes" title="Changes and questions">
        <p className={text}>If the site ever starts to collect something, this page will say so and the date above will change. For questions, <a className={link} href={`https://github.com/${REPO}/issues`} target="_blank" rel="noopener noreferrer">open an issue on GitHub</a>. Issues are public, so leave out anything personal.</p>
      </Section>
    </Reading>
  );
}
