/* What the install command fetches: each component as one file with all its code in it (/r/slider.json), so it comes from
   this site and needs nothing else. /r/registry.json is the list of them, without the code, for tools that search. Both are
   made from registry.json when the site is built, so what installs is always what's on the page. */

import { readFileSync } from "node:fs";
import { join } from "node:path";
import registry from "../../../registry.json" with { type: "json" };

const LIST = "registry.json";

export function generateStaticParams() {
  return [LIST, ...registry.items.map(({ name }) => `${name}.json`)].map((file) => ({ file }));
}

export async function GET(_request: Request, { params }: RouteContext<"/r/[file]">) {
  const { file } = await params;
  if (file === LIST) return Response.json(registry);
  const item = registry.items.find(({ name }) => `${name}.json` === file);
  if (!item) return Response.json({ error: "There's no component by that name. /r/registry.json lists them all." }, { status: 404 });
  /* only read while the site is being built, so the source doesn't have to be sent along to the server with it */
  const files = item.files.map((f) => ({ ...f, content: readFileSync(join(/* turbopackIgnore: true */ process.cwd(), f.path), "utf8") }));
  return Response.json({ $schema: "https://ui.shadcn.com/schema/registry-item.json", ...item, files });
}
