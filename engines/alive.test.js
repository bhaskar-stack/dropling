import test from "node:test";
import assert from "node:assert/strict";

const { FACING, drops, turnTo } = await import("./alive.js");
const { PLAIN } = await import("./creature.js");

test("turning away and back carries on round instead of unwinding", () => {
  const away = turnTo(0, FACING.away, 1);
  assert.ok(Math.abs(away - Math.PI) < 1e-9);
  assert.ok(Math.abs(turnTo(away, FACING.front, 1) - Math.PI * 2) < 1e-9);
  assert.ok(Math.abs(turnTo(0, FACING.left) - FACING.left) < 1e-9);
});

test("two drops leave its head when it's poked, and are back in it soon after", () => {
  assert.equal(drops(0), undefined);
  assert.equal(drops(1), undefined);
  const high = Math.max(...Array.from({ length: 60 }, (_, i) => drops((i + 1) * 0.01, PLAIN)?.[0][1] ?? -9));
  assert.ok(high > drops(0.02)[0][1] + 0.3);
  for (const [, , , r] of drops(0.001)) assert.ok(r < 0.01);       // they swell out of it, rather than appearing
});
