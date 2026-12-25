/*
  Turns the docs entries into the two things an agent reads: registry.json, the
  list the shadcn CLI searches and installs from, and the component pages of the
  agent guide in skills/dropling. The README's list of components comes from them too. Run it with `npm run registry` after changing an
  entry, an example or what a component imports.

  Nothing here is kept by hand. A component's files are found by following its
  imports, so a file it starts using is in its install the same day. A test fails
  when what's written no longer matches what this would write.
*/

import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { REPO, addCommand } from "./address.js";
import { CATEGORIES } from "./entries/types.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GUIDE = "skills/dropling";
/** The one folder everything lands in, laid out as it is here so the imports between files still hold. */
const HOME = "dropling";
const TOKENS = "theme/tokens.css";
/** Goes along with every install, since the licence asks that its notice stays with the code. */
const LICENCE = "LICENSE";

const read = (file) => readFileSync(path.join(ROOT, file), "utf8");
const exists = (file) => existsSync(path.join(ROOT, file));

/** What a source file imports: its neighbours as paths from the root, and the packages it needs. */
function importsOf(file) {
  const near = [], packages = [];
  for (const [, from] of read(file).matchAll(/(?:from\s+|import\s+|import\()["']([^"']+)["']/g)) {
    if (!from.startsWith(".")) { packages.push(from.split("/").slice(0, from.startsWith("@") ? 2 : 1).join("/")); continue; }
    const to = path.posix.join(path.posix.dirname(file), from);
    const found = [to, `${to}.tsx`, `${to}.ts`].find((f) => path.extname(f) && exists(f));
    if (!found) throw new Error(`${file} imports ${from}, which isn't there`);
    near.push(found);
  }
  return { near, packages };
}

/** Everything a component needs to run: its own files first, then engines, core and the tokens. */
export function filesFor(item) {
  const files = new Set(), packages = new Set();
  const visit = (file) => {
    if (files.has(file)) return;
    files.add(file);
    const { near, packages: needs } = importsOf(file);
    needs.forEach((p) => packages.add(p));
    near.forEach(visit);
  };
  visit(`components/${item}/${item}.tsx`);
  const order = ["components", "engines", "core"];
  const rank = (f) => [f.startsWith(`components/${item}/`) ? 0 : 1, order.indexOf(f.split("/")[0]), f.endsWith(".css") ? 1 : 0];
  const sorted = [...files].sort((a, b) => {
    const [x, y] = [rank(a), rank(b)];
    return x[0] - y[0] || x[1] - y[1] || (x[0] ? 0 : x[2] - y[2]) || a.localeCompare(b);
  });
  return { files: [...sorted, TOKENS, LICENCE], packages: [...packages].filter((p) => p !== "react" && p !== "react-dom").sort() };
}

/** Every component as it installs. The orbs have a page each but are one component, so they come as one. */
export async function loadItems() {
  const { dependencies } = JSON.parse(read("package.json"));
  const items = new Map();
  for (const file of readdirSync(path.join(ROOT, "registry/entries")).sort()) {
    if (file === "index.ts" || file === "types.ts") continue;
    const found = await import(pathToFileURL(path.join(ROOT, "registry/entries", file)).href);
    for (const entry of Object.values(found)) {
      const name = entry.item ?? entry.slug;
      if (!items.has(name)) {
        const { files, packages } = filesFor(name);
        items.set(name, { name, entries: [], files, dependencies: packages.map((p) => `${p}@${dependencies[p]}`), example: read(`registry/examples/${name}.tsx`).trim() });
      }
      items.get(name).entries.push(entry);
    }
  }
  return [...items.values()].sort((a, b) => a.name.localeCompare(b.name));
}

const ORBS = {
  title: "Orb",
  summary: "The goo as a voice or chat agent's presence: how it gathers and moves says whether it's listening, thinking, searching, speaking, done or stuck.",
};
const about = ({ entries }) => (entries.length > 1 ? ORBS : entries[0]);
const plain = (s) => s.replace(/\s+/g, " ").trim();

/** What an agent reads when it searches: what it is, when to reach for it and when not to. */
const describe = (item) => plain([
  about(item).summary,
  item.entries.length > 1 && `Ten looks, by material: ${item.entries.map((e) => e.slug).join(", ")}.`,
  item.entries.length === 1 && `Use for: ${item.entries[0].whenToUse.join(" ")}`,
  item.entries[0].notFor && `Not for: ${item.entries[0].notFor}`,
].filter(Boolean).join(" "));

/** Shown after an install, so whoever ran it has the next step and a working example in front of them. */
const SETUP = [
  "Once per project:",
  `- Add import "@/${HOME}/${TOKENS}"; where the app starts: app/layout.tsx in Next.js, src/main.tsx in Vite.`,
  "- With TypeScript, set \"allowJs\": true in the tsconfig: the engines are typed plain JS.",
  "- The example imports through an \"@/\" alias. Without one, use a relative path.",
].join("\n");

function registry(items) {
  return {
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: "dropling",
    homepage: `https://github.com/${REPO}`,
    items: items.map((item) => ({
      name: item.name,
      /* a universal item: every file says where it goes, so it installs into a
         project that has never been set up for shadcn or Tailwind */
      type: "registry:item",
      title: about(item).title,
      description: describe(item),
      ...(item.dependencies.length && { dependencies: item.dependencies }),
      files: item.files.map((file) => ({ path: file, type: "registry:file", target: `${HOME}/${file}` })),
      docs: `${SETUP}\n\n${item.example}`,
    })),
  };
}

const cell = (s) => plain(String(s)).replaceAll("|", "\\|");

function page(item) {
  const [first] = item.entries, many = item.entries.length > 1, { title, summary } = about(item);
  const list = (lines) => lines.map((l) => `- ${plain(l)}`).join("\n");
  const states = ({ states }) => list(states.map((s) => `**${s.name}:** ${s.does}`));
  return [
    `# ${title}`,
    summary,
    "```bash\n" + addCommand(item.name) + "\n```",
    "## Example", "```tsx\n" + item.example + "\n```",
    many
      ? "## Which one\n\n" + list(item.entries.map((e) => `**${e.title}** (\`material="${e.slug}"\`): ${e.summary} ${e.whenToUse[0]}`))
      : "## When to use\n\n" + list(first.whenToUse),
    first.notFor && `**Not for:** ${plain(first.notFor)}`,
    !many && first.states && `## States\n\n${states(first)}`,
    "## Props",
    ["| Prop | Type | Default | What it does |", "|---|---|---|---|", ...first.props.map((p) => (many && p.name === "material" ? { ...p, description: "Which orb it is, from the list above. Installing one brings all ten." } : p)).map((p) => `| \`${p.name}\` | \`${cell(p.type)}\` | ${p.default ? `\`${cell(p.default)}\`` : "–"} | ${cell(p.description)} |`)].join("\n"),
    "## Keyboard", list(first.keyboard.map((k) => `**${k.keys}:** ${k.action}`)),
    "## Accessibility", list(first.accessibility),
    "## Reduced motion", many ? "Each state is a still pose, and changes cut from one to the next. It doesn't follow the pointer." : plain(first.reducedMotion),
  ].filter(Boolean).join("\n\n") + "\n";
}

function index(items) {
  const kinds = [...new Set(items.map((i) => i.entries[0].category))];
  const name = (kind) => (kind.endsWith("orbs") ? "Orbs" : kind);
  return [
    "# Components",
    "Every component, by what it's for. Open its page before using it: the example, props and keyboard map are there.",
    ...kinds.sort().map((kind) => `## ${name(kind)}\n\n` + items.filter((i) => i.entries[0].category === kind).map((i) => {
      const { title, summary } = about(i);
      return `- [${title}](components/${i.name}.md) (\`${i.name}\`): ${plain(summary)}`;
    }).join("\n")),
  ].join("\n\n") + "\n";
}

