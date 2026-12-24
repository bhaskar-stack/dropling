/*
  Group Select: seats that go together, moving as one.

  The chosen seats (or time slots) are one piece of ink: a blob on each,
  joined by necks to the next, so a party of four reads as one block. Choose
  somewhere else and the whole block glides there together, the necks held
  the whole way, and settles with a little give. Add a seat and it buds out
  of the end of the block; take one away and the last seat melts back into
  the one before it.

  The engine is the ink. React keeps which seats are chosen (marked
  data-on, in order), the keys and the ARIA; after it renders a change,
  sync() plays the way there.

    const { api } = mount(root, groupSelect);
    api.sync();             // after every render that changes the seats

  Seats are elements marked data-seat; the ink sits under their labels.
*/

import { spring, SPRINGS, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { neck } from "../core/neck.js";
import { LIFE } from "../core/lifecycle.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";

const NECK_SHARE = 0.55;      // a neck is about half as thick as a seat is tall: one block, seats still seen
const STAGGER = 0.06;         // each seat after the first a touch softer, so the block settles like jelly
/* the block gliding to its new place: quick, with a little give at the end */
const GLIDE = { stiffness: 300, damping: 24 };
/* seats a few px apart: a light blur, enough for the necks to read as one surface */
const SEAT_GOO = { blur: 2.4, alpha: 20, bias: -8, crisp: false, region: [10, 30] };

/** @param {HTMLElement} root  @param {import("../core/mount.js").Scope} scope  @param {{ prefix?: string }} [options] */
export function groupSelect(root, scope, { prefix = "dl-group-select" } = {}) {
  const goo = scope.append(root, (() => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", `${prefix}-goo`);
    svg.setAttribute("aria-hidden", "true");
    svg.append(document.createElementNS(NS, "g"));
    return svg;
  })(), root.firstChild);
  const ink = /** @type {SVGGElement} */ (goo.firstChild);
  ink.setAttribute("filter", ensureGooFilter(`${prefix}-filter`, SEAT_GOO));

  /** @typedef {{ x: any, y: any, s: any, w: number, h: number, r: number, row: string, rect: SVGRectElement, line: SVGLineElement, gone: boolean }} Blob */
  /** @type {Blob[]} */
  let blobs = [];
  let first = true;

  const where = (el) => {
    const a = el.getBoundingClientRect(), o = root.getBoundingClientRect();
    return { cx: a.left - o.left + a.width / 2, cy: a.top - o.top + a.height / 2, w: a.width, h: a.height,
      r: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 8, row: el.dataset.row ?? "" };
  };

  /** The chosen seats now, in order: the block glides to them; seats added bud, seats taken away melt. */
  function sync() {
    const on = /** @type {HTMLElement[]} */ ([...root.querySelectorAll("[data-seat][data-on]")]).map(where);
    // the ones melting away last time are gone now
    blobs = blobs.filter((b) => { if (b.gone && b.s.x < 0.02) { b.rect.remove(); b.line.remove(); return false; } return true; });
    const live = blobs.filter((b) => !b.gone);
    // a seat still melting, wanted again, comes back rather than a new one budding beside it
    for (const b of blobs) if (b.gone && live.length < on.length) { b.gone = false; live.push(b); }
    on.forEach((p, j) => {
      let b = live[j];
      if (!b) {
        // a new seat buds out of the block's end (or, the first, right where it is)
        const from = live[j - 1] ?? null;
        const line = /** @type {SVGLineElement} */ (ink.appendChild(document.createElementNS(NS, "line")));
        line.setAttribute("stroke-linecap", "round");
        const rect = /** @type {SVGRectElement} */ (ink.appendChild(document.createElementNS(NS, "rect")));
        const soft = { stiffness: GLIDE.stiffness * (1 - STAGGER * j), damping: GLIDE.damping };
        b = { x: spring(from ? from.x.x : p.cx, soft), y: spring(from ? from.y.x : p.cy, soft), s: spring(first || reduced() ? 1 : LIFE.BUD_FROM, SPRINGS.pop), ...p, rect, line, gone: false };
        blobs.push(b);
        live.push(b);
      }
      Object.assign(b, { w: p.w, h: p.h, r: p.r, row: p.row });
      b.s.set(1);
      if (reduced()) { b.x.jump(p.cx); b.y.jump(p.cy); } else { b.x.set(p.cx); b.y.set(p.cy); }
    });
    // seats no longer chosen melt back into the one before them
    live.slice(on.length).forEach((b) => {
      b.gone = true;
      const into = live[on.length - 1];
      if (into && !reduced()) { b.x.set(into.x.target); b.y.set(into.y.target); }
      b.s.set(0);
    });
    first = false;
    paint();
  }

  function paint() {
    blobs.forEach((b, j) => {
      const k = Math.max(0, b.s.x), w = b.w * k, h = b.h * k;
      paintAttr(b.rect, "x", (b.x.x - w / 2).toFixed(2));
      paintAttr(b.rect, "y", (b.y.x - h / 2).toFixed(2));
      paintAttr(b.rect, "width", w.toFixed(2));
      paintAttr(b.rect, "height", h.toFixed(2));
      paintAttr(b.rect, "rx", Math.min(b.r * k, w / 2).toFixed(2));
      // the neck back to the seat before: held while the block moves, thinning only as a seat buds or melts
      const prev = blobs[j - 1];
      const t = prev ? Math.min(k, Math.max(0, prev.s.x)) : 0;
      neck(b.line, { x: prev ? prev.x.x : 0, y: prev ? prev.y.x : 0 }, { x: b.x.x, y: b.y.x }, prev && prev.row === b.row && t > 0.2 ? b.h * NECK_SHARE * Math.min(1, t) : 0);
    });
  }

  scope.frame(paint);
  scope.attr(root, "data-mounted", "");
  scope.resize(root, () => {
    // a reflow: the block is simply where its seats now are
    const on = /** @type {HTMLElement[]} */ ([...root.querySelectorAll("[data-seat][data-on]")]).map(where);
    blobs.filter((b) => !b.gone).forEach((b, j) => { if (on[j]) { b.x.jump(on[j].cx); b.y.jump(on[j].cy); Object.assign(b, { w: on[j].w, h: on[j].h }); } });
    paint();
  });
  scope.defer(() => ink.replaceChildren());
  sync();

  return { sync };
}
