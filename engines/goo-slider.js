/*
  Goo Slider: a value that grows out of the control.

  Press and a bubble rises up out of the thumb on a gooey neck, made of the same
  ink, trailing the thumb a little as you drag. Common values can be magnetic
  stops, with a squash as you land on one. Let go and the bubble sinks back into
  the thumb, or, with detach, the neck pinches off and the bubble floats away
  toward wherever the value is used.

  Ported from Tip Slider's gooSlider() with the same numbers; the springs,
  filter and cleanup now come from core/. Run it with mount():

    mount(el, gooSlider, { min: 0, max: 30, value: 15, fmt: (v) => `${v}%` })

  Options: min, max, value, step, fmt(v) → label HTML, text(v) → aria-valuetext,
  ticks [{ v, major, label }], segments (values where the track breaks into
  chapters), pull(v, pressed) → v (magnetic stops), round(v) → v, stops (values
  that squash on landing), detach + onDetach, keyStep(v, d) → v, bubbleH,
  onInput(v), onPress(pressed).
*/

import { spring, SPRINGS, reduced } from "../core/spring.js";
import { ensureGooFilter, GOO } from "../core/filter.js";

const NS = "http://www.w3.org/2000/svg";
const PAD_PX = 60;          // the goo layer reaches past each end of the track, so the bubble isn't clipped there
const THUMB_Y = 60;         // the thumb's centre in the goo layer
const THUMB_R = 8;
const RISE_PX = 36;         // how far above the thumb the bubble floats
const AWAY_PX = 30;         // how much further a let-go bubble drifts up as it goes
const NECK_PX = 5.5;
const SQUASH_KICK = 9;
const KEY_LINGER_MS = 900;  // the bubble stays up this long after the last key
const LABEL_PAD_PX = 20;

