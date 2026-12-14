/*
  Drop Target: places that reach for what you carry, and swallow it.

  The items and the targets are blobs of ink in one goo layer. Pick an item
  up and carry it, and every target puts out an arm toward it (core/reach.js):
  far off, a short feeler that wobbles; nearer, the arm grows longer and
  thicker until it melts into the item. Pull away and the arm thins and
  snaps back. Let go on a target and it swallows the item: the item is drawn
  into its middle as it shrinks away, and the target gulps, a squash that
  wobbles out. Let go anywhere else and the item glides home.

  The engine is the ink, the reach and the pointer drag. React keeps the
  items, the keys and the ARIA, and hears onDrop(item, target) once the
  swallow is done; it removes the item (or moves it) and calls sync().

    const { api } = mount(root, dropTarget, { onDrop: (item, target) => file(item, target) });
    api.sync();                  // after every render that adds or removes an item
    api.drop(item, target);      // the keys' drop: the same swallow

  Items are marked data-item, targets data-target; both carry a stable
  data-key. An item marked data-lifted (picked up by the keys) is carried
  toward the target marked data-aimed, and only that one reaches.
*/

import { spring, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { reach, fadeLife } from "../core/reach.js";

const NS = "http://www.w3.org/2000/svg";

const DRAG_FROM_PX = 4;       // a press that moves less than this is a click, not a drag
const RANGE_PX = 240;         // how far off a target starts to notice what you carry
const HIT_PAD_PX = 14;        // a drop this close outside a target still counts
const SWALLOW_MS = 260;       // the item drawn in, before the target gulps and React hears of it
const GULP_KICK = 30;         // the target's squash as it swallows, in scale per second
const SQUASH = 0.14;          // how much wider (and shorter) a gulp makes a target
const LIFT = 0.04;            // a carried item, this much bigger
/* an item gliding home, or into a target */
const GLIDE = { stiffness: 340, damping: 30 };
/* a target's gulp: a squash that wobbles out */
const GULP = { stiffness: 420, damping: 10 };
/* an item shrinking away inside the target */
const SHRINK = { stiffness: 260, damping: 26 };
/* targets and items sit well apart; the blur only matters where an arm meets the item */
const DROP_GOO = { blur: 5, alpha: 22, bias: -9, crisp: true, region: [20, 40] };

/** The offset of el inside root, through every positioned ancestor between them. */
function offsetIn(el, root) {
  let x = 0, y = 0;
  for (let at = el; at && at !== root; at = /** @type {HTMLElement | null} */ (at.offsetParent)) { x += at.offsetLeft; y += at.offsetTop; }
  return { x, y };
}

/**
 * @param {HTMLElement} root  @param {import("../core/mount.js").Scope} scope
 * @param {{ onDrop?: (item: string, target: string) => void, prefix?: string }} [options]
 */
export function dropTarget(root, scope, { onDrop, prefix = "gk-drop-target" } = {}) {
  const goo = scope.append(root, (() => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", `${prefix}-goo`);
    svg.setAttribute("aria-hidden", "true");
    svg.append(document.createElementNS(NS, "g"));
    return svg;
  })(), root.firstChild);
  const ink = /** @type {SVGGElement} */ (goo.firstChild);
  ink.setAttribute("filter", ensureGooFilter(`${prefix}-filter`, DROP_GOO));
  const make = (tag) => /** @type {any} */ (ink.appendChild(document.createElementNS(NS, tag)));

  /** @typedef {{ el: HTMLElement, key: string, hx: number, hy: number, w: number, h: number, r: number, rect: SVGRectElement }} Shape */
  /** @type {Map<string, Shape & { x: any, y: any, s: any, lift: any, gone: boolean }>} */
  const items = new Map();
  /** @type {Map<string, Shape & { arm: SVGCircleElement[], life: number, near: number, gulp: any, seed: number }>} */
  const targets = new Map();

  function measure(el) {
    const { x, y } = offsetIn(el, root), w = el.offsetWidth, h = el.offsetHeight;
    return { el, hx: x + w / 2, hy: y + h / 2, w, h, r: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 12 };
  }

  /** Where everything sits now: new shapes are made, gone ones taken away. */
  function sync() {
    const seenI = new Set(), seenT = new Set();
    root.querySelectorAll("[data-item]").forEach((node) => {
      const el = /** @type {HTMLElement} */ (node), key = /** @type {string} */ (el.dataset.key), m = measure(el);
      let it = items.get(key);
      if (!it) items.set(key, it = { key, ...m, rect: make("rect"), x: spring(m.hx, GLIDE), y: spring(m.hy, GLIDE), s: spring(1, SHRINK), lift: spring(0, GLIDE), gone: false });
      Object.assign(it, m);
      if (it !== drag?.item && !it.gone) { it.x.set(m.hx); it.y.set(m.hy); }
      it.lift.set(el.hasAttribute("data-lifted") ? 1 : 0);
      seenI.add(key);
    });
    root.querySelectorAll("[data-target]").forEach((node, i) => {
      const el = /** @type {HTMLElement} */ (node), key = /** @type {string} */ (el.dataset.key), m = measure(el);
      let t = targets.get(key);
      if (!t) {
        const rect = make("rect");
        targets.set(key, t = { key, ...m, rect, arm: Array.from({ length: 4 }, () => make("circle")), life: 0, near: 0, gulp: spring(0, GULP), seed: i * 1.7 });
      }
      Object.assign(t, m);
      seenT.add(key);
    });
    for (const [k, it] of items) if (!seenI.has(k)) { it.rect.remove(); items.delete(k); }
    for (const [k, t] of targets) if (!seenT.has(k)) { t.rect.remove(); t.arm.forEach((c) => c.remove()); targets.delete(k); }
    wake();
    paint();
  }

  const rect = (el, cx, cy, w, h, r) => {
    w = Math.max(0, w); h = Math.max(0, h);
    el.setAttribute("x", (cx - w / 2).toFixed(2)); el.setAttribute("y", (cy - h / 2).toFixed(2));
    el.setAttribute("width", w.toFixed(2)); el.setAttribute("height", h.toFixed(2));
    el.setAttribute("rx", Math.min(r, w / 2, h / 2).toFixed(2));
  };

  /** What's being carried, by the pointer or the keys, and which targets may reach for it. */
  function carried() {
    // held off-centre, the place you're holding is what the targets reach for (and what's dropped)
    if (drag?.on) return { item: drag.item, aimed: null, gx: drag.gx, gy: drag.gy };
    const el = root.querySelector("[data-item][data-lifted]");
    const item = el && items.get(/** @type {string} */ (/** @type {HTMLElement} */ (el).dataset.key));
    if (!item || item.gone) return null;
    const aimed = root.querySelector("[data-target][data-aimed]");
    return { item, aimed: aimed && /** @type {HTMLElement} */ (aimed).dataset.key, gx: 0, gy: 0 };
  }

  function paint() {
    for (const it of items.values()) {
      const k = Math.max(0, it.s.x) * (1 + LIFT * it.lift.x);
      rect(it.rect, it.x.x, it.y.x, it.w * k, it.h * k, it.r * k);
      const dx = it.x.x - it.hx, dy = it.y.x - it.hy;
      it.el.style.transform = Math.abs(dx) + Math.abs(dy) > 0.05 || Math.abs(k - 1) > 0.002 ? `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${k.toFixed(3)})` : "";
      it.el.style.opacity = it.gone ? Math.max(0, it.s.x * 1.4 - 0.4).toFixed(3) : "";
    }
    for (const t of targets.values()) {
      const q = t.gulp.x;
      rect(t.rect, t.hx, t.hy, t.w * (1 + q * SQUASH), t.h * (1 - q * SQUASH), t.r);
    }
  }

  /* the reach: each target's arm grows toward what's carried, and fades when it's put down */
  let ticking = false;
  function wake() {
    if (ticking) return;
    ticking = true;
    scope.animate((dt) => {
      const c = carried(), at = performance.now() / 1000;
      let busy = !!c;
      for (const t of targets.values()) {
        const want = c && (!c.aimed || c.aimed === t.key) && !c.item.gone ? 1 : 0;
        t.life = fadeLife(t.life, want, dt);
        if (t.life < 0.02 && !want) { t.life = 0; t.near = 0; t.arm.forEach((a) => a.setAttribute("r", "0")); t.el.removeAttribute("data-near"); continue; }
        busy = true;
        const to = c ? { x: c.item.x.x + c.gx, y: c.item.y.x + c.gy } : { x: t.hx, y: t.hy };
        // aimed by the keys, the arm reaches all the way: it's the one you'll drop on
        const reachTo = c?.aimed === t.key ? { x: t.hx + (to.x - t.hx) * 0.999, y: t.hy + (to.y - t.hy) * 0.999 } : to;
        t.near = reach(t.arm, { x: t.hx, y: t.hy }, reachTo, {
          life: t.life, rx: Math.min(t.w, t.h) / 2, radius: Math.min(t.h, 48) * 0.26, range: c?.aimed === t.key ? 1e9 : RANGE_PX, t: at, seed: t.seed,
        });
        t.el.toggleAttribute("data-near", t.near > 0.55 && want === 1);
      }
      if (!busy) ticking = false;
      return busy;
    });
  }

  /** The item is drawn into the target and shrinks away; the target gulps; then React hears. */
  function swallow(item, target) {
    if (item.gone) return;
    item.gone = true;
    item.el.removeAttribute("data-dragging");
    item.x.set(target.hx); item.y.set(target.hy);
    item.s.set(0);
    item.lift.set(0);
    scope.timeout(() => {
      target.gulp.kick(reduced() ? 0 : GULP_KICK);
      target.el.removeAttribute("data-near");
      onDrop?.(item.key, target.key);
    }, reduced() ? 0 : SWALLOW_MS);
  }

  /* the pointer: a press becomes a carry once it moves */
  /** @type {null | { item: any, id: number, sx: number, sy: number, ox: number, oy: number, gx: number, gy: number, on: boolean }} */
  let drag = null;
  const targetAt = (px, py) => [...targets.values()].find((t) => {
    const r = t.el.getBoundingClientRect();
    return px >= r.left - HIT_PAD_PX && px <= r.right + HIT_PAD_PX && py >= r.top - HIT_PAD_PX && py <= r.bottom + HIT_PAD_PX;
  });
  scope.on(root, "pointerdown", (/** @type {PointerEvent} */ e) => {
    const el = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest("[data-item]"));
    const it = el && items.get(/** @type {string} */ (el.dataset.key));
    if (!it || it.gone || e.button !== 0 || root.hasAttribute("data-disabled")) return;
    const r = root.getBoundingClientRect();
    drag = { item: it, id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: it.x.x, oy: it.y.x, gx: e.clientX - r.left - it.x.x, gy: e.clientY - r.top - it.y.x, on: false };
  });
  scope.on(window, "pointermove", (/** @type {PointerEvent} */ e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.on) {
      if (Math.hypot(dx, dy) < DRAG_FROM_PX) return;
      drag.on = true;
      drag.item.el.setAttribute("data-dragging", "");
      drag.item.lift.set(1);
      wake();
    }
    e.preventDefault();
    drag.item.x.jump(drag.ox + dx);
    drag.item.y.jump(drag.oy + dy);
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
    const t = e.type === "pointerup" ? targetAt(e.clientX, e.clientY) : undefined;
    if (t) { swallow(d.item, t); return; }
    d.item.el.removeAttribute("data-dragging");
    d.item.lift.set(0);
    d.item.x.set(d.item.hx); d.item.y.set(d.item.hy);
  };
  scope.on(root, "click", (/** @type {Event} */ e) => { if (swallowClick) { e.stopPropagation(); e.preventDefault(); } }, { capture: true });
  scope.on(window, "pointerup", end);
  scope.on(window, "pointercancel", end);

  scope.frame(paint);
  scope.attr(root, "data-mounted", "");
  scope.resize(root, sync);
  scope.defer(() => items.forEach((it) => { it.el.style.transform = it.el.style.opacity = ""; }));
  sync();

  return {
    sync,
    /** The keys' drop: the item is swallowed by the target, as if let go on it. */
    drop(itemKey, targetKey) {
      const it = items.get(itemKey), t = targets.get(targetKey);
      if (it && t) swallow(it, t);
    },
  };
}
