import { test } from "node:test";
import assert from "node:assert/strict";
import { BODIES, ORB_STATES } from "./orb.js";
import * as bead from "./orb-bead.js";
import * as lava from "./orb-lava.js";
import { EYE, flock, make, place } from "./orb-swarm.js";
import { make as shell, plates, rings } from "./orb-shell.js";
import { eaten, gulp, plain, sown, woven } from "./orb-taffy.js";
import { shake, slip, spread } from "./orb-math.js";

test("six bodies, each with its layers and a maker", () => {
  assert.deepEqual(Object.keys(BODIES), ["swarm", "taffy", "spike", "shell", "bead", "lava"]);
  for (const b of Object.values(BODIES)) assert.ok(typeof b.make === "function" && b.layers.back >= 0 && Array.isArray(b.layers.goo));
});

const swarmed = (state, over = {}) => ({ state, t: 0, lv: 0, turn: 0, open: 1, voice: [0, -1], press: 0, finger: [0, 0, 1], ...over });
const where = (d, k, put = place) => { const out = [0, 0, 0]; put(d, k, out); return out; };
const angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));

test("the swarm is one ball: every grain is on it or thrown just off it, in any state or on the way to one, and never out of the frame", () => {
  for (const size of [180, 44]) {
    const body = make(size);
    let t = 0;
    for (const s of ["done", ...ORB_STATES, "listening", "error", "done"]) for (let i = 0; i < 45; i++) {
      t += 1 / 60;
      body.step(1 / 60, swarmed(s, { t, turn: t * 0.2, lv: Math.abs(Math.sin(t * 7)), press: i % 40 > 20 ? 1 : 0 }));
      for (let j = 0; j < body.grains.length; j++) {
        assert.ok(Math.abs(Math.hypot(body.at[j * 3], body.at[j * 3 + 1], body.at[j * 3 + 2]) - 1) < 1e-5, `${size} ${s}`);
        assert.ok(body.far[j] > 0.9 && body.far[j] * 1.07 * 1.02 < 1.35, `${size} ${s}: ${body.far[j]}`);
      }
    }
  }
});

test("two frames at the same instant leave the swarm where it was", () => {
  const body = make(44), k = swarmed("thinking");
  body.step(1 / 60, k); body.step(1 / 60, k);
  const was = [...body.at];
  body.step(0, { ...k, t: 9 });
  assert.deepEqual([...body.at], was);
  body.step(1 / 60, { ...k, t: 9 });
  assert.ok(body.at.every(Number.isFinite));
});

test("thinking, the swarm bunches up; done, it's even", () => {
  const all = flock(180);
  /* how many grains each patch of the ball has, and how far that is from the same for all */
  const uneven = (state) => {
    const spots = flock(20).map((d) => d.home), n = spots.map(() => 0);
    for (const d of all) { const p = where(d, swarmed(state)); spots.forEach((s, i) => { if (angle(p, s) < 0.25) n[i]++; }); }
    const mean = n.reduce((a, b) => a + b) / n.length;
    return Math.sqrt(n.reduce((a, b) => a + (b - mean) ** 2, 0) / n.length) / mean;
  };
  assert.ok(uneven("thinking") > 0.5 && uneven("done") < 0.12, `${uneven("thinking")}, ${uneven("done")}`);
});

test("listening, the swarm crowds to whichever side the voice is on", () => {
  const all = flock(180);
  for (const voice of [[1, 0], [-1, 0], [0, -1], [0, 1]]) {
    const side = all.reduce((sum, d) => { const p = where(d, swarmed("listening", { voice })); return sum + p[0] * voice[0] + p[1] * voice[1]; }, 0) / all.length;
    assert.ok(side > 0.2, `${voice}: ${side}`);
  }
});

