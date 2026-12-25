import test from "node:test";
import assert from "node:assert/strict";
import { changesFrom, heart } from "./like-button.js";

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
