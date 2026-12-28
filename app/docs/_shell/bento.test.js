import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { addCommand } from "../../../registry/address.js";
import { agentPrompt, usage } from "../../../registry/prompt.js";
import { CARDS } from "./bento.js";

test("every map in the stylesheet has each card once, as a whole rectangle, with no holes", () => {
  const css = readFileSync(new URL("./bento.css", import.meta.url), "utf8"), spots = CARDS.map(([spot]) => spot).sort();
  assert.equal(new Set(CARDS.map(([, , slug]) => slug)).size, CARDS.length);
  const maps = [...css.matchAll(/grid-template-areas:([^;]+);/g)].map(([, map]) => [...map.matchAll(/"([^"]+)"/g)].map(([, row]) => row.split(" ")));
  assert.equal(maps.length, 2);
  for (const map of maps) {
    assert.deepEqual([...new Set(map.flat())].sort(), spots);
    for (const spot of spots) {
      const at = map.flatMap((row, r) => row.flatMap((s, c) => (s === spot ? [[r, c]] : [])));
      const span = (i) => Math.max(...at.map((p) => p[i])) - Math.min(...at.map((p) => p[i])) + 1;
      assert.equal(at.length, span(0) * span(1), spot);
    }
  }
});

test("every card listed has something to show and an entry to link to", () => {
  const shown = readFileSync(new URL("./highlights.tsx", import.meta.url), "utf8");
  const { items } = JSON.parse(readFileSync(new URL("../../../registry.json", import.meta.url), "utf8"));
  for (const [, , slug] of CARDS) {
    assert.match(shown, new RegExp(`^  "?${slug}"?: `, "m"), slug);
    assert.ok(items.some((i) => i.name === slug || i.name === "orb"), slug);
  }
});

test("what Install copies names the card's own component", () => {
  const orbs = ["swarm"];
  for (const [, , slug] of CARDS) {
    const name = orbs.includes(slug) ? "orb" : slug;
    const code = usage(readFileSync(new URL(`../../../registry/examples/${name}.tsx`, import.meta.url), "utf8"), slug, name);
    assert.match(code, new RegExp(`components/${name}/`), slug);
    if (name === "orb") assert.match(code, new RegExp(`material="${slug}"`), slug);
    const prompt = agentPrompt({ title: slug, name, summary: "s", code });
    assert.ok(prompt.includes(`${addCommand(name)}\n`) && prompt.includes(code.trim()), slug);
  }
});
