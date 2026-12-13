/* The body's promises, checked without a browser: it springs into a pose and
   rests; a skeleton keeps its bones' lengths and its pinned part still; a
   rhythm loops and holds still under reduced motion; a morph melts on the way
   and lands exactly; beads and buds sit where they should. */

import { test } from "node:test";
import assert from "node:assert/strict";

/* a frame clock we step by hand */
const queue = [];
let clock = 0;
globalThis.performance = { now: () => clock };
globalThis.requestAnimationFrame = (cb) => queue.push(cb);
function frames(n = 1, ms = 1000 / 60) {
  for (let i = 0; i < n && queue.length; i++) {
    clock += ms;
    const due = queue.splice(0);
    due.forEach((cb) => cb(clock));
  }
}
const settle = () => frames(900);
const near = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;

const { forceReducedMotion } = await import("./spring.js");
const { body, skeleton, blend, rhythm, morph, buds, poseDistance } = await import("./body.js");

const twoParts = () => body({ a: { x: 0, y: 0, r: 10 }, b: { x: 40, y: 0, r: 4 } },
  { joins: [{ from: "a", to: "b", beads: 3, taper: 0.5, neck: 0.5 }] });

test("a body springs into a pose, sizes and all, and rests", () => {
  const b = twoParts();
  b.set({ a: [10, 20], b: [50, 20, 0.5] });
  frames(3);
  assert.ok(b.parts.a.x.x > 0 && b.parts.a.x.x < 10, "on its way");
  settle();
  assert.deepEqual(b.now(), { a: { x: 10, y: 20, r: 10 }, b: { x: 50, y: 20, r: 2 } });
  assert.equal(b.settled, true);
  assert.equal(queue.length, 0, "the loop sleeps once the body rests");
  assert.deepEqual(b.targets().b, [50, 20, 0.5]);
});

test("beads run along a join, tapered, under the parts, with a neck", () => {
  const b = twoParts();
  const { circles, necks } = b.shapes();
  assert.equal(circles.length, 5, "three beads and two parts");
  assert.deepEqual(circles.slice(-2).map((c) => c.r), [10, 4], "parts drawn last, on top");
  assert.ok(near(circles[1].x, 20) && near(circles[1].r, 7 * 0.5), "the middle bead sits half-way, half the mean size");
  assert.deepEqual(necks, [{ x1: 0, y1: 0, x2: 40, y2: 0, w: 2 }]);
  const leg = b.shapes({ parts: ["b"], joins: ["a-b"], size: 0.5, grow: 1 });
  assert.equal(leg.circles.length, 4, "a pick takes only its parts and joins");
  assert.equal(leg.circles.at(-1).r, 3, "sized, then grown");
  assert.throws(() => body({ a: { x: 0, y: 0, r: 1 } }, { joins: [{ from: "a", to: "z" }] }), /no part "z"/);
});

const leg = skeleton({ hip: {}, knee: { from: "hip", length: 20 }, ankle: { from: "knee", length: 20 } });

test("a skeleton keeps its bones' lengths and its pinned part where it's put", () => {
  const p = leg.solve({ hip: [100, 50], knee: [90], ankle: [90] });
  assert.ok(near(p.ankle[0], 100) && near(p.ankle[1], 90), "straight down from the hip");
  const bent = leg.solve({ hip: [100, 90], knee: [15], ankle: [105, 0.5] }, { pin: "ankle" });
  assert.ok(near(bent.ankle[0], 100) && near(bent.ankle[1], 90), "the pinned ankle stays put");
  assert.ok(near(Math.hypot(bent.knee[0] - bent.hip[0], bent.knee[1] - bent.hip[1]), 20), "the thigh keeps its length");
  assert.equal(bent.ankle[2], 0.5, "a size rides along");
});

test("blend goes part-way, and keeps what only one side gives", () => {
  assert.deepEqual(blend({ a: [0, 0], b: [1, 1] }, { a: [10, 20, 0], c: [5, 5] }, 0.5),
    { a: [5, 10, 0], b: [1, 1], c: [5, 5] });
  assert.equal(poseDistance({ a: [0, 0] }, { a: [3, 4] }), 5);
});

test("a rhythm loops between its keys on the beat, and pauses", () => {
  const b = body({ p: { x: 0, y: 0, r: 5 } });
  const r = rhythm(b, { keys: [{ p: [0, 0] }, { p: [100, 0] }], beats: [200, 100, 200, 100] });
  r.play();
  assert.equal(r.share(), 0, "starts resting on the first key");
  frames(Math.round(0.1 * 60) + Math.round(0.2 * 60));     // through the rest and the go
  assert.ok(r.share() > 0.95, "reaches the second key");
  frames(Math.round(0.35 * 60));                             // the hold, and most of the way back
  assert.ok(r.share() < 0.5, "comes back");
  r.pause();
  assert.equal(r.playing, false);
  settle();
  assert.equal(queue.length, 0, "a paused rhythm lets the loop sleep");
});

test("reduced motion: a rhythm holds its still pose, a morph cuts", () => {
  forceReducedMotion(true);
  const b = body({ p: { x: 0, y: 0, r: 5 } });
  const r = rhythm(b, { keys: [{ p: [0, 0] }, { p: [100, 0] }], beats: [200, 100, 200, 100], still: 1 });
  r.play();
  assert.equal(b.parts.p.x.x, 100, "jumped to the still key");
  assert.equal(r.playing, false, "and doesn't tick");
  let done = false;
  morph(b, { p: [7, 7] }, { melt: 1, done: () => { done = true; } });
  assert.equal(b.parts.p.x.x, 7);
  assert.equal(done, true);
  forceReducedMotion(null);
  settle();
});

test("a morph melts toward the middle on the way and lands exactly", () => {
  const b = body({ l: { x: -50, y: 0, r: 5 }, r: { x: 50, y: 0, r: 5 } });
  let done = false;
  morph(b, { l: [-50, 100], r: [50, 100] }, { ms: 400, melt: 1, done: () => { done = true; } });
  frames(12);                                                // half-way
  const mid = b.targets();
  assert.ok(Math.abs(mid.l[0]) < 40, "gathered toward the middle");
  assert.ok(mid.l[2] > 1.2, "and swollen");
  settle();
  assert.equal(done, true);
  assert.deepEqual(b.now(), { l: { x: -50, y: 100, r: 5 }, r: { x: 50, y: 100, r: 5 } });
  assert.equal(queue.length, 0);
});

test("buds sit on a ring past the edge, spread over the arc", () => {
  const ring = buds({ x: 0, y: 0, r: 10 }, { count: 4, reach: 0.5, size: 0.2 });
  assert.equal(ring.length, 4);
  assert.ok(near(ring[0].x, 15) && near(ring[0].y, 0) && near(ring[0].r, 2));
  assert.ok(near(ring[1].y, 15), "a whole ring spaces them a quarter apart");
  assert.ok(near(ring[0].root.x, 10), "each grows from the edge");
  const arc = buds({ x: 0, y: 0, r: 10 }, { count: 3, from: -90, to: 0, reach: 0 });
  assert.ok(near(arc[0].y, -10) && near(arc[2].x, 10), "an arc puts one at each end");
});
