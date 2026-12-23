/* One character melting into another, checked without a browser: that any two can share a shader without treading on
   each other's names, and that only one that has just left, from about the same spot, is carried on from. How it looks
   can only be judged by eye. */

import test from "node:test";
import assert from "node:assert/strict";

const { MELTS, between, leave, named, take } = await import("./character-melt.js");
const { PLAIN, REST, seeCreature, tones } = await import("./creature.js");
const { blobKin, seeBlob } = await import("./blob.js");
const { held, personaKin, seePersona } = await import("./persona.js");

const look = { t: 0, lv: 0, lid: 1, spin: 0, breath: 0, side: 1, turn: [0, 0, 0], small: 0, tones: tones([0, 0, 0], [1, 1, 1]), floor: "#000" };
const ALL = {
  mascot: seeCreature(300, REST, { ...look, kin: PLAIN }),
  blob: seeBlob(300, REST, { ...look, kin: blobKin("Ada").kin }),
  persona: seePersona(300, held("person", "idle"), { ...look, kin: personaKin("person") }),
};

test("each goes by names of its own, and has everything the melt asks it for", () => {
  for (const [who, is] of Object.entries(ALL)) {
    const { own, code } = named(is.fragment, "a_");
    for (const n of ["goo", "under", "gloss", "folds", "dress", "ink", "mid", "side", "glint"]) assert.ok(own.has(n), `${who}: ${n}`);
    for (const n of own) assert.ok(!new RegExp(`(?<!\\.)\\b${n}\\b`).test(code), `${who}: ${n} is still there`);
    /* and everything it's told is something it has asked to be told, bar what only its own drawing needs */
    for (const n of Object.keys(is.set)) assert.ok(own.has(n), `${who}: ${n} isn't declared`);
  }
});

test("there's a shader for every two, with nothing left unfilled", () => {
  for (const a in ALL) for (const b in ALL) {
    if (a === b) continue;
    const code = between(ALL[a].fragment, ALL[b].fragment);
    assert.ok(/float a_goo\(/.test(code) && /float b_goo\(/.test(code) && !/undefined|\$\{/.test(code), `${a} to ${b}`);
    assert.equal(code.match(/void main\(\)/g)?.length, 1);
  }
});

test("only one that has just gone, from about the same spot and about as big, is carried on from", async () => {
  const box = (x, width) => /** @type {any} */ ({ x, y: 0, width, height: width }), is = ALL.mascot;
  leave({ is, box: box(0, 360) });
  assert.equal(take(box(600, 340)), null, "somewhere else");
  assert.equal(take(box(130, 100)), null, "much smaller");
  assert.equal(take(box(10, 340))?.from.is, is);
  assert.equal(take(box(10, 340)), null, "and only once");
  leave({ is, box: box(0, 360) });
  await new Promise((r) => setTimeout(r, 180));
  assert.equal(take(box(10, 340)), null, "too long ago");
});

test("it takes as long as a goo orb does", async () => {
  assert.equal(MELTS, (await import("./orb-melt.js")).MELTS);
});
