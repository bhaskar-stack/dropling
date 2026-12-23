import test from "node:test";
import assert from "node:assert/strict";

const { BLOB_SHAPES, blobKin, blobStill } = await import("./blob.js");

const many = Array.from({ length: 400 }, (_, i) => blobKin(i));
const points = (d) => { const at = d.match(/-?[\d.]+/g).map(Number); return { xs: at.filter((_, j) => j % 2 === 0), ys: at.filter((_, j) => j % 2) }; };

test("a seed always gives the same Blob, and another seed another", () => {
  assert.deepEqual(blobKin("Ada"), blobKin("Ada"));
  assert.deepEqual(blobKin(7), blobKin("7"));
  assert.notDeepEqual(blobKin("Ada"), blobKin("Bea"));
});

test("there are twelve shapes, and seeds come out about evenly across them", () => {
  assert.equal(BLOB_SHAPES.length, 12);
  for (const s of BLOB_SHAPES) assert.ok(many.filter((b) => b.shape === s).length > 12, s);
});

test("a shape can be picked, and everything else about it is still the seed's", () => {
  const own = blobKin("Ada"), star = blobKin("Ada", "star");
  assert.equal(star.shape, "star");
  assert.equal(star.shade, own.shade);
  assert.equal(star.kin.ball, own.kin.ball);
});

test("some have two antennas, at every shape, and they never touch", () => {
  const pairs = many.filter((b) => b.kin.twin);
  assert.ok(pairs.length > 100 && pairs.length < 220, `${pairs.length} of 400`);
  for (const s of BLOB_SHAPES) assert.ok(pairs.some((b) => b.shape === s), s);
  for (const b of pairs) {
    const [l, r] = blobStill(b).drops;
    assert.ok(r.x - l.x > (+l.r + +r.r) * 1.2, b.shape);
  }
});

test("no two shapes have nearly the same outline", () => {
  const all = BLOB_SHAPES.map((s) => blobKin("a", s).waves);
  all.forEach((a, i) => all.slice(i + 1).forEach((b, j) => {
    const apart = Math.sqrt(a.reduce((sum, w, k) => sum + (w - b[k]) ** 2, 0));
    assert.ok(apart > 0.035, `${BLOB_SHAPES[i]} and ${BLOB_SHAPES[i + 1 + j]}: ${apart}`);
  }));
});

test("every Blob is made of the same numbers, so any can grow into any other", () => {
  const keys = Object.keys(many[0].kin).sort();
  for (const { kin } of many) {
    assert.deepEqual(Object.keys(kin).sort(), keys);
    for (const k in kin) assert.ok(Number.isFinite(kin[k]), k);
  }
});

test("every Blob stands on the floor, and it and its antenna fit on the sheet", () => {
  for (const b of many) {
    const { body, drops } = blobStill(b), { xs, ys } = points(body);
    /* the drawing is 140 across, and its box is the middle 100 of that */
    assert.ok(Math.min(...xs) > 20 && Math.max(...xs) < 120, `${b.shape} is too wide`);
    assert.ok(Math.min(...drops.map((d) => d.y - d.r)) > 15, `${b.shape} is too tall`);
    assert.ok(Math.abs(Math.max(...ys) - 110.6) < 1, `${b.shape} floats: ${Math.max(...ys)}`);
  }
});

test("its face is on its body, at every shape", () => {
  for (const b of many) {
    const { body, eyes } = blobStill(b), { xs, ys } = points(body);
    for (const e of eyes) assert.ok(+e.y - +e.ry > Math.min(...ys) && +e.y + +e.ry < Math.max(...ys) && +e.x > Math.min(...xs) && +e.x < Math.max(...xs), b.shape);
  }
});

test("turned away there's no face, and to one side it moves round", () => {
  const ada = blobKin("Ada");
  assert.equal(blobStill(ada, "away").eyes.length, 0);
  assert.ok(+blobStill(ada, "right").eyes[0].x > +blobStill(ada).eyes[0].x);
});
