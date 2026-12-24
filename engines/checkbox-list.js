/*
  Checkbox List: the ticks that belong together, held together.

  Each ticked box is a blob of ink. When two neighbours are both ticked a band
  of the same ink swells between them, so a run of ticked options becomes one
  ribbon down the side: these go together. Tick the box next to a run and its
  blob pops in while the band grows out to meet it, and it's part of the
  ribbon. Untick one in the middle and its blob shrinks away while the bands
  above and below thin and snap, so the ribbon pinches in two. Several boxes
  changing at once (select all, clear all) go one after another, a beat apart,
  so the ribbon runs down the list instead of appearing in one go.

  The engine is only the ink. React keeps the state, the keys, the ticks and
  the ARIA: the engine reads which boxes are ticked from aria-checked and
  update() plays the change. Toggle Group runs this same engine along a row.
  A select-all row is an option like the others, marked data-all.

    const { api } = mount(list, checkboxList, { box: ".dl-checkbox-list-box" });
    api.update();

  The goo layer can already be in the list (server-rendered by the React
  shell); it's adopted if so. The boxes are plain elements the shell draws;
  the ink is laid over them, measured, so rows of any height line up.

  Options: box (selector for the boxes), item (selector for the options, in
  the same order), prefix (class prefix of the goo parts), size and radius of
  the blobs (defaults to each box's own), band (how thick the ribbon is between
  two ticked boxes), state (the attribute that says an option is on: aria-checked,
  or aria-pressed for Toggle Group's buttons).
*/

