/*
  Range Slider: two thumbs that belong together while they're close.

  Bring the thumbs near each other and a goo neck grows between them, so the
  pair reads as one range, with a small pop as they join. Pull them apart and
  the neck stretches thinner the further they go, until it snaps: the last of
  it melts back and both thumbs pop as they let go of each other. Joining
  happens closer in than snapping, so a range hovering near the edge doesn't
  flicker between the two.

  Press or use the keys and a bubble rises out of the thumb that's moving, on
  a neck of the same ink, showing its value (the same bubble as Slider).

  Run it with mount():

    mount(el, rangeSlider, { min: 0, max: 500, values: [80, 240], step: 5 })

  Options: min, max, values [lo, hi], step, minGap (the closest the thumbs may
  come, in value units), round(v) → v (snap a dragged value), disabled,
  onInput(values, thumb), onCommit(values), onActive(thumb).

  The React shell server-renders the parts and owns the ARIA on the two thumb
  handles; the engine adopts the parts and plays the motion. Parts that are
  missing are built (and removed again on unmount).
*/

import { spring, SPRINGS } from "../core/spring.js";
import { ensureGooFilter, GOO } from "../core/filter.js";
import { letGoShare } from "../core/lifecycle.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";
const THUMB_Y = 60;         // the thumbs' centre line in the goo layer
const THUMB_R = 8;
const RISE_PX = 36;         // how far above its thumb the bubble floats
const NECK_PX = 5.5;        // the bubble's neck
const LABEL_PAD_PX = 20;
const BUBBLE_H = 26;
const KEY_LINGER_MS = 900;  // the bubble stays up this long after the last key
const TOUCH_WAIT_MS = 140;  // a finger held this long means the slider, not a scroll
const TOUCH_SLOP_PX = 4;    // and so does one that's gone this far sideways

/* the neck between the two thumbs */
const BOND_PX = 10;         // its width while the thumbs sit close: a capsule rather than two dots
const JOIN_PX = 36;         // centres this close (20px between the thumbs' edges): they join
const SNAP_PX = 84;         // pulled this far apart: it snaps
const TAPER = 0.72;         // how much thinner it is by the time it snaps
const POP_JOIN = 4;
const POP_SNAP = 6;
const BOND = { stiffness: 380, damping: 24 };   // the neck growing in as they meet
const SNAP = { stiffness: 260, damping: 26 };   // and melting once it's snapped

