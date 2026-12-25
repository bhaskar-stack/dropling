import test from "node:test";
import assert from "node:assert/strict";

const { SAYS, note, pitch } = await import("./voice.js");
const { HEARD, MASCOT_STATES } = await import("./mascot.js");

test("a creature's note is its own, deeper the bigger it is, and in tune with the rest", () => {
  assert.equal(pitch("Ada", 48), pitch("Ada", 48));
  assert.equal(pitch("mascot", 96), 1);
  assert.ok(new Set(["Ada", "Gus", "Rae", "Kit", "Uma", "Pip", "Bea"].map((s) => pitch(s, 48))).size > 2);
  for (let size = 16; size < 400; size += 8) assert.ok(pitch("Ada", size + 8) <= pitch("Ada", size));
  const five = Array.from({ length: 40 }, (_, i) => note(i - 20));
  for (const s of ["Ada", "Gus", "Rae"]) for (const size of [16, 48, 260]) assert.ok(five.some((n) => Math.abs(n - pitch(s, size)) < 1e-9));
});

test("everything it says is short, soft and within hearing", () => {
  for (const [what, says] of Object.entries(SAYS)) for (const up of [0, 4]) for (const b of says(up)) {
    assert.ok(b.at + b.for < 1.1, `${what} goes on`);
    assert.ok(b.loud > 0 && b.loud <= 0.5, `${what} is loud`);
    for (const f of [b.from, b.to]) for (const k of [pitch("Ada", 400), pitch("Ada", 16)]) assert.ok(f * k > 25 && f * k < 9000, `${what} at ${f * k} Hz`);
  }
});

test("poked again and again, it goes up a step each time", () => {
  const top = (up) => SAYS.poke(up)[1].to;
  for (let i = 0; i < 4; i++) assert.ok(top(i + 1) > top(i));
});

test("only done and error are heard, and never two things at once", () => {
  assert.deepEqual(MASCOT_STATES.filter((s) => HEARD[s]), ["done", "error"]);
  for (const all of Object.values(HEARD)) all.reduce((was, [at]) => { assert.ok(at > was); return at; }, 0);
});