import { spring, SPRINGS, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { neck } from "../core/neck.js";
import { LIFE } from "../core/lifecycle.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";

const BAND_PX = 6;            // a third of an 18px box: a slim thread down the side, the boxes clearly themselves
const RIPPLE_MS = 45;         // select all: each box a beat after the one above it
const SNAP_AT = 0.2;          // a thinning band breaks here instead of fading out, so it reads as a pinch
/* a band joining or parting: quick enough to keep up with the blob popping in, slow enough that a parting
   band is seen to stretch thin before it snaps */
const BAND = { stiffness: 230, damping: 23 };
/* boxes a row apart (~14px of air): a tight blur, so they only join through a band */
const LIST_GOO = { blur: 1.8, alpha: 20, bias: -8, crisp: false, region: [20, 10] };

/**
 * @param {HTMLElement} root  @param {import("../core/mount.js").Scope} scope
 * @param {{ box?: string, item?: string, prefix?: string, band?: number, state?: string }} [options]
 */
export function checkboxList(root, scope, {
  box = ".dl-checkbox-list-box", item = '[role="checkbox"]', prefix = "dl-checkbox-list", band = BAND_PX, state = "aria-checked",
} = {}) {
  const goo = root.querySelector(`:scope > .${prefix}-goo`) || scope.append(root, (() => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", `${prefix}-goo`);
    svg.setAttribute("aria-hidden", "true");
    svg.append(document.createElementNS(NS, "g"));
    return svg;
  })(), root.firstChild);
  const ink = goo.querySelector("g");
  scope.attr(ink, "filter", ensureGooFilter(`${prefix}-filter`, LIST_GOO));

  const items = () => [...root.querySelectorAll(item)];
  const ticked = () => items().map((el) => el.getAttribute(state) === "true");   // aria-checked, or aria-pressed for Toggle Group

  /* the shapes: a blob per box, a band per neighbouring pair; rebuilt if the number of options changes */
  let blobs = [], bands = [], boxes = [];
  const waiting = new Map();   // box index → the timer that will play its change, in a ripple
  scope.defer(() => waiting.forEach(clearTimeout));

  function build() {
    waiting.forEach(clearTimeout);
    waiting.clear();
    const on = ticked();
    ink.replaceChildren();
    blobs = on.map((t) => {
      const rect = document.createElementNS(NS, "rect");
      rect.setAttribute("class", `${prefix}-blob`);
      ink.append(rect);
      return { rect, on: t, s: spring(t ? 1 : 0, SPRINGS.pop), x: 0, y: 0, w: 18, h: 18, r: 5 };
    });
    bands = on.slice(1).map((t, i) => {
      const line = document.createElementNS(NS, "line");
      line.setAttribute("class", `${prefix}-band`);
      ink.prepend(line);
      return { line, t: spring(t && on[i] ? 1 : 0, BAND) };
    });
    measure();
  }

  /* each box's centre and size, in the list's own pixels (the goo layer covers the list) */
  function measure() {
    boxes = [...root.querySelectorAll(box)];
    const o = root.getBoundingClientRect();
    blobs.forEach((b, i) => {
      const el = boxes[i];
      if (!el) return;
      const a = el.getBoundingClientRect();
      b.x = a.left - o.left + a.width / 2;
      b.y = a.top - o.top + a.height / 2;
      b.w = a.width; b.h = a.height;
      b.r = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 5;
    });
  }

  function paint() {
    blobs.forEach((b) => {
      const k = Math.max(0, b.s.x), w = b.w * k, h = b.h * k;
      paintAttr(b.rect, "x", (b.x - w / 2).toFixed(2));
      paintAttr(b.rect, "y", (b.y - h / 2).toFixed(2));
      paintAttr(b.rect, "width", w.toFixed(2));
      paintAttr(b.rect, "height", h.toFixed(2));
      paintAttr(b.rect, "rx", (b.r * k).toFixed(2));
    });
    bands.forEach((n, i) => {
      const a = blobs[i], b = blobs[i + 1];
      // never thicker than the smaller of its two ends, so a band grows and fades with the blobs it joins
      const t = Math.min(n.t.x, Math.max(0, a.s.x), Math.max(0, b.s.x));
      neck(n.line, a, b, t > SNAP_AT ? band * Math.min(1, t) : 0);
    });
  }
  build();
  scope.frame(paint);
  scope.attr(root, "data-mounted", "");
  paint();
  scope.resize(root, () => { measure(); paint(); });
  document.fonts?.ready.then(() => { if (scope.alive()) { measure(); paint(); } });

  /* box i takes its new state: a ticked blob pops in from small, an unticked one shrinks away; the bands either
     side join if both ends are ticked, or stretch thin and snap */
  function play(i, on) {
    const b = blobs[i];
    b.on = on;
    if (on) {
      if (b.s.x < 0.05) b.s.jump(LIFE.BUD_FROM);
      b.s.set(1);
    } else b.s.set(0);
    for (const j of [i - 1, i]) bands[j]?.t.set(blobs[j].on && blobs[j + 1].on ? 1 : 0);
  }

  return {
    /** The ticks changed: play each change, one after another down the list when there are several. */
    update() {
      const on = ticked();
      if (on.length !== blobs.length) { build(); paint(); return; }
      waiting.forEach(clearTimeout);
      waiting.clear();
      let changed = on.map((t, i) => (t !== blobs[i].on ? i : -1)).filter((i) => i >= 0);
      const els = items();
      // a select-all row (data-all) that changed only because one option did follows that option, not leads it
      const summary = changed.find((i) => els[i]?.hasAttribute("data-all"));
      if (summary !== undefined && changed.length === 2) changed = [...changed.filter((i) => i !== summary), summary];
      changed.forEach((i, k) => {
        // the shell's tick waits for its box's turn too
        els[i]?.style.setProperty(`--${prefix}-wait`, `${reduced() ? 0 : k * RIPPLE_MS}ms`);
        if (!k || reduced()) play(i, on[i]);
        else waiting.set(i, setTimeout(() => { waiting.delete(i); play(i, on[i]); }, k * RIPPLE_MS));
      });
    },
    /** Measure again, no motion (a reflow the list can't see, such as fonts or a parent's resize). */
    place() { measure(); paint(); },
  };
}
