import test from "node:test";
import assert from "node:assert/strict";
import { changesFrom, heart, sparkle, sparklesFor } from "./like-button.js";

test("the drop covers only the digits that change", () => {
  assert.equal(changesFrom("665", "666"), 2);
  assert.equal(changesFrom("1,299", "1,300"), 2);
  assert.equal(changesFrom("0", "1"), 0);
});

test("a number that gets longer, or is written the same either way, is covered whole", () => {
  assert.equal(changesFrom("99", "100"), 0);
  assert.equal(changesFrom("1.2K", "1.2K"), 0);
});

test("the heart is one closed line, the same on both sides, and its foot never moves", () => {
  for (const puff of [0, 0.4, 1]) {
    const d = heart(puff), n = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number), xs = n.filter((_, i) => i % 2 === 0);
    assert.ok(d.startsWith("M12.00 20.80") && d.endsWith("Z"));
    assert.deepEqual([n.at(-2), n.at(-1)], [12, 20.8]);
    assert.ok(Math.abs(Math.min(...xs) + Math.max(...xs) - 24) < 0.02);
    assert.equal((d.match(/C/g) ?? []).length, 10);
  }
});

test("a sparkle is round to begin with, then four points as far out with a narrow waist", () => {
  const out = (star) => (sparkle(10, 5, 2, star).match(/-?\d+(\.\d+)?/g) ?? []).map(Number).reduce((all, v, i, n) => (i % 2 ? all : [...all, Math.hypot(v - 10, n[i + 1] - 5)]), /** @type {number[]} */ ([]));
  const [dot, star] = [out(0), out(1)];
  for (const i of [0, 2, 4, 6, 8]) { assert.ok(Math.abs(dot[i] - 2) < 0.02); assert.ok(Math.abs(star[i] - 2) < 0.02); }
  for (const i of [1, 3, 5, 7]) { assert.ok(dot[i] > 2.5); assert.ok(star[i] < 0.4); }
});

test("a small heart doesn't sparkle, a post's does a little, and a big one more", () => {
  assert.deepEqual([18, 22, 26, 112].map(sparklesFor), ["none", "few", "few", "many"]);
});
