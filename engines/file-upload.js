/*
  File Upload: the drop zone reaches for the file, takes it in, and the file
  grows out of it into the list.

  Drag a file over the page and the zone wakes: it lifts a shade of grey and
  puts out an arm toward the file, longer and thicker the nearer it comes,
  wavering a little while it's far, like a feeler. Bring the file over the
  zone and the arm folds back in as the whole zone swells to take it, and
  wobbles there like jelly, waiting. Drop it (or pick a file with browse)
  and the zone gulps, then wobbles out for about 0.7 s as it settles.

  Something carried by hand within the page (carry and release, say a
  sample file's pill) is drawn as goo too: the zone's arm reaches it and
  joins it on a neck, over the zone it runs into the zone, and let go there
  it's swallowed. Let go anywhere else, it slides back where it came from,
  melting as it goes.

  It all sits in one window: the zone is a panel inset in a card, and the
  files are listed in the card under it. Drop a file and the zone gulps; the
  card grows down to make room, and the file's icon buds out of the zone's
  bottom edge: a small drop that swells into a rounded square and slides
  down into its place, held to the zone by a neck that thins and lets go on
  the way. Newest files go at the top, so a bud never has to pass through a
  row; the rows already there slide down. The row's words fade in as its
  icon fills out.

  While a file uploads, a bead of ink runs along under its name, its head
  fizzing with little drops that break off and rejoin it. When it's done,
  the bar runs back into the file's icon, which rounds in to meet it, and
  gathers there into one round drop that becomes the tick. If it fails, the
  bar runs back to nothing. Remove a file and its icon shrinks away where it
  was while the rows below slide up and the card closes up after it; clear
  them all and they go one after another, from the bottom.

  The zone, the arm, the icons and the necks are drawn as goo, so anything
  that comes from the zone stays joined to it while it's close. The ink is a
  second, finer goo layer over them, and the card a plain one under all.

  The engine is only the motion. React keeps the files, their progress and
  the ARIA, and renders the zone and the rows; it calls drag(state, x, y)
  while a file is dragged over the page and gulp() when one is dropped. Rows
  are the list's children with a data-id; their progress is read from
  data-progress (0 to 1), the bar's path from the row's track element and
  the tick's place from its kind (icon) element. The engine sets
  --gk-file-upload-done (0 to 1) on each row as its tick rounds out, for the
  icon to give way to the tick's mark.

    const { api } = mount(root, fileUpload);
    api.drag("page", 400, 120); api.drag("zone", 300, 60); api.gulp();
*/

