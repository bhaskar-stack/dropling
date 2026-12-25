/* A docs page as Markdown: its address with .md on the end (/docs/slider.md) is sent here by next.config.ts. They're the
   agent guide's own pages, so there's one copy to keep right. */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { READY, entryBySlug } from "../../../registry/entries";
import { usage } from "../../../registry/prompt";

const guide = (...file: string[]) => readFileSync(join(process.cwd(), "skills/dropling", ...file), "utf8");

export function generateStaticParams() {
  return ["installation", ...READY.map(({ slug }) => slug)].map((page) => ({ page }));
}

export async function GET(_request: Request, { params }: RouteContext<"/markdown/[page]">) {
  const { page } = await params, entry = entryBySlug(page);
  /* the guide starts with a few lines for the agent's own use, and lists the components in a file of its own */
  const text = page === "installation" ? guide("SKILL.md").replace(/^---\n[\s\S]*?\n---\n+/, "").replace("[components.md](components.md)", "[llms.txt](/llms.txt)").replace(", in `components/`", "")
    : entry && usage(guide("components", `${entry.item ?? page}.md`), page, entry.item ?? page);
  return text ? new Response(text, { headers: { "content-type": "text/markdown; charset=utf-8" } }) : new Response("Not found\n", { status: 404 });
}
