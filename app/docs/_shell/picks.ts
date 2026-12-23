/* What the site says about getting a component: the files its command really brings (registry.json is what the command
   reads), and an example that works as it is (the one the agent guide is made from). */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import registry from "../../../registry.json";
import { entryBySlug } from "../../../registry/entries";
import { usage } from "../../../registry/prompt";

export interface Pick { name: string; title: string; files: string[]; code: string }

export function pick(slug: string): Pick {
  const { title, item } = entryBySlug(slug)!, name = item ?? slug;
  return {
    name, title,
    files: registry.items.find((i) => i.name === name)!.files.map((f) => f.path),
    code: usage(readFileSync(join(process.cwd(), "registry/examples", `${name}.tsx`), "utf8"), slug, name),
  };
}

/** The example as a file of its own. One that keeps state, or hands a component a function, has to say it runs in the
    browser, or Next.js won't build it. */
export const asFile = (code: string) => (/\buse[A-Z]|=>/.test(code) ? `"use client";\n\n${code}` : code);

/** A few to look through, where there's no room for them all. */
export const PICKS = ["slider", "tabs", "select", "switch", "stepper", "dial"].map(pick);
