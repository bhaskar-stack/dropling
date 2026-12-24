/*
  Popover hints: one hint for a row of icon buttons, that moves between them.

  Point at a button and, after a beat, its hint drips out of it on a neck: a
  small drop that swells into a bubble with the button's name. Move to the
  next button and the hint doesn't go back in and come out again: it slides
  across, still joined to the button you're on by a neck that stretches as
  it goes and lets go as it arrives, and its words change on the way. Leave
  the row and it's drawn back into the last button.

  The shell decides which button the hint is on (pointer and keyboard focus,
  the delays) and puts its words in the bubble; it calls show(i) and hide(),
  and the engine measures and plays it.

    const { api } = mount(row, popoverHints, { side: "top" });
    api.show(2); api.hide();
*/

import { spring, reduced, requestPaint } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { neck } from "../core/neck.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";

const GAP = 10;                  // between the button and the bubble
const RADIUS = 10;
const NECK_PX = 10;
const HOLD_PX = 10;              // once out, the hint stays joined to its button by a stem this thick
const STRETCH_PX = 14;           // the neck is at its thickest once the bubble is this far off the button
const OPEN = { stiffness: 260, damping: 24 };
const SLIDE = { stiffness: 300, damping: 26 };    // across to the next button: quick, with a little give
const SIZE = { stiffness: 340, damping: 28 };     // the bubble fitting new words
const HINT_GOO = { blur: 4, alpha: 22, bias: -9, crisp: true, region: [30, 60] };

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (t) => t * t * (3 - 2 * t);

/**
 * @param {HTMLElement} root  the row (.dl-popover-hints): its buttons, and .dl-popover-hints-bubble
 * @param {import("../core/mount.js").Scope} scope
 * @param {{ side?: "top" | "bottom", buttons?: string }} opts
 */
export function popoverHints(root, scope, { side = "bottom", buttons = ":scope > button, :scope > * > button" } = {}) {
  const bubble = /** @type {HTMLElement} */ (root.querySelector(".dl-popover-hints-bubble"));
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "dl-popover-hints-goo");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = `<g><line/><rect/></g>`;
  const g = /** @type {SVGGElement} */ (svg.firstElementChild);
  g.setAttribute("filter", ensureGooFilter("dl-popover-hints-filter", HINT_GOO));
  const [line, body] = /** @type {[SVGLineElement, SVGRectElement]} */ (/** @type {unknown} */ ([...g.children]));
  line.setAttribute("stroke-linecap", "round");
  scope.append(root, svg, root.firstChild);

  const open = spring(0, OPEN), x = spring(0, SLIDE), w = spring(0, SIZE), h = spring(0, SIZE);
  let at = -1, shown = false;
  /** @type {{x: number, y: number, w: number, h: number}} */
  let btn = { x: 0, y: 0, w: 0, h: 0 };
  const list = () => /** @type {HTMLElement[]} */ ([...root.querySelectorAll(buttons)]);
  const box = (/** @type {HTMLElement} */ el) => {
    const r = el.getBoundingClientRect(), o = root.getBoundingClientRect();
    return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
  };

  function paint() {
    const t = Math.max(0, open.x), k = smooth(clamp01(t / 0.35));
    if (t < 0.002 && !shown) {
      paintAttr(body, "width", "0"); paintAttr(body, "height", "0");
      neck(line, { x: 0, y: 0 }, { x: 0, y: 0 }, 0);
      bubble.style.opacity = "0";
      if (open.settled) { bubble.hidden = true; }
      return;
    }
    const bw = Math.max(0, w.x * (0.3 + 0.7 * clamp01(t))) * k, bh = Math.max(0, h.x * Math.min(1, t)) * k;
    const bx = btn.x + btn.w / 2;
    // out of the button's top (or bottom), the bubble falling away from it as it opens
    const from = side === "top" ? btn.y : btn.y + btn.h;
    const dist = (GAP + bh) * clamp01(t);
    const top = side === "top" ? from - dist : from + dist - bh;
    const left = x.x - bw / 2;
    paintAttr(body, "x", left.toFixed(2)); paintAttr(body, "y", top.toFixed(2));
    paintAttr(body, "width", bw.toFixed(2)); paintAttr(body, "height", bh.toFixed(2));
    paintAttr(body, "rx", Math.min(RADIUS, bw / 2, bh / 2).toFixed(2));
    // the neck: thick while it's coming out, and while it's on its way across to another button
    const off = Math.abs(x.x - bx);
    const width = k * Math.max(HOLD_PX * clamp01(t), NECK_PX * Math.max(clamp01(1 - (t - 0.4) / 0.5), clamp01(off / STRETCH_PX)));
    const near = side === "top" ? top + bh - 3 : top + 3;
    // the stem's foot stops at the button's edge, so it never sits on the icon
    neck(line, { x: bx, y: side === "top" ? from - 2 : from + 2 }, { x: x.x, y: near }, width);
    // the words ride in the bubble, and only show once it's big enough to hold them
    bubble.style.transform = `translate(${(x.x - bubble.offsetWidth / 2).toFixed(2)}px, ${(top + (bh - bubble.offsetHeight) / 2).toFixed(2)}px)`;
    bubble.style.opacity = clamp01((t - 0.55) / 0.35).toFixed(3);
  }
  scope.frame(paint);
  scope.attr(root, "data-mounted", "");

  function measureWords() {
    bubble.hidden = false;
    w.set(bubble.offsetWidth); h.set(bubble.offsetHeight);
  }

  return {
    /** The hint is on button i: out of it, or across to it if it's already out. */
    show(/** @type {number} */ i) {
      const el = list()[i];
      if (!el) return;
      btn = box(el);
      const bx = btn.x + btn.w / 2;
      if (!shown) {
        shown = true;
        bubble.hidden = false;
        x.jump(bx); w.jump(bubble.offsetWidth); h.jump(bubble.offsetHeight);
        open.jump(Math.max(0, open.x));
        open.set(1);
        if (reduced()) open.jump(1);
      } else {
        x.set(bx);
        measureWords();
      }
      at = i;
      requestPaint();
    },
    /** Back into the button it's on. */
    hide() {
      if (!shown) return;
      shown = false;
      open.set(0);
      if (reduced()) open.jump(0);
      requestPaint();
    },
    /** The words changed while it's out: fit the bubble to them. */
    refit() { if (shown && at >= 0) measureWords(); },
  };
}
