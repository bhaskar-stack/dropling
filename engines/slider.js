/*
  Slider: a value that grows out of the control.

  Press and a bubble rises up out of the thumb on a gooey neck, made of the same
  ink, trailing the thumb a little as you drag. Common values can be magnetic
  stops, with a squash as you land on one. Let go and the bubble sinks back into
  the thumb, or, with detach, the neck pinches off and the bubble floats away
  toward wherever the value is used.

  Ported from Tip Slider's gooSlider() with the same numbers; the springs,
  filter and cleanup now come from core/. Run it with mount():

    mount(el, slider, { min: 0, max: 30, value: 15, fmt: (v) => `${v}%` })

  Options: min, max, value, step, fmt(v) → label HTML, text(v) → aria-valuetext,
  ariaValue(v) → the number to report as aria-valuenow, ticks [{ v, major,
  label }], segments (values where the track breaks into chapters),
  pull(v, pressed) → v (magnetic stops), round(v) → v, stops (values that
  squash on landing), detach + onDetach, keyStep(v, d) → v, bubbleH, disabled,
  onInput(v), onCommit(v), onPress(pressed).

  The parts can already be in the root (server-rendered by the React shell, so
  the first paint is right before any JS): the engine adopts what it finds and
  builds only what's missing. Without fmt it leaves the label's content alone,
  and refit() eases the bubble to the label's new width after someone else
  changes it.
*/

import { spring, SPRINGS, reduced } from "../core/spring.js";
import { ensureGooFilter, GOO } from "../core/filter.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";
const THUMB_Y = 60;         // the thumb's centre in the goo layer
const THUMB_R = 8;
const RISE_PX = 36;         // how far above the thumb the bubble floats
const AWAY_PX = 30;         // how much further a let-go bubble drifts up as it goes
const NECK_PX = 5.5;
const SQUASH_KICK = 9;
const KEY_LINGER_MS = 900;  // the bubble stays up this long after the last key
const TOUCH_WAIT_MS = 140;  // a finger held this long means the slider, not a scroll
const TOUCH_SLOP_PX = 4;    // and so does one that's gone this far sideways
const LABEL_PAD_PX = 20;

