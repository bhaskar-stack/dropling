/*
  Focus bead: where keyboard focus is, shown as a drop of ink.

  No kit component draws a ring round what has focus. Instead a small drop of
  the accent hangs from the middle of the focused element's bottom
  edge, just clear of it, like a drop about to fall. Arrow along a row and the drop
  stretches over to the next option on a neck, leaving a little of itself
  behind that melts away; it lands with a small wobble. Tab into a component
  and it buds in; Tab out and it melts away. If the focused thing glides
  (a sortable row, a chip moving groups) the drop follows it.

  It's for the keyboard alone (:focus-visible): never for a click, and never
  for the mouse, whose own cursor already says where it is. It shows only
  inside kit components (any element marked data-mounted, which every engine
  sets on its root). mount() turns it on while any component is mounted, so
  there's nothing to wire up.

  One layer serves the whole page, fixed over it, so a drop is never cut off
  by a parent that clips. Its colour is --dl-focus-bead, or the accent, as the
  focused element sees them; a component can opt out with
  --dl-focus-bead: none (and show focus its own way).
*/

import { spring, SPRINGS, onFrame, animate, requestPaint, reduced } from "./spring.js";
import { ensureGooFilter } from "./filter.js";
import { neck } from "./neck.js";
import { LIFE } from "./lifecycle.js";
import { paintAttr } from "./paint.js";

const NS = "http://www.w3.org/2000/svg";

const BEAD_R = 4;             // the drop's radius: small, but full ink, so it reads at a glance
const HANG_PX = 3;            // the gap between the edge and the drop: it hangs clear of the element, so it reads as its own
                              // drop even under a button filled with the same ink
const STRETCH_MAX_PX = 180;   // further than this (into another component), it buds anew instead of stretching
const FOLLOW_MS = 700;        // after a key, how long the drop keeps checking where its element is (glides)
/* the drop running over to the next option: quick, a little overshoot, so it lands with a wobble */
const TRAVEL = { stiffness: 420, damping: 26 };
/* what it leaves behind, melting away as it goes */
const LET_GO = { stiffness: 160, damping: 20 };
/* a drop this small needs only a light blur to stretch into a neck and back */
const BEAD_GOO = { blur: 1.6, alpha: 20, bias: -8, crisp: false, region: [40, 40] };

let users = 0;
/** @type {null | { svg: SVGSVGElement, g: SVGGElement, bead: SVGCircleElement, tail: SVGCircleElement, line: SVGLineElement, undo: (() => void)[] }} */
let layer = null;
/** @type {null | { root: Element, el: Element }} */
let at = null;
const x = spring(0, TRAVEL), y = spring(0, TRAVEL), size = spring(0, SPRINGS.pop), share = spring(0, LET_GO);
let tailX = 0, tailY = 0, followUntil = 0, following = false;

/** The point the drop hangs from: the middle of the element's bottom edge, in page coordinates. */
/* rows in a column (--dl-focus-bead-place: side) have the drop at one end instead, beside the row's middle:
   under a full-width row it would sit in the gap between two rows and belong to neither. A row set in from the edge of its panel can
   say how far out the drop hangs (--dl-focus-bead-gap, in px), so it clears the panel rather than sitting on its edge */
const sided = (el) => getComputedStyle(el).getPropertyValue("--dl-focus-bead-place").trim() === "side";
function anchor(el) {
  const r = el.getBoundingClientRect(), seen = r.width > 0 && r.height > 0;
  if (sided(el)) {
    const off = (parseFloat(getComputedStyle(el).getPropertyValue("--dl-focus-bead-gap")) || HANG_PX) + BEAD_R;
    return { x: r.left - off + scrollX, y: r.top + r.height / 2 + scrollY, seen };
  }
  return { x: r.left + r.width / 2 + scrollX, y: r.bottom + HANG_PX + BEAD_R + scrollY, seen };
}

function paint() {
  if (!layer) return;
  const { bead, tail, line } = layer;
  const k = Math.max(0, size.x), s = Math.max(0, Math.min(1, share.x));
  const bx = x.x - scrollX, by = y.x - scrollY, tx = tailX - scrollX, ty = tailY - scrollY;
  paintAttr(bead, "cx", bx.toFixed(2)); paintAttr(bead, "cy", by.toFixed(2));
  paintAttr(bead, "r", (BEAD_R * k).toFixed(2));
  paintAttr(tail, "cx", tx.toFixed(2)); paintAttr(tail, "cy", ty.toFixed(2));
  paintAttr(tail, "r", (BEAD_R * s * k).toFixed(2));
  neck(line, { x: tx, y: ty }, { x: bx, y: by }, s > 0.15 ? BEAD_R * 1.3 * s * k : 0);
}

