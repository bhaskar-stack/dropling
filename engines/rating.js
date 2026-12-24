/*
  Rating: the score as one star that travels, the way Pagination Dots' dot does.

  The top filled star is the one that moves. Pick a higher score and it
  springs off towards it, stretched along the way it goes, and each star it
  passes fills behind it with a small pop. A neck of ink holds it to the last
  filled star and thins as it pulls away, then snaps as it passes the next
  one, so a long jump reads as a run of stretch-and-snaps. Pick a lower score
  and it travels back, and the stars it leaves melt away behind it, the way
  the dot's old place melts. It lands with a squash. From no score it buds on
  the first star and sets off from there; cleared, it goes back to the first
  star and melts away.

  The stars stay sharp: they're drawn on their own layer, over the goo. Only
  a small core inside each star and the neck go through the filter, so the
  join is soft and the points aren't.

  The engine is only the fill. React keeps the score, the keys and the ARIA:
  the engine reads the score from aria-checked (or opts.chosen) and update()
  plays the change.

    const { api } = mount(group, rating, { outline: ".gk-rating-outline" });
    api.update();
*/

import { spring, SPRINGS } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { neck } from "../core/neck.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";

/** A five-point star in a 24px box, shared with the React shell's outlines. */
export const STAR_PATH = "M12 2.6l2.9 5.9 6.5.95-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.05 1.1-6.5-4.7-4.6 6.5-.95z";
const STAR_BOX = 24;

const CORE_R = 5;                                   // the goo inside each star that the neck joins
const NECK_PX = 5;
const PASS = 0.4;                                   // a star counts as passed once the travelling star is this far (of a star's pitch) beyond it
const SQUASH_KICK = 4;
const TRAVEL = { stiffness: 380, damping: 30 };     // the same travel as the Pagination Dots' dot
const FILL = { stiffness: 520, damping: 20 };       // a passed star filling, with a little pop; a left one melting
const SQUASH = { stiffness: 520, damping: 16 };     // stretched on the way, a wobble on landing
/* small cores a star apart: a soft join that pinches off cleanly */
const STAR_GOO = { blur: 2, alpha: 20, bias: -8, crisp: false, region: [10, 80] };

