/*
  Add to Cart: the item flies into the cart, which swallows it.

  Press the button and a drop of its ink pulls out of it on a neck, lets go,
  and is tossed on an arc across the page to the cart, shrinking as it goes.
  At the cart it lands in a swell of ink that the cart gulps down, squashing
  and wobbling back out, and then the count changes (the shell pops it).
  Several presses in a row send several drops, one after another.

  The flight is drawn in its own goo layer, fixed over the page, so the drop
  can cross anything between the button and the cart. Positions are read
  every frame, so a page that scrolls or reflows mid-flight still lands.

    const { api } = mount(button, addToCart, { cart: () => cartEl, onLand: () => setCount((n) => n + 1) });
    api.fly();              // on press
*/

import { spring, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { neck } from "../core/neck.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";

const FLY_MS = 620;           // button to cart: long enough to follow, short enough to not wait on
const LET_GO_AT = 0.16;       // how far into the flight the neck back to the button snaps
const ARC = 0.32;             // how high the arc rises, as a share of the distance
const ARC_MIN_PX = 70;
const DROP = 0.5;             // the drop's radius at the start, as a share of the button's height
const DROP_END_PX = 7;        // and as it reaches the cart
const SWELL_KICK = 260;       // the swell at the cart as the drop lands, in px per second
const GULP_KICK = 3.2;        // the cart's gulp, in squash per second
const SQUASH = 0.6;           // how much a gulp widens (and flattens) the cart, per unit of squash: about 9% at its deepest
/* the cart squashing and wobbling back */
const GULP = { stiffness: 420, damping: 11 };
/* the swell of ink at the cart, gone in a blink */
const SWELL = { stiffness: 300, damping: 20 };
/* a drop in flight against its button and the cart: soft where they join */
const FLY_GOO = { blur: 5, alpha: 22, bias: -9, crisp: true, region: [30, 30] };

const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/**
 * @param {HTMLElement} button  @param {import("../core/mount.js").Scope} scope
 * @param {{ cart: () => HTMLElement | null, onLand?: () => void, prefix?: string }} options
 */
export function addToCart(button, scope, { cart, onLand, prefix = "gk-add-to-cart" }) {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", `${prefix}-flight`);
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = "<g><rect/><circle/></g>";
  scope.append(document.body, svg);
  const ink = /** @type {SVGGElement} */ (svg.firstChild);
  ink.setAttribute("filter", ensureGooFilter(`${prefix}-filter`, FLY_GOO));
  const [base, swellDot] = /** @type {[SVGRectElement, SVGCircleElement]} */ (/** @type {unknown} */ ([...ink.children]));

  const gulp = spring(0, GULP), swell = spring(0, SWELL);
  /** @type {{ at: number, dot: SVGCircleElement, line: SVGLineElement, landed: boolean }[]} */
  let drops = [];
  let ticking = false;

  const box = (el) => el.getBoundingClientRect();
  function paint(now) {
    const b = box(button), c = cart();
    const cb = c ? box(c) : null;
    const from = { x: b.left + b.width / 2, y: b.top + b.height / 2 };
    const to = cb ? { x: cb.left + cb.width / 2, y: cb.top + cb.height / 2 } : from;
    // a copy of the button under the first moment of each flight, so the drop pulls out of the button itself
    const pulling = drops.some((d) => (now - d.at) / FLY_MS < LET_GO_AT);
    paintAttr(base, "x", b.left.toFixed(1)); paintAttr(base, "y", b.top.toFixed(1));
    paintAttr(base, "width", pulling ? b.width.toFixed(1) : "0"); paintAttr(base, "height", b.height.toFixed(1));
    paintAttr(base, "rx", parseFloat(getComputedStyle(button).borderTopLeftRadius).toString() || "12");
    for (const d of drops) {
      const t = Math.min(1, (now - d.at) / FLY_MS), e = ease(t);
      const lift = Math.max(ARC_MIN_PX, Math.hypot(to.x - from.x, to.y - from.y) * ARC);
      const mid = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - lift };
      // a quadratic arc: up and over, falling into the cart
      const x = (1 - e) ** 2 * from.x + 2 * (1 - e) * e * mid.x + e * e * to.x;
      const y = (1 - e) ** 2 * from.y + 2 * (1 - e) * e * mid.y + e * e * to.y;
      const r = b.height * DROP + (DROP_END_PX - b.height * DROP) * e;
      paintAttr(d.dot, "cx", x.toFixed(2)); paintAttr(d.dot, "cy", y.toFixed(2)); paintAttr(d.dot, "r", (t >= 1 ? 0 : r).toFixed(2));
      const hold = clamp01(1 - t / LET_GO_AT);
      neck(d.line, from, { x, y }, hold > 0.05 ? r * 1.1 * hold : 0);
      if (t >= 1 && !d.landed) {
        d.landed = true;
        swell.kick(SWELL_KICK / 10);
        gulp.kick(GULP_KICK);
        onLand?.();
      }
    }
    drops = drops.filter((d) => { if (d.landed) { d.dot.remove(); d.line.remove(); } return !d.landed; });
    paintAttr(swellDot, "cx", to.x.toFixed(2)); paintAttr(swellDot, "cy", to.y.toFixed(2));
    paintAttr(swellDot, "r", Math.max(0, swell.x * 10).toFixed(2));
    // the cart gulps: wider and shorter, then wobbling back
    if (c) c.style.transform = Math.abs(gulp.x) > 0.002 ? `scale(${(1 + gulp.x * SQUASH).toFixed(3)}, ${(1 - gulp.x * SQUASH).toFixed(3)})` : "";
  }
  const clamp01 = (v) => Math.max(0, Math.min(1, v));

  scope.frame(() => paint(performance.now()));
  scope.defer(() => { const c = cart(); if (c) c.style.transform = ""; });

  return {
    /** Toss a drop from the button to the cart; onLand once the cart has it. */
    fly() {
      if (reduced() || !cart()) { onLand?.(); return; }
      // the ink's colour is the button's own, read as it's pressed, so the drop is plainly a piece of it
      svg.style.setProperty(`--${prefix}-flight`, getComputedStyle(button).backgroundColor);
      const dot = /** @type {SVGCircleElement} */ (ink.appendChild(document.createElementNS(NS, "circle")));
      const line = /** @type {SVGLineElement} */ (ink.appendChild(document.createElementNS(NS, "line")));
      line.setAttribute("stroke-linecap", "round");
      drops.push({ at: performance.now(), dot, line, landed: false });
      if (ticking) return;
      ticking = true;
      scope.animate(() => {
        if (drops.length) return true;
        ticking = false;
        return false;
      });
    },
  };
}
