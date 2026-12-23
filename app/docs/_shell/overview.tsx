/* The overview: a few components, each on its own in a card, with a name, a
   few words and its install command. It's here to be played with, not read;
   the sidebar has every component, and each one's page has the rest. The
   landing shows this same page in a window. */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { CSSProperties } from "react";
import Link from "next/link";
import { addCommand } from "../../../registry/address";
import { entryBySlug, READY } from "../../../registry/entries";
import { agentPrompt, usage } from "../../../registry/prompt";
import { Page } from "./page-parts";
import { CARDS } from "./bento";
import { Highlight } from "./highlights";
import { InstallButton } from "./install-button";
import "./bento.css";

/* what a card's Install can copy, read from the same example the agent guide is made from */
function copies(slug: string) {
  const { title, summary, notFor, item } = entryBySlug(slug)!, name = item ?? slug;
  const code = usage(readFileSync(join(process.cwd(), "registry/examples", `${name}.tsx`), "utf8"), slug, name);
  return { command: addCommand(name), code, prompt: agentPrompt({ title, name, summary, notFor, code }) };
}

/* `inside` is the landing's window, where the page around it already has the one main heading */
export function Overview({ inside = false }: { inside?: boolean }) {
  const Title = inside ? "h2" : "h1", Name = inside ? "h3" : "h2";
  return (
    <Page wide>
      <header className="flex flex-col gap-2">
        <Title className="text-2xl font-semibold tracking-tight text-balance">Components</Title>
        <p className="text-base text-muted text-pretty">Try a few here. <span className="lg:hidden">There are {READY.length} in all.</span><span className="hidden lg:inline">All {READY.length} components are in the sidebar.</span></p>
      </header>

      <section aria-label="Components" className="bento-frame">
        <div className="bento">
          {CARDS.map(([spot, size, slug, line]) => {
            const { title } = entryBySlug(slug)!;
            return (
              <article key={slug} data-size={size} style={{ "--spot": spot } as CSSProperties} className="bento-card">
                <div className="flex w-full flex-1 items-center justify-center"><Highlight slug={slug} /></div>
                <div className="flex flex-col items-center gap-0.5 text-center">
                  <Name className="text-base font-medium">
                    <Link href={`/docs/${slug}`} className="underline-offset-4 hover:underline">{title}</Link>
                  </Name>
                  <p className="text-sm text-muted">{line}</p>
                </div>
                <InstallButton title={title} copies={copies(slug)} />
              </article>
            );
          })}
        </div>
      </section>
    </Page>
  );
}