import { spring, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { neck } from "../core/neck.js";
import { reach, fadeLife } from "../core/reach.js";
import { LIFE } from "../core/lifecycle.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";

const ZONE_R = 14;                   // corner radii, shared with file-upload.css
const CHIP_R = 10;                   // the icon's corner radius (file-upload.css)
const ARM = 4;                       // circles in the arm
const ARM_RADIUS = 15;               // its thickest, where it leaves the zone
const ARM_RANGE = 320;               // px from the zone at which it starts to reach
const SWELL_PX = 6;                  // how much bigger the zone gets with a file over it
const GULP_KICK = 40;                // the zone's swell as it takes the drop…
const GULP_PX = 4;                   // …in px per unit of the gulp spring
const HOVER_WOBBLE_PX = 2.5;         // the jelly wobble while a file waits over the zone…
const HOVER_WOBBLE_HZ = 2.6;         // …and how fast it goes
const WOBBLE_KICK = 90;              // the wobble a taken file sets off, in px/s (about 4px at first)
const WOBBLE_SQUASH = 0.7;           // as the zone widens it gets that much shorter, and back
const BUD_AFTER_GULP_MS = 140;       // the gulp shows before the first file buds
const BUD_STAGGER_MS = 110;          // between one file budding out and the next
const CLEAR_STAGGER_MS = 55;         // between one row going and the next, when they're all cleared
const NECK_PX = 22;                  // the neck from the zone to a budding row, at its thickest
const NECK_REACH_PX = 10;            // the neck has let go once a row is this far from the zone
const BAR_H = 3;
const FIZZ = 3;                      // drops fizzing round the bar's head while it moves
const FIZZ_R = 2.6;
const TICK_R = 12;
const DRAIN_PX = 7;                  // the neck the bar runs back into the icon through, at its thickest
const CARD = { stiffness: 240, damping: 26 };      // the card growing and closing up to fit the list
const MOVE = { stiffness: 260, damping: 24 };      // a row sliding to its place
const GROW = { stiffness: 300, damping: 20 };      // a row's size, budding out with a little give
const SHRINK = { stiffness: 260, damping: 26 };    // a removed row shrinking away
const SWELL = { stiffness: 320, damping: 20 };     // the zone swelling with a file over it
const GULP = { stiffness: 380, damping: 13 };      // the gulp's swell
const WOBBLE = { stiffness: 480, damping: 8.6 };   // the wobble after a gulp: about 3.5 a second, gone in about 0.7 s
const FILL = { stiffness: 90, damping: 18 };       // the bar following the real progress, smoothly
const GATHER = { stiffness: 140, damping: 18 };    // the bar running together into the tick
const AIM = { stiffness: 260, damping: 28 };       // the arm's aim, smoothed between drag events
const SWALLOW = { stiffness: 170, damping: 20 };   // a carried pill let go over the zone, going into it
const HOME = { stiffness: 160, damping: 22 };      // a carried pill let go elsewhere, going back
/* the surfaces: sharp, with the joins soft */
const SURFACE_GOO = { blur: 4, alpha: 22, bias: -9, crisp: true, region: [20, 60] };
/* the ink: thin bars and small drops, so a finer blur */
const INK_GOO = { blur: 2, alpha: 20, bias: -8, crisp: true, region: [10, 200] };

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;

/** @param {HTMLElement} root  @param {import("../core/mount.js").Scope} scope */
export function fileUpload(root, scope, { prefix = "gk-file-upload" } = {}) {
  const zoneEl = /** @type {HTMLElement} */ (root.querySelector(`.${prefix}-zone`));
  const listEl = /** @type {HTMLElement} */ (root.querySelector(`.${prefix}-list`));

  const layer = (cls, filterId, goo) => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", cls);
    svg.setAttribute("aria-hidden", "true");
    const g = document.createElementNS(NS, "g");
    g.setAttribute("filter", ensureGooFilter(filterId, goo));
    svg.append(g);
    return g;
  };
  const make = (g, tag) => /** @type {any} */ (g.appendChild(document.createElementNS(NS, tag)));

  // bottom to top: the card, the files' icons and their necks, the zone and its arm (tinted while a file
  // is dragged), the ink
  const cardSvg = document.createElementNS(NS, "svg");
  cardSvg.setAttribute("class", `${prefix}-card`);
  cardSvg.setAttribute("aria-hidden", "true");
  const cardRect = /** @type {any} */ (cardSvg.appendChild(document.createElementNS(NS, "rect")));
  const rowsG = layer(`${prefix}-surfaces`, `${prefix}-surface-filter`, SURFACE_GOO);
  const zoneG = layer(`${prefix}-zone-goo`, `${prefix}-surface-filter`, SURFACE_GOO);
  const inkG = layer(`${prefix}-ink`, `${prefix}-ink-filter`, INK_GOO);
  for (const g of [inkG, zoneG, rowsG]) scope.append(root, /** @type {Node} */ (g.parentNode), root.firstChild);
  scope.append(root, cardSvg, root.firstChild);
  const cardH = spring(0, CARD);
  const zoneRect = make(zoneG, "rect");
  const zoneTwin = make(rowsG, "rect");       // the zone again, under it, so the rows' necks join it
  const arm = Array.from({ length: ARM }, () => make(zoneG, "circle"));
  const pill = make(zoneG, "rect");           // something carried by hand, as goo the arm can join

  /* ---- layout ---- */
  let zone = { x: 0, y: 0, w: 0, h: 0 };
  /**
   * @typedef {object} Row
   * @property {HTMLElement | null} el
   * @property {{x: number, y: number, w: number, h: number}} box   where its layout puts it
   * @property {{x: number, y: number, w: number}} track            the bar's path, in the row
   * @property {{x: number, y: number} | null} mark                 the icon's centre, in the row (the tick gathers there)
   * @property {number} chip                                        the icon's size
   * @property {ReturnType<typeof spring>} y        its centre
   * @property {ReturnType<typeof spring>} size     0 to 1
   * @property {ReturnType<typeof spring>} fill     the bar, 0 to 1
   * @property {ReturnType<typeof spring>} gather   the bar running into the tick, 0 to 1
   * @property {any} rect @property {any} neck @property {any} bar @property {any} drain @property {any} tick
   * @property {any[]} fizz
   * @property {boolean} gone       removed, shrinking away
   * @property {boolean} waiting    in the list, but not budded out yet
   * @property {number} seed
   * @property {number} doneWas
   */
  /** @type {Map<string, Row>} */
  const rows = new Map();
  const boxOf = (el) => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
  // the row's centre with its icon just inside the zone's bottom edge
  const budFrom = (r) => zone.y + zone.h - r.chip * 0.25 - ((r.mark?.y ?? r.box.h / 2) - r.box.h / 2);
  // the bar's path and the tick's place, read off the row (it's positioned, so these are within it)
  function layoutRow(r) {
    const el = /** @type {HTMLElement} */ (r.el);
    r.box = boxOf(el);
    const t = /** @type {HTMLElement | null} */ (el.querySelector(`.${prefix}-track`));
    const m = /** @type {HTMLElement | null} */ (el.querySelector(`.${prefix}-kind`));
    r.track = t && t.offsetWidth ? { x: t.offsetLeft, y: t.offsetTop + t.offsetHeight / 2, w: t.offsetWidth } : r.track;
    r.mark = m && m.offsetWidth ? { x: m.offsetLeft + m.offsetWidth / 2, y: m.offsetTop + m.offsetHeight / 2 } : r.mark;
    if (m && m.offsetWidth) r.chip = m.offsetWidth;
  }
  function measure() {
    zone = boxOf(zoneEl);
    cardH.set(root.offsetHeight);
    rows.forEach((r) => {
      if (!r.el || r.gone) return;
      layoutRow(r);
      if (r.waiting) r.y.jump(budFrom(r)); else r.y.set(r.box.y + r.box.h / 2);
    });
  }

  /* ---- the rows ---- */
  let gulpAt = -Infinity;
  function newRow(el) {
    /** @type {Row} */
    const r = {
      el, box: boxOf(el), track: { x: 16, y: el.offsetHeight / 2, w: Math.max(0, el.offsetWidth - 32) }, mark: null, chip: 32,
      gone: false, waiting: false, seed: Math.random() * 10, doneWas: -1,
      y: spring(0, MOVE), size: spring(0, GROW), fill: spring(0, FILL), gather: spring(0, GATHER),
      rect: make(rowsG, "rect"), neck: make(rowsG, "line"),
      bar: make(inkG, "rect"), drain: make(inkG, "line"), tick: make(inkG, "circle"),
      fizz: Array.from({ length: FIZZ }, () => make(inkG, "circle")),
    };
    r.neck.setAttribute("stroke-linecap", "round");
    r.drain.setAttribute("stroke-linecap", "round");
    layoutRow(r);
    return r;
  }
  function settleIn(r) {
    r.y.jump(r.box.y + r.box.h / 2);
    r.size.jump(1);
    const p = clamp01(parseFloat(r.el?.dataset.progress ?? "0"));
    r.fill.jump(p);
    r.gather.jump(p >= 1 ? 1 : 0);
  }
  // out of the zone's bottom edge as a small drop, then down into its row
  function bud(r, delay) {
    if (reduced()) { settleIn(r); return; }
    r.waiting = true;
    r.y.jump(budFrom(r));
    scope.timeout(() => {
      if (r.gone) return;
      r.waiting = false;
      r.size.jump(LIFE.BUD_FROM);
      r.size.set(1);
      r.y.set(r.box.y + r.box.h / 2);
    }, delay);
  }
  // it shrinks away where it was; the rows below slide up through it
  function remove(r, delay) {
    r.gone = true;
    r.el = null;
    if (reduced() || r.waiting) { drop(r); return; }
    r.size = spring(r.size.x, SHRINK);
    scope.timeout(() => r.size.set(0), delay);
    wake();
  }
  function drop(r) {
    [r.rect, r.neck, r.bar, r.drain, r.tick, ...r.fizz].forEach((n) => n.remove());
    rows.forEach((v, k) => { if (v === r) rows.delete(k); });
  }
  function readProgress(r) {
    if (!r.el) return;
    const p = clamp01(parseFloat(r.el.dataset.progress ?? "0"));
    if (p < r.fill.target && r.gather.target) r.fill.jump(p); else r.fill.set(p);   // a retry starts from nothing
    const done = p >= 1 ? 1 : 0;
    if (r.gather.target !== done) { if (done) r.gather.set(1); else r.gather.jump(0); }
  }
  function sync() {
    const seen = new Set(), fresh = [];
    listEl.querySelectorAll(":scope > [data-id]").forEach((node) => {
      const el = /** @type {HTMLElement} */ (node), id = el.dataset.id ?? "";
      seen.add(id);
      let r = rows.get(id);
      if (r && r.gone) { drop(r); r = undefined; }
      if (!r) { r = newRow(el); rows.set(id, r); fresh.push(r); } else r.el = el;
      readProgress(r);
    });
    // the ones that went, from the bottom up, so clearing them all runs up the list
    const went = [...rows.entries()].filter(([id, r]) => !seen.has(id) && !r.gone).map(([, r]) => r);
    went.sort((a, b) => b.box.y - a.box.y).forEach((r, i) => remove(r, i * CLEAR_STAGGER_MS));
    measure();
    // the furthest one first, so no bud passes through a row that's still to come
    const wait = performance.now() - gulpAt < 400 ? BUD_AFTER_GULP_MS : 0;
    fresh.reverse().forEach((r, i) => bud(r, wait + i * BUD_STAGGER_MS));
    wake();
    paint();
  }

  /* ---- the zone and its arm ---- */
  let state = "off", life = 0;
  const seed = Math.random() * 10;
  const aimX = spring(0, AIM), aimY = spring(0, AIM);
  const swell = spring(0, SWELL), gulp = spring(0, GULP), wobble = spring(0, WOBBLE);
  let wakeWas = -1, ticking = false;
  // a pill carried by hand: where it is, its size (0 to 1), and where it came from
  let carried = { w: 0, h: 0 }, home = { x: 0, y: 0 }, carrying = false;
  const pillX = spring(0, HOME), pillY = spring(0, HOME), pillK = spring(0, SWALLOW);
  const toRoot = (x, y) => { const b = root.getBoundingClientRect(); return { x: x - b.left, y: y - b.top }; };
  // a carried pill is over the zone as soon as any of it touches the zone, swollen as it would be:
  // where the two goos meet they've already run together, so letting go there has to count
  const touches = (p) => {
    const hw = carried.w / 2 + SWELL_PX, hh = carried.h / 2 + SWELL_PX;
    return p.x + hw >= zone.x && p.x - hw <= zone.x + zone.w && p.y + hh >= zone.y && p.y - hh <= zone.y + zone.h;
  };
  const uploading = (r) => !r.gone && r.gather.target === 0 && r.fill.target > 0 && r.fill.target < 1;
  // the arm wavers and the bars' heads fizz on a clock of their own, so the loop stays awake for them
  function wake() {
    if (ticking) return;
    ticking = true;
    scope.animate((dt) => {
      life = fadeLife(life, state === "page" ? 1 : 0, dt);
      if (state !== "page" && life < 0.02) life = 0;
      const busy = state !== "off" || life > 0 || [...rows.values()].some(uploading);
      if (!busy) ticking = false;
      return busy;
    });
  }

  const rect = (el, x, y, w, h, r) => {
    w = Math.max(0, w); h = Math.max(0, h);
    paintAttr(el, "x", x.toFixed(2)); paintAttr(el, "y", y.toFixed(2));
    paintAttr(el, "width", w.toFixed(2)); paintAttr(el, "height", h.toFixed(2));
    paintAttr(el, "rx", Math.max(0, Math.min(r, w / 2, h / 2)).toFixed(2));
  };
  const circle = (el, cx, cy, r) => {
    paintAttr(el, "cx", cx.toFixed(2)); paintAttr(el, "cy", cy.toFixed(2)); paintAttr(el, "r", Math.max(0, r).toFixed(2));
  };

  function paint(now = performance.now()) {
    const t = now / 1000;
    // the card: it grows down to fit the list, and closes up after it
    rect(cardRect, 0.5, 0.5, root.offsetWidth - 1, Math.max(zone.y + zone.h, cardH.x) - 1, ZONE_R + 2);
    // the zone: swelling with a file over it, and gulping as it takes one
    // and wobbling like jelly: wider and shorter, then narrower and taller, while a file waits over it
    // and as it settles after taking one
    const grow = swell.x * SWELL_PX + gulp.x * GULP_PX;
    const jelly = (reduced() ? 0 : swell.x * Math.sin(t * Math.PI * 2 * HOVER_WOBBLE_HZ) * HOVER_WOBBLE_PX) + wobble.x;
    const gw = grow + jelly, gh = grow - jelly * WOBBLE_SQUASH;
    for (const el of [zoneRect, zoneTwin]) rect(el, zone.x - gw, zone.y - gh, zone.w + gw * 2, zone.h + gh * 2, ZONE_R + grow);
    const lit = clamp01(Math.max(life, swell.x));
    if (Math.abs(lit - wakeWas) > 0.005) { wakeWas = lit; root.style.setProperty(`--${prefix}-wake`, lit.toFixed(3)); }

    // the arm: from the nearest point of the zone's edge, toward the file
    if (life > 0.02 && !reduced()) {
      const to = { x: aimX.x, y: aimY.x };
      const from = {
        x: Math.max(zone.x + ZONE_R, Math.min(zone.x + zone.w - ZONE_R, to.x)),
        y: Math.max(zone.y + ZONE_R, Math.min(zone.y + zone.h - ZONE_R, to.y)),
      };
      reach(arm, from, to, { life, rx: ZONE_R, radius: ARM_RADIUS, range: ARM_RANGE, t, seed });
    } else arm.forEach((c) => circle(c, 0, 0, 0));
    // the carried pill, in the same goo as the zone and its arm, so they run together where they meet
    const pk = Math.max(0, pillK.x), pw = carried.w * pk, ph = carried.h * pk;
    rect(pill, pillX.x - pw / 2, pillY.x - ph / 2, pw, ph, ph / 2);

    const zoneBottom = zone.y + zone.h;
    rows.forEach((r) => {
      const k = Math.max(0, r.size.x), kk = Math.min(1, k), cy = r.y.x, g = clamp01(r.gather.x);
      // the icon: a drop that swells into a rounded square, and rounds in again to meet the tick
      const top = cy - r.box.h / 2;
      const ix = r.box.x + (r.mark ? r.mark.x : r.chip / 2 + 12), iy = top + (r.mark ? r.mark.y : r.box.h / 2);
      const side = r.chip * k * (1 - 0.25 * g);
      rect(r.rect, ix - side / 2, iy - side / 2, side, side, lerp(Math.min(CHIP_R, side / 2), side / 2, g));
      // the neck to the zone, while the icon is close to it
      const gap = iy - side / 2 - zoneBottom;
      const hold = !r.gone && kk > 0.05 && gap < NECK_REACH_PX ? clamp01(1 - gap / NECK_REACH_PX) * Math.min(1, kk * 2) : 0;
      neck(r.neck, { x: ix, y: zoneBottom - 8 }, { x: ix, y: iy - side / 2 + 6 }, Math.min(NECK_PX, r.chip * 0.6) * hold);
      // its text fades in as the surface fills out, and rides with it
      if (r.el) {
        r.el.style.translate = `0 ${(cy - (r.box.y + r.box.h / 2)).toFixed(2)}px`;
        r.el.style.opacity = clamp01((kk - 0.55) / 0.45).toFixed(3);
      }

      // the ink: the bar runs along the track, then runs back into the icon and gathers there as the tick
      const shown = !r.gone && kk > 0.7;
      const tx = r.box.x + r.track.x, ty = top + r.track.y, f = clamp01(r.fill.x);
      const head = tx + r.track.w * f;
      const mx = r.mark ? r.box.x + r.mark.x : tx, my = r.mark ? top + r.mark.y : ty;
      // the tail leads into the icon and the head follows it in, a little behind, so the bar stretches as it goes
      const barL = lerp(tx, mx, Math.min(1, g * 1.4)), barR = lerp(head, mx, g * g);
      rect(r.bar, Math.min(barL, barR), ty - BAR_H / 2, shown && f > 0.004 ? Math.abs(barR - barL) : 0, BAR_H, BAR_H / 2);
      neck(r.drain, { x: barL, y: ty }, { x: mx, y: my }, shown && g > 0.02 && g < 0.95 ? DRAIN_PX * Math.sin(Math.PI * g) : 0);
      circle(r.tick, mx, my, shown ? TICK_R * Math.max(0, r.gather.x) : 0);
      // the icon gives way to the tick's mark as the drop rounds out
      const done = clamp01((r.gather.x - 0.6) / 0.4);
      if (r.el && Math.abs(done - r.doneWas) > 0.01) { r.doneWas = done; r.el.style.setProperty(`--${prefix}-done`, done.toFixed(2)); }
      // the head fizzes while it's on its way: drops that trail it, break off and run back in
      const fizz = shown && uploading(r) && f > 0.02 && !reduced() ? 1 : 0;
      r.fizz.forEach((c, i) => {
        const back = 3 + i * 4.5 + Math.sin(t * 9 + r.seed + i * 2.1) * 2.5;
        circle(c, head - back, ty + Math.sin(t * 7.3 + r.seed * 1.3 + i * 1.7) * (1.5 + i * 0.7), (FIZZ_R - i * 0.35) * fizz);
      });

      if (r.gone && r.size.x < 0.04) drop(r);
    });
  }

  scope.frame(paint);
  scope.observe(new MutationObserver(sync)).observe(listEl, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-progress"] });
  scope.resize(root, () => { measure(); paint(); });
  scope.defer(() => {
    root.style.removeProperty(`--${prefix}-wake`);
    rows.forEach((r) => { if (r.el) { r.el.style.translate = ""; r.el.style.opacity = ""; r.el.style.removeProperty(`--${prefix}-done`); } });
  });
  scope.attr(root, "data-mounted", "");
  measure();
  cardH.jump(root.offsetHeight);
  // the files already there when it starts are simply in place
  listEl.querySelectorAll(":scope > [data-id]").forEach((node) => {
    const el = /** @type {HTMLElement} */ (node), r = newRow(el);
    rows.set(el.dataset.id ?? "", r);
    settleIn(r);
  });
  if ([...rows.values()].some(uploading)) wake();
  paint();

  /** @param {"page" | "zone" | "off"} next  @param {number} [x]  @param {number} [y] */
  function drag(next, x, y) {
    if (x !== undefined && y !== undefined) {
      const p = toRoot(x, y);
      if (state === "off") { aimX.jump(p.x); aimY.jump(p.y); } else { aimX.set(p.x); aimY.set(p.y); }
    }
    if (next === state) return;
    state = next;
    swell.set(next === "zone" ? 1 : 0);
    wake();
  }

  return {
    /**
     * A file is being dragged: "page" (anywhere), "zone" (over the zone) or "off".
     * @param {"page" | "zone" | "off"} next
     * @param {number} [x]  client coordinates of the pointer
     * @param {number} [y]
     */
    drag,
    /**
     * Carry something toward the zone by hand: a pill of size w × h, centred at client x, y.
     * Call it on every move; the first call picks it up where it is. Returns whether it's over the zone.
     * @param {number} x  @param {number} y  @param {{ w: number, h: number }} [size]
     */
    carry(x, y, size) {
      const p = toRoot(x, y);
      if (!carrying) {
        carrying = true;
        if (size) carried = size;
        home = p;
        pillK.jump(1);
      }
      pillX.jump(p.x); pillY.jump(p.y);
      const over = touches(p);
      drag(over ? "zone" : "page", x, y);
      aimX.jump(p.x); aimY.jump(p.y);        // the arm keeps up with the hand exactly
      return over;
    },
    /**
     * Let the carried pill go at client x, y. Over the zone, and welcome, it's swallowed (call gulp()
     * too, as for a drop); anywhere else, or turned away, it slides back where it came from.
     * Returns whether it was over the zone.
     * @param {number} x  @param {number} y  @param {boolean} [welcome]
     */
    release(x, y, welcome = true) {
      if (!carrying) return false;
      carrying = false;
      const p = toRoot(x, y), over = touches(p), taken = over && welcome;
      drag("off");
      if (taken) { pillX.set(zone.x + zone.w / 2); pillY.set(zone.y + zone.h / 2); }
      else { pillX.set(home.x); pillY.set(home.y); }
      pillK.set(0);
      return over;
    },
    /** The zone takes a drop. */
    gulp() {
      state = "off";
      gulpAt = performance.now();
      swell.set(0);
      if (!reduced()) { gulp.kick(GULP_KICK); wobble.kick(WOBBLE_KICK); }
    },
  };
}
