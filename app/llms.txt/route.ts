/* /llms.txt: where an AI that comes to the site starts. A line for every component, each leading to its page as Markdown
   (app/markdown), which has the example, props and keyboard map without the site around them. */

import { GUIDE_COMMAND, SITE, addCommand } from "../../registry/address.js";
import { CATEGORIES, READY } from "../../registry/entries";

export function GET() {
  const kinds = CATEGORIES.map((kind) => [`## ${kind}`, READY.filter((e) => e.category === kind).map((e) => `- [${e.title}](${SITE}/docs/${e.slug}.md): ${e.summary}`).join("\n")].join("\n\n"));
  return new Response([
    "# Dropling",
    "> React components that show people where they are, what they picked and where it went. They're installed as source into a `dropling/` folder, need React 19, and don't need Tailwind.",
    `Add one with \`${addCommand("slider")}\`. In a project of your own, \`${GUIDE_COMMAND}\` brings all of this along as a guide.`,
    `## Start here\n\n- [Install and use](${SITE}/docs/installation.md): setup, how the props work, matching a project's colours, and what to leave alone.`,
    ...kinds,
  ].join("\n\n") + "\n", { headers: { "content-type": "text/plain; charset=utf-8" } });
}