test("the shell's plates leave no hole and never overlap: every grain is on its own plate, and each plate is ringed right up to its seam", () => {
  const d = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  for (const n of [9, 15, 22]) {
    const all = plates(n);
    for (const p of all) {
      const grains = rings(p, 0.05, 0.048);
      assert.ok(grains.length > 8, `${n}: only ${grains.length} grains`);
      for (const { q } of grains) {
        assert.ok(Math.abs(Math.hypot(...q) - 1) < 1e-6);
        const own = d(q, p.c);
        for (const o of all) assert.ok(d(q, o.c) <= own + 1e-6, `${n}: a grain is on its neighbour`);
      }
    }
    /* anywhere on the ball is on some plate, and never far from a grain of it */
    const grains = all.flatMap((p) => rings(p, 0.05, 0.048));
    for (let i = 0; i < 400; i++) { const at = spread(i, 400), near = Math.max(...grains.map(({ q }) => d(q, at))); assert.ok(Math.acos(Math.min(1, near)) < 0.17, `${n}: a hole ${Math.acos(near)} wide`); }
  }
});

test("however loud it gets, and with a pointer on it, no plate of the shell is thrown out of the frame", () => {
  const nothing = new Proxy({}, { get: (t, key) => t[key] ?? (() => {}), set: () => true }), was = globalThis.document;
  globalThis.document = /** @type {any} */ ({ createElement: () => ({ getContext: () => null, addEventListener() {} }) });
  try {
    for (const size of [200, 44]) for (const press of [0, 1]) for (const state of ORB_STATES) {
      const body = shell(size), s = size / 2.7, w = Object.fromEntries(ORB_STATES.map((o) => [o, +(o === state)]));
      for (let i = 0; i < 160; i++) {
        const a = i / 12, k = { ...swarmed(state, { t: i / 12, turn: i / 40, lv: 1, open: 1.2, press, voice: [Math.cos(a), Math.sin(a)], finger: [0.3, 0.2, 0.93] }), w, born: 1, lit: 1, ink: "#fff" };
        body.step(0.1, k); body.draw(nothing, null, s, k, size * 2);
      }
      const far = body.sent.reduce((m, v, i) => (i % 6 < 2 ? Math.max(m, Math.abs(v)) : m), 0) / s;
      assert.ok(far < 1.35, `${state} at ${size}${press ? ", pressed" : ""}: ${far}`);
    }
  } finally { globalThis.document = was; }
});

test("taffy's cloth covers the whole ball, with no hole and no pile, at any size", () => {
  for (const size of [320, 180, 44, 24]) {
    const cloth = woven(size), n = cloth.length / 3, even = Math.sqrt((4 * Math.PI) / n);
    for (let i = 0; i < 300; i++) {
      const at = spread(i, 300);
      let near = -1;
      for (let j = 0; j < cloth.length; j += 3) near = Math.max(near, at[0] * cloth[j] + at[1] * cloth[j + 1] + at[2] * cloth[j + 2]);
      assert.ok(Math.acos(Math.min(1, near)) < even * 1.1, `${size}: ${Math.acos(near)} to the nearest grain, usually ${even}`);
    }
  }
});

test("taffy's pleats stay in the frame and never fold through the middle, however loud it gets", () => {
  for (const state of ORB_STATES) for (const press of [0, 1]) for (let f = 0; f < 40; f++) {
    const w = Object.fromEntries(ORB_STATES.map((o) => [o, +(o === state)])), k = { ...swarmed(state, { t: f / 6, lv: 1, open: 1.2, press }), w, pt: [0.2, 0.1] };
    const at = { fine: 1, inward: f / 7, outward: f / 5, sweep: f / 13, flow: f / 9, from: [0, -0.94, 0.33] };
    for (let i = 0; i < 400; i++) { const r = 0.97 + plain(spread(i, 400), k, at); assert.ok(r > 0.3 && r < 1.3, `${state}: ${r}`); }
  }
});

test("taffy can eat itself for ever: no jump where the loop meets, and the seeds still meet when they've gone round", () => {
  const a = gulp(4.8 - 1e-6), b = gulp(4.8);
  for (const key of ["fold", "gone", "throat", "swell"]) assert.ok(Math.abs(a[key] - b[key]) < 0.01, `${key}: ${a[key]} then ${b[key]}`);
  for (const size of [320, 180, 44, 24]) {
    const n = woven(size).length / 3, [seeds, stride] = sown(n), turn = seeds * ((Math.sqrt(5) - 1) / 2);
    assert.ok(seeds > n * 0.95 && Math.abs(turn - stride) < 0.05, `${size}: ${seeds} of ${n}, ${turn - stride} out`);
  }
});