/** @param {HTMLElement} root  @param {import("../core/mount.js").Scope} scope */
export function slider(root, scope, opts) {
  const o = { step: 1, bubbleH: 26, round: (v) => v, ...opts };
  const span = o.max - o.min, frac = (v) => (v - o.min) / span;

  /* the parts: the goo layer (thumb, neck and bubble as one blob), the track, the label on top, the ruler.
     Adopted if they're already there, built (and removed again on unmount) if not. */
  const own = (cls, make) => root.querySelector(`:scope > .${cls}`) || scope.append(root, make());
  const goo = own("gk-slider-goo", () => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "gk-slider-goo");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `<g><line class="gk-slider-neck"/><rect class="gk-slider-bubble"/><circle class="gk-slider-thumb" r="${THUMB_R}"/></g>`;
    return svg;
  });
  const ink = goo.querySelector("g");
  scope.attr(ink, "filter", ensureGooFilter("gk-slider-filter", GOO.slider));
  const neck = goo.querySelector(".gk-slider-neck");
  const bub = goo.querySelector(".gk-slider-bubble");
  const thumb = goo.querySelector(".gk-slider-thumb");
  const track = own("gk-slider-track", () => el("div", "gk-slider-track"));
  const label = own("gk-slider-label", () => el("div", "gk-slider-label"));
  const ruler = own("gk-slider-ruler", () => el("div", "gk-slider-ruler"));

  /* the track: a segment per chapter (or one); the ruler's ticks */
  const bounds = [o.min, ...(o.segments || []), o.max];
  if (!track.children.length) track.innerHTML = bounds.slice(1).map((b, i) => `<span class="gk-slider-segment" style="--len:${b - bounds[i]}"><i></i></span>`).join("");
  const segs = [...track.children];
  if (!ruler.children.length) ruler.innerHTML = (o.ticks || []).map((t) =>
    `<span class="gk-slider-tick" data-v="${t.v}"${t.major ? " data-major" : ""} style="left:${(frac(t.v) * 100).toFixed(3)}%">${t.label ? `<b>${t.label}</b>` : ""}</span>`).join("");
  const ticks = [...ruler.children];

  let value = o.value, pressed = false, disabled = !!o.disabled, W = 0;
  const BH = o.bubbleH;
  const tx = spring(frac(value), SPRINGS.thumb);
  const bx = spring(frac(value), SPRINGS.bubble);      // trails the thumb
  const rise = spring(0, SPRINGS.rise);                // 0 sitting in the thumb, 1 up above it
  const bw = spring(40, SPRINGS.width);
  const sq = spring(0, SPRINGS.squash);
  const away = spring(0, SPRINGS.away);                // 0 → 1 as a let-go bubble floats off
  const measure = () => { W = track.offsetWidth; };

  function paint() {
    const x = tx.x * W, r = Math.max(0, rise.x);
    const at = o.min + tx.x * span;
    segs.forEach((s, i) => {
      const a = bounds[i], b = bounds[i + 1];
      s.style.setProperty("--f", Math.max(0, Math.min(1, (at - a) / (b - a))).toFixed(4));
    });
    ticks.forEach((t) => t.toggleAttribute("data-on", +t.dataset.v <= at + 1e-6));
    paintAttr(thumb, "cx", x.toFixed(2));
    paintAttr(thumb, "cy", THUMB_Y);
    if (o.detach && away.x > 0.97 && !pressed) { away.jump(0); rise.jump(0); o.onDetach?.(); }
    if (r < 0.02) {
      paintAttr(bub, "width", 0); paintAttr(neck, "stroke-width", 0); label.style.opacity = 0;
      return;
    }
    const a = Math.max(0, Math.min(1, away.x));
    const k = (0.35 + 0.65 * Math.min(1, r)) * (1 - 0.45 * a), q = sq.x;
    const w = bw.x * k * (1 + 0.08 * q), h = BH * k * (1 - 0.12 * q);
    const cx = bx.x * W, cy = THUMB_Y - RISE_PX * r - (BH - 26) / 2 * r - AWAY_PX * a;
    paintAttr(bub, "x", (cx - w / 2).toFixed(2)); paintAttr(bub, "y", (cy - h / 2).toFixed(2));
    paintAttr(bub, "width", w.toFixed(2)); paintAttr(bub, "height", h.toFixed(2));
    paintAttr(bub, "rx", (Math.min(h, w) / 2).toFixed(2));
    paintAttr(neck, "x1", x.toFixed(2)); paintAttr(neck, "y1", THUMB_Y);
    paintAttr(neck, "x2", cx.toFixed(2)); paintAttr(neck, "y2", (cy + h / 2 - 3).toFixed(2));
    paintAttr(neck, "stroke-width", (NECK_PX * Math.min(1, r * 1.6) * Math.max(0, 1 - a * 3)).toFixed(2));   // a let-go bubble pinches off first
    bub.style.opacity = (1 - a).toFixed(3);
    label.style.opacity = (Math.max(0, (r - 0.35) / 0.65) * (1 - a)).toFixed(3);
    label.style.transform = `translate(${cx.toFixed(2)}px, ${cy.toFixed(2)}px) translate(-50%, -50%) scale(${(0.7 + 0.3 * Math.min(1, r)).toFixed(3)})`;
  }
  scope.frame(paint);

  const fitBubble = (how) => bw[how](Math.max(BH, label.offsetWidth + LABEL_PAD_PX));
  /* quiet: move without telling onInput (a controlled value being set from outside) */
  function set(v, how, quiet) {
    v = Math.max(o.min, Math.min(o.max, v));
    if (o.pull) v = o.pull(v, pressed);
    const changed = v !== value, landed = changed && pressed && o.stops?.includes(v);
    value = v;
    if (landed) sq.kick(SQUASH_KICK);
    root.setAttribute("aria-valuenow", String(o.ariaValue ? o.ariaValue(value) : value));
    root.setAttribute("aria-valuetext", o.text ? o.text(value) : String(value));
    if (how === "jump") { tx.jump(frac(v)); bx.jump(frac(v)); } else { tx.set(frac(v)); bx.set(frac(v)); }
    if (o.fmt) { label.innerHTML = o.fmt(value); fitBubble("set"); }
    if (changed && !quiet) o.onInput?.(value);
  }
  const fromX = (clientX) => o.min + Math.max(0, Math.min(1, (clientX - track.getBoundingClientRect().left) / W)) * span;
  function press(on) {
    pressed = on;
    if (on) { away.jump(0); rise.set(1); }
    else if (o.detach) away.set(1);                    // pinch off and float away…
    else rise.set(0);                                  // …or sink back into the thumb
    if (!on && o.pull) set(o.pull(value, false));
    if (!on) o.onCommit?.(value);
    o.onPress?.(on);
  }
  function setDisabled(on) {
    disabled = !!on;
    if (disabled && pressed) press(false);
    root.setAttribute("tabindex", disabled ? "-1" : "0");
    if (disabled) root.setAttribute("aria-disabled", "true");
    else root.removeAttribute("aria-disabled");
    root.toggleAttribute("data-disabled", disabled);
  }

  /* A press focuses the slider from script, and browsers treat script focus
     as keyboard focus, so the ring would show under a finger or a mouse. Mark
     focus that came from a press; the ring is only for focus by keyboard. */
  const pointerFocus = (on) => root.toggleAttribute("data-pointer-focus", on);
  scope.defer(() => pointerFocus(false));
  scope.on(root, "blur", () => pointerFocus(false));

  /* A finger landing here may only be scrolling past, so the thumb waits to be sure: it comes once the finger goes
     sideways, stays put a moment, or lifts (a tap). If the page takes the finger after all, the value goes back. */
  /** @type {{ x: number, y: number, timer: any } | null} */
  let waiting = null;
  let before = 0;
  const stopWaiting = () => { clearTimeout(waiting?.timer); waiting = null; };
  const begin = (/** @type {number} */ x) => {
    stopWaiting();
    if (disabled) return;
    pointerFocus(true);
    root.focus({ preventScroll: true });
    press(true);
    set(o.round(fromX(x)));
  };
  scope.on(root, "pointerdown", (e) => {
    if (e.button || disabled) return;
    root.setPointerCapture(e.pointerId);
    before = value;
    const x = e.clientX;
    if (e.pointerType === "touch") waiting = { x, y: e.clientY, timer: scope.timeout(() => begin(x), TOUCH_WAIT_MS) };
    else begin(x);
  });
  scope.on(root, "pointermove", (e) => {
    if (waiting) {
      const dx = Math.abs(e.clientX - waiting.x);
      if (dx < TOUCH_SLOP_PX || dx < Math.abs(e.clientY - waiting.y)) return;
      begin(e.clientX);
    }
    if (pressed) set(o.round(fromX(e.clientX)));
  });
  const up = (e) => {
    if (waiting && e.type === "pointerup") begin(waiting.x);
    stopWaiting();
    if (!pressed) return;
    if (e.type === "pointercancel") set(before);
    press(false);
  };
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) scope.on(root, type, up);

  /* keys step, and the bubble stays up while they're being pressed */
  let keyTimer = 0;
  scope.defer(() => clearTimeout(keyTimer));
  scope.on(root, "keydown", (e) => {
    pointerFocus(false);
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
    if (disabled || (d === undefined && e.key !== "Home" && e.key !== "End")) return;
    e.preventDefault();
    rise.set(1);
    clearTimeout(keyTimer);
    keyTimer = setTimeout(() => rise.set(0), KEY_LINGER_MS);
    if (e.key === "Home") set(o.min);
    else if (e.key === "End") set(o.max);
    else set(o.keyStep ? o.keyStep(value, d) : value + d * o.step);
    o.onCommit?.(value);                               // a key press is a finished choice, as on a native range
  });

  scope.attr(root, "role", "slider");
  scope.attr(root, "tabindex", disabled ? "-1" : "0");
  scope.attr(root, "aria-valuemin", String(o.min));
  scope.attr(root, "aria-valuemax", String(o.max));
  scope.attr(root, "data-mounted", "");             // the goo takes over from the server-rendered thumb
  if (disabled) { scope.attr(root, "aria-disabled", "true"); scope.attr(root, "data-disabled", ""); }
  if (o.fmt) label.innerHTML = o.fmt(value);
  measure();
  set(value, "jump");
  fitBubble("jump");
  paint();
  scope.resize(track, () => { measure(); paint(); });   // its own size, so a fluid width (a container resizing, not just the window) keeps up
  document.fonts?.ready.then(() => { if (scope.alive()) { measure(); fitBubble("jump"); paint(); } });

  return {
    set, press, setDisabled,
    /** the label changed from outside: ease the bubble to its new width */
    refit: () => fitBubble("set"),
    /** move to a value without telling onInput (a controlled value) */
    sync: (v) => set(v, undefined, true),
    get value() { return value; },
    get pressed() { return pressed; },
    fromFrac: (f) => o.min + f * span,
    get reduced() { return reduced(); },
    label,
  };
}

function el(tag, className) {
  const e = document.createElement(tag);
  e.className = className;
  return e;
}
