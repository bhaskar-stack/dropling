/* The turn's promises, checked without a browser: facing front changes nothing,
   away hides the face and shows the tail, a side look keeps both eyes on the
   body, and it always turns the short way, or on round when it's a tie. */

import { test } from "node:test";
import assert from "node:assert/strict";

const { blobShape } = await import("./character.js");
const { twist, turnTo, turnShape, GONE } = await import("./turn.js");

const NAMES = Array.from({ length: 300 }, (_, i) => `user-${i}`);
const near = (a, b, why) => assert.ok(Math.abs(a - b) < 1e-9, `${why}: ${a} and ${b}`);

test("facing front, unwound, every part and eye is where it was", () => {
  for (const n of NAMES) {
    const s = blobShape(n), t = twist(s.parts.lobe0, { top: 0, mid: 0, low: 0 }), middle = (s.eyes[0].x + s.eyes[1].x) / 2;
    for (const [k, c] of Object.entries(s.parts)) {
      const p = t.part(c, s.depth[k]);
      for (const v of ["x", "y", "r"]) near(p[v], c[v], `${n} ${k} ${v}`);
    }
    for (const e of s.eyes) { const o = t.onFace(e.x, e.y, middle); near(o.x, e.x, `${n} eye`); near(o.k, 1, `${n} eye's width`); }
    near(t.stretch, 1, "height");
  }
});

test("a full turn ends where it began", () => {
  const s = blobShape("Ada"), t = twist(s.parts.lobe0, { top: 360, mid: 360, low: 360 });
  for (const [k, c] of Object.entries(s.parts)) near(t.part(c, s.depth[k]).x, c.x, k);
});

test("away, the face is gone and the tail is on the body", () => {
  for (const n of NAMES) {
    const s = turnShape(blobShape(n), "away");
    assert.ok(s.eyes.every((e) => e.k < GONE) && s.mouth.k < GONE, `${n} hides its face`);
    assert.ok(s.tail && s.tail.show === 1, `${n} shows its tail`);
  }
});

test("a side look keeps both eyes showing, and inside the body", () => {
  for (const n of NAMES) for (const facing of /** @type {const} */ (["left", "right"])) {
    const s = turnShape(blobShape(n), facing);
    const lobes = ["lobe0", "lobe1", "lobe2", "lobe3"].map((k) => s.parts[k]).filter((c) => c.r > 0);
    for (const e of s.eyes) {
      assert.ok(e.k > 0.2, `${n} ${facing}: an eye is all but gone (${e.k.toFixed(2)})`);
      for (const x of [e.x - e.r * e.k, e.x + e.r * e.k]) assert.ok(lobes.some((c) => Math.hypot(x - c.x, e.y - c.y) <= c.r), `${n} ${facing}: an eye is off the body`);
    }
    assert.ok(s.eyes[0].x < s.eyes[1].x, `${n} ${facing}: the eyes keep their order`);
  }
});

test("it turns the short way, and on round when it's half a turn", () => {
  assert.equal(turnTo(0, "right"), 30);
  assert.equal(turnTo(30, "front"), 0);
  assert.equal(turnTo(0, "away", 1), 180);
  assert.equal(turnTo(180, "front", 1), 360, "away and back goes all the way round");
  assert.equal(turnTo(0, "away", -1), -180);
  assert.equal(turnTo(180, "left"), 330);
  assert.equal(turnTo(360, "left"), 330);
});