test("taffy swallowing itself stays in the frame, and never comes out through its own back", () => {
  const seeds = sown(2000);
  for (let v = 0; v < 9.6; v += 0.06) {
    const now = gulp(v);
    for (let i = 0; i < seeds[0]; i += 7) {
      const { at, inside } = eaten(i, seeds, now), far = Math.hypot(...at) * now.swell;
      assert.ok(far < 1.25 && (!inside || far < 1.12), `${v}: ${far}`);
    }
  }
});

test("a bead never leaves its thread: every thread is a whole ring, unbroken all the way round, but for the ones that snap in an error", () => {
  for (const size of [180, 44, 24]) for (const state of ORB_STATES) {
    const beads = bead.strung(size), k = swarmed(state, { t: 2, lv: 0.6 });
    let snapped = 0;
    for (let l = 0; l < bead.threads(size); l++) {
      const on = beads.filter((d) => d.l === l).map((d) => where(d, k, bead.place));
      for (const p of on) assert.ok(Math.abs(Math.hypot(...p) - 1) < 1e-6);
      /* the widest step from one bead to the next, against the usual one */
      const steps = on.map((p, i) => angle(p, on[(i + 1) % on.length])), usual = steps.reduce((a, b) => a + b) / steps.length;
      if (Math.max(...steps) > usual * 3.5) snapped++;
    }
    assert.ok(state === "error" ? snapped >= 2 && snapped < bead.threads(size) / 2 : snapped === 0, `${size} ${state}: ${snapped}`);
  }
});

test("Bead's states lie differently enough to tell from a still", () => {
  /* the ball in patches, and how much of the front of it each state covers: every two states differ over a good part of it */
  const spots = flock(44).map((d) => d.home).filter((p) => p[2] > 0.2), beads = bead.strung(180);
  const seen = Object.fromEntries(ORB_STATES.map((s) => { const k = swarmed(s, { t: 1.6, lv: 0.55, turn: 0.35 }), at = beads.map((d) => where(d, k, bead.place)); return [s, spots.map((p) => Math.min(40, at.filter((q) => angle(p, q) < 0.14).length))]; }));
  for (const a of ORB_STATES) for (const b of ORB_STATES) if (a < b) {
    const apart = spots.reduce((sum, _, i) => sum + Math.abs(seen[a][i] - seen[b][i]), 0) / spots.reduce((sum, _, i) => sum + seen[a][i] + seen[b][i], 0);
    assert.ok(apart > 0.12, `${a} and ${b}: ${apart.toFixed(2)}`);
  }
});

test("Bead's threads move smoothly: none is ever thrown across the ball as it swings about", () => {
  const beads = bead.strung(44).filter((_, i) => i % 5 === 0);
  for (const s of ORB_STATES) {
    let was = null;
    for (let i = 0; i < 60 * 60; i += 2) {
      const now = beads.map((d) => where(d, swarmed(s, { t: i / 60, turn: i * 0.002, lv: 0.5, voice: [Math.cos(i * 0.004), Math.sin(i * 0.004)] }), bead.place));
      if (was) now.forEach((p, j) => assert.ok(angle(p, was[j]) < 0.35, `${s} at ${(i / 60).toFixed(1)}: ${angle(p, was[j]).toFixed(2)}`));
      was = now;
    }
  }
});

test("Bead stays in its frame, whatever it's doing and on the way there", () => {
  for (const size of [180, 44]) {
    const body = bead.make(size);
    let t = 0;
    for (const s of ["done", ...ORB_STATES, "listening", "error", "done"]) for (let i = 0; i < 45; i++) {
      t += 1 / 60;
      body.step(1 / 60, swarmed(s, { t, turn: t * 0.2, lv: Math.abs(Math.sin(t * 7)), press: i % 40 > 20 ? 1 : 0 }));
      for (let j = 0; j < body.beads.length; j++) assert.ok(Math.abs(Math.hypot(body.at[j * 3], body.at[j * 3 + 1], body.at[j * 3 + 2]) - 1) < 1e-5 && body.far[j] > 0.8 && body.far[j] * 1.07 * 1.02 < 1.35, `${size} ${s}: ${body.far[j]}`);
    }
  }
});

