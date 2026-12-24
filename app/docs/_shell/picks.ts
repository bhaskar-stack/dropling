/* What the site says about getting a component: the files its command really brings (registry.json is what the command
   reads), an example that works as it is (the one the agent guide is made from), and a prompt that hands all of it to a coding agent. */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import registry from "../../../registry.json";
import { entryBySlug } from "../../../registry/entries";
import { agentPrompt, usage } from "../../../registry/prompt";

export interface Pick { name: string; title: string; files: string[]; code: string; prompt: string }

export function pick(slug: string): Pick {
  const { title, item, summary, notFor } = entryBySlug(slug)!, name = item ?? slug;
  const code = usage(readFileSync(join(process.cwd(), "registry/examples", `${name}.tsx`), "utf8"), slug, name);
  return {
    name, title,
    files: registry.items.find((i) => i.name === name)!.files.map((f) => f.path),
    code, prompt: agentPrompt({ title, name, summary, notFor, code }),
  };
}

/** A few to look through, where there's no room for them all. */
export const PICKS = ["slider", "tabs", "select", "switch", "stepper", "dial"].map(pick);
