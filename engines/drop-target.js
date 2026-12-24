/*
  Drop Target: places that reach for what you carry, and swallow it.

  The items and the targets are blobs of ink in one goo layer. Grab an item
  and it crumbles: the card breaks into drops that run, one after another,
  to gather into a single drop under the pointer, so what you carry is small
  and it's plain what's beneath it. Every target puts out an arm toward the
  drop (core/reach.js): far off, a short feeler that wobbles; the one you're
  over swells and reaches all the way, melting into it. Let go on a target
  and the drop slides into its middle as it shrinks away, and the target
  gulps, a squash that wobbles out. Let go anywhere else and the drops run
  back and the card pulls itself together.

  The engine is the ink, the reach and the pointer drag. React keeps the
  items, the keys and the ARIA, and hears onDrop(item, target) once the
  swallow is done; it removes the item (or moves it) and calls sync().

    const { api } = mount(root, dropTarget, { onDrop: (item, target) => file(item, target) });
    api.sync();                  // after every render that adds or removes an item
    api.drop(item, target);      // the keys' drop: the same swallow

  Items are marked data-item, targets data-target; both carry a stable
  data-key. An item marked data-lifted (picked up by the keys) crumbles where
  it is, and only the target marked data-aimed reaches for it. Items inside
  an element marked data-panel share that one surface (a list with rules
  between its rows) instead of having one each; a grabbed row crumbles out
  of it, opening a hole that the list's two halves round off around, and
  the hole closes once the row is gone.
*/

