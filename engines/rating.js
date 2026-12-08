/*
  Rating: the score as growth, one star at a time.

  Pick a higher score and the fill buds from star to star: each new star
  starts as a small one inside the last filled star, slides out into its own
  outline and swells to full size, held to the star behind it by a neck of
  ink that thins and pinches off as it lands. A jump of several stars sends
  them out one after another, each from the one before. Pick a lower score
  and the stars past it slide back into their neighbours and shrink away, the
  furthest first, so the fill drains back the way it came.

  The stars stay sharp: they're drawn on their own layer, over the goo. Only
  a small core inside each star and the necks between them go through the
  filter, so the joins are soft and the points aren't.

  The engine is only the fill. React keeps the score, the keys and the ARIA:
  the engine reads the score from aria-checked (or opts.chosen) and update()
  plays the change.

    const { api } = mount(group, rating, { outline: ".gk-rating-outline" });
    api.update();
*/

import { spring, SPRINGS, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { neck } from "../core/neck.js";
import { LIFE } from "../core/lifecycle.js";

const NS = "http://www.w3.org/2000/svg";

/** A five-point star in a 24px box, shared with the React shell's outlines. */
export const STAR_PATH = "M12 2.6l2.9 5.9 6.5.95-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.05 1.1-6.5-4.7-4.6 6.5-.95z";
const STAR_BOX = 24;

const CORE_R = 5;          // the goo inside each star that the necks join
const NECK_PX = 5;
const STAGGER_MS = 60;     // several stars at once: each one waits for the one before to set off
const DRAIN_MS = 40;       // and going down, the furthest goes first
/* small cores a star apart: a soft join that pinches off cleanly */
const STAR_GOO = { blur: 2, alpha: 20, bias: -8, crisp: false, region: [10, 80] };

/** @param {HTMLElement} root  @param {import("../core/mount.js").Scope} scope */
export function rating(root, scope, { outline = ".gk-rating-outline", item = '[role="radio"]', prefix = "gk-rating", chosen } = {}) {
  const outlines = () => [...root.querySelectorAll(outline)];
  const count = outlines().length;

  /* the layer: goo (cores and necks) under the sharp fills */
  let svg = root.querySelector(`:scope > .${prefix}-fill`);
  if (!svg) {
    svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", `${prefix}-fill`);
    svg.setAttribute("aria-hidden", "true");
    scope.append(root, svg);
  }
  svg.replaceChildren();   // the server draws the resting fill with CSS; the engine draws its own
  const goo = document.createElementNS(NS, "g");
  const sharp = document.createElementNS(NS, "g");
  goo.setAttribute("filter", ensureGooFilter(`${prefix}-filter`, STAR_GOO));
  const cores = [], necks = [], stars = [];
  for (let i = 0; i < count; i++) {
    const n = document.createElementNS(NS, "line");
    n.setAttribute("class", `${prefix}-neck`);
    const c = document.createElementNS(NS, "circle");
    const s = document.createElementNS(NS, "path");
    s.setAttribute("d", STAR_PATH);
    s.setAttribute("class", `${prefix}-star`);
    necks.push(n); cores.push(c); stars.push(s);
  }
  goo.append(...necks, ...cores);
  sharp.append(...stars);
  svg.append(goo, sharp);

  const pick = chosen ?? (() => [...root.querySelectorAll(item)].findIndex((el) => el.getAttribute("aria-checked") === "true") + 1);
  let centres = [];
  const measure = () => {
    const o = root.getBoundingClientRect();
    centres = outlines().map((el) => { const r = el.getBoundingClientRect(); return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2 }; });
  };
  measure();

  let score = pick();
  const home = (i) => centres[i] ?? { x: 0, y: 0 };
  const units = centres.map((c, i) => ({
    x: spring(i < score ? c.x : home(Math.max(0, score - 1)).x, SPRINGS.unit),
    s: spring(i < score ? 1 : 0, SPRINGS.unitScale),
  }));
  const waiting = new Map();   // star index → the timer that sets it off
  scope.defer(() => waiting.forEach(clearTimeout));

  function paint() {
    const y = home(0).y;
    units.forEach((u, i) => {
      const k = Math.max(0, u.s.x), x = u.x.x;
      stars[i].setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${k.toFixed(3)}) translate(${-STAR_BOX / 2} ${-STAR_BOX / 2})`);
      cores[i].setAttribute("cx", x.toFixed(2));
      cores[i].setAttribute("cy", y.toFixed(2));
      cores[i].setAttribute("r", (CORE_R * k).toFixed(2));
      // the neck to the star behind: full as it sets off, gone by the time it's home
      const prev = units[i - 1];
      if (!prev) return neck(necks[i], { x, y }, { x, y }, 0);
      const span = home(i).x - home(i - 1).x || 1;
      const out = Math.min(1, Math.max(0, (x - prev.x.x) / span));
      const w = NECK_PX * Math.min(k, Math.max(0, prev.s.x)) * (1 - out);
      neck(necks[i], { x: prev.x.x, y }, { x, y }, w > .4 ? w : 0);
    });
  }
  scope.frame(paint);
  scope.attr(root, "data-mounted", "");
  paint();

  function grow(i) {
    const u = units[i];
    if (u.s.x < 0.05) {
      u.x.jump(i > 0 ? units[i - 1].x.x : home(0).x);
      u.s.jump(i > 0 ? LIFE.BUD_FROM : 0);
    }
    u.x.set(home(i).x);
    u.s.set(1);
  }
  function drain(i, into) {
    units[i].x.set(home(into).x);
    units[i].s.set(0);
  }
  const later = (i, ms, fn) => waiting.set(i, setTimeout(() => { waiting.delete(i); fn(); }, ms));

  /** Jump to the score, no motion (a resize, a reflow). */
  function place() {
    measure();
    units.forEach((u, i) => {
      u.x.jump(i < score ? home(i).x : home(Math.max(0, score - 1)).x);
      u.s.jump(i < score ? 1 : 0);
    });
  }
  scope.resize(root, place);
  document.fonts?.ready.then(() => { if (scope.alive()) place(); });

  return {
    /** The score changed: bud the new stars out, or drain the extra ones back. */
    update() {
      const next = Math.max(0, Math.min(count, pick()));
      if (next === score) return;
      // stars still waiting to set off: send the ones that stay at once, drop the rest
      waiting.forEach((t, i) => { clearTimeout(t); if (i < next) grow(i); });
      waiting.clear();
      const was = score;
      score = next;
      if (next > was) {
        for (let i = was; i < next; i++) {
          const k = i - was;
          if (!k || reduced()) grow(i); else later(i, k * STAGGER_MS, () => grow(i));
        }
      } else {
        const into = Math.max(0, next - 1);
        for (let i = was - 1; i >= next; i--) {
          const k = was - 1 - i;
          if (!k || reduced()) drain(i, into); else later(i, k * DRAIN_MS, () => drain(i, into));
        }
      }
    },
    place,
  };
}
