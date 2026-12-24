/*
  Chip Group: chips of a kind, held together.

  Each chip is a blob of ink under its label, and the chips of one group sit
  joined by necks, so a group reads as one thing: these belong together.
  Pick one up and drag it away and the necks to its neighbours stretch thin,
  then snap, and it's a drop of its own on the pointer. Let go over another
  group and that group swallows it: it glides into its place and the necks
  grow out to it. Let go anywhere else and it glides home, and the necks join
  up again. Every chip glides to its new place when the groups change, so
  nothing ever jumps.

  The engine is the ink, the gliding and the pointer drag. React keeps the
  groups, the keys and the ARIA: a drag ends in onDrop(key, group, index),
  React moves the chip, and sync() plays the way there.

    const { api } = mount(root, chipGroup, { onDrop: (key, group, index) => move(key, group, index) });
    api.sync();             // after every render that moves a chip

  Groups are elements marked data-group (in order); chips carry a stable
  data-key. A chip marked data-lifted (picked up by the keys) rises a little.
  A group's ink is its own --dl-chip-group-ink, so kinds can have colours.
*/

import { spring, SPRINGS, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { neck } from "../core/neck.js";
import { paintAttr } from "../core/paint.js";

const CHIP_R = 10;           // a chip's corners, shared with chip-group.css
const NS = "http://www.w3.org/2000/svg";

const DRAG_FROM_PX = 4;       // a press that moves less than this is a click, not a drag
const SNAP_PX = 34;           // how far a neck stretches past its rest before it snaps
const NECK_SHARE = 0.5;       // a neck is half as thick as the chips are tall
const LIFT = 0.08;            // a lifted chip, this much bigger
/* the glide to a new place: brisk, settling without a wobble */
const GLIDE = { stiffness: 380, damping: 32 };
/* a neck joining: it grows out to meet the chip rather than appearing */
const JOIN = { stiffness: 260, damping: 24 };
/* chips 6px apart: blurred just enough that a neck between them reads as one surface */
const CHIP_GOO = { blur: 2.6, alpha: 20, bias: -8, crisp: false, region: [10, 30] };

/** The offset of el inside root, through every positioned ancestor between them. */
function offsetIn(el, root) {
  let x = 0, y = 0;
  for (let at = el; at && at !== root; at = /** @type {HTMLElement | null} */ (at.offsetParent)) { x += at.offsetLeft; y += at.offsetTop; }
  return { x, y };
}

/**
 * @param {HTMLElement} root  @param {import("../core/mount.js").Scope} scope
 * @param {{ onDrop?: (key: string, group: number, index: number) => void, prefix?: string }} [options]
 */
export function chipGroup(root, scope, { onDrop, prefix = "dl-chip-group" } = {}) {
  const goo = scope.append(root, (() => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", `${prefix}-goo`);
    svg.setAttribute("aria-hidden", "true");
    svg.append(document.createElementNS(NS, "g"));
    return svg;
  })(), root.firstChild);
  const ink = /** @type {SVGGElement} */ (goo.firstChild);
  ink.setAttribute("filter", ensureGooFilter(`${prefix}-filter`, CHIP_GOO));

  /** @typedef {{ el: HTMLElement, key: string, group: number, hx: number, hy: number, w: number, h: number,
   *   x: any, y: any, s: any, lift: any, rect: SVGRectElement, fill: string }} Chip */
  /** @type {Map<string, Chip>} */
  const chips = new Map();
  /** @type {Map<string, { t: any, line: SVGLineElement, used: boolean }>} */
  const necks = new Map();
  /** @type {string[][]} */
  let order = [];                    // each group's chip keys, in order
  let groups = /** @type {HTMLElement[]} */ ([]);
  let first = true;

  /** Where everything sits now; new chips bud in, moved ones glide from where they were seen. */
  function sync() {
    groups = /** @type {HTMLElement[]} */ ([...root.querySelectorAll("[data-group]")]);
    const seen = new Set();
    order = groups.map((g, gi) => {
      const fill = getComputedStyle(g).getPropertyValue(`--${prefix}-ink`).trim();
      return [.../** @type {NodeListOf<HTMLElement>} */ (g.querySelectorAll("[data-key]"))].map((el) => {
        const key = /** @type {string} */ (el.dataset.key);
        const { x, y } = offsetIn(el, root);
        const w = el.offsetWidth, h = el.offsetHeight, hx = x + w / 2, hy = y + h / 2;
        let c = chips.get(key);
        if (!c) {
          const rect = document.createElementNS(NS, "rect");
          ink.append(rect);
          c = { el, key, group: gi, hx, hy, w, h, x: spring(hx, GLIDE), y: spring(hy, GLIDE), s: spring(first || reduced() ? 1 : 0.4, SPRINGS.pop), lift: spring(0, JOIN), rect, fill };
          chips.set(key, c);
        }
        Object.assign(c, { el, group: gi, hx, hy, w, h, fill });
        c.s.set(1);
        if (c !== drag?.chip) { if (reduced()) { c.x.jump(hx); c.y.jump(hy); } else { c.x.set(hx); c.y.set(hy); } }
        c.lift.set(el.hasAttribute("data-lifted") ? 1 : 0);
        seen.add(key);
        return key;
      });
    });
    for (const [key, c] of chips) if (!seen.has(key)) { c.rect.remove(); chips.delete(key); }
    // the necks: one between each pair of neighbours in a row; a new one grows out, a parted one melts away
    necks.forEach((n) => { n.used = false; });
    order.forEach((keys) => keys.slice(1).forEach((k, i) => {
      const a = /** @type {Chip} */ (chips.get(keys[i])), b = /** @type {Chip} */ (chips.get(k));
      const id = `${a.key}|${b.key}`;
      let n = necks.get(id);
      if (!n) {
        const line = document.createElementNS(NS, "line");
        line.setAttribute("stroke-linecap", "round");
        ink.prepend(line);
        n = { t: spring(first || reduced() ? 1 : 0, JOIN), line, used: true };
        necks.set(id, n);
      }
      n.used = true;
      n.t.set(Math.abs(a.hy - b.hy) < a.h / 2 ? 1 : 0);   // a chip that wrapped to the next line lets go
    }));
    for (const [id, n] of necks) if (!n.used) { n.t.set(0); if (n.t.x < 0.02) { n.line.remove(); necks.delete(id); } }
    first = false;
    paint();
  }

  function paint() {
    for (const c of chips.values()) {
      const k = Math.max(0, c.s.x) * (1 + LIFT * c.lift.x), w = c.w * k, h = c.h * k;
      paintAttr(c.rect, "x", (c.x.x - w / 2).toFixed(2));
      paintAttr(c.rect, "y", (c.y.x - h / 2).toFixed(2));
      paintAttr(c.rect, "width", w.toFixed(2));
      paintAttr(c.rect, "height", h.toFixed(2));
      paintAttr(c.rect, "rx", Math.min(CHIP_R, h / 2).toFixed(2));   // a drop while it buds, a rounded chip once it's whole
      paintAttr(c.rect, "fill", c.fill || "currentColor");
      // the label rides on its blob
      const dx = c.x.x - c.hx, dy = c.y.x - c.hy;
      c.el.style.transform = Math.abs(dx) + Math.abs(dy) > 0.05 || c.lift.x > 0.01 ? `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${(1 + LIFT * c.lift.x).toFixed(3)})` : "";
    }
    for (const [id, n] of necks) {
      const [ka, kb] = id.split("|"), a = chips.get(ka), b = chips.get(kb);
      if (!a || !b) { neck(n.line, { x: 0, y: 0 }, { x: 0, y: 0 }, 0); continue; }
      let t = Math.min(n.t.x, Math.max(0, a.s.x), Math.max(0, b.s.x));
      // the dragged chip pulls its necks thin; past SNAP_PX they snap and stay parted until it's let go
      if (drag && (a === drag.chip || b === drag.chip)) {
        const other = a === drag.chip ? b : a;
        const rest = Math.hypot(a.hx - b.hx, a.hy - b.hy);
        const stretch = Math.hypot(drag.chip.x.x - other.hx, drag.chip.y.x - other.hy) - rest;
        if (stretch > SNAP_PX) { drag.snapped.add(id); n.t.jump(0); }
        t = drag.snapped.has(id) ? 0 : t * Math.max(0.25, 1 - Math.max(0, stretch) / SNAP_PX);
      }
      paintAttr(n.line, "stroke", a.fill || "currentColor");
      neck(n.line, { x: a.x.x, y: a.y.x }, { x: b.x.x, y: b.y.x }, t > 0.15 ? a.h * NECK_SHARE * Math.min(1, t) : 0);
    }
  }

  /* the pointer drag: a press becomes a drag once it moves; the chip's ink follows the pointer */
  /** @type {null | { chip: Chip, id: number, sx: number, sy: number, ox: number, oy: number, on: boolean, snapped: Set<string> }} */
  let drag = null;
  const groupAt = (px, py) => groups.findIndex((g) => {
    const r = g.getBoundingClientRect();
    return px >= r.left && px <= r.right && py >= r.top && py <= r.bottom;
  });
  scope.on(root, "pointerdown", (/** @type {PointerEvent} */ e) => {
    const el = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest("[data-key]"));
    const c = el && chips.get(/** @type {string} */ (el.dataset.key));
    if (!c || e.button !== 0 || root.hasAttribute("data-disabled")) return;
    drag = { chip: c, id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: c.x.x, oy: c.y.x, on: false, snapped: new Set() };
  });
  scope.on(window, "pointermove", (/** @type {PointerEvent} */ e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.on) {
      if (Math.hypot(dx, dy) < DRAG_FROM_PX) return;
      drag.on = true;
      drag.chip.el.setAttribute("data-dragging", "");
      drag.chip.el.setPointerCapture?.(e.pointerId);
      drag.chip.lift.set(1);
    }
    e.preventDefault();
    drag.chip.x.jump(drag.ox + dx);
    drag.chip.y.jump(drag.oy + dy);
    const over = groupAt(e.clientX, e.clientY);
    groups.forEach((g, i) => g.toggleAttribute("data-over", i === over && i !== drag?.chip.group));
    paint();
  });
  const end = (/** @type {PointerEvent} */ e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    groups.forEach((g) => g.removeAttribute("data-over"));
    if (!d.on) return;
    d.chip.el.removeAttribute("data-dragging");
    d.chip.lift.set(0);
    // the necks it snapped grow back if it comes home; elsewhere sync() lets them go
    d.snapped.forEach((id) => necks.get(id)?.t.set(1));
    // a drag isn't a click: the press that ends it mustn't also toggle the chip
    swallowClick = true;
    scope.timeout(() => { swallowClick = false; }, 0);
    const to = e.type === "pointerup" ? groupAt(e.clientX, e.clientY) : -1;
    if (to < 0) { d.chip.x.set(d.chip.hx); d.chip.y.set(d.chip.hy); return; }
    // where it lands: before the first chip it's above or to the left of, in reading order
    const r = root.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    const others = order[to].filter((k) => k !== d.chip.key).map((k) => /** @type {Chip} */ (chips.get(k)));
    let index = others.findIndex((o) => py < o.hy - o.h / 2 || (Math.abs(py - o.hy) <= o.h / 2 && px < o.hx));
    if (index < 0) index = others.length;
    if (to === d.chip.group && order[to].indexOf(d.chip.key) === index) { d.chip.x.set(d.chip.hx); d.chip.y.set(d.chip.hy); return; }
    onDrop?.(d.chip.key, to, index);
  };
  let swallowClick = false;
  scope.on(root, "click", (/** @type {Event} */ e) => { if (swallowClick) { e.stopPropagation(); e.preventDefault(); } }, { capture: true });
  scope.on(window, "pointerup", end);
  scope.on(window, "pointercancel", end);

  scope.frame(paint);
  scope.attr(root, "data-mounted", "");
  scope.resize(root, sync);
  scope.defer(() => chips.forEach((c) => { c.el.style.transform = ""; }));
  sync();

  return {
    /** The chips moved (or were added or removed): measure, and glide everything to its place. */
    sync,
  };
}