import { spring, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { reach, fadeLife } from "../core/reach.js";
import { neck } from "../core/neck.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";

const DRAG_FROM_PX = 4;       // a press that moves less than this is a click, not a drag
const RANGE_PX = 240;         // how far off a target starts to notice what you carry
const HIT_PAD_PX = 14;        // a drop this close outside a target still counts
const SWALLOW_MS = 260;       // the item drawn in, before the target gulps and React hears of it
const GULP_KICK = 30;         // the target's squash as it swallows, in scale per second
const SQUASH = 0.14;          // how much wider (and shorter) a gulp makes a target
const CRUMBS = 4;             // grabbed, a card leaves this many crumbs behind, which are pulled after it into the drop
const CRUMB_R = 5;            // a crumb's radius, give or take a third
const DROP_R = 15;            // the gathered drop's radius: small enough that what's under the pointer is plain to see
const STEM_PX = 22;           // a row peeling out of a list stays tied to it by a stem this thick, which thins and snaps
const OVER_GROW = 0.07;       // the target you're over swells this much, to say "here"
/* an item gliding home, or into a target */
const GLIDE = { stiffness: 340, damping: 30 };
/* a target's gulp: a squash that wobbles out */
const GULP = { stiffness: 420, damping: 10 };
/* the card crumbling into drops as it's grabbed, and pulling back together if it's let go nowhere */
const CRUMBLE = { stiffness: 170, damping: 21 };
/* the drop sliding into the target it's dropped on */
const SETTLE = { stiffness: 300, damping: 26 };
/* an item shrinking away inside the target */
const SHRINK = { stiffness: 260, damping: 26 };
/* targets 10px apart stay apart at rest; the blur is for the stem, the crumbs gathering and an arm meeting the drop */
const DROP_GOO = { blur: 5, alpha: 22, bias: -9, crisp: true, region: [20, 40] };

const clamp01 = (v) => Math.max(0, Math.min(1, v));
/** "rgb(r, g, b)" as numbers, or null for a colour it can't read. */
const rgbOf = (c) => { const m = /rgba?\(([\d.]+),?\s*([\d.]+),?\s*([\d.]+)/.exec(c); return m ? [+m[1], +m[2], +m[3]] : null; };
const smooth = (t) => t * t * (3 - 2 * t);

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
export function dropTarget(root, scope, { onDrop, prefix = "dl-drop-target" } = {}) {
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
  /** @type {Map<string, Shape & { x: any, y: any, s: any, carry: any, px: any, py: any, bx: number, by: number, stem: SVGLineElement, mix: (t: number, f?: number) => string, own: boolean, paint?: SVGLinearGradientElement, crumbs: { el: SVGCircleElement, x: any, y: any, r: number, at: number }[], keyed: boolean, gone: boolean }>} */
  const items = new Map();
  /** @type {Map<string, Shape & { arm: SVGCircleElement[], life: number, near: number, gulp: any, over: any, seed: number }>} */
  const targets = new Map();

  function measure(el) {
    const { x, y } = offsetIn(el, root), w = el.offsetWidth, h = el.offsetHeight;
    return { el, hx: x + w / 2, hy: y + h / 2, w, h, r: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 12 };
  }

  /** @type {null | { hx: number, w: number, r: number, above: SVGPathElement, below: SVGPathElement, y: any, h: any,
   *   hole: null | { key: string, y0: number, h: any } }} */
  let panel = null;
  let paints = 0;
  /** A rounded box as a path, with its own radius at the top and at the bottom. */
  const box = (el, x, y, w, h, rt, rb) => {
    if (w <= 0.5 || h <= 0.5) { paintAttr(el, "d", ""); return; }
    rt = Math.min(rt, w / 2, h / 2); rb = Math.min(rb, w / 2, h / 2);
    const f = (v) => v.toFixed(2);
    paintAttr(el, "d", `M${f(x + rt)},${f(y)}H${f(x + w - rt)}A${f(rt)},${f(rt)} 0 0 1 ${f(x + w)},${f(y + rt)}V${f(y + h - rb)}`
      + `A${f(rb)},${f(rb)} 0 0 1 ${f(x + w - rb)},${f(y + h)}H${f(x + rb)}A${f(rb)},${f(rb)} 0 0 1 ${f(x)},${f(y + h - rb)}V${f(y + rt)}`
      + `A${f(rt)},${f(rt)} 0 0 1 ${f(x + rt)},${f(y)}Z`);
  };
  /* the list's surface: whole at rest; while a row is out of it, the halves above and below its place, each rounded
     off at the hole, and when the row is gone the hole closes up as the rows below glide up */
  function paintPanel() {
    if (!panel) return;
    const top = panel.y.x - panel.h.x / 2, bottom = panel.y.x + panel.h.x / 2, x = panel.hx - panel.w / 2, r = panel.r;
    const out = [...items.values()].find((it) => it.gone || it.carry.x > 0.001);
    let hole = panel.hole;
    if (out && (!hole || hole.key !== out.key)) hole = panel.hole = { key: out.key, y0: 0, h: spring(out.h, GLIDE) };
    if (hole) {
      const it = items.get(hole.key);
      if (it && !it.gone && it.carry.x <= 0.001) hole = panel.hole = null;   // put back: it fills its place again
      else if (it) { hole.y0 = it.y.x - it.h / 2; hole.h.jump(it.h); }
      else { hole.h.set(0); if (hole.h.x < 0.3) hole = panel.hole = null; }   // gone: the hole closes
    }
    if (!hole) { box(panel.above, x, top, panel.w, bottom - top, r, r); box(panel.below, 0, 0, 0, 0, 0, 0); return; }
    const hh = Math.max(0, hole.h.x), a = hole.y0 - top, b = bottom - hole.y0 - hh;
    // the ends at the hole round off as far as the hole is open, so it closes without a notch; a half with nothing
    // beyond it keeps the list's own corner there
    const inner = Math.min(r, hh / 2);
    box(panel.above, x, top, panel.w, a, r, b > 0.5 ? inner : r);
    box(panel.below, x, hole.y0 + hh, panel.w, b, a > 0.5 ? inner : r, r);
  }
  /** Crumble an item into drops (1), or pull it back together (0); the drops are drawn last, over the targets. */
  function crumble(it, to) {
    if (to && it.carry.x < 0.05) {
      // the body and its crumbs are drawn last, over the targets; the crumbs start where they lie along the card
      // the two colours it goes between, read once per grab (a colour-mix in the fill doesn't paint right under the filter)
      // an item with colours of its own (a photo) crumbles into those, one or two across it; anything else into the accent
      const probe = it.crumbs[0].el, own = (n) => it.el.style.getPropertyValue(n).trim();
      const read = (v) => { probe.style.fill = v; const c = rgbOf(getComputedStyle(probe).fill); probe.style.fill = ""; return c; };
      const from = rgbOf(getComputedStyle(ink).fill), accent = "var(--dl-drop-target-carry, var(--dl-color-accent))";
      it.own = !!own("--dl-drop-target-carry");
      const to = read(own("--dl-drop-target-carry") || accent), to2 = own("--dl-drop-target-carry-2") ? read(own("--dl-drop-target-carry-2")) : to;
      it.mix = (t, f = 0) => (from && to && to2
        ? `rgb(${from.map((v, j) => Math.round(v + (to[j] + (to2[j] - to[j]) * f - v) * t)).join(",")})`
        : t < 0.5 ? "" : accent);
      if (it.own && to2 !== to && !it.paint) {
        // two colours: the body is painted with a gradient across it, corner to corner like the photo
        const defs = goo.querySelector("defs") ?? goo.insertBefore(document.createElementNS(NS, "defs"), goo.firstChild);
        it.paint = /** @type {SVGLinearGradientElement} */ (defs.appendChild(document.createElementNS(NS, "linearGradient")));
        it.paint.id = `${prefix}-paint-${++paints}`;
        ["x1", "y1"].forEach((a) => it.paint?.setAttribute(a, "0"));
        ["x2", "y2"].forEach((a) => it.paint?.setAttribute(a, "1"));
        it.paint.append(document.createElementNS(NS, "stop"), document.createElementNS(NS, "stop"));
        it.paint.lastElementChild?.setAttribute("offset", "1");
      }
      ink.appendChild(it.stem);
      ink.appendChild(it.rect);
      it.crumbs.forEach((b, i) => {
        ink.appendChild(b.el);
        b.x.jump(it.hx - it.w / 2 + it.w * b.at); b.y.jump(it.hy + (i % 2 ? 0.22 : -0.18) * it.h);
      });
    }
    if (reduced()) it.carry.jump(to); else it.carry.set(to);
    wake();
  }

  /** Where everything sits now: new shapes are made, gone ones taken away. */
  function sync() {
    const seenI = new Set(), seenT = new Set();
    root.querySelectorAll("[data-item]").forEach((node) => {
      const el = /** @type {HTMLElement} */ (node), key = /** @type {string} */ (el.dataset.key), m = measure(el);
      let it = items.get(key);
      if (!it) {
        items.set(key, it = { key, ...m, rect: make("rect"), x: spring(m.hx, GLIDE), y: spring(m.hy, GLIDE), s: spring(1, SHRINK), keyed: false,
          carry: spring(0, CRUMBLE), px: spring(m.hx, SETTLE), py: spring(m.hy, SETTLE), bx: m.hx, by: m.hy, stem: make("line"), mix: () => "", own: false, gone: false,
          // each crumb trails a little further behind than the one before, so they arrive one by one
          crumbs: Array.from({ length: CRUMBS }, (_, i) => {
            const el = make("circle"), k = 150 - i * 22;
                        const lag = { stiffness: k, damping: 2 * Math.sqrt(k) * 0.72 };
            return { el, x: spring(m.hx, lag), y: spring(m.hy, lag), r: CRUMB_R * (0.7 + ((i * 7) % 5) / 6), at: [0.12, 0.88, 0.36, 0.64][i % 4] };
          }) });
      }
      Object.assign(it, m);
      if (it !== drag?.item && !it.gone) { it.x.set(m.hx); it.y.set(m.hy); }
      // picked up by the keys, it crumbles in place, into a drop at its middle; put back, it pulls together
      const keyed = el.hasAttribute("data-lifted");
      if (keyed !== it.keyed && !it.gone && drag?.item !== it) {
        it.keyed = keyed;
        if (keyed) { it.px.jump(m.hx); it.py.jump(m.hy); crumble(it, 1); } else crumble(it, 0);
      }
      seenI.add(key);
    });
    root.querySelectorAll("[data-target]").forEach((node, i) => {
      const el = /** @type {HTMLElement} */ (node), key = /** @type {string} */ (el.dataset.key), m = measure(el);
      let t = targets.get(key);
      if (!t) {
        const rect = make("rect");
        targets.set(key, t = { key, ...m, rect, arm: Array.from({ length: 4 }, () => make("circle")), life: 0, near: 0, gulp: spring(0, GULP), over: spring(0, GLIDE), seed: i * 1.7 });
      }
      Object.assign(t, m);
      seenT.add(key);
    });
    // the shared surface of a list: it draws in (or out) to fit the rows that are left
    const pel = /** @type {HTMLElement | null} */ (root.querySelector("[data-panel]"));
    if (pel) {
      const m = measure(pel);
      if (!panel) panel = { ...m, above: make("path"), below: make("path"), y: spring(m.hy, GLIDE), h: spring(m.h, GLIDE), hole: null };
      Object.assign(panel, { hx: m.hx, w: m.w, r: m.r });
      panel.y.set(m.hy); panel.h.set(m.h);
      ink.insertBefore(panel.below, ink.firstChild);
      ink.insertBefore(panel.above, ink.firstChild);
    } else if (panel) { panel.above.remove(); panel.below.remove(); panel = null; }
    for (const [k, it] of items) if (!seenI.has(k)) { it.rect.remove(); it.stem.remove(); it.paint?.remove(); it.crumbs.forEach((b) => b.el.remove()); items.delete(k); }
    for (const [k, t] of targets) if (!seenT.has(k)) { t.rect.remove(); t.arm.forEach((c) => c.remove()); targets.delete(k); }
    wake();
    paint();
  }

  const rect = (el, cx, cy, w, h, r) => {
    w = Math.max(0, w); h = Math.max(0, h);
    paintAttr(el, "x", (cx - w / 2).toFixed(2)); paintAttr(el, "y", (cy - h / 2).toFixed(2));
    paintAttr(el, "width", w.toFixed(2)); paintAttr(el, "height", h.toFixed(2));
    paintAttr(el, "rx", Math.min(r, w / 2, h / 2).toFixed(2));
  };

  /** What's being carried, by the pointer or the keys, and which targets may reach for it. */
  function carried() {
    // carried by the pointer, it's a drop under the pointer: that's what the targets reach for, and the one under
    // it is the one it will go into
    if (drag?.on) return { item: drag.item, aimed: drag.over, at: { x: drag.item.bx, y: drag.item.by } };
    const el = root.querySelector("[data-item][data-lifted]");
    const item = el && items.get(/** @type {string} */ (/** @type {HTMLElement} */ (el).dataset.key));
    if (!item || item.gone) return null;
    const aimed = root.querySelector("[data-target][data-aimed]");
    return { item, aimed: aimed && /** @type {HTMLElement} */ (aimed).dataset.key, at: { x: item.bx, y: item.by } };
  }

  function paint() {
    paintPanel();
    const bare = !!panel;
    for (const it of items.values()) {
      const c = clamp01(it.carry.x), live = Math.max(0, it.s.x);
      // the body: the card itself, rounding up into a drop where it lies, then pulled off to the pointer on a stem
      const es = smooth(clamp01(c * 1.3)), ep = smooth(clamp01((c - 0.2) / 0.8));
      it.bx = it.x.x + (it.px.x - it.x.x) * ep;
      it.by = it.y.x + (it.py.x - it.y.x) * ep;
      const k = c > 0.001 ? live : bare ? 0 : live;
      rect(it.rect, it.bx, it.by, (it.w + (DROP_R * 2 - it.w) * es) * k, (it.h + (DROP_R * 2 - it.h) * es) * k, it.r + (DROP_R - it.r) * es);
      // it keeps the list's ink while it rounds up and pulls away, and lights up only as it reaches the pointer
      // a photo is its colours already, so it shows them at once; anything else lights up as it reaches the pointer
      const t = it.own ? smooth(clamp01(c * 2.5)) : smooth(clamp01((ep - 0.6) / 0.4));
      if (c <= 0.001) it.rect.style.fill = "";
      else if (it.paint) {
        it.paint.firstElementChild?.setAttribute("stop-color", it.mix(t, 0));
        it.paint.lastElementChild?.setAttribute("stop-color", it.mix(t, 1));
        it.rect.style.fill = `url(#${it.paint.id})`;
      } else it.rect.style.fill = it.mix(t);
      // out of a list, a stem ties it to the place it left, from the nearest point of that row; it thins and snaps
      const sx = Math.max(it.hx - it.w / 2 + it.r, Math.min(it.hx + it.w / 2 - it.r, it.bx));
      const sy = Math.max(it.hy - it.h / 4, Math.min(it.hy + it.h / 4, it.by));
      neck(it.stem, { x: sx, y: sy }, { x: it.bx, y: it.by }, bare && !it.gone ? STEM_PX * (1 - smooth(clamp01((c - 0.2) / 0.5))) * Math.min(1, c * 6) : 0);
      // the crumbs: bits of the card left behind where it was, each pulled after the body on its own lag, melting into
      // it as they arrive; a row's are the list's ink, a photo's its colour at that spot
      it.crumbs.forEach((b) => {
        if (c <= 0.001) { paintAttr(b.el, "r", "0"); return; }
        b.x.set(it.bx); b.y.set(it.by);
        const far = clamp01((Math.hypot(b.x.x - it.bx, b.y.x - it.by) - DROP_R * 0.4) / 28);
        paintAttr(b.el, "cx", b.x.x.toFixed(2)); paintAttr(b.el, "cy", b.y.x.toFixed(2));
        paintAttr(b.el, "r", (b.r * far * Math.min(1, c * 3) * live).toFixed(2));
        b.el.style.fill = it.own ? it.mix(t, b.at) : "";
      });
      it.el.toggleAttribute("data-carried", c > 0.001 || it.gone);
      if (c > 0.001) {
        // its words ride inside the body, shrinking and fading as it rounds up, and come back as it pulls together
        const q = 1 + (0.35 - 1) * es;
        it.el.style.transform = `translate(${(it.bx - it.hx).toFixed(2)}px, ${(it.by - it.hy).toFixed(2)}px) scale(${q.toFixed(3)})`;
        it.el.style.opacity = Math.max(0, 1 - smooth(clamp01(c * 2.2))).toFixed(3);
        continue;
      }
      const dx = it.x.x - it.hx, dy = it.y.x - it.hy, ek = bare ? 1 : live;
      it.el.style.transform = Math.abs(dx) + Math.abs(dy) > 0.05 || Math.abs(ek - 1) > 0.002 ? `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${ek.toFixed(3)})` : "";
      it.el.style.opacity = it.gone ? Math.max(0, it.s.x * 1.4 - 0.4).toFixed(3) : "";
    }
    for (const t of targets.values()) {
      const q = t.gulp.x, g = 1 + OVER_GROW * t.over.x;
      rect(t.rect, t.hx, t.hy, t.w * (1 + q * SQUASH) * g, t.h * (1 - q * SQUASH) * g, t.r);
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
        if (t.life < 0.02 && !want) { t.life = 0; t.near = 0; t.arm.forEach((a) => paintAttr(a, "r", "0")); t.el.removeAttribute("data-near"); continue; }
        busy = true;
        const to = c ? c.at : { x: t.hx, y: t.hy };
        // the one it will go into (under the pointer, or aimed by the keys) reaches all the way; the rest only feel
        const reachTo = c?.aimed === t.key ? { x: t.hx + (to.x - t.hx) * 0.999, y: t.hy + (to.y - t.hy) * 0.999 } : to;
        t.near = reach(t.arm, { x: t.hx, y: t.hy }, reachTo, {
          life: t.life, rx: Math.min(t.w, t.h) / 2, radius: Math.min(t.h, 48) * 0.26, range: c?.aimed === t.key ? 1e9 : RANGE_PX, t: at, seed: t.seed,
        });
        const here = want === 1 && c?.aimed === t.key;
        t.el.toggleAttribute("data-near", here);
        t.over.set(here ? 1 : 0);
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
    target.over.set(0);
    // a crumbled item: its drop slides into the target; a whole one (the keys) is drawn in as it is
    if (item.carry.x > 0.001) { item.px.set(target.hx); item.py.set(target.hy); }
    else { item.x.set(target.hx); item.y.set(target.hy); }
    item.s.set(0);
    scope.timeout(() => {
      target.gulp.kick(reduced() ? 0 : GULP_KICK);
      target.el.removeAttribute("data-near");
      onDrop?.(item.key, target.key);
    }, reduced() ? 0 : SWALLOW_MS);
  }

  /* the pointer: a press becomes a carry once it moves */
  /** @type {null | { item: any, id: number, sx: number, sy: number, on: boolean, over: string | null }} */
  let drag = null;
  const targetAt = (px, py) => [...targets.values()].find((t) => {
    const r = t.el.getBoundingClientRect();
    return px >= r.left - HIT_PAD_PX && px <= r.right + HIT_PAD_PX && py >= r.top - HIT_PAD_PX && py <= r.bottom + HIT_PAD_PX;
  });
  scope.on(root, "pointerdown", (/** @type {PointerEvent} */ e) => {
    const el = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest("[data-item]"));
    const it = el && items.get(/** @type {string} */ (el.dataset.key));
    if (!it || it.gone || e.button !== 0 || root.hasAttribute("data-disabled")) return;
    drag = { item: it, id: e.pointerId, sx: e.clientX, sy: e.clientY, on: false, over: null };
  });
  scope.on(window, "pointermove", (/** @type {PointerEvent} */ e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.on) {
      if (Math.hypot(dx, dy) < DRAG_FROM_PX) return;
      drag.on = true;
      drag.item.el.setAttribute("data-dragging", "");
      // it crumbles: the card breaks into drops that gather under the pointer
      crumble(drag.item, 1);
    }
    e.preventDefault();
    const r = root.getBoundingClientRect();
    drag.item.px.jump(e.clientX - r.left);
    drag.item.py.jump(e.clientY - r.top);
    drag.over = targetAt(e.clientX, e.clientY)?.key ?? null;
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
    // let go nowhere: the drops run back and the card pulls itself together
    crumble(d.item, 0);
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
