import { test } from "node:test";
import assert from "node:assert/strict";
import { BODIES, ORB_STATES } from "./orb.js";
import { SURFACES, amounts, rows } from "./orb-surface.js";
import { drops, tone } from "./orb-drops.js";
import { bend, crowd, home, make, place } from "./orb-swarm.js";
import { pieces } from "./orb-shell.js";
import { shake, slip } from "./orb-math.js";

const only = (state) => Object.fromEntries(ORB_STATES.map((s) => [s, s === state ? 1 : 0]));
const REST = { M: 12, turn: 0, tm: 1, phase: 1, front: 0, lit: 1, lv: 0.5, born: 1, open: 1, poke: 0, pt: [0, 0], L: [-0.54, 0.6, 0.59], from: [0, -0.94, 0.33] };
const look = (state) => ({ ...REST, ...amounts(only(state)) });
const plain = { ...REST, ...amounts({}) };   // just a ball, lit
const goo = (k) => { const all = drops(k); return all.reduce((n, d) => n + d.size, 0) / all.length; };

test("six bodies, each with its layers and a maker", () => {
  assert.deepEqual(Object.keys(BODIES), ["swarm", "taffy", "spike", "shell", "bead", "lava"]);
  for (const b of Object.values(BODIES)) assert.ok(typeof b.make === "function" && b.layers.back >= 0 && Array.isArray(b.layers.goo));
  assert.deepEqual(Object.keys(SURFACES), ["bead", "lava"]);
});

const swarmed = (state, over = {}) => ({ state, t: 0, lv: 0, turn: 0, open: 1, voice: [0, -1], press: 0, finger: [0, 0, 1], ...over });

test("the swarm is one ball: no drop leaves it, in any state or on the way to one, however loud and with a pointer on it", () => {
  for (const size of [180, 72, 40]) {
    const body = make(size);
    let t = 0;
    for (const s of ["done", ...ORB_STATES, "listening", "error", "done"]) for (let i = 0; i < 90; i++) {
      t += 1 / 60;
      body.step(1 / 60, swarmed(s, { t, turn: t * 0.2, lv: Math.abs(Math.sin(t * 7)), press: i % 40 > 20 ? 1 : 0 }));
      for (const d of body.drops) assert.ok(Math.abs(Math.hypot(...d.at) - 1) < 1e-9 && d.size > 0 && d.size < 0.4, `${size} ${s}`);
    }
  }
});

test("the swarm's ball stays inside the frame, shaken as hard as it goes", () => {
  for (const state of ORB_STATES) for (let t = 0; t < 12; t += 0.13) for (let a = 0; a < 6.3; a += 0.1) {
    const [x, y] = bend(1.07 * Math.cos(a), 1.07 * Math.sin(a), { t, lv: 1, w: only(state) });
    assert.ok(Math.max(Math.abs(x), Math.abs(y)) * 1.06 < 1.35, `${state}: ${x}, ${y}`);
  }
});

test("thinking, the swarm's rows get mixed up and always line up again", () => {
  const drops = crowd(180), homes = drops.map((d) => home(d, 0)), k = swarmed("thinking");
  const off = (since) => Math.max(...drops.map((d) => { const [p] = place(d, k, since); return Math.min(...homes.map((h) => Math.hypot(p[0] - h[0], p[1] - h[1], p[2] - h[2]))); }));
  for (const cycle of [0, 1, 6]) { assert.ok(off(cycle * 2.7 + 2.2) < 1e-6); assert.ok(off(cycle * 2.7 + 0.8) > 0.1); }
});

test("listening, the swarm crowds to whichever side the voice is on", () => {
  const drops = crowd(180);
  for (const voice of [[1, 0], [-1, 0], [0, -1], [0, 1]]) {
    const side = drops.reduce((sum, d) => { const [p] = place(d, swarmed("listening", { voice }), 0); return sum + p[0] * voice[0] + p[1] * voice[1]; }, 0) / drops.length;
    assert.ok(side > 0.2, `${voice}: ${side}`);
  }
});

