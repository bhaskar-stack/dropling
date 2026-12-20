/* Pull to Refresh's rubber band, checked without a browser: one to one at first, giving less and less as you pull,
   never past its limit, and nothing for a push the wrong way. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { rubber } from "./pull-to-refresh.js";

test("a small pull moves nearly one to one", () => {
  assert.ok(Math.abs(rubber(10) - 10) < 0.5);
});

test("it gives less and less, and never passes its limit", () => {
  assert.ok(rubber(200) - rubber(150) < rubber(50) - rubber(0));
  assert.ok(rubber(5000) <= 120);
});

test("a push up is no pull", () => {
  assert.equal(rubber(-30), 0);
});
