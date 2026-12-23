import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { agentPrompt, usage } from "../../../registry/prompt.js";
import { CARDS, pack } from "./bento.js";

/** Every cell covered once and every card a rectangle inside the grid. */
function whole(spots, cols) {
  const rows = Math.max(...spots.map((s) => s.row + s.h));
  const seen = new Set();
  for (const s of spots) {
    assert.ok(s.col >= 0 && s.col + s.w <= cols, `${s.slug} stays inside`);
    for (let r = s.row; r < s.row + s.h; r++) for (let c = s.col; c < s.col + s.w; c++) {
      assert.ok(!seen.has(`${r},${c}`), `${s.slug} lies over another card`);
      seen.add(`${r},${c}`);
    }
  }
  assert.equal(seen.size, rows * cols, "no holes");
}

test("the overview fills its grid at every number of columns, each card once", () => {
  const slugs = CARDS.map(([slug]) => slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const cols of [1, 2, 3]) {
    const spots = pack(slugs, cols);
    assert.deepEqual(spots.map((s) => s.slug).sort(), [...slugs].sort());
    whole(spots, cols);
  }
});

test("a broad demo always gets its two columns", () => {
  const spots = new Map(pack(CARDS.map(([slug]) => slug), 3).map((s) => [s.slug, s]));
  for (const [slug, size] of CARDS) if (size === "wide" || size === "big") assert.ok(spots.get(slug).w >= 2, slug);
});

test("any mix of sizes leaves no holes", () => {
  const kinds = ["small", "tall", "wide", "big"];
  let seed = 7;
  const next = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let run = 0; run < 3000; run++) {
    const sizes = Object.fromEntries(Array.from({ length: 1 + Math.floor(next() * 14) }, (_, i) => [`c${i}`, kinds[Math.floor(next() * 4)]]));
    for (const cols of [1, 2, 3]) {
      const spots = pack(Object.keys(sizes), cols, sizes);
      assert.equal(spots.length, Object.keys(sizes).length);
      whole(spots, cols);
    }
  }
});

test("every card listed has something to show and an entry to link to", () => {
  const shown = readFileSync(new URL("./highlights.tsx", import.meta.url), "utf8");
  const { items } = JSON.parse(readFileSync(new URL("../../../registry.json", import.meta.url), "utf8"));
  for (const [slug] of CARDS) {
    assert.match(shown, new RegExp(`^  "?${slug}"?: `, "m"), slug);
    assert.ok(items.some((i) => i.name === slug || i.name === "orb"), slug);
  }
});

test("what Install copies names the card's own component", () => {
  const orbs = ["swarm", "spike", "taffy", "glaze"];
  for (const [slug] of CARDS) {
    const name = orbs.includes(slug) ? "orb" : slug;
    const code = usage(readFileSync(new URL(`../../../registry/examples/${name}.tsx`, import.meta.url), "utf8"), slug, name);
    assert.match(code, new RegExp(`components/${name}/`), slug);
    if (name === "orb") assert.match(code, new RegExp(`material="${slug}"`), slug);
    const prompt = agentPrompt({ title: slug, name, summary: "s", code });
    assert.ok(prompt.includes(`goo-kit/${name}\n`) && prompt.includes(code.trim()), slug);
  }
});