test("the shell's pieces meet edge to edge: together they're the whole ball", () => {
  for (const n of [10, 14, 18]) {
    const area = pieces(n).reduce((sum, { c, outline }) => sum + outline.reduce((a, p, i) => {
      const q = outline[(i + 1) % outline.length], cross = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
      const d = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
      return a + 2 * Math.atan2(d(c, cross), 1 + d(c, p) + d(p, q) + d(q, c));
    }, 0), 0);
    assert.ok(Math.abs(area - 4 * Math.PI) < 1e-6, `${n}: ${area}`);
  }
});

test("rows of goo: fewer on a small ball, never too few to turn or too many to see", () => {
  assert.deepEqual([16, 24, 40, 96, 180, 400].map(rows), [5, 6, 7, 11, 15, 15]);
});

test("goo gathers in the light when it's lighter than the page, and in the shade when it's darker", () => {
  const rest = plain, top = [-0.54, 0.6, 0.59], under = [0.54, -0.6, 0.59];
  assert.ok(tone(top, rest) > tone(under, rest));
  assert.ok(tone(top, { ...rest, lit: -1 }) < tone(under, { ...rest, lit: -1 }));
});

test("done has the most goo, and thinking less than a plain ball", () => {
  const by = Object.fromEntries(ORB_STATES.map((s) => [s, goo(look(s))]));
  assert.equal(Object.keys(by).sort((a, b) => by[b] - by[a])[0], "done");
  assert.ok(by.thinking < goo(plain));
});

test("the search's front is where the goo is, and wraps round the back without a seam", () => {
  const at = (a, front) => tone([Math.sin(a), 0, Math.cos(a)], { ...look("searching"), front });
  assert.ok(at(0.5, 0.5) > 1 && at(1.2, 0.5) < 0.2);
  assert.ok(Math.abs(at(-3, 3.2) - at(-3, 3.2 - 2 * Math.PI)) < 1e-9);
});

test("an error tries, again and again, and never closes", () => {
  let low = 2, high = 0;
  for (let t = 0.3; t < 40; t += 0.01) { low = Math.min(low, slip(t)); high = Math.max(high, slip(t)); assert.ok(Math.abs(slip(t + 0.001) - slip(t)) < 0.03, `it jumps at ${t}`); }
  assert.ok(low > 0.35 && low < 0.5 && high > 1 && high < 1.25, `${low} to ${high}`);
  assert.ok(shake(0.1) !== 0 && shake(0.6) === 0 && shake(9) === 0);
});

test("failed, it's done everywhere but one place", () => {
  /* Bead: a bare patch up to the right, even at the closest it comes */
  for (const open of [1, 0.42]) { const k = { ...look("error"), open }; assert.ok(tone([0.5, 0.42, 0.757], k) < 0.7 && tone([-0.5, -0.42, 0.757], k) > 1); }
  /* Lava: whole on top, a gap, and the glob under it */
  const k = { ...look("error"), hangs: true };
  assert.ok(tone([0, 0.6, 0.8], k) > 1 && tone([0, -0.16, 0.987], k) < 0.3 && tone([0, -0.66, 0.751], k) > 1);
  /* Swarm: the net, with a hole nothing big is in */
  const hole = [0.499, 0.419, 0.758], all = crowd(180), drops = all.map((d) => place(d, swarmed("error"), 0)), off = ([p]) => Math.acos(p[0] * hole[0] + p[1] * hole[1] + p[2] * hole[2]);
  assert.ok(drops.every((d) => off(d) > 0.4 || d[1] < 0.08));
  assert.ok(drops.every((d, i) => off(d) < 1.2 || Math.abs(d[1] - place(all[i], swarmed("done"), 0)[1]) < 0.01));
});
