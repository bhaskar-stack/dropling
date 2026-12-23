/* Persona's promises, checked without a browser: three figures that are one piece of goo, each state a pose of its
   own, a lone head when idle, and a person who keeps a readable face when the accent is black. */

import test from "node:test";
import assert from "node:assert/strict";

const { FIGURES, REST, held, personaKin, pose, wears } = await import("./persona.js");
const { MASCOT_STATES } = await import("./mascot.js");
const { light, tones } = await import("./creature.js");
const { STILLS } = await import("./persona-still.js");

const now = (more = {}) => ({ t: 0, lv: 0, hard: 0.5, gaze: [0, 0], glance: 0, ...more });

test("every figure has a pose of its own for every state, and a still to match", () => {
  for (const f of FIGURES) {
    assert.equal(new Set(MASCOT_STATES.map((s) => JSON.stringify(held(f, s)))).size, MASCOT_STATES.length, f);
    for (const s of MASCOT_STATES) {
      assert.equal(STILLS[f][s].length, 3);
      for (const d of STILLS[f][s]) assert.match(d, /^M-?[\d.]+ -?[\d.]+Q.*Z$/, `${f} ${s}`);
    }
  }
});

test("a pose only ever asks for numbers it has", () => {
  for (const f of FIGURES) for (const s of MASCOT_STATES) for (let t = 0; t < 6; t += 0.1) {
    for (const [k, v] of Object.entries(pose(f, s, now({ t, lv: 0.7, gaze: [1, -1], glance: 0.9 })))) assert.ok(k in REST && Number.isFinite(v), `${f} ${s}: ${k} at ${t}`);
  }
});

test("one can grow into another: they're made of the same numbers", () => {
  const all = FIGURES.map((f) => Object.keys(personaKin(f)).sort().join());
  assert.equal(new Set(all).size, 1);
  for (const f of FIGURES) assert.equal(personaKin(f).person + personaKin(f).mascot + personaKin(f).portrait, 1);
});

test("idle it's a lone head, at work it has a body, and a portrait never does", () => {
  for (const f of ["person", "mascot"]) for (const s of MASCOT_STATES) {
    assert.equal(held(f, s).body, s === "idle" ? 0 : 1, `${f} ${s}`);
    assert.equal(held(f, s, false).body + held(f, s, false).arm, 0, `${f} ${s}, just the head`);
  }
  for (const s of MASCOT_STATES) assert.equal(held("portrait", s).body, 0);
});

test("the body says what it's doing", () => {
  const hand = (s) => held("person", s);
  assert.ok(hand("listening").rhy > 0.1 && hand("listening").lhy < -0.6, "one hand up at its ear");
  assert.ok(Math.abs(hand("thinking").rhx) < 0.2 && hand("thinking").rhz > 0.3, "a hand in front, under its chin");
  assert.ok(hand("done").rhy > 0.1 && hand("done").lhy > 0.1, "both up");
  assert.equal(hand("error").melt, 1);
  assert.ok(hand("sleeping").y < -0.3 && hand("sleeping").smile < 0, "down, with its eyes shut");
  const loud = pose("person", "speaking", now({ lv: 1 })), quiet = pose("person", "speaking", now({ lv: 0 }));
  assert.ok(loud.rhy > quiet.rhy && loud.mouth > quiet.mouth, "its hands rise with the voice");
});

test("under a black accent the hair takes the black, and the face stays readable", () => {
  const c = tones([0.04, 0.04, 0.04], [1, 1, 1]), person = wears(c, 1), mascot = wears(c, 0);
  const ratio = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
  assert.deepEqual(mascot.ink, c.ink);
  assert.deepEqual(person.mane.slice(0, 3), c.ink);
  assert.ok(light(person.ink) > 0.5 && ratio(person.ink, person.dark) > 4.5);
  const blue = tones([0.2, 0.5, 0.96], [1, 1, 1]);
  assert.deepEqual(wears(blue, 1).ink, blue.ink);
});
