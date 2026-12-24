/*
  Swipe to Confirm: committing as being swallowed.

  The thumb waits at the start of the track and the end waits at the other
  end, a small drop of ink. Carry the thumb along and, past half-way, the end
  notices: it swells and reaches out an arm towards the thumb, longer and
  thicker the nearer it comes, until the two melt together. Let go there and
  the end swallows the thumb: it swells over it, the thumb shrinks away
  inside, and the end pops into a full circle with a tick. Let go too early
  and the thumb springs home; the arm, caught out, stretches after it and
  snaps back into the end.

  A tap nudges the thumb (it hops forward and back: drag me), so a stray tap
  can't commit. Pressing and holding anywhere on the track carries the thumb
  across by itself, for anyone who can't drag. Undo (set(false)) buds the
  thumb back out of the end and sends it home, the arm stretching after it
  until it lets go.

  The engine is only the motion. React keeps the state, the keys and the
  ARIA; the engine calls onCommit when a drag or a hold commits, and
  set(confirmed) plays a change that came from elsewhere (a key, a reset).

    const { api } = mount(track, swipeToConfirm, { confirmed: false, onCommit });
    api.set(true);
*/

import { spring, animate, SPRINGS, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { neck } from "../core/neck.js";
import { LIFE } from "../core/lifecycle.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";

/** The track's inset around the thumb, shared with swipe-to-confirm.css. */
export const SWIPE = Object.freeze({ PAD_PX: 4 });

const SOCKET_R = 5;                  // the end, waiting: a small drop of ink
/* the thumb (and the end, once it's grown to the thumb's size) is a rounded square, its corners parallel to the
   track's 16px ones less the 4px inset; small, the same shape is a drop, since its corners can't be rounder than it */
const THUMB_CORNER = 12;
const REACH_FROM = 0.55;             // share of the travel left at which the end starts to reach
const JOIN_R = 1.4;                  // in thumb radii: this close, the end has hold of it
const COMMIT_AT = 0.82;              // let go past this share of the way and it's in
const HOLD_MS = 550;                 // press and hold this long and the thumb is carried across
const CARRY_S = 0.7;                 // how long the carry takes, steady, like a hand
const TAP_PX = 5;                    // moved less than this, a press is a tap
const NUDGE_KICK = 640;              // px/s: a tap's hop forward
const POP_KICK = 30;                 // px/s: the end's pop once it has swallowed
const STRETCH_MAX = 0.22;            // the thumb stretches along the track with speed, up to this
const STRETCH_SPEED = 2600;          // px/s for the full stretch
const TRAVEL = { stiffness: 300, damping: 26 };   // home, or the last bit into the end, with a slight overshoot
const REACH = { stiffness: 240, damping: 15 };    // the arm lags the thumb and wobbles as it lets go
const SOCKET = { stiffness: 420, damping: 18 };   // the end swelling and popping
const STRETCH = { stiffness: 500, damping: 26 };
/* a thumb and a drop most of a track apart, joined by an arm: a medium blur, so the arm is one tapering shape */
const SWIPE_GOO = { blur: 3, alpha: 20, bias: -8, crisp: false, region: [20, 80] };

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (t) => t * t * (3 - 2 * t);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

const ARROW = "M10 7.5l4.5 4.5-4.5 4.5";
const TICK = "M7.5 12.4l3.1 3.1 6-6.4";

/**
 * @param {HTMLElement} root  the track (the button)
 * @param {import("../core/mount.js").Scope} scope
 * @param {{ confirmed?: boolean, onCommit?: () => void, prefix?: string }} [options]
 */
export function swipeToConfirm(root, scope, { confirmed: startConfirmed = false, onCommit = () => {}, prefix = "gk-swipe" } = {}) {
  /* the layer: the goo (thumb, end, arm) under the sharp icons */
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", `${prefix}-goo`);
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML =
    `<g class="${prefix}-ink"><line class="${prefix}-arm"/><circle class="${prefix}-tip"/><rect class="${prefix}-end"/><rect class="${prefix}-thumb"/></g>` +
    `<g class="${prefix}-icons"><path class="${prefix}-arrow" d="${ARROW}"/><path class="${prefix}-tick" d="${TICK}"/></g>`;
  scope.append(root, svg);
  const ink = svg.querySelector("g");
  ink.setAttribute("filter", ensureGooFilter(`${prefix}-filter`, SWIPE_GOO));
  const [arm, tip, end, thumb] = ink.children;
  const [arrow, tick] = svg.querySelector(`.${prefix}-icons`).children;

  let W = 0, H = 0, R = 0, x0 = 0, x1 = 0;
  /** A rounded square (or oblong, stretched) at its centre, by its half sizes. */
  const square = (el, cx, cy, hw, hh) => {
    hw = Math.max(0, hw); hh = Math.max(0, hh);
    paintAttr(el, "x", (cx - hw).toFixed(2)); paintAttr(el, "y", (cy - hh).toFixed(2));
    paintAttr(el, "width", (hw * 2).toFixed(2)); paintAttr(el, "height", (hh * 2).toFixed(2));
    paintAttr(el, "rx", Math.min(THUMB_CORNER, hw, hh).toFixed(2));
  };
  const measure = () => {
    W = root.clientWidth;
    H = root.clientHeight;
    R = H / 2 - SWIPE.PAD_PX;
    x0 = SWIPE.PAD_PX + R;
    x1 = W - SWIPE.PAD_PX - R;
  };
  measure();

  let confirmed = startConfirmed;
  /** idle · carry (heading into the end) · swallow · done */
  let phase = confirmed ? "done" : "idle";
  const x = spring(confirmed ? x1 : x0, TRAVEL);
  const size = spring(confirmed ? 0 : 1, SPRINGS.grow);        // the thumb, 1 whole, 0 swallowed
  const sock = spring(confirmed ? R : SOCKET_R, SOCKET);       // the end's own radius
  const reach = spring(0, REACH);                              // how far the end has reached for the thumb, 0…1
  const stretch = spring(0, STRETCH);
  let popped = false, lastX = x.x, lastNow = 0, speed = 0, progressWas = -1;
  let stopCarry = () => {};

  function paint(now = 0) {
    const tx = x.x, k = Math.max(0, size.x), cy = H / 2, travel = Math.max(1, x1 - x0);
    // the thumb's speed, smoothed: frames come in only while something moves
    const dt = (now - lastNow) / 1000;
    if (dt > 0 && dt < 0.1) speed = speed * 0.6 + ((tx - lastX) / dt) * 0.4;
    else speed = 0;
    lastX = tx; lastNow = now;

    // into the end: the swallow starts as it arrives, and the end pops once the thumb is mostly gone
    if (phase === "carry" && Math.abs(tx - x1) < 1.5) {
      phase = "swallow"; popped = false;
      sock.set(R * 1.05);                              // swells over the thumb, to the edge of the track
      size.set(0);
    }
    if (phase === "swallow" && !popped && size.x < 0.35) { popped = true; sock.set(R); sock.kick(POP_KICK); }
    if (phase === "swallow" && popped && size.settled && sock.settled) phase = "done";

    // the end notices the thumb past REACH_FROM of the way, and has hold of it at JOIN_R
    const d = x1 - tx;
    const near = clamp01((REACH_FROM * travel - d) / (REACH_FROM * travel - JOIN_R * R)) * k;
    if (Math.abs(reach.target - near) > 1e-3) reach.set(near);
    const want = reduced() ? 0 : Math.min(STRETCH_MAX, Math.abs(speed) / STRETCH_SPEED);
    if (Math.abs(stretch.target - want) > 5e-3) stretch.set(want);

    const s = Math.max(0, stretch.x), rc = clamp01(reach.x);
    square(thumb, tx, cy, R * k * (1 + s), R * k * (1 - s * 0.5));
    const er = Math.max(0, sock.x, SOCKET_R + (R * 0.8 - SOCKET_R) * rc);   // reaching or swallowing, whichever is bigger
    square(end, x1, cy, er, er);
    // the arm: out of the end towards the thumb, reaching it as the two join
    const len = Math.max(0, d) * smooth(rc), tipX = x1 - len;
    paintAttr(tip, "cx", tipX.toFixed(2));
    paintAttr(tip, "cy", cy.toFixed(2));
    paintAttr(tip, "r", (rc > 0.06 ? R * (0.22 + 0.35 * rc) : 0).toFixed(2));
    neck(arm, { x: x1, y: cy }, { x: tipX, y: cy }, rc > 0.06 ? R * 0.75 * rc : 0);

    // the icons: the arrow rides the thumb; the tick grows in the end once it has swallowed
    const at = (el, cx, scale, opacity) => {
      paintAttr(el, "transform", `translate(${cx.toFixed(2)} ${cy.toFixed(2)}) scale(${scale.toFixed(3)}) translate(-12 -12)`);
      paintAttr(el, "opacity", opacity.toFixed(3));
    };
    const iconScale = (R * 2) / 40;
    at(arrow, tx, iconScale * k, clamp01(k * 1.4 - 0.4));
    const done = confirmed ? clamp01((sock.x - SOCKET_R) / (R - SOCKET_R)) * clamp01(1 - k * 2) : 0;
    at(tick, x1, iconScale * done, done);

    const progress = confirmed && phase !== "idle" ? 1 : clamp01((tx - x0) / travel);
    if (Math.abs(progress - progressWas) > 1e-3) { progressWas = progress; root.style.setProperty(`--${prefix}-progress`, progress.toFixed(3)); }
  }
  scope.frame(paint);
  scope.defer(() => root.style.removeProperty(`--${prefix}-progress`));
  scope.attr(root, "data-mounted", "");
  paint();

  /* the thumb carried to the end at a steady pace, as if by hand; then it's swallowed */
  function carry() {
    stopCarry();
    if (reduced()) { x.jump(x1); phase = "carry"; return; }
    const from = x.x;
    let t = 0;
    phase = "idle";
    stopCarry = animate((dt) => {
      t += dt;
      const p = Math.min(1, t / CARRY_S);
      x.jump(from + (x1 - from) * easeInOut(p));
      if (p >= 1) phase = "carry";
      return p < 1;
    });
  }
  function commit() {
    if (confirmed) return;
    confirmed = true;
    onCommit();
  }

  /* the pointer: drag the thumb, tap to nudge it, or press and hold to have it carried */
  let press = null;   // { id, downX, offset, grabbed, moved, held, timer }
  const localX = (e) => e.clientX - root.getBoundingClientRect().left;
  const dragging = (on) => root.toggleAttribute("data-dragging", on);
  scope.defer(() => dragging(false));
  scope.on(root, "pointerdown", (e) => {
    if (e.button || confirmed || phase !== "idle" || root.matches(":disabled, [aria-disabled='true']")) return;
    const lx = localX(e);
    press = { id: e.pointerId, downX: lx, offset: lx - x.x, grabbed: Math.abs(lx - x.x) <= R + 8, moved: false, held: false, timer: 0 };
    try { root.setPointerCapture(e.pointerId); } catch { /* a pointer that's already gone */ }
    press.timer = setTimeout(() => {
      if (!press || press.moved) return;
      press.held = true;
      commit();
      carry();
    }, HOLD_MS);
    if (press.grabbed) { stopCarry(); dragging(true); }
  });
  scope.on(root, "pointermove", (e) => {
    if (!press || e.pointerId !== press.id || press.held) return;
    const lx = localX(e);
    if (!press.moved && Math.abs(lx - press.downX) > TAP_PX) { press.moved = true; clearTimeout(press.timer); }
    if (press.grabbed && press.moved) x.jump(Math.max(x0, Math.min(x1, lx - press.offset)));
  });
  const up = (e) => {
    if (!press || e.pointerId !== press.id) return;
    const p = press;
    press = null;
    clearTimeout(p.timer);
    dragging(false);
    if (p.held) return;                                  // the carry is already under way
    if (p.grabbed && p.moved) {
      const share = (x.x - x0) / Math.max(1, x1 - x0);
      if (e.type === "pointerup" && (share >= COMMIT_AT || x1 - x.x <= JOIN_R * R)) {
        commit();
        x.set(x1);                                       // the last bit into the end, then it's swallowed
        phase = "carry";
      } else {
        x.set(x0);                                       // not far enough: home, and the arm lets go
      }
    } else if (!p.moved && e.type === "pointerup") {
      x.kick(NUDGE_KICK);                                // a tap: a hop forward and back, drag me
    }
  };
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) scope.on(root, type, up);
  scope.defer(() => { if (press) clearTimeout(press.timer); stopCarry(); });

  /** Jump to the current state, no motion (a resize). */
  function place() {
    if (press) return;
    measure();
    stopCarry();
    phase = confirmed ? "done" : "idle";
    x.jump(confirmed ? x1 : x0);
    size.jump(confirmed ? 0 : 1);
    sock.jump(confirmed ? R : SOCKET_R);
    reach.jump(0);
  }
  scope.resize(root, place);

  return {
    /** Confirmed or not, from outside: a key or assistive tech confirming (the thumb is carried in), or undo. */
    set(next) {
      next = !!next;
      if (next === confirmed) return;
      confirmed = next;
      if (next) { if (phase === "idle") carry(); return; }
      // undo: the thumb buds back out of the end and goes home; the arm stretches after it and lets go
      stopCarry();
      phase = "idle";
      x.jump(x1);
      size.jump(LIFE.BUD_FROM);
      size.set(1);
      sock.set(SOCKET_R);
      x.set(x0);
    },
    place,
    get confirmed() { return confirmed; },
  };
}