/** @param {HTMLElement} root  @param {import("../core/mount.js").Scope} scope */
export function rating(root, scope, { outline = ".gk-rating-outline", item = '[role="radio"]', prefix = "gk-rating", chosen } = {}) {
  const count = root.querySelectorAll(outline).length;

  /* the layer: goo (cores and the neck) under the sharp stars, the travelling one on top */
  let svg = root.querySelector(`:scope > .${prefix}-fill`);
  if (!svg) {
    svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", `${prefix}-fill`);
    svg.setAttribute("aria-hidden", "true");
    scope.append(root, svg);
  }
  svg.replaceChildren();
  const goo = document.createElementNS(NS, "g");
  const sharp = document.createElementNS(NS, "g");
  goo.setAttribute("filter", ensureGooFilter(`${prefix}-filter`, STAR_GOO));
  const make = (tag, cls) => { const e = document.createElementNS(NS, tag); if (cls) e.setAttribute("class", cls); return e; };
  const line = make("line", `${prefix}-neck`);
  const cores = Array.from({ length: count + 1 }, () => make("circle"));   // one per star, and the travelling one's last
  const stars = Array.from({ length: count + 1 }, () => { const s = make("path", `${prefix}-star`); paintAttr(s, "d", STAR_PATH); return s; });
  goo.append(line, ...cores);
  sharp.append(...stars);
  svg.append(goo, sharp);

  const pick = chosen ?? (() => [...root.querySelectorAll(item)].findIndex((el) => el.getAttribute("aria-checked") === "true") + 1);
  let centres = [], y = 0, pitch = 32;
  const measure = () => {
    const o = root.getBoundingClientRect();
    centres = [...root.querySelectorAll(outline)].map((el) => { const r = el.getBoundingClientRect(); return r.left - o.left + r.width / 2; });
    const first = root.querySelector(outline)?.getBoundingClientRect();
    y = first ? first.top - o.top + first.height / 2 : 0;
    pitch = centres.length > 1 ? centres[1] - centres[0] : 32;
  };
  measure();

  let score = pick();
  let from = score - 1;                              // stars up to here stay filled while the travelling star moves up from them
  const at = (i) => centres[Math.max(0, i)] ?? 0;
  const head = { x: spring(at(score - 1), TRAVEL), size: spring(score > 0 ? 1 : 0, SPRINGS.grow) };
  const squash = spring(0, SQUASH);
  const fills = centres.map((_, i) => spring(i < score - 1 ? 1 : 0, FILL));
  const wants = fills.map((f) => f.target);

  /* which stars are filled right now, from where the travelling star is */
  function target(i, hx) {
    const to = score - 1, passed = centres[i] <= hx - PASS * pitch;
    if (i < to) return i <= from ? 1 : passed ? 1 : 0;
    return i <= from && passed ? 1 : 0;              // going down: filled until the travelling star comes back over it
  }

  function paint() {
    const hx = head.x.x;
    fills.forEach((f, i) => {
      const w = target(i, hx);
      if (w !== wants[i]) { wants[i] = w; f.set(w); }
    });
    fills.forEach((f, i) => {
      const k = wants[i] || f.x > 0.06 ? Math.max(0, f.x) : 0;   // a melted star doesn't bounce back as a speck
      paintAttr(stars[i], "transform", `translate(${centres[i].toFixed(2)} ${y.toFixed(2)}) scale(${k.toFixed(3)}) translate(${-STAR_BOX / 2} ${-STAR_BOX / 2})`);
      paintAttr(cores[i], "cx", centres[i].toFixed(2));
      paintAttr(cores[i], "cy", y.toFixed(2));
      paintAttr(cores[i], "r", (CORE_R * k).toFixed(2));
    });
    // the travelling star, stretched along the row by the squash
    const k = Math.max(0, head.size.x), s = squash.x;
    paintAttr(stars[count], "transform", `translate(${hx.toFixed(2)} ${y.toFixed(2)}) scale(${(k * (1 + s)).toFixed(3)} ${(k * (1 - s * 0.6)).toFixed(3)}) translate(${-STAR_BOX / 2} ${-STAR_BOX / 2})`);
    paintAttr(cores[count], "cx", hx.toFixed(2));
    paintAttr(cores[count], "cy", y.toFixed(2));
    paintAttr(cores[count], "r", (CORE_R * k).toFixed(2));
    // the neck: to the nearest star behind it that's still there, while it moves; it thins as they part and snaps past a star
    const back = head.x.target >= hx ? -1 : 1;
    let j = -1;
    for (let i = 0; i < count; i++) {
      if (fills[i].x < 0.05 || Math.sign(centres[i] - hx) !== back) continue;
      if (j < 0 || Math.abs(centres[i] - hx) < Math.abs(centres[j] - hx)) j = i;
    }
    const moving = Math.min(1, Math.abs(head.x.v) / (pitch * 6));
    const d = j < 0 ? Infinity : Math.abs(centres[j] - hx);
    // a star that's filling holds the neck at full width: the ink it leaves behind is what swells into it
    const hold = j < 0 ? 0 : wants[j] ? 1 : Math.min(1, fills[j].x);
    const w = NECK_PX * Math.min(hold, k) * moving * Math.max(0, 1 - (d - pitch * 0.5) / (pitch * 0.9));
    neck(line, { x: j < 0 ? hx : centres[j], y }, { x: hx, y }, w > 0.4 ? w : 0);
  }
  scope.frame(paint);
  scope.attr(root, "data-mounted", "");
  paint();

  /** Jump to the score, no motion (a resize, a reflow). */
  function place() {
    measure();
    from = score - 1;
    head.x.jump(at(score - 1));
    head.size.jump(score > 0 ? 1 : 0);
    fills.forEach((f, i) => { wants[i] = i < score - 1 ? 1 : 0; f.jump(wants[i]); });
  }
  scope.resize(root, place);
  document.fonts?.ready.then(() => { if (scope.alive()) place(); });

  return {
    /** The score changed: the travelling star sets off for it. */
    update() {
      const next = Math.max(0, Math.min(count, pick()));
      if (next === score) return;
      const hx = head.x.x;
      // the stars that stay filled behind it: every one it has already passed, mid-way included
      from = -1;
      for (let i = 0; i < count; i++) if (fills[i].x > 0.5 && centres[i] <= hx - PASS * pitch) from = i;
      if (score === 0 || head.size.x < 0.05) {
        // nothing to leave from: bud on the first star, then set off
        head.x.jump(at(0));
        head.size.jump(0.2);
        head.size.set(1);
        from = -1;
      } else if (next > 0) {
        // leaving its star: if it's going down, that star melts behind it
        const leaving = fills.findIndex((_, i) => Math.abs(centres[i] - hx) < pitch * PASS);
        if (next < score && leaving >= 0) { fills[leaving].jump(1); wants[leaving] = 1; }
        // going up, the star it leaves stays filled
        if (next > score && leaving >= 0) { fills[leaving].jump(1); wants[leaving] = 1; from = Math.max(from, leaving); }
      }
      score = next;
      if (next === 0) {
        head.x.set(at(0));
        head.size.set(0);                              // back to the first star, and gone
      } else {
        head.x.set(at(next - 1));
        squash.kick(SQUASH_KICK);
      }
    },
    place,
  };
}
