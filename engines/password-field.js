/*
  Password Field: strength as growth, one segment at a time.

  Under the field sits a strength meter of a few segments. As the password gets
  stronger the next segment buds out of the end of the lit ones: it starts as a
  small drop on that end, slides into its place and stretches to its full
  length, and as it lands the gap closes, so the lit segments are always one
  bar, longer the stronger it is. Weaken it and the last segment slides back
  into its neighbour and melts into it, and the bar is one shorter. A jump of
  several (a pasted or generated password) brings them out one after another.

  The engine is only the bar. React keeps the password, the scoring, the
  words and the ARIA; set(n) plays the change to n lit segments. The colour is
  the shell's (data-level on the field).

    const { api } = mount(svg, passwordField, { segments: 4, value: 1 });
    api.set(3);

  The segments fill the svg's width, measured, so the meter can be any width.
*/

import { spring, SPRINGS, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { LIFE } from "../core/lifecycle.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";

/** The geometry, shared with the React shell and password-field.css. */
export const METER = Object.freeze({ HEIGHT_PX: 6, GAP_PX: 4 });

const STAGGER_MS = 70;        // a jump of several: each segment a beat after the last, so the bar is seen to grow
/* a lit segment reaches past the gap and a bar's height into its lit neighbour, so the seam is flat, not
   notched where two rounded ends meet */
const REACH_PX = METER.GAP_PX + METER.HEIGHT_PX;
const JOIN = { stiffness: 340, damping: 24 };
/* thin bars a few px apart: a light blur, enough for a neck while one buds off the end */
const BAR_GOO = { blur: 1.4, alpha: 20, bias: -8, crisp: false, region: [10, 200] };

/**
 * @param {SVGSVGElement} svg  @param {import("../core/mount.js").Scope} scope
 * @param {{ segments?: number, value?: number, prefix?: string }} [options]  value: how many are lit
 */
export function passwordField(svg, scope, { segments = 4, value = 0, prefix = "dl-password-field" } = {}) {
  let g = svg.querySelector(`g.${prefix}-goo`);
  if (!g || g.children.length !== segments) {
    g?.remove();
    g = document.createElementNS(NS, "g");
    g.setAttribute("class", `${prefix}-goo`);
    for (let i = 0; i < segments; i++) {
      const r = document.createElementNS(NS, "rect");
      r.setAttribute("class", `${prefix}-lit`);
      g.append(r);
    }
    scope.append(svg, g);
  }
  scope.attr(g, "filter", ensureGooFilter(`${prefix}-filter`, BAR_GOO));
  const rects = [...g.children];
  const tracks = [...svg.querySelectorAll(`.${prefix}-track`)];
  const H = METER.HEIGHT_PX, y = 0;

  /* a segment's length and centre, from the meter's width */
  let width = svg.getBoundingClientRect().width || 240;
  const length = () => (width - METER.GAP_PX * (segments - 1)) / segments;
  const centre = (i) => length() / 2 + i * (length() + METER.GAP_PX);

  let count = Math.max(0, Math.min(segments, value));
  const bits = rects.map((_, i) => ({
    x: spring(centre(i < count ? i : Math.max(0, count - 1)), SPRINGS.unit),
    s: spring(i < count ? 1 : 0, SPRINGS.unitScale),
    join: spring(i + 1 < count ? 1 : 0, JOIN),   // reaching into the next one
  }));
  const waiting = new Map();
  scope.defer(() => waiting.forEach(clearTimeout));

  function paint() {
    const L = length();
    tracks.forEach((t, i) => {
      paintAttr(t, "x", (centre(i) - L / 2).toFixed(2));
      paintAttr(t, "y", String(y));
      paintAttr(t, "width", L.toFixed(2));
      paintAttr(t, "height", String(H));
      paintAttr(t, "rx", String(H / 2));
    });
    bits.forEach((b, i) => {
      const k = Math.max(0, b.s.x);
      // a bud is a drop first (a bar's height across), then stretches to its length as it lands
      const w = Math.max(H * Math.min(1, k * 2), L * k), h = H * Math.min(1, k * 2.5);
      const reach = Math.max(0, b.join.x) * REACH_PX * Math.min(1, k);
      const r = rects[i];
      paintAttr(r, "x", (b.x.x - w / 2).toFixed(2));
      paintAttr(r, "y", (y + (H - h) / 2).toFixed(2));
      paintAttr(r, "width", (k < 0.02 ? 0 : w + reach).toFixed(2));
      paintAttr(r, "height", h.toFixed(2));
      paintAttr(r, "rx", (h / 2).toFixed(2));
    });
  }
  scope.frame(paint);
  scope.attr(svg, "data-mounted", "");
  paint();
  scope.resize(svg, () => {
    width = svg.getBoundingClientRect().width || width;
    bits.forEach((b, i) => b.x.jump(centre(i < count ? i : Math.max(0, count - 1))));
    paint();
  });

  /* segment i lights: out of the end of the last lit one, then the gap behind it closes */
  function grow(i) {
    const b = bits[i];
    if (b.s.x < 0.05) {
      b.x.jump(i > 0 ? centre(i - 1) + length() / 2 : centre(0));
      b.s.jump(i > 0 ? LIFE.BUD_FROM : 0);
    }
    b.x.set(centre(i));
    b.s.set(1);
    if (i > 0) bits[i - 1].join.set(1);
  }
  /* segment i goes out: back into the last one that stays, and the bar lets go of it */
  function shrink(i, into) {
    bits[i].x.set(centre(into));
    bits[i].s.set(0);
    bits[i].join.set(0);
    if (i > 0) bits[i - 1].join.set(0);
  }

  return {
    /** Light n segments. */
    set(n) {
      n = Math.max(0, Math.min(segments, n));
      if (n === count) return;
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
        for (let i = was - 1; i >= n; i--) shrink(i, Math.max(0, n - 1));
      }
    },
    get count() { return count; },
  };
}
