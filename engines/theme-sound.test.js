import test from "node:test";
import assert from "node:assert/strict";

const { GLOW, PLOP, themeSound } = await import("./theme-sound.js");

test("a theme's sound is soft, within hearing, and over with the reveal", () => {
  for (const [set, long] of [[GLOW, 1.15], [PLOP, 0.72]]) for (const bubbles of Object.values(set)) for (const b of bubbles) {
    assert.ok(b.at + b.for <= long, `${b.at} goes on`);
    assert.ok(b.loud > 0 && b.loud <= 0.5);
    for (const f of [b.from, b.to]) assert.ok(f > 60 && f < 4000);
  }
});

test("light goes up and dark comes down", () => {
  for (const set of [GLOW, PLOP]) {
    const own = (bubbles) => bubbles.filter((b) => b.for > 0.15);   // all but the touch, which falls in both
    assert.ok(own(set.light).length && own(set.light).every((b) => b.to > b.from));
    assert.ok(own(set.dark).length && own(set.dark).every((b) => b.to < b.from));
  }
});

test("nothing is heard unless it's asked for", () => {
  assert.equal(themeSound("dark", false), undefined);
  assert.equal(themeSound("dark", 0), undefined);
  assert.equal(typeof themeSound("dark", 0.5), "function");
});
