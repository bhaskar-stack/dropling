/* Mascot's promises, checked without a browser: every state has a face and a
   still pose that says it, the drops a state adds are big and clear enough to
   read through the goo, and the moving pieces (the arm, the tick, the drip,
   the mouth) move the way they should. */

import { test } from "node:test";
import assert from "node:assert/strict";

const { blobShape, eyeShape } = await import("./character.js");
const { MASCOT_STATES, MASCOT_MOODS, mascotStill, armCircles, orbitCircles, tickCircles, tickAt, dripCircles, mouthShape } = await import("./mascot.js");

const SEEDS = ["mascot", ...Array.from({ length: 200 }, (_, i) => `agent-${i}`)];
const lobesOf = (s) => ["lobe0", "lobe1", "lobe2", "lobe3"].map((n) => s.parts[n]).filter((c) => c.r > 0);
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r;

test("every state has a face, and only its own goo when still", () => {
  const s = blobShape("mascot");
  for (const st of MASCOT_STATES) {
    const still = mascotStill(s, st);
    assert.ok(MASCOT_MOODS[st], `${st} has a mood`);
    assert.equal(still.mood, MASCOT_MOODS[st]);
    assert.equal(still.drip.length > 0, st === "error", `${st}: only error drips the red drop`);
    assert.equal(still.tick.length > 0, st === "done", `${st}: only done has the tick`);
    assert.equal(still.body.length > 0, ["listening", "thinking", "sleeping"].includes(st), `${st}: extra goo on the body`);
  }
});

test("the tick sits clear of every body, so the goo leaves it a tick of its own", () => {
  for (const seed of SEEDS) {
    const s = blobShape(seed);
    const tick = tickCircles(...tickAt(s), s.parts.lobe0.r / 28, 1);
    const parts = Object.values(s.parts).filter((c) => c.r > 0);
    const nearest = Math.min(...tick.flatMap((t) => parts.map((p) => gap(t, p))));
    assert.ok(nearest > 6, `${seed}'s tick clears its body (${nearest.toFixed(1)})`);
  }
});

test("the tick draws itself drop by drop", () => {
  assert.equal(tickCircles(80, 20, 1, 0).length, 0);
  const counts = [0.2, 0.5, 0.8, 1].map((d) => tickCircles(80, 20, 1, d).length);
  for (let i = 1; i < counts.length; i++) assert.ok(counts[i] >= counts[i - 1], "more of it as it draws");
  assert.equal(counts.at(-1), 11);
});

test("a thinking drop dips into the head at the front and passes clear over it at the back", () => {
  for (const seed of SEEDS.slice(0, 50)) {
    const s = blobShape(seed), main = s.parts.lobe0;
    const top = lobesOf(s).reduce((a, c) => (c.y - c.r < a.y - a.r ? c : a));
    const period = 1000;
    const [front] = orbitCircles(top, main, period / 4, 1, period, 1);    // a quarter turn: the front
    const [back] = orbitCircles(top, main, (3 * period) / 4, 1, period, 1);
    assert.ok(gap(front, top) < 0, `${seed}: the front melts into the head`);
    assert.ok(gap(back, top) > 4, `${seed}: the back passes clear above it`);
    assert.ok(back.r >= 5, `${seed}: big enough to read through the goo`);
  }
});

test("the arm reaches further with the voice, and tucks in to nothing", () => {
  const main = { x: 50, y: 58, r: 28 };
  assert.equal(armCircles(main, 0, 0, 1).length, 0);
  const quiet = armCircles(main, 0, 1, 0).at(-1), loud = armCircles(main, 0, 1, 1).at(-1);
  assert.ok(loud.x > quiet.x + 5, "a loud voice reaches further");
});

test("the red drop swells, falls to the floor and dries up", () => {
  const main = { x: 50, y: 58, r: 28 };
  const hanging = dripCircles(main, 0.4, 1).at(-1);
  const landing = dripCircles(main, 0.715, 1).at(-1);
  assert.ok(landing.y > hanging.y + 10, "it falls");
  assert.ok(landing.y + landing.r > 90 && landing.y + landing.r < 94, "onto the floor");
  assert.ok(dripCircles(main, 0.999, 1).every((c) => c.r < 0.1), "and dries up");
  assert.equal(dripCircles(main, 0.4, 0).length, 0, "nothing while the state is gone");
});

test("the mouth opens with the voice, smiles when done, and is gone otherwise", () => {
  assert.ok(mouthShape("speaking", 5, 1).w > mouthShape("speaking", 5, 0).w * 2);
  const smile = mouthShape("done", 5, 0);
  assert.ok(smile.pts[3] > smile.pts[1] && smile.pts[3] > smile.pts[5], "its middle dips: a smile");
  for (const st of ["idle", "listening", "thinking", "error", "sleeping"]) assert.equal(mouthShape(st, 5, 1).w, 0);
});

test("worried eyes raise their inner ends", () => {
  const left = eyeShape("worried", 5, -1).pts, right = eyeShape("worried", 5, 1).pts;
  assert.ok(left[5] < left[1], "the left eye's inner (right) end is higher");
  assert.ok(right[1] < right[5], "the right eye's inner (left) end is higher");
});
