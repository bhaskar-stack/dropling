/*
  Stepper: a count as growth, one unit at a time.

  Beside the number sits a strip of units, one per count, close enough that
  the goo fuses them into one bar. Step up and a new unit buds out of the last
  one: it starts as a small drop on the end, slides out into its place and
  swells as it goes, fusing into the bar. Step down and the last unit slides
  back into its neighbour and shrinks into it, the reverse. Change your mind
  half-way and the unit turns around where it is. Push past a limit and the
  end of the bar bumps outwards and springs back, so the stop is felt rather
  than just greyed out.

  The engine is only the strip. React keeps the number, the buttons, the keys
  and the ARIA; set(count) plays the change, and bump(direction) the stop.

    const { api } = mount(svg, stepper, { slots: 10, value: 2 });
    api.set(3);

  The units can already be in the svg (server-rendered, the first `value` of
  them full size); they're adopted if there's one per slot.

  Where each unit sits is the shell's to say (`at`), so the strip can be a row,
  pairs, or seats round a table: a new unit still buds out of the last one and
  travels to its own place, and a leaving one goes back into its neighbour.
*/

import { spring, SPRINGS, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { LIFE } from "../core/lifecycle.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";

/** The geometry, shared with the React shell and stepper.css. */
export const UNITS = Object.freeze({ SIZE_PX: 14, GAP_PX: 3, RADIUS_PX: 4, HEIGHT_PX: 24 });
const PITCH = UNITS.SIZE_PX + UNITS.GAP_PX;
export const slotX = (i) => UNITS.SIZE_PX / 2 + i * PITCH;   // a unit's centre
export const stripWidth = (slots) => slots * PITCH - UNITS.GAP_PX;

const BUMP_KICK = 160;         // px/s: how hard the end of the bar pushes out at a limit
const STAGGER_MS = 45;         // several units at once (a big step) come out one after another
/* squares 3px apart: enough blur to fuse them into one bar, with a soft waist between each */
const UNIT_GOO = { blur: 2.2, alpha: 20, bias: -8, crisp: false, region: [10, 60] };

/**
 * @param {SVGSVGElement} svg  @param {import("../core/mount.js").Scope} scope
 * @param {{ slots: number, value?: number, prefix?: string, size?: number, radius?: number,
 *   at?: (i: number) => { x: number, y: number } }} options  `at`: a unit's centre (a row by default)
 */
export function stepper(svg, scope, { slots, value = 0, prefix = "gk-stepper", size = UNITS.SIZE_PX, radius = UNITS.RADIUS_PX,
  at = (i) => ({ x: slotX(i), y: UNITS.HEIGHT_PX / 2 }) }) {
  let g = svg.querySelector(`g.${prefix}-goo`) ?? svg.querySelector("g");
  if (!g || g.children.length !== slots) {
    g = document.createElementNS(NS, "g");
    for (let i = 0; i < slots; i++) {
      const r = document.createElementNS(NS, "rect");
      r.setAttribute("class", `${prefix}-unit`);
      g.append(r);
    }
    scope.append(svg, g);
  }
  scope.attr(g, "filter", ensureGooFilter(`${prefix}-filter`, UNIT_GOO));
  const rects = [...g.children];

  let count = Math.min(value, slots);
  const units = rects.map((_, i) => {
    const p = at(i < count ? i : Math.max(0, count - 1));
    return { x: spring(p.x, SPRINGS.unit), y: spring(p.y, SPRINGS.unit), s: spring(i < count ? 1 : 0, SPRINGS.unitScale) };
  });
  const waiting = new Map();   // unit index → the timer that will grow it, for a staggered step
  scope.defer(() => waiting.forEach(clearTimeout));

  function paint() {
    units.forEach((u, i) => {
      const k = Math.max(0, u.s.x), w = size * k;
      const r = rects[i];
      paintAttr(r, "x", (u.x.x - w / 2).toFixed(2));
      paintAttr(r, "y", (u.y.x - w / 2).toFixed(2));
      paintAttr(r, "width", w.toFixed(2));
      paintAttr(r, "height", w.toFixed(2));
      paintAttr(r, "rx", (radius * k).toFixed(2));
    });
  }
  scope.frame(paint);
  scope.attr(svg, "data-mounted", "");
  paint();

  /* unit i joins: out of the last unit that's there (or from nothing, if it's the first) */
  function grow(i) {
    const u = units[i];
    if (u.s.x < 0.05) {
      const from = i > 0 ? { x: units[i - 1].x.x, y: units[i - 1].y.x } : at(0);
      u.x.jump(from.x); u.y.jump(from.y);
      u.s.jump(i > 0 ? LIFE.BUD_FROM : 0);
    }
    const p = at(i);
    u.x.set(p.x); u.y.set(p.y);
    u.s.set(1);
  }
  /* unit i leaves: back into the one before it, shrinking as it goes */
  function shrink(i, into) {
    const u = units[i], p = at(into);
    u.x.set(p.x); u.y.set(p.y);
    u.s.set(0);
  }

  return {
    /** Show n units. */
    set(n) {
      n = Math.max(0, Math.min(slots, n));
      if (n === count) return;
      // units still waiting their turn: grow the ones that stay now, drop the rest
      waiting.forEach((t, i) => { clearTimeout(t); if (i < n) grow(i); });
      waiting.clear();
      const was = count;
      count = n;
      if (n > was) {
        for (let i = was; i < n; i++) {
          const k = i - was;
          if (!k || reduced()) grow(i);
          else waiting.set(i, setTimeout(() => { waiting.delete(i); grow(i); }, k * STAGGER_MS));
        }
      } else {
        for (let i = n; i < was; i++) shrink(i, Math.max(0, n - 1));
      }
      // units already on their way out further along keep heading for the new end
      const end = at(Math.max(0, n - 1));
      for (let i = Math.max(n, was); i < slots; i++) if (units[i].s.target === 0) { units[i].x.set(end.x); units[i].y.set(end.y); }
    },
    /** A step past a limit: the end of the bar pushes out (+1) or in (-1) and springs back. */
    bump(direction) {
      const end = units[count - 1];
      if (end) end.x.kick(direction * BUMP_KICK);
    },
    get count() { return count; },
  };
}
