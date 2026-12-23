/* One solid orb melting into another, checked without a browser: that two of
   them can share a shader without treading on each other's names, and that
   there's one for every two. How it looks can only be judged by eye. */

import { test } from "node:test";
import assert from "node:assert/strict";
import { BODIES, GRAINY, SOLID } from "./orb.js";
import { between, named } from "./orb-melt.js";

test("every orb is either grains or solid, and a solid one says what the card needs to melt it", () => {
  assert.deepEqual([...GRAINY, ...SOLID].sort(), Object.keys(BODIES).sort());
  for (const m of SOLID) {
    const { PART } = BODIES[m], body = BODIES[m].make(96);
    assert.ok(PART.pace > 0 && PART.pace <= 1 && /float goo\(vec3 p\)/.test(PART.goo), m);
    assert.ok(body.code.includes("#version 300 es") && typeof body.gives === "function", m);
  }
});

test("each goes by names of its own, down to the last one", () => {
  for (const m of SOLID) {
    const { own, code, shut, skin } = named(BODIES[m].PART, "a_");
    assert.ok(own.has("goo") && own.has("at_"), m);
    for (const n of own) assert.ok(!new RegExp(`\\b${n}\\b`).test((code + shut + skin).replace(/\/\*[\s\S]*?\*\//g, "")), `${m}: ${n} is still there`);
    if (BODIES[m].PART.loosens) assert.ok(own.has("loose"), m);
  }
});

test("there's a shader for every two, with the goo of both and nothing left unfilled", () => {
  for (const a of SOLID) for (const b of SOLID) {
    if (a === b) continue;
    const code = between(BODIES[a].PART, BODIES[b].PART);
    assert.ok(code.includes("float a_goo(vec3 p)") && code.includes("float b_goo(vec3 p)") && !/undefined|NaN|\[object/.test(code), `${a} and ${b}`);
    assert.equal(code.split("{").length, code.split("}").length);
  }
});
