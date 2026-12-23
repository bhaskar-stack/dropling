/* One orb becoming another, checked without a browser: it sets off exactly as
   the old one, lands exactly as the new one, nobody is left behind, and every
   pair of them can do it. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { BODIES, GRAINY, ORB_STATES } from "./orb.js";
import { PER, fly, pairs, taker } from "./orb-morph.js";
import { spread, touched } from "./orb-math.js";

/* no graphics card here, so the cloths are laid by hand */
globalThis.document = /** @type {any} */ ({ createElement: () => ({ getContext: () => null, addEventListener() {} }) });

const look = (state) => ({
  state, w: Object.fromEntries(ORB_STATES.map((s) => [s, s === state ? 1 : 0])), t: 1.6, turn: 0.35, still: true, open: 1, lv: 0.5, born: 1, lit: -1,
  voice: [0, -1], press: 0, pt: [0, 0], finger: touched(0, 0), ink: "#000", side: "#000", rgb: {},
});
const grains = (material, size, state = "listening") => {
  const body = BODIES[material].make(size), to = taker(), k = look(state);
  body.step(9, k);
  body.draw(to, null, size / 2.7, k, size);
  return { list: to.list.slice(0, to.n * PER), n: to.n };
};
const ball = (n, r) => { const list = new Float32Array(n * PER); for (let i = 0; i < n; i++) { const [x, y] = spread(i, n); list.set([x * r, y * r, 1, 1, 0, 1], i * PER); } return list; };
/* what's on the page, faint ones left out, whatever order it's in */
const drawn = (list, n) => { const out = []; for (let i = 0; i < n; i++) if (list[i * PER + 5] > 0.02) out.push([...list.subarray(i * PER, i * PER + 6)].map((v) => v.toFixed(2)).join()); return [...new Set(out)].sort(); };

test("every orb of grains hands over a list of them, each a real number", () => {
  assert.deepEqual([...GRAINY].sort(), ["bead", "lava", "shell", "swarm", "taffy", "urchin"]);
  for (const m of GRAINY) for (const state of ORB_STATES) {
    const { list, n } = grains(m, 96, state);
    assert.ok(n > 50 && list.every(Number.isFinite), `${m}, ${state}`);
  }
});

test("it sets off as the old one and lands as the new one, from any to any", () => {
  for (const a of GRAINY) for (const b of GRAINY) {
    if (a === b) continue;
    const old = grains(a, 96), next = grains(b, 96), plan = pairs(old.list, old.n, next.list, next.n);
    const first = fly(plan, next.list, next.n, 0, 0);
    assert.deepEqual(drawn(plan.sent, first), drawn(old.list, old.n), `${a} to ${b}, setting off`);
    const last = fly(plan, next.list, next.n, 1, 0.016);
    assert.deepEqual(drawn(plan.sent, last), drawn(next.list, next.n), `${a} to ${b}, landing`);
  }
});

test("with more to fill, grains split; with fewer, they run together; none is left out", () => {
  for (const [m, n] of [[100, 340], [340, 100], [200, 200]]) {
    const plan = pairs(ball(m, 40), m, ball(n, 60), n);
    assert.equal(plan.many, Math.max(m, n));
    assert.equal(new Set(plan.from).size, m);
    assert.equal(new Set(plan.to).size, n);
  }
});

test("on the way they stay together: none flies off the ball", () => {
  const old = ball(500, 40), next = ball(300, 60), plan = pairs(old, 500, next, 300);
  for (let p = 0; p <= 1; p += 0.05) {
    const n = fly(plan, next, 300, p, 0.05);
    for (let i = 0; i < n; i++) assert.ok(Math.hypot(plan.sent[i * PER], plan.sent[i * PER + 1]) < 60 * 1.12, `at ${p.toFixed(2)}`);
  }
});

test("neighbours leave as neighbours: most go only a short way", () => {
  const n = 600, a = ball(n, 50), plan = pairs(a, n, ball(n, 50), n);
  let far = 0;
  for (let i = 0; i < plan.many; i++) if (Math.hypot(a[plan.from[i] * PER] - a[plan.to[i] * PER], a[plan.from[i] * PER + 1] - a[plan.to[i] * PER + 1]) > 10) far++;
  assert.ok(far < n * 0.05, `${far} went far`);
});

test("nothing to fly from or to is no trip at all", () => {
  assert.equal(pairs(new Float32Array(60), 10, ball(10, 5), 10).many, 0);
});
