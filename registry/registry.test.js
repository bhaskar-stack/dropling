/* What agents install and read is written from the entries (registry/build.mjs).
   These keep it true: nothing written is out of date, and every import a
   component makes is in its install. */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { GUIDE_COMMAND, SITE, addCommand, itemUrl, shadcnCommand } from "./address.js";
import { SITE as CLI_SITE, plan } from "../cli/cli.js";
import { build, filesFor, loadItems } from "./build.mjs";

const root = path.resolve(import.meta.dirname, "..");
const read = (file) => readFileSync(path.join(root, file), "utf8");

test("registry.json, the agent guide and the README's list match the entries, examples and imports", async () => {
  const out = await build();
  const stale = [...out].filter(([file, text]) => { try { return read(file) !== text; } catch { return true; } }).map(([file]) => file);
  assert.deepEqual(stale, [], "out of date: run `npm run registry`");
  const pages = readdirSync(path.join(root, "skills/dropling/components")).map((f) => `skills/dropling/components/${f}`);
  assert.deepEqual(pages.filter((p) => !out.has(p)), [], "a page for a component that's gone");
});

test("every component on disk can be installed, and has an example that uses it", async () => {
  const items = await loadItems();
  const folders = readdirSync(path.join(root, "components"), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  assert.deepEqual(items.map((i) => i.name).sort(), folders);
  for (const { name, example } of items) assert.ok(example.includes(`"@/dropling/components/${name}/${name}"`), `${name}'s example doesn't import it`);
});

test("an example that keeps state or passes a function says it runs in the browser", async () => {
  // Next.js won't build it otherwise, and these are copied as they are: from the cards, the pages, the guide and the terminal
  for (const { name, example } of await loadItems()) if (/\buse[A-Z]|=>/.test(example)) assert.ok(example.startsWith('"use client";\n'), name);
});

test("an install brings what's needed several imports deep, and no tests", () => {
  const { files, packages } = filesFor("avatar-group");
  /* its faces are Blobs, whose body is in an engine only Blob's engine imports */
  for (const f of ["components/blob/blob.tsx", "components/blob/blob.css", "engines/creature.js", "core/focus-bead.js", "theme/tokens.css"]) assert.ok(files.includes(f), f);
  assert.deepEqual(files.filter((f) => f.includes(".test.")), []);
  assert.deepEqual(packages, []);
  assert.deepEqual(filesFor("popover").packages, ["@hugeicons/core-free-icons", "@hugeicons/react"]);
});

test("the guide installs from the same address as everything else, and its links lead somewhere", () => {
  assert.ok(read("skills/dropling/SKILL.md").includes(addCommand("slider", "switch")), "SKILL.md has an old address");
  for (const file of ["skills/dropling/SKILL.md", "skills/dropling/components.md"]) {
    for (const [, to] of read(file).matchAll(/\]\(([^)#]+)\)/g)) assert.ok(read(path.join(path.dirname(file), to)).length, `${file} → ${to}`);
  }
});

test("every component can be fetched whole from the site", async () => {
  const { GET, generateStaticParams } = await import("../app/r/[file]/route.ts");
  const get = async (file) => { const r = await GET(new Request("http://x"), { params: Promise.resolve({ file }) }); return { status: r.status, body: await r.json() }; };
  const items = await loadItems(), served = generateStaticParams().map((p) => p.file);
  assert.deepEqual(served.sort(), ["registry.json", ...items.map((i) => `${i.name}.json`)].sort());
  for (const { name, files } of items) {
    const { body } = await get(new URL(itemUrl(name)).pathname.replace("/r/", ""));
    assert.deepEqual(body.files.map((f) => f.path), files, name);
    for (const f of body.files) assert.equal(f.content, read(f.path), `${name}: ${f.path}`);
  }
  assert.equal((await get("nothing.json")).status, 404);
});

test("the short command runs the long one, from the same site, and lets nothing odd through", () => {
  assert.equal(CLI_SITE, SITE);
  assert.equal(read("cli/LICENSE"), read("LICENSE"));
  const typed = (...names) => addCommand(...names).split(" ").slice(2);
  assert.deepEqual(plan(typed("slider", "switch")), { run: shadcnCommand("slider", "switch").split(" ") });
  assert.deepEqual(plan(["add", "slider", "--yes", "-o"]).run.slice(-2), ["--yes", "-o"]);
  assert.deepEqual(plan(["add", "slider"], "pnpm/12.4.2 npm/? node/v26").run.slice(0, 2), ["pnpm", "dlx"]);
  assert.deepEqual(plan(["add", "slider"], "bun/1.3.0 npm/? node/v24").run.slice(0, 2), ["bunx", "--bun"]);
  for (const odd of [["add", "slider;ls"], ["add", "../x"], ["add", "slider", "--x=$(ls)"], ["remove", "slider"], ["add"]]) assert.ok(plan(odd).wrong, odd.join(" "));
  assert.equal(plan([]).wrong, false);
});

test("the README has today's commands and address, and its links lead somewhere", () => {
  const text = read("README.md");
  for (const said of [addCommand("slider"), shadcnCommand("slider"), GUIDE_COMMAND, SITE]) assert.ok(text.includes(said), `README.md doesn't say ${said}`);
  for (const [, to] of text.matchAll(/(?:\]\(|src=")(?!https?:)([^)#"]+)/g)) assert.ok(read(to).length, `README.md → ${to}`);
});

test("every colour that turns over with the theme is set wherever a theme is", () => {
  const css = read("theme/tokens.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, at, body]) => ({ at, body }));
  const turns = rules.filter((r) => /light-dark\(|var\(--dl-color-(fg|bg|accent)\)/.test(r.body));
  assert.ok(turns.length > 0);
  for (const r of turns) assert.match(r.at, /:root,\s*\[data-dl-theme\]/, `only on ${r.at.trim()}:\n${r.body}`);
});
