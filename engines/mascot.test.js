import test from "node:test";
import assert from "node:assert/strict";

const { MASCOT_STATES, MASCOT_WORDS, babble, held, mascotKin } = await import("./mascot.js");
const { PLAIN, REST, pose, tones } = await import("./creature.js");
const { STILLS } = await import("./mascot-still.js");

const now = (more = {}) => ({ t: 0, lv: 0, hard: 0.5, side: 1, up: 0, gaze: [0, 0], glance: 0, ...more });

test("every state has words, a pose of its own and a still to match", () => {
  const seen = new Set();
  for (const s of MASCOT_STATES) {
    assert.ok(MASCOT_WORDS[s], s);
    seen.add(JSON.stringify(held(s)));
    assert.equal(STILLS[s].length, 3, s);
    for (const d of STILLS[s]) assert.match(d, /^M[\d.]+ [\d.]+Q.*Z$/, s);
  }
  assert.equal(seen.size, MASCOT_STATES.length);
});

test("a pose only ever asks for numbers the creature has", () => {
  for (const s of MASCOT_STATES) for (let t = 0; t < 8; t += 0.05) {
    for (const [k, v] of Object.entries(pose(s, now({ t, lv: 0.7 })))) {
      assert.ok(k in REST, `${s}: ${k}`);
      assert.ok(Number.isFinite(v), `${s}: ${k} at ${t}`);
    }
  }
});

test("each state shows in the outline, not only the face", () => {
  assert.equal(held("listening").ear, 1);
  assert.ok(held("thinking").swirl > 0.8);
  assert.equal(held("done").arms, 1);
  assert.ok(held("error").melt > 0.9);
  assert.ok(held("sleeping").sy < 0.8 && held("sleeping").bubble > 0.1);
  assert.equal(held("speaking").talk, 1);
});

test("the ear is on the side the input is", () => {
  assert.ok(held("listening", "right").lean > 0);
  assert.ok(held("listening", "left").lean < 0);
});

test("done hops twice, lands, and lowers its arms", () => {
  let hops = 0, up = false;
  for (let t = 0; t < 6; t += 0.01) { const high = (pose("done", now({ t })).hop ?? 0) > 0; if (high && !up) hops++; up = high; }
  assert.equal(hops, 2);
  assert.equal(pose("done", now({ t: 5 })).arms, 0);
});

test("the harder it works, the more its curl winds", () => {
  assert.ok(pose("thinking", now({ hard: 1 })).swirl > pose("thinking", now({ hard: 0 })).swirl);
});

test("a seed always builds the same one, and the kit's own is the plain one", () => {
  assert.deepEqual(mascotKin("mascot"), PLAIN);
  assert.deepEqual(mascotKin("Pip"), mascotKin("Pip"));
  assert.notDeepEqual(mascotKin("Pip"), mascotKin("Fen"));
});

test("near black goo is lighter in the shade, any other colour darker", () => {
  const sum = (c) => c[0] + c[1] + c[2];
  const black = tones([0.04, 0.04, 0.04], [1, 1, 1]), blue = tones([0.23, 0.51, 0.96], [1, 1, 1]);
  assert.ok(sum(black.side) > sum(black.ink));
  assert.ok(sum(blue.side) < sum(blue.ink));
});

test("its babble stays between shut and wide open", () => {
  for (let t = 0; t < 9000; t += 13) { const v = babble(t, 1); assert.ok(v >= 0 && v <= 1); }
});
