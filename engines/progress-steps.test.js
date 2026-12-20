/* Progress Steps' bar end, checked without a browser: a fractional step index
   lands between the right two nodes, and never runs past the first or last. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { pointAt } from "./progress-steps.js";

const ROW = [{ x: 12, y: 12 }, { x: 92, y: 12 }, { x: 172, y: 12 }];

test("a whole step lands on its node", () => {
  assert.deepEqual(pointAt(ROW, 1), { x: 92, y: 12 });
});

test("part way lands between two nodes", () => {
  assert.deepEqual(pointAt(ROW, 1.25), { x: 112, y: 12 });
});

test("an overshoot stays on the row", () => {
  assert.deepEqual(pointAt(ROW, -0.4), { x: 12, y: 12 });
  assert.deepEqual(pointAt(ROW, 2.3), { x: 172, y: 12 });
});

test("down a column too, and nothing to measure gives the origin", () => {
  assert.deepEqual(pointAt([{ x: 12, y: 12 }, { x: 12, y: 72 }], 0.5), { x: 12, y: 42 });
  assert.deepEqual(pointAt([], 1), { x: 0, y: 0 });
});
