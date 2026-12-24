/*
  Sortable List: rows that make room.

  Each row is a blob of ink under its content. Lift one and carry it up or
  down: the rows it passes glide aside to open a gap where it would land,
  and the two rows either side of that gap lean in toward it, each putting
  out a neck that bridges to it when it's close and thins to a teardrop as
  it moves off (core/reach.js's bridge). The place it left closes up behind
  it. Let go and it glides into the gap and the necks let go.

  The engine is the ink, the gliding and the pointer drag. React keeps the
  order, the keys and the ARIA: a drag ends in onMove(from, to), React
  reorders, and sync() plays the way there (a move by the keys too).

    const { api } = mount(list, sortableList, { onMove: (from, to) => reorder(from, to) });
    api.sync();         // after every render that reorders, adds or removes a row

  Rows carry a stable data-key; one marked data-lifted (picked up by the
  keys) rises a little, and its neighbours lean in.
*/

import { spring, SPRINGS, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { bridge } from "../core/reach.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";

const DRAG_FROM_PX = 4;       // a press that moves less than this is a click, not a drag
const LIFT = 0.03;            // a lifted row, this much bigger
const LEAN_PX = 5;            // how far the rows either side of the gap lean toward it
/* the rows gliding aside and back: brisk, a touch of give */
const GLIDE = { stiffness: 360, damping: 30 };
/* rows a few px apart: blur just enough that a lean bridges, never so much they join at rest */
const LIST_GOO = { blur: 2.4, alpha: 20, bias: -8, crisp: false, region: [10, 30] };

/**
 * @param {HTMLElement} root  @param {import("../core/mount.js").Scope} scope
 * @param {{ onMove?: (from: number, to: number) => void, prefix?: string }} [options]
 */
export function sortableList(root, scope, { onMove, prefix = "dl-sortable-list" } = {}) {
  const goo = scope.append(root, (() => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", `${prefix}-goo`);
    svg.setAttribute("aria-hidden", "true");
    svg.append(document.createElementNS(NS, "g"));
    return svg;
  })(), root.firstChild);
  const ink = /** @type {SVGGElement} */ (goo.firstChild);
  ink.setAttribute("filter", ensureGooFilter(`${prefix}-filter`, LIST_GOO));
  const leanUp = /** @type {SVGLineElement} */ (ink.appendChild(document.createElementNS(NS, "line")));
  const leanDown = /** @type {SVGLineElement} */ (ink.appendChild(document.createElementNS(NS, "line")));

  /** @typedef {{ el: HTMLElement, key: string, top: number, x: number, w: number, h: number, r: number,
   *   y: any, lift: any, lean: any, rect: SVGRectElement }} Row */
  /** @type {Row[]} */
  let rows = [];
  /** @type {Map<string, Row>} */
  const byKey = new Map();
  let gap = 8;                       // the space between rows, as laid out
  const amount = spring(0, SPRINGS.pop);   // the necks to the lifted row: out while one's lifted

  /** Where every row sits now, in its new order; each glides there from where it was seen. */
  function sync() {
    const els = /** @type {HTMLElement[]} */ ([...root.querySelectorAll("[data-key]")]);
    const seen = new Set();
    rows = els.map((el) => {
      const key = /** @type {string} */ (el.dataset.key);
      let r = byKey.get(key);
      const top = el.offsetTop, h = el.offsetHeight;
      if (!r) {
        const rect = /** @type {SVGRectElement} */ (document.createElementNS(NS, "rect"));
        ink.prepend(rect);
        r = { el, key, top, x: 0, w: 0, h, r: 0, y: spring(top + h / 2, GLIDE), lift: spring(0, GLIDE), lean: spring(0, GLIDE), rect };
        byKey.set(key, r);
      }
      Object.assign(r, { el, top, x: el.offsetLeft, w: el.offsetWidth, h, r: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 12 });
      seen.add(key);
      return r;
    });
    for (const [k, r] of byKey) if (!seen.has(k)) { r.rect.remove(); byKey.delete(k); }
    if (rows.length > 1) gap = rows[1].top - rows[0].top - rows[0].h;
    const lifted = rows.findIndex((r) => r.el.hasAttribute("data-lifted"));
    rows.forEach((r, i) => {
      if (r !== drag?.row) { if (reduced()) r.y.jump(r.top + r.h / 2); else r.y.set(r.top + r.h / 2); }
      r.lift.set(i === lifted || r === drag?.row ? 1 : 0);
    });
    if (!drag?.on) { held = lifted; place(lifted, lifted); }
    paint();
  }

  /** Lay the other rows out with a gap at `to` for the held row `from`; the rows either side of it lean in. */
  function place(from, to) {
    amount.set(from >= 0 ? 1 : 0);
    if (from < 0) { rows.forEach((r) => r.lean.set(0)); return; }
    const others = rows.filter((_, i) => i !== from), h = rows[from].h;
    let y = rows[0].top;
    others.forEach((r, i) => {
      if (i === to) y += h + gap;
      if (drag?.on) r.y.set(y + r.h / 2);
      // the row just above the gap leans down to it, the one just below leans up
      r.lean.set(i === to - 1 ? 1 : i === to ? -1 : 0);
      y += r.h + gap;
    });
    rows[from].lean.set(0);
  }

  function paint() {
    rows.forEach((r) => {
      const k = 1 + LIFT * r.lift.x, w = r.w * k, h = r.h * k, cy = r.y.x + r.lean.x * LEAN_PX;
      paintAttr(r.rect, "x", (r.x + r.w / 2 - w / 2).toFixed(2));
      paintAttr(r.rect, "y", (cy - h / 2).toFixed(2));
      paintAttr(r.rect, "width", w.toFixed(2));
      paintAttr(r.rect, "height", h.toFixed(2));
      paintAttr(r.rect, "rx", Math.min(r.r, h / 2).toFixed(2));
      const dy = cy - (r.top + r.h / 2);
      r.el.style.transform = Math.abs(dy) > 0.05 || r.lift.x > 0.002 ? `translateY(${dy.toFixed(2)}px) scale(${k.toFixed(4)})` : "";
    });
    // the necks: from the middle of each leaning row's facing edge toward the held row
    const h = held >= 0 ? rows[held] : null;
    const above = h && rows.find((r) => r.lean.target === 1), below = h && rows.find((r) => r.lean.target === -1);
    for (const [line, r, side] of /** @type {const} */ ([[leanUp, above, 1], [leanDown, below, -1]])) {
      if (!h || !r || amount.x < 0.02) { paintAttr(line, "stroke-width", "0"); continue; }
      const cx = r.x + r.w / 2, from = { x: cx, y: r.y.x + r.lean.x * LEAN_PX + side * r.h / 2 };
      bridge(line, from, { x: cx, y: h.y.x - side * h.h / 2 }, { amount: amount.x });
    }
  }

  /* the pointer: a press becomes a carry once it moves; only up and down */
  let held = -1;
  /** @type {null | { row: Row, from: number, to: number, id: number, sy: number, oy: number, on: boolean }} */
  let drag = null;
  scope.on(root, "pointerdown", (/** @type {PointerEvent} */ e) => {
    if (e.button !== 0 || root.hasAttribute("data-disabled")) return;
    const target = /** @type {Element} */ (e.target);
    // a row can say where it's held from (a handle); otherwise anywhere on it
    const el = /** @type {HTMLElement | null} */ (target.closest("[data-key]"));
    if (!el || (el.querySelector("[data-handle]") && !target.closest("[data-handle]"))) return;
    const from = rows.findIndex((r) => r.el === el);
    if (from < 0) return;
    drag = { row: rows[from], from, to: from, id: e.pointerId, sy: e.clientY, oy: rows[from].y.x, on: false };
  });
  scope.on(window, "pointermove", (/** @type {PointerEvent} */ e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dy = e.clientY - drag.sy;
    if (!drag.on) {
      if (Math.abs(dy) < DRAG_FROM_PX) return;
      drag.on = true;
      held = drag.from;
      drag.row.el.setAttribute("data-dragging", "");
      drag.row.lift.set(1);
    }
    e.preventDefault();
    const first = rows[0].top, last = rows[rows.length - 1].top + rows[rows.length - 1].h;
    const y = Math.max(first + drag.row.h / 2, Math.min(last - drag.row.h / 2, drag.oy + dy));
    drag.row.y.jump(y);
    // where it would land: a row gives way once the carried one's edge is past its middle, the same going up as down
    const others = rows.filter((_, i) => i !== drag?.from), half = drag.row.h / 2, start = drag.row.top;
    let to = others.findIndex((r) => y < r.top + r.h / 2 + (r.top > start ? -half : half));
    if (to < 0) to = others.length;
    if (to !== drag.to) drag.to = to;
    place(drag.from, to);
    paint();
  });
  let swallowClick = false;
  const end = (/** @type {PointerEvent} */ e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    if (!d.on) return;
    swallowClick = true;
    scope.timeout(() => { swallowClick = false; }, 0);
    d.row.el.removeAttribute("data-dragging");
    held = -1;
    place(-1, -1);
    d.row.lift.set(0);
    if (e.type === "pointerup" && d.to !== d.from) onMove?.(d.from, d.to);
    else sync();
  };
  scope.on(root, "click", (/** @type {Event} */ e) => { if (swallowClick) { e.stopPropagation(); e.preventDefault(); } }, { capture: true });
  scope.on(window, "pointerup", end);
  scope.on(window, "pointercancel", end);

  scope.frame(paint);
  scope.attr(root, "data-mounted", "");
  scope.resize(root, sync);
  scope.defer(() => rows.forEach((r) => { r.el.style.transform = ""; }));
  sync();

  return { sync };
}
