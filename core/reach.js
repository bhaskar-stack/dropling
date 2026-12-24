/*
  Reach: a target stretches toward what you're carrying.

  The target is a shape plus a short chain of circles in the same goo layer.
  The chain points at the carried item and grows longer and thicker as it
  nears, until the two melt together; far away it wobbles a little, like a
  feeler. The filter melts the chain into one tapering arm.

  bridge() is the single-line variant from Best Seat: close in, the neck
  bridges all the way across; further out it's capped short and becomes a
  teardrop, so pulling away visibly snaps the bridge.
*/

import { reduced } from "./spring.js";
import { neck } from "./neck.js";
import { paintAttr } from "./paint.js";

/** Window Seat's numbers. */
export const REACH = Object.freeze({
  ARM: 4,             // circles in the chain
  RX: 21,             // the target's half-width: the arm starts at its edge
  RADIUS: 11.5,       // the first circle's radius; the chain tapers to half
  RANGE: 280,         // px at which the target starts to notice
  FADE_IN: 9,         // life's rate toward 1, per second
  FADE_OUT: 8,        // and toward 0
});

/**
 * Lay out one target's arm and return how near the carried item is
 * (0 far … 1 touching); scale the target itself by .8 + .2 * near.
 * @param {SVGCircleElement[]} circles
 * @param {{x: number, y: number}} from  the target's centre
 * @param {{x: number, y: number}} to    the carried item's centre
 * @param {object} [o]
 * @param {number} [o.life]    0…1, the target fading in or out
 * @param {number} [o.rx]
 * @param {number} [o.radius]
 * @param {number} [o.range]
 * @param {number} [o.t]       seconds, for the wobble
 * @param {number} [o.seed]    so neighbouring arms don't wobble in step
 * @param {boolean} [o.still]  pulled in: no arm, no wobble (a locked or dropped target)
 */
export function reach(circles, from, to, {
  life = 1, rx = REACH.RX, radius = REACH.RADIUS, range = REACH.RANGE,
  t = performance.now() / 1000, seed = 0, still = false,
} = {}) {
  const dx = to.x - from.x, dy = to.y - from.y, d = Math.hypot(dx, dy);
  const near = still ? 1 : Math.pow(clamp01(1 - d / range), 1.3);
  const ux = d > 1 ? dx / d : 0, uy = d > 1 ? dy / d : 0;
  const calm = still || reduced();                                  // reduced motion: no reach, no wobble
  const len = calm ? 0 : Math.min(d, (rx + 6) + Math.max(0, d - rx) * Math.pow(near, 1.25)) * life;
  const thick = life * Math.min(1, near * 2.2), n = circles.length;
  circles.forEach((c, j) => {
    const f = (j + 1) / n;
    const wob = calm ? 0 : Math.sin(t * 3.2 + seed + j * 0.9) * 3 * (1 - near) * f;
    paintAttr(c, "cx", (from.x + ux * len * f - uy * wob).toFixed(2));
    paintAttr(c, "cy", (from.y + uy * len * f + ux * wob).toFixed(2));
    paintAttr(c, "r", Math.max(0, radius * (1 - 0.5 * f) * thick).toFixed(2));
  });
  return near;
}

/**
 * Ease a target's life toward what's wanted, at the reach's fade rates.
 * Drop the target once it's unwanted and life < 0.02.
 * @param {number} life
 * @param {number} want  0 or 1
 * @param {number} dt    seconds
 */
export function fadeLife(life, want, dt) {
  return life + (want - life) * Math.min(1, dt * (want ? REACH.FADE_IN : REACH.FADE_OUT));
}

/** Best Seat's numbers. */
export const BRIDGE = Object.freeze({
  NEAR: 40,           // within this, the neck bridges all the way
  CAP: 24,            // beyond it, the reach stops here: a teardrop
  WIDTH: 5.5,         // the bridge's width
});

/**
 * The single-neck reach: a bridge when close, a teardrop that snaps when far.
 * @param {SVGLineElement} line
 * @param {{x: number, y: number}} from
 * @param {{x: number, y: number}} to
 * @param {object} [o]
 * @param {number} [o.amount]  0…1, a spring that rises while something is carried
 * @param {number} [o.scale]   the target's own scale
 */
export function bridge(line, from, to, { amount = 1, scale = 1 } = {}) {
  const dx = to.x - from.x, dy = to.y - from.y, d = Math.hypot(dx, dy) || 1;
  const near = d < BRIDGE.NEAR;
  const len = (near ? d : Math.min(d * 0.55, BRIDGE.CAP)) * amount * scale;
  const wid = (near ? BRIDGE.WIDTH : 6 - Math.min(1.5, (d - BRIDGE.NEAR) / 60)) * amount * Math.min(1, scale);
  neck(line, from, { x: from.x + dx / d * len, y: from.y + dy / d * len }, reduced() ? 0 : wid);
  return near;
}

const clamp01 = (x) => Math.max(0, Math.min(1, x));