/** @param {HTMLElement} root  @param {import("../core/mount.js").Scope} scope */
export function gooSlider(root, scope, opts) {
  const o = { step: 1, bubbleH: 26, round: (v) => v, ...opts };
  const span = o.max - o.min, frac = (v) => (v - o.min) / span;

  /* the parts: the goo layer (thumb, neck and bubble as one blob), the track, the label on top, the ruler */
  const goo = scope.append(root, document.createElementNS(NS, "svg"));
  goo.setAttribute("class", "gk-goo-slider-goo");
  goo.setAttribute("aria-hidden", "true");
  const ink = goo.appendChild(document.createElementNS(NS, "g"));
  ink.setAttribute("filter", ensureGooFilter("gk-goo-slider-filter", GOO.slider));
  const neck = ink.appendChild(document.createElementNS(NS, "line"));
  neck.setAttribute("class", "gk-goo-slider-neck");
  const bub = ink.appendChild(document.createElementNS(NS, "rect"));
  const thumb = ink.appendChild(document.createElementNS(NS, "circle"));
  thumb.setAttribute("r", THUMB_R);
  const track = scope.append(root, el("div", "gk-goo-slider-track"));
  const label = scope.append(root, el("div", "gk-goo-slider-label"));
  const ruler = scope.append(root, el("div", "gk-goo-slider-ruler"));

  /* the track: a segment per chapter (or one) */
  const bounds = [o.min, ...(o.segments || []), o.max];
  track.innerHTML = bounds.slice(1).map((b, i) => `<span class="gk-goo-slider-segment" style="--len:${b - bounds[i]}"><i></i></span>`).join("");
  const segs = [...track.children];
  ruler.innerHTML = (o.ticks || []).map((t) =>
    `<span class="gk-goo-slider-tick" data-v="${t.v}"${t.major ? " data-major" : ""} style="left:${(frac(t.v) * 100).toFixed(3)}%">${t.label ? `<b>${t.label}</b>` : ""}</span>`).join("");
  const ticks = [...ruler.children];

  let value = o.value, pressed = false, W = 0;
  const BH = o.bubbleH;
  const tx = spring(frac(value), SPRINGS.thumb);
  const bx = spring(frac(value), SPRINGS.bubble);      // trails the thumb
  const rise = spring(0, SPRINGS.rise);                // 0 sitting in the thumb, 1 up above it
  const bw = spring(40, SPRINGS.width);
  const sq = spring(0, SPRINGS.squash);
  const away = spring(0, SPRINGS.away);                // 0 → 1 as a let-go bubble floats off
  const measure = () => { W = track.offsetWidth; };

  function paint() {
    const x = PAD_PX + tx.x * W, r = Math.max(0, rise.x);
    const at = o.min + tx.x * span;
    segs.forEach((s, i) => {
      const a = bounds[i], b = bounds[i + 1];
      s.style.setProperty("--f", Math.max(0, Math.min(1, (at - a) / (b - a))).toFixed(4));
    });
    ticks.forEach((t) => t.toggleAttribute("data-on", +t.dataset.v <= at + 1e-6));
    thumb.setAttribute("cx", x.toFixed(2));
    thumb.setAttribute("cy", THUMB_Y);
    if (o.detach && away.x > 0.97 && !pressed) { away.jump(0); rise.jump(0); o.onDetach?.(); }
    if (r < 0.02) {
      bub.setAttribute("width", 0); neck.setAttribute("stroke-width", 0); label.style.opacity = 0;
      return;
    }
    const a = Math.max(0, Math.min(1, away.x));
    const k = (0.35 + 0.65 * Math.min(1, r)) * (1 - 0.45 * a), q = sq.x;
    const w = bw.x * k * (1 + 0.08 * q), h = BH * k * (1 - 0.12 * q);
    const cx = PAD_PX + bx.x * W, cy = THUMB_Y - RISE_PX * r - (BH - 26) / 2 * r - AWAY_PX * a;
    bub.setAttribute("x", (cx - w / 2).toFixed(2)); bub.setAttribute("y", (cy - h / 2).toFixed(2));
    bub.setAttribute("width", w.toFixed(2)); bub.setAttribute("height", h.toFixed(2));
    bub.setAttribute("rx", (Math.min(h, w) / 2).toFixed(2));
    neck.setAttribute("x1", x.toFixed(2)); neck.setAttribute("y1", THUMB_Y);
    neck.setAttribute("x2", cx.toFixed(2)); neck.setAttribute("y2", (cy + h / 2 - 3).toFixed(2));
    neck.setAttribute("stroke-width", (NECK_PX * Math.min(1, r * 1.6) * Math.max(0, 1 - a * 3)).toFixed(2));   // a let-go bubble pinches off first
    bub.style.opacity = (1 - a).toFixed(3);
    label.style.opacity = (Math.max(0, (r - 0.35) / 0.65) * (1 - a)).toFixed(3);
    label.style.transform = `translate(${(cx - PAD_PX).toFixed(2)}px, ${cy.toFixed(2)}px) translate(-50%, -50%) scale(${(0.7 + 0.3 * Math.min(1, r)).toFixed(3)})`;
  }
  scope.frame(paint);

  const fitBubble = (how) => bw[how](Math.max(BH, label.offsetWidth + LABEL_PAD_PX));
  function set(v, how) {
    v = Math.max(o.min, Math.min(o.max, v));
    if (o.pull) v = o.pull(v, pressed);
    const changed = v !== value, landed = changed && pressed && o.stops?.includes(v);
    value = v;
    if (landed) sq.kick(SQUASH_KICK);
    root.setAttribute("aria-valuenow", value);
    root.setAttribute("aria-valuetext", o.text ? o.text(value) : String(value));
    if (how === "jump") { tx.jump(frac(v)); bx.jump(frac(v)); } else { tx.set(frac(v)); bx.set(frac(v)); }
    label.innerHTML = o.fmt(value);
    fitBubble("set");
    if (changed) o.onInput?.(value);
  }
  const fromX = (clientX) => o.min + Math.max(0, Math.min(1, (clientX - track.getBoundingClientRect().left) / W)) * span;
  function press(on) {
    pressed = on;
    if (on) { away.jump(0); rise.set(1); }
    else if (o.detach) away.set(1);                    // pinch off and float away…
    else rise.set(0);                                  // …or sink back into the thumb
    if (!on && o.pull) set(o.pull(value, false));
    o.onPress?.(on);
  }

  scope.on(root, "pointerdown", (e) => {
    if (e.button) return;
    root.setPointerCapture(e.pointerId);
    root.focus({ preventScroll: true });
    press(true);
    set(o.round(fromX(e.clientX)));
  });
  scope.on(root, "pointermove", (e) => { if (pressed) set(o.round(fromX(e.clientX))); });
  const up = () => { if (pressed) press(false); };
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) scope.on(root, type, up);

  /* keys step, and the bubble stays up while they're being pressed */
  let keyTimer = 0;
  scope.defer(() => clearTimeout(keyTimer));
  scope.on(root, "keydown", (e) => {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
    if (d === undefined && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    rise.set(1);
    clearTimeout(keyTimer);
    keyTimer = setTimeout(() => rise.set(0), KEY_LINGER_MS);
    if (e.key === "Home") return set(o.min);
    if (e.key === "End") return set(o.max);
    set(o.keyStep ? o.keyStep(value, d) : value + d * o.step);
  });

  scope.attr(root, "role", "slider");
  scope.attr(root, "tabindex", "0");
  scope.attr(root, "aria-valuemin", String(o.min));
  scope.attr(root, "aria-valuemax", String(o.max));
  label.innerHTML = o.fmt(value);
  measure();
  set(value, "jump");
  fitBubble("jump");
  paint();
  scope.on(window, "resize", () => { measure(); paint(); });
  document.fonts?.ready.then(() => { if (scope.alive()) { measure(); fitBubble("jump"); paint(); } });

  return {
    set, press,
    get value() { return value; },
    get pressed() { return pressed; },
    fromFrac: (f) => o.min + f * span,
    get reduced() { return reduced(); },
  };
}

function el(tag, className) {
  const e = document.createElement(tag);
  e.className = className;
  return e;
}
