import { test } from "node:test";
import assert from "node:assert/strict";
import { badgeText } from "./badge.js";

test("badgeText: nothing for none, the number up to max, then max+", () => {
  assert.equal(badgeText(0), "");
  assert.equal(badgeText(-2), "");
  assert.equal(badgeText(7), "7");
  assert.equal(badgeText(12), "12");
  assert.equal(badgeText(99), "99");
  assert.equal(badgeText(100), "99+");
  assert.equal(badgeText(10, 9), "9+");
  assert.equal(badgeText(3.7), "3");
});
