/* Blob's seed promises, checked without a browser: a seed always gives the
   same Blob, every Blob fits its box and sits on its bottom, the eyes sit on
   the body, and a family of names comes out varied. */

import { test } from "node:test";
import assert from "node:assert/strict";

const { blobShape, BLOB } = await import("./blob.js");

const NAMES = Array.from({ length: 400 }, (_, i) => `user-${i}`);

test("a seed always gives the same Blob, and another seed another", () => {
  assert.deepEqual(blobShape("Ada"), blobShape("Ada"));
  assert.deepEqual(blobShape(7), blobShape("7"), "numbers and their strings agree");
  assert.notDeepEqual(blobShape("Ada"), blobShape("Bea"));
});

test("every Blob fits its box and sits on its bottom", () => {
  for (const n of NAMES) {
    const { parts, eyes } = blobShape(n);
    const used = Object.values(parts).filter((c) => c.r > 0);
    for (const c of used) {
      assert.ok(c.x - c.r >= 6.9 && c.x + c.r <= 93.1, `${n} fits across`);
      assert.ok(c.y - c.r >= 7.9 && c.y + c.r <= 92.01, `${n} fits top to bottom`);
    }
    assert.ok(Math.abs(Math.max(...used.map((c) => c.y + c.r)) - 92) < 1e-9, `${n} sits on y = 92`);
    for (const e of eyes) {
      const on = used.some((c) => Math.hypot(e.x - c.x, e.y - c.y) + e.r <= c.r);
      assert.ok(on, `${n}'s eyes sit inside a lobe`);
    }
  }
});

test("unused parts sit at nothing, so any Blob can morph into any other", () => {
  for (const n of NAMES.slice(0, 50)) {
    const { parts, lobes, topper } = blobShape(n);
    assert.equal(Object.keys(parts).length, 8);
    assert.equal(["lobe1", "lobe2", "lobe3"].filter((k) => parts[k].r > 0).length, lobes - 1);
    if (topper === "none") assert.equal(parts.stem.r + parts.tip.r + parts.budL.r + parts.budR.r, 0);
    if (topper === "antenna") assert.ok(parts.tip.r > 0 && parts.budL.r === 0);
    if (topper === "sprout") assert.ok(parts.budL.r > 0 && parts.tip.r === 0);
  }
});

test("a family of names comes out varied", () => {
  const shapes = NAMES.map(blobShape);
  for (const k of [1, 2, 3, 4]) assert.ok(shapes.some((s) => s.lobes === k), `some have ${k} lobe(s)`);
  for (const t of ["none", "antenna", "sprout"]) assert.ok(shapes.some((s) => s.topper === t), `some have ${t}`);
  for (const sh of BLOB.SHADES) assert.ok(shapes.some((s) => s.shade === sh), `some are shade ${sh}`);
});
