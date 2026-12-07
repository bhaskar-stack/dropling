/*
  The playground, served by the site's own dev server: /playground, and the
  library folders its pages import from (/core, /engines, /components, /theme),
  are rewritten here in next.config.ts. Plain files, straight off disk, so the
  playground stays framework-free. Development only: production answers 404.
*/

import { readFile, stat } from "node:fs/promises";
import path from "node:path";

const ROOTS = new Set(["playground", "core", "engines", "components", "theme"]);
const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
};

export async function GET(_request: Request, ctx: RouteContext<"/dev-files/[...path]">) {
  if (process.env.NODE_ENV === "production") return new Response("Not found", { status: 404 });

  const parts = (await ctx.params).path;
  if (!ROOTS.has(parts[0])) return new Response("Not found", { status: 404 });

  const root = path.join(process.cwd(), parts[0]);
  let file = path.resolve(process.cwd(), ...parts);
  if (file !== root && !file.startsWith(root + path.sep)) return new Response("Not found", { status: 404 });

  try {
    if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
    const type = TYPES[path.extname(file)];
    if (!type) return new Response("Not found", { status: 404 });
    return new Response(await readFile(file), { headers: { "content-type": type, "cache-control": "no-store" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