/** @param {HTMLElement} root  @param {import("../core/mount.js").Scope} scope */
export function rangeSlider(root, scope, opts) {
  const o = { step: 1, minGap: 0, round: (v) => v, ...opts };
  const span = o.max - o.min, frac = (v) => (v - o.min) / span;

  /* the parts, adopted if they're already there */
  const own = (cls, make) => root.querySelector(`:scope > .${cls}`) || scope.append(root, make());
  const goo = own("gk-range-slider-goo", () => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "gk-range-slider-goo");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `<g><line class="gk-range-slider-bond"/><line class="gk-range-slider-neck"/><rect class="gk-range-slider-bubble"/>`
      + `<circle class="gk-range-slider-dot" r="${THUMB_R}"/><circle class="gk-range-slider-dot" r="${THUMB_R}"/></g>`;
    return svg;
  });
  const ink = goo.querySelector("g");
  scope.attr(ink, "filter", ensureGooFilter("gk-range-slider-filter", GOO.slider));
  const bondLine = ink.querySelector(".gk-range-slider-bond");
  const neck = ink.querySelector(".gk-range-slider-neck");
  const bub = ink.querySelector(".gk-range-slider-bubble");
  const dots = [...ink.querySelectorAll(".gk-range-slider-dot")];
  const track = own("gk-range-slider-track", () => {
    const t = el("div", "gk-range-slider-track");
    t.append(el("span", "gk-range-slider-fill"));
    return t;
  });
  const fill = track.querySelector(".gk-range-slider-fill");
  const label = own("gk-range-slider-label", () => el("div", "gk-range-slider-label"));
  const handles = [0, 1].map((i) => root.querySelector(`:scope > .gk-range-slider-thumb[data-thumb="${i}"]`) || scope.append(root, (() => {
    const h = el("span", "gk-range-slider-thumb");
    h.dataset.thumb = String(i);
    h.setAttribute("role", "slider");
    h.tabIndex = 0;
    return h;
  })()));
  const ticks = [...root.querySelectorAll(":scope > .gk-range-slider-ruler > .gk-range-slider-tick")];

  let values = [...o.values], active = 0, pressed = false, disabled = !!o.disabled, W = 0, joined = false, first = true;
  const tx = values.map((v) => spring(frac(v), SPRINGS.thumb));
  const bx = spring(frac(values[0]), SPRINGS.bubble);   // trails the active thumb
  const rise = spring(0, SPRINGS.rise);
  const bw = spring(40, SPRINGS.width);
  const pop = spring(0, SPRINGS.pop);
  const bond = spring(0, BOND);                         // 0 → 1 as the neck grows in
  const snapped = spring(0, SNAP);                      // 1 → 0 as a snapped neck melts
  const measure = () => { W = track.offsetWidth; };

  const taper = (d) => 1 - TAPER * Math.max(0, Math.min(1, (d - THUMB_R * 2) / (SNAP_PX - THUMB_R * 2)));

  function paint() {
    const x0 = tx[0].x * W, x1 = tx[1].x * W, d = Math.abs(x1 - x0);

    /* belonging: join when close, snap when pulled apart (never on the first paint) */
    if (!joined && d < JOIN_PX) {
      joined = true;
      if (first) bond.jump(1); else { bond.set(1); pop.kick(POP_JOIN); }
      snapped.jump(0);
    } else if (joined && d > SNAP_PX) {
      joined = false;
      bond.jump(0);
      snapped.jump(1);
      snapped.set(0);
      pop.kick(POP_SNAP);
    }
    first = false;
    const bondW = joined ? BOND_PX * Math.max(0, bond.x) * taper(d) : BOND_PX * taper(SNAP_PX) * letGoShare(snapped.x);
    paintAttr(bondLine, "x1", x0.toFixed(2)); paintAttr(bondLine, "y1", String(THUMB_Y));
    paintAttr(bondLine, "x2", x1.toFixed(2)); paintAttr(bondLine, "y2", String(THUMB_Y));
    paintAttr(bondLine, "stroke-width", bondW.toFixed(2));

    const r = THUMB_R * (1 + 0.15 * pop.x);
    [x0, x1].forEach((x, i) => {
      paintAttr(dots[i], "cx", x.toFixed(2));
      paintAttr(dots[i], "cy", String(THUMB_Y));
      paintAttr(dots[i], "r", Math.max(0, r).toFixed(2));
      handles[i].style.setProperty("--p", tx[i].x.toFixed(4));
    });

    /* the track's filled range and the ruler, from where the thumbs are now */
    const a = Math.min(tx[0].x, tx[1].x), b = Math.max(tx[0].x, tx[1].x);
    fill.style.setProperty("--a", a.toFixed(4));
    fill.style.setProperty("--b", b.toFixed(4));
    const lo = o.min + a * span, hi = o.min + b * span;
    ticks.forEach((t) => { const v = +t.dataset.v; t.toggleAttribute("data-on", v >= lo - 1e-6 && v <= hi + 1e-6); });

    /* the bubble, rising out of the active thumb */
    const up = Math.max(0, rise.x), x = active ? x1 : x0;
    if (up < 0.02) { paintAttr(bub, "width", "0"); paintAttr(neck, "stroke-width", "0"); label.style.opacity = "0"; return; }
    const k = 0.35 + 0.65 * Math.min(1, up);
    const w = bw.x * k, h = BUBBLE_H * k;
    const cx = bx.x * W, cy = THUMB_Y - RISE_PX * up;
    paintAttr(bub, "x", (cx - w / 2).toFixed(2)); paintAttr(bub, "y", (cy - h / 2).toFixed(2));
    paintAttr(bub, "width", w.toFixed(2)); paintAttr(bub, "height", h.toFixed(2));
    paintAttr(bub, "rx", (Math.min(h, w) / 2).toFixed(2));
    paintAttr(neck, "x1", x.toFixed(2)); paintAttr(neck, "y1", String(THUMB_Y));
    paintAttr(neck, "x2", cx.toFixed(2)); paintAttr(neck, "y2", (cy + h / 2 - 3).toFixed(2));
    paintAttr(neck, "stroke-width", (NECK_PX * Math.min(1, up * 1.6)).toFixed(2));
    label.style.opacity = Math.max(0, (up - 0.35) / 0.65).toFixed(3);
    label.style.transform = `translate(${cx.toFixed(2)}px, ${cy.toFixed(2)}px) translate(-50%, -50%) scale(${(0.7 + 0.3 * Math.min(1, up)).toFixed(3)})`;
  }
  scope.frame(paint);

  const fitBubble = (how) => bw[how](Math.max(BUBBLE_H, label.offsetWidth + LABEL_PAD_PX));

  /* where thumb i may go: inside the track, and no closer to the other than minGap */
  const limits = (i) => (i === 0 ? [o.min, values[1] - o.minGap] : [values[0] + o.minGap, o.max]);
  function set(i, v, how, quiet) {
    const [lo, hi] = limits(i);
    v = Math.max(lo, Math.min(hi, o.round(Math.max(lo, Math.min(hi, v)))));
    const changed = v !== values[i];
    values[i] = v;
    tx[i][how === "jump" ? "jump" : "set"](frac(v));
    if (i === active) bx[how === "jump" ? "jump" : "set"](frac(v));
    if (changed && !quiet) o.onInput?.(values.slice(), i);
  }
  /* the bubble moves to the thumb being used: it glides over if it's up, or starts there if it isn't */
  function activate(i) {
    if (i === active) return;
    active = i;
    bx[rise.x > 0.05 ? "set" : "jump"](frac(values[i]));
    o.onActive?.(i);
  }
  function press(on) {
    pressed = on;
    rise.set(on ? 1 : 0);
    if (!on) o.onCommit?.(values.slice());
  }

  /* a press focuses a thumb from script, which browsers treat as keyboard focus: mark it, so the ring is for keys only */
  const pointerFocus = (on) => root.toggleAttribute("data-pointer-focus", on);
  scope.defer(() => pointerFocus(false));

  const fromX = (clientX) => o.min + Math.max(0, Math.min(1, (clientX - track.getBoundingClientRect().left) / W)) * span;
  let before = values.slice();
  /* A finger landing here may only be scrolling past, so the thumb waits to be sure: it comes once the finger goes
     sideways, stays put a moment, or lifts (a tap). If the page takes the finger after all, the value goes back. */
  /** @type {{ x: number, y: number, timer: any } | null} */
  let waiting = null;
  const stopWaiting = () => { clearTimeout(waiting?.timer); waiting = null; };
  let tieAt = null;   // pressed where both thumbs sit: which one moves depends on which way the drag goes
  const begin = (/** @type {number} */ x) => {
    stopWaiting();
    if (disabled) return;
    const v = fromX(x);
    let i = Math.abs(v - values[0]) <= Math.abs(v - values[1]) ? 0 : 1;
    tieAt = null;
    if (values[0] === values[1]) {
      if (v < values[0]) i = 0; else if (v > values[1]) i = 1; else { tieAt = v; i = active; }
    }
    pointerFocus(true);
    activate(i);
    handles[i].focus({ preventScroll: true });
    press(true);
    if (tieAt === null) set(i, v);
  };
  scope.on(root, "pointerdown", (e) => {
    if (e.button || disabled) return;
    e.preventDefault();   // the engine picks the thumb and focuses it; the browser mustn't focus the one under the pointer
    root.setPointerCapture(e.pointerId);
    before = values.slice();
    const x = e.clientX;
    if (e.pointerType === "touch") waiting = { x, y: e.clientY, timer: scope.timeout(() => begin(x), TOUCH_WAIT_MS) };
    else begin(x);
  });
  scope.on(root, "pointermove", (e) => {
    if (waiting) {
      const dx = Math.abs(e.clientX - waiting.x);
      if (dx < TOUCH_SLOP_PX || dx < Math.abs(e.clientY - waiting.y)) return;
      begin(waiting.x);   // the thumb nearest where the finger landed, not where it's got to
    }
    if (!pressed) return;
    const v = fromX(e.clientX);
    if (tieAt !== null) {
      if (v === tieAt) return;
      const i = v < tieAt ? 0 : 1;
      tieAt = null;
      activate(i);
      handles[i].focus({ preventScroll: true });
    }
    set(active, v);
  });
  const up = (e) => {
    if (waiting && e.type === "pointerup") begin(waiting.x);
    stopWaiting();
    if (!pressed) return;
    if (e.type === "pointercancel") set(active, before[active]);
    press(false);
  };
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) scope.on(root, type, up);

  /* keys move the focused thumb, and its bubble stays up while they're being pressed */
  let keyTimer = 0;
  scope.defer(() => clearTimeout(keyTimer));
  handles.forEach((h, i) => {
    scope.on(h, "focus", () => activate(i));
    scope.on(h, "blur", () => pointerFocus(false));
    scope.on(h, "keydown", (e) => {
      pointerFocus(false);
      const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
      if (disabled || (d === undefined && e.key !== "Home" && e.key !== "End")) return;
      e.preventDefault();
      activate(i);
      rise.set(1);
      clearTimeout(keyTimer);
      keyTimer = setTimeout(() => rise.set(0), KEY_LINGER_MS);
      if (e.key === "Home") set(i, o.min);
      else if (e.key === "End") set(i, o.max);
      else set(i, values[i] + d * o.step);
      o.onCommit?.(values.slice());
    });
  });

  scope.attr(root, "data-mounted", "");   // the goo takes over from the server-rendered thumbs
  measure();
  values.forEach((v, i) => set(i, v, "jump", true));
  fitBubble("jump");
  paint();
  scope.resize(track, () => { measure(); paint(); });
  document.fonts?.ready.then(() => { if (scope.alive()) { measure(); fitBubble("jump"); paint(); } });

  return {
    /** move both thumbs without telling onInput (a controlled value set from outside) */
    sync(next) {
      // move the one that makes room first, so minGap never pushes the other
      const order = next[0] > values[0] ? [1, 0] : [0, 1];
      order.forEach((i) => set(i, next[i], undefined, true));
    },
    setDisabled(on) { disabled = !!on; if (disabled && pressed) press(false); },
    /** the label changed from outside: ease the bubble to its new width */
    refit: () => fitBubble("set"),
    get values() { return values.slice(); },
    get pressed() { return pressed; },
    get joined() { return joined; },
  };
}

function el(tag, className) {
  const e = document.createElement(tag);
  e.className = className;
  return e;
}
