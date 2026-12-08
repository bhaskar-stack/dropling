/*
  Lifecycle: how an item joins a group, leaves it, and how a group settles.

  bud      one is added: it starts as a small drop on the end of the group
           and swells out to full size (spawn it where the last item is, then
           spring it to its place, and it reads as budding off its neighbour)
  melt     one is removed: it slides back onto its neighbour and shrinks into
           it before it goes, the reverse of a bud
  pop      the group splits back into items after a drop, with a pop that
           ripples along it
  growIn   items appear one after another, out of the first
  swallow  a target takes the drop: it swells for a beat, then shrinks away
           under what landed on it
  pulse    a short swell of the whole group's goo, to mark a change

  An item is anything with x, y and pop springs ({ x, y, pop }); pop is its size,
  1 when whole. Timers come back as cancel functions so an engine can clear
  them when it's unmounted.
*/

import { reduced } from "./spring.js";

/** Window Seat's numbers. */
export const LIFE = Object.freeze({
  BUD_FROM: 0.2,      // a bud starts at a fifth of its size
  MELT_TO: 0.15,      // a melting item shrinks to this as it slides home
  MELT_MS: 320,       // then it's removed
  POP_KICK: 6,        // the first item's pop after a drop…
  POP_RIPPLE: 1.5,    // …and each one after it a little more, so it ripples
  GROW_IN_STAGGER_MS: 70,
  SWALLOW_MS: 460,
  PULSE_PEAK: 0.55,   // how far the group's goo swells on a pulse
  PULSE_MS: 170,
});

/** @typedef {{ x: import("./spring.js").Spring, y: import("./spring.js").Spring, pop: import("./spring.js").Spring }} Item */

/** @param {Item} item */
export function bud(item) {
  item.pop.jump(LIFE.BUD_FROM);
  item.pop.set(1);
}

/**
 * Slide onto the neighbour, shrink, then call gone (at once under reduced motion).
 * @param {Item} item
 * @param {Item} into
 * @param {() => void} gone
 * @param {number} [ms]
 * @returns {() => void} cancel
 */
export function melt(item, into, gone, ms = LIFE.MELT_MS) {
  if (reduced()) { gone(); return () => {}; }
  item.x.set(into.x.target);
  item.y.set(into.y.target);
  item.pop.set(LIFE.MELT_TO);
  const id = setTimeout(gone, ms);
  return () => clearTimeout(id);
}

/**
 * The split after a drop: a pop that ripples down the group.
 * @param {Item[]} items
 * @param {number} [kick]  the first item's push
 * @param {number} [ripple] added for each item after it
 */
export function pop(items, kick = LIFE.POP_KICK, ripple = LIFE.POP_RIPPLE) {
  items.forEach((item, i) => item.pop.kick(kick + i * ripple));
}

/**
 * Grow items in one after another.
 * @param {Item[]} items
 * @param {number} [staggerMs]
 * @returns {() => void} cancel
 */
export function growIn(items, staggerMs = LIFE.GROW_IN_STAGGER_MS) {
  if (reduced()) { items.forEach((item) => item.pop.jump(1)); return () => {}; }
  const ids = items.map((item, i) => {
    item.pop.jump(0);
    return setTimeout(() => item.pop.set(1), i * staggerMs);
  });
  return () => ids.forEach(clearTimeout);
}

const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);

/**
 * A swallowing target's scale at progress p (0…1 over LIFE.SWALLOW_MS):
 * up to 1.1 in the first quarter, then down to nothing under the drop.
 * @param {number} p
 */
export function swallowScale(p) {
  return p < 0.25 ? 1 + p * 0.4 : 1.1 * (1 - easeOutCubic((p - 0.25) / 0.75));
}

/**
 * Swell a group's goo for a beat, then let it go, unless hold() says it's
 * being carried (then whatever's carrying it lets it go).
 * @param {import("./spring.js").Spring} grow
 * @param {() => boolean} [hold]
 * @returns {() => void} cancel
 */
export function pulse(grow, hold = () => false) {
  if (reduced()) return () => {};
  grow.set(LIFE.PULSE_PEAK);
  const id = setTimeout(() => { if (!hold()) grow.set(0); }, LIFE.PULSE_MS);
  return () => clearTimeout(id);
}

/** Below this share of itself, a shape that's letting go is drawn as gone. */
export const LET_GO_CUT = 0.2;

/**
 * How much of a shape that's letting go is still there, from the spring that
 * melts it (its share, 1 down to 0). A spring spends its last fifth crawling
 * to zero, and a droplet that hangs on that long reads as stuck rather than
 * melting. So it's drawn as gone once its share is down to a fifth, and the
 * rest is stretched to fill 1 to 0: the stretch at the start is untouched,
 * and the leftover vanishes about as the shape that left lands.
 * @param {number} share
 */
export function letGoShare(share) {
  return Math.max(0, (share - LET_GO_CUT) / (1 - LET_GO_CUT));
}
