/* The water under the landing page's dots (pool.ts). */

import test from "node:test";
import assert from "node:assert/strict";
import { pool } from "./pool.ts";

const COLS = 121, ROWS = 61, /* odd, so the middle is as far from one edge as the other */ FRAME = 1 / 60;
const at = (w, x, y) => Math.abs(w.high[y * COLS + x]);
const most = (w) => w.high.reduce((m, h) => Math.max(m, Math.abs(h)), 0);
const wait = (w, seconds) => { for (let t = 0; t < seconds; t += FRAME) w.run(FRAME); };

test("a drop's rings travel outwards, the same way round, and then it's still again", () => {
  const w = pool(COLS, ROWS); w.drop(60.5, 30.5, -80);
  const highest = (seconds, where) => { let h = 0; for (let t = 0; t < seconds; t += FRAME) { w.run(FRAME); h = Math.max(h, where()); } return h; };
  assert.ok(highest(.5, () => most(w)) > .5 && at(w, 82, 30) < .01, "near first");
  assert.ok(highest(2, () => at(w, 82, 30)) > .03, "then far");
  assert.ok(Math.abs(at(w, 80, 30) - at(w, 40, 30)) < 1e-3 && Math.abs(at(w, 60, 45) - at(w, 60, 15)) < 1e-3, "round");
  wait(w, 9); assert.equal(w.awake, false); assert.equal(most(w), 0);
});

test("moving slowly stirs it too", () => {
  const w = pool(COLS, ROWS); let high = 0;
  for (let i = 0; i < 60; i++) { w.press(50 + i * .2, 30, -.32); w.run(FRAME); high = Math.max(high, most(w)); }
  assert.ok(high > .02, `only ${high}`);
});

test("however hard it's stirred, it stays in bounds and settles", () => {
  const w = pool(COLS, ROWS); let high = 0;
  for (let i = 0; i < 600; i++) { w.press(60 + 40 * Math.sin(i / 5), 30 + 20 * Math.cos(i / 4), -14.4); if (i % 6 === 0) w.drop(60, 30, -80); w.run(i % 50 ? FRAME : 3); high = Math.max(high, most(w)); }
  assert.ok(Number.isFinite(high) && high < 40, `${high}`);
  wait(w, 14); assert.equal(w.awake, false);
});