/** The README's list: a row for each kind, each name leading to its page in the guide. */
function readme(items, kinds) {
  const start = "<!-- components: written by `npm run registry` -->", end = "<!-- /components -->", text = read("README.md");
  const [from, to] = [text.indexOf(start), text.indexOf(end)];
  if (from < 0 || to < from) throw new Error("README.md has lost the markers round its list of components");
  const rows = kinds.map((kind) => {
    const inKind = items.filter((i) => i.entries[0].category === kind);
    return inKind.length && `| ${kind.endsWith("orbs") ? "Orbs" : kind} | ${inKind.map((i) => `[${about(i).title}](${GUIDE}/components/${i.name}.md)${i.entries.length > 1 ? `, in ${i.entries.length} looks` : ""}`).join(", ")} |`;
  }).filter(Boolean);
  return `${text.slice(0, from + start.length)}\n| Kind | Components |\n|---|---|\n${rows.join("\n")}\n${text.slice(to)}`;
}

/** Everything this writes, as path → text. */
export async function build() {
  const items = await loadItems();
  return new Map([
    ["registry.json", JSON.stringify(registry(items), null, 2) + "\n"],
    [`${GUIDE}/components.md`, index(items)],
    ["README.md", readme(items, CATEGORIES)],
    ...items.map((item) => [`${GUIDE}/components/${item.name}.md`, page(item)]),
  ]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = await build();
  /* the pages are all generated, so clear them first: a removed component's page goes with it */
  rmSync(path.join(ROOT, GUIDE, "components"), { recursive: true, force: true });
  mkdirSync(path.join(ROOT, GUIDE, "components"), { recursive: true });
  for (const [file, text] of out) writeFileSync(path.join(ROOT, file), text);
  console.log(`${out.size - 3} components written to registry.json, ${GUIDE} and README.md`);
}