/** Keep checking where the focused element is for a moment: it may be gliding to a new place. */
function follow() {
  followUntil = performance.now() + FOLLOW_MS;
  if (following) return;
  following = true;
  animate(() => {
    if (at && !at.el.isConnected) hide();
    if (at) {
      const p = anchor(at.el);
      if (Math.abs(p.x - x.target) + Math.abs(p.y - y.target) > 0.5) { x.set(p.x); y.set(p.y); }
    }
    if (performance.now() < followUntil) return true;
    following = false;
    return false;
  });
}

function show(root, el) {
  if (!layer) return;
  const look = getComputedStyle(el);
  const ink = look.getPropertyValue("--dl-focus-bead").trim() || look.getPropertyValue("--dl-color-accent").trim();
  if (ink === "none") { hide(); return; }
  const p = anchor(el);
  if (!p.seen) { hide(); return; }
  layer.g.style.fill = layer.g.style.stroke = ink || "currentColor";
  const near = at && at.root === root && size.x > 0.5 && Math.hypot(p.x - x.x, p.y - y.x) < STRETCH_MAX_PX;
  if (near && !reduced()) {
    // over to the next option: what's left behind stretches after it on a neck, and lets go
    tailX = x.x; tailY = y.x;
    share.jump(1); share.set(0);
    x.set(p.x); y.set(p.y);
  } else {
    // into a component: a drop buds where focus landed
    x.jump(p.x); y.jump(p.y);
    share.jump(0);
    if (reduced()) size.jump(1);
    else { size.jump(LIFE.BUD_FROM); size.set(1); }
  }
  at = { root, el };
  follow();
}

function hide() {
  at = null;
  if (reduced()) size.jump(0); else size.set(0);
  share.set(0);
  requestPaint();
}

function onFocusIn(/** @type {FocusEvent} */ e) {
  const el = /** @type {Element} */ (e.target);
  const root = el.closest?.("[data-mounted]");
  let visible = false;
  try { visible = el.matches(":focus-visible"); } catch { /* an old browser: no bead */ }
  if (root && visible) show(root, el); else if (at) hide();
}
function onFocusOut(/** @type {FocusEvent} */ e) {
  // focus going nowhere (out of the page, onto the body); focusin handles everywhere else
  if (e.relatedTarget) return;
  if (at) hide();
}

function onKey() { if (at) follow(); }
function onScroll() { if (at || size.x > 0) requestPaint(); }

function install() {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "dl-focus-bead");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("style", "position:fixed;inset:0;width:100vw;height:100vh;overflow:visible;pointer-events:none;z-index:2147483000");
  svg.innerHTML = '<g><line stroke-linecap="round"/><circle/><circle/></g>';
  document.body.append(svg);
  const g = /** @type {SVGGElement} */ (svg.firstChild);
  g.setAttribute("filter", ensureGooFilter("dl-focus-bead-filter", BEAD_GOO));
  const [line, tail, bead] = /** @type {[SVGLineElement, SVGCircleElement, SVGCircleElement]} */ (/** @type {unknown} */ ([...g.children]));
  const undo = [onFrame(paint)];
  const on = (/** @type {EventTarget} */ t, /** @type {string} */ type, /** @type {EventListener} */ fn, /** @type {AddEventListenerOptions} */ o) => {
    t.addEventListener(type, fn, o);
    undo.push(() => t.removeEventListener(type, fn, o));
  };
  on(document, "focusin", /** @type {EventListener} */ (onFocusIn), { capture: true });
  on(document, "focusout", /** @type {EventListener} */ (onFocusOut), { capture: true });
  on(document, "keydown", onKey, { capture: true });
  on(window, "scroll", onScroll, { capture: true, passive: true });
  on(window, "resize", onKey);
  layer = { svg, g, bead, tail, line, undo };
  // a component mounted with focus already in it (a remount): show it straight away
  const active = document.activeElement;
  if (active && active !== document.body) onFocusIn(/** @type {FocusEvent} */ (/** @type {unknown} */ ({ target: active })));
  paint();
}

function uninstall() {
  if (!layer) return;
  layer.undo.forEach((fn) => fn());
  layer.svg.remove();
  layer = null;
  at = null;
  size.jump(0); share.jump(0);
}

/**
 * Turn the focus bead on while something needs it; call what this returns to let go.
 * mount() does this for every component, so it's on whenever one is on the page.
 * @returns {() => void}
 */
export function holdFocusBead() {
  if (typeof document === "undefined") return () => {};
  if (++users === 1) install();
  let done = false;
  return () => {
    if (done) return;
    done = true;
    if (--users === 0) uninstall();
  };
}