const poured = (state, over = {}) => { const at = lava.globs(swarmed(state, over), new Float32Array(lava.GLOBS * 4)); return Array.from({ length: lava.GLOBS }, (_, i) => [...at.subarray(i * 4, i * 4 + 4)]); };

test("the lava never leaves its glass", () => {
  for (const s of ORB_STATES) for (let t = 0; t < 40; t += 0.13) for (const lv of [0, 1]) for (const open of [0.42, 1.2])
    for (const [x, y, z, r] of poured(s, { t, lv, open, turn: t * 0.3, voice: [Math.cos(t), Math.sin(t)] })) assert.ok(r >= 0 && Math.hypot(x, y, z) + r < 1.14, `${s} at ${t}: ${Math.hypot(x, y, z) + r}`);
});

test("listening, the lava pools on the side the voice is on", () => {
  for (const voice of [[1, 0], [-1, 0], [0, -1], [0, 1]]) { const [x, y, , r] = poured("listening", { voice })[0]; assert.ok(x * voice[0] + y * voice[1] > 0.3 && r >= 0.5); }
});

test("speaking, the lava is up to the right and small globs leave it, further and further off", () => {
  const [big, ...small] = poured("speaking", { run: 0.4 }), later = poured("speaking", { run: 0.42 }).slice(1);
  assert.ok(big[0] > 0.15 && big[1] > 0.15 && big[3] > 0.45);
  const off = (g) => Math.hypot(g[0] - big[0], g[1] - big[1]);
  assert.ok(small.filter((g, i) => off(later[i]) > off(g)).length >= 5);
});

test("no glob is ever seen to jump across the glass, however long it listens or speaks", () => {
  for (const s of ["listening", "speaking"]) {
    const body = lava.make(44);
    let was = null;
    for (let i = 0; i < 60 * 40; i++) {
      const t = i / 60;
      body.step(1 / 60, { ...swarmed(s, { t, lv: Math.abs(Math.sin(t * 6)) }), w: { [s]: 1 } });
      if (was) for (let o = 0; o < was.length; o += 4) if (was[o + 3] > 0.03) assert.ok(Math.hypot(body.globs[o] - was[o], body.globs[o + 1] - was[o + 1], body.globs[o + 2] - was[o + 2]) < 0.04, `${s}, glob ${o / 4} at ${t.toFixed(2)}`);
      was = [...body.globs];
    }
  }
});

test("an error tries, again and again, and never closes", () => {
  let low = 2, high = 0;
  for (let t = 0.3; t < 40; t += 0.01) { low = Math.min(low, slip(t)); high = Math.max(high, slip(t)); assert.ok(Math.abs(slip(t + 0.001) - slip(t)) < 0.03, `it jumps at ${t}`); }
  assert.ok(low > 0.35 && low < 0.5 && high > 1 && high < 1.25, `${low} to ${high}`);
  assert.ok(shake(0.1) !== 0 && shake(0.6) === 0 && shake(9) === 0);
});

test("failed, it's done everywhere but one place", () => {
  /* Lava: one glob off on its own. It touches the rest when it's hauled in, and is clear of them when it springs away */
  const off = (open) => { const [a, b] = poured("error", { open }); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) - a[3] - b[3]; };
  assert.ok(off(0.42) < 0.03 && off(1) > 0.1, `${off(0.42)}, ${off(1)}`);
  /* Swarm: the spiral, with its eye open: hardly a grain in it, though the rest is as it is when it's done */
  for (const size of [180, 44]) {
    const all = flock(size), inside = (state, open) => all.filter((d) => angle(where(d, swarmed(state, { open })), EYE) < 0.4).length;
    assert.ok(inside("error", 1) < inside("done", 1) * 0.2, `${size}: ${inside("error", 1)} of ${inside("done", 1)}`);
    assert.ok(inside("error", 0.42) < inside("done", 1) * 0.75, `${size}, strained: ${inside("error", 0.42)} of ${inside("done", 1)}`);
  }
});
