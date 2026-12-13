/* Persona's promises, checked without a browser: idle it's a lone head in
   the middle; at work a body drips out from under its chin into a broad
   neck and shoulders; every state has a face; the lids and lips make the
   moods; spikes only for a fright or an error. */

import { test } from "node:test";
import assert from "node:assert/strict";

const { personaFrame, personaStill, EYE_MOODS, MOUTHS, PERSONA_MOODS } = await import("./persona.js");
const { MASCOT_STATES } = await import("./mascot.js");

/* the box round a path's points */
const box = (d) => {
  const n = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  const xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2 === 1);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
};
const pose = (grow, over = {}) => personaFrame({
  grow, head: {}, eyes: [EYE_MOODS.open, EYE_MOODS.open], mouth: MOUTHS.idle, ...over,
});

test("idle, it's a lone head in the middle, with no body", () => {
  const p = pose(0), b = box(p.head);
  assert.equal(p.body, "");
  assert.ok(Math.abs((b.top + b.bottom) / 2 - 100) < 12, "the head sits in the middle");
});

test("the body drips out of the chin before it spreads, and ends broad", () => {
  const early = pose(0.2), full = pose(1);
  const eb = box(early.body), fb = box(full.body);
  assert.ok(eb.bottom < 200, "early on it's a drop hanging from the chin, not a body coming up from below");
  assert.ok(eb.top < early.chin[1], "its top is tucked up under the jaw, so it comes out of the head");
  assert.ok(fb.bottom > 200 && fb.right - fb.left > 180, "in the end, shoulders running off the bottom");
  assert.ok(box(full.head).top < box(early.head).top, "the head rises as the body grows");
});

test("the neck is broad, as wide as half the head", () => {
  const p = pose(1), head = box(p.head);
  /* the neck's narrowest: the body's width just below the chin */
  const neck = p.body.match(/M(-?[\d.]+),(-?[\d.]+)L(-?[\d.]+),/);
  assert.ok(neck);
  const w = Number(neck[3]) - Number(neck[1]);
  assert.ok(w >= (head.right - head.left) * 0.42, `neck ${w} against head ${head.right - head.left}`);
});

test("the head turns about the top of its neck", () => {
  const still = pose(1), turned = pose(1, { head: { tilt: 10 } });
  assert.ok(box(turned.head).left > box(still.head).left - 2 || box(turned.head).right > box(still.head).right);
  assert.ok(Math.abs(turned.chin[1] - still.chin[1]) < 3, "the chin barely moves; the crown swings");
});

test("lids make the moods: shut is a line, calm a slit, happy a crescent", () => {
  const h = (mood) => box(pose(0, { eyes: [EYE_MOODS[mood], EYE_MOODS[mood]] }).eyes[0]);
  const tall = (b) => b.bottom - b.top;
  assert.ok(tall(h("shut")) < 2.5, "shut");
  assert.ok(tall(h("calm")) < tall(h("open")) * 0.5, "calm");
  assert.ok(tall(h("happy")) < tall(h("open")) * 0.75, "happy");
  assert.ok(tall(h("wide")) > tall(h("open")), "wide");
});

test("the mouth parts when it speaks", () => {
  const shut = box(pose(0, { mouth: MOUTHS.idle }).mouth), open = box(pose(0, { mouth: { ...MOUTHS.speaking, open: 4 } }).mouth);
  assert.ok(open.bottom - open.top > shut.bottom - shut.top + 3);
});

test("every state has a face, drawn inside the box, and spikes only for an error", () => {
  for (const s of MASCOT_STATES) {
    assert.ok(EYE_MOODS[PERSONA_MOODS[s]] && MOUTHS[s], `${s} has a face`);
    const still = personaStill(s), b = box(still.head);
    const reach = Math.min(b.top, ...still.spikes.map((d) => d.y - d.r));
    assert.ok(b.left > 0 && b.right < 200 && reach > 0 && b.bottom < 200, `${s} fits`);
    assert.equal(still.spikes.length > 0, s === "error", `${s} spikes`);
  }
});

test("asleep, goo z's rise off it: born as drops, unfolded into Z's as they rise, thinned away at the top", () => {
  const h = (t) => personaFrame({ grow: 1, head: {}, eyes: [EYE_MOODS.shut, EYE_MOODS.shut], mouth: MOUTHS.sleeping, zzz: 1, t }).zzz;
  assert.equal(pose(1).zzz.length, 0, "awake: none");
  assert.equal(personaStill("sleeping").zzz.length, 3);
  assert.equal(personaStill("idle").zzz.length, 0);
  /* follow the first one through its rise: it climbs, grows, and its stroke ends at nothing */
  const at = (life) => h(life * 3300)[0];
  const tall = (z) => box(z.d).bottom - box(z.d).top;
  assert.ok(box(at(0.6).d).top < box(at(0.05).d).top - 10, "it rises");
  assert.ok(tall(at(0.6)) > tall(at(0.02)) * 3, "it unfolds from a drop into a Z");
  assert.ok(at(0.02).w > at(0.6).w, "a fat drop at birth, a thinner stroke as a letter");
  assert.ok(at(0.995).w < 0.3, "and it thins away");
  for (const z of h(1000)) assert.ok(box(z.d).top > -10, "they stay near the box");
});
