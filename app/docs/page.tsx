/* The overview: a few components, each on its own in a card, with a name, a
   few words and its install command. It's here to be played with, not read;
   the sidebar has every component, and each one's page has the rest. */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { addCommand } from "../../registry/address";
import { agentPrompt, usage } from "../../registry/prompt";
import { entryBySlug, READY } from "../../registry/entries";
import { Page } from "./_shell/page-parts";
import { CARDS, pack } from "./_shell/bento";
import { Highlight } from "./_shell/highlights";
import { InstallButton } from "./_shell/install-button";
import "./_shell/bento.css";

export const metadata: Metadata = { title: "Overview" };

const area = ({ row, col, w, h }: { row: number; col: number; w: number; h: number }) => `${row + 1} / ${col + 1} / span ${h} / span ${w}`;

/* On the page the cards follow the three-column grid's reading order, so the tab key moves the way the eye does.
   Two columns are packed from that same order and stay close to it. */
const three = pack(CARDS.map(([slug]) => slug), 3);
const two = new Map(pack(three.map((s) => s.slug), 2).map((s) => [s.slug, s]));
const LINES = new Map(CARDS.map(([slug, , line]) => [slug, line]));

/* what a card's Install can copy, read from the same example the agent guide is made from */
function copies(slug: string) {
  const { title, summary, notFor, item } = entryBySlug(slug)!, name = item ?? slug;
  const code = usage(readFileSync(join(process.cwd(), "registry/examples", `${name}.tsx`), "utf8"), slug, name);
  return { command: addCommand(name), code, prompt: agentPrompt({ title, name, summary, notFor, code }) };
}

export default function Overview() {
  return (
    <Page wide>
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-balance">
          Things that belong together <span className="text-muted">stick together</span>.
        </h1>
        <p className="text-base text-muted text-pretty">Try a few here. All {READY.length} components are in the {" "}
          <span className="hidden lg:inline">sidebar</span><span className="lg:hidden">menu</span>.</p>
      </header>

      <section aria-label="Components" className="bento-frame">
        <div className="bento">
          {three.map((s) => {
            const { title } = entryBySlug(s.slug)!;
            return (
              <article key={s.slug} data-size={s.h > 1 ? "deep" : undefined}
                style={{ "--at-3": area(s), "--at-2": area(two.get(s.slug)!) } as CSSProperties} className="bento-card">
                <div className="flex w-full flex-1 items-center justify-center"><Highlight slug={s.slug} /></div>
                <div className="flex flex-col items-center gap-0.5 text-center">
                  <h2 className="text-base font-medium">
                    <Link href={`/docs/${s.slug}`} className="underline-offset-4 hover:underline">{title}</Link>
                  </h2>
                  <p className="text-sm text-muted">{LINES.get(s.slug)}</p>
                </div>
                <InstallButton title={title} copies={copies(s.slug)} />
              </article>
            );
          })}
        </div>
      </section>
    </Page>
  );
}
