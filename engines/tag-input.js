/*
  Tag Input: tags that grow out of what you type, and melt back into it.

  Each tag is a blob of ink under its label. Press Enter and the words you
  typed bud into a tag right where they stood: a small drop that swells to the
  tag's size while the text field glides along to make room after it. Press
  Backspace in an empty field and the last tag melts back into the text: it
  shrinks into the field as its words come back to be edited. Remove a tag
  from the middle and it melts into the tag before it, and the ones after
  glide over to close the gap. Every tag (and the field) glides to its new
  place when the row reflows, so nothing ever jumps from one line to the next.
  A tag that's added again doesn't double: the one that's there pops, to say
  "already here".

  The engine is the ink and the gliding. React keeps the tags, the text, the
  keys and the ARIA; after it renders a change, sync() measures where
  everything now sits and plays the way there.

    const { api } = mount(root, tagInput, { tag: ".gk-tag-input-tag", field: ".gk-tag-input-input" });
    api.sync();             // after every render that adds, removes or moves a tag
    api.pop(el);            // a tag that was added again

  The tags must carry a stable data-key, so a tag that moves is told from one
  that's new.
*/

import { spring, SPRINGS, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { LIFE } from "../core/lifecycle.js";
import { paintAttr } from "../core/paint.js";

const TAG_R = 6;             // a tag's corners, shared with tag-input.css: rounded rects, like the box they sit in
const NS = "http://www.w3.org/2000/svg";

const STAGGER_MS = 60;        // several tags at once (a paste): each a beat after the last
const POP_KICK = 2.2;         // an "already here" pop, in scale per second
/* the glide: quick, and settles without a wobble, so text never looks loose */
const GLIDE = { stiffness: 420, damping: 36 };
/* tags 6px apart: blur light enough that they stay apart at rest, so they only join while one melts into another */
const TAG_GOO = { blur: 2.2, alpha: 20, bias: -8, crisp: false, region: [10, 30] };

/**
 * @param {HTMLElement} root  @param {import("../core/mount.js").Scope} scope
 * @param {{ tag?: string, field?: string, prefix?: string }} [options]
 */
export function tagInput(root, scope, { tag = ".gk-tag-input-tag", field = ".gk-tag-input-input", prefix = "gk-tag-input" } = {}) {
  const goo = root.querySelector(`:scope > .${prefix}-goo`) || scope.append(root, (() => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", `${prefix}-goo`);
    svg.setAttribute("aria-hidden", "true");
    svg.append(document.createElementNS(NS, "g"));
    return svg;
  })(), root.firstChild);
  const ink = goo.querySelector("g");
  scope.attr(ink, "filter", ensureGooFilter(`${prefix}-filter`, TAG_GOO));
  /* the blobs are this run's alone: start clean, and take them all away on unmount, so a remount (React's
     Strict Mode mounts twice) never leaves a ghost of a tag behind */
  ink.replaceChildren();
  scope.defer(() => ink.replaceChildren());

  /** @typedef {{ el: HTMLElement, key: string, lx: number, ly: number, w: number, h: number, x: any, y: any, s: any,
   *   rect: SVGRectElement | null, gone?: boolean }} Item */
  /** @type {Map<string, Item>} */
  const items = new Map();
  /** @type {Item | null} */
  let input = null;
  const waiting = new Set();
  scope.defer(() => { waiting.forEach(clearTimeout); items.forEach((it) => { it.el.style.translate = ""; }); if (input) input.el.style.translate = ""; });

  /* where an element sits in the layout, ignoring the glide we've put on it */
  const layout = (el) => ({ lx: el.offsetLeft, ly: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });

  function track(el, key, withInk) {
    const l = layout(el);
    const it = { el, key, ...l, x: spring(l.lx, GLIDE), y: spring(l.ly, GLIDE), s: spring(1, SPRINGS.pop), rect: null };
    if (withInk) {
      it.rect = document.createElementNS(NS, "rect");
      it.rect.setAttribute("class", `${prefix}-blob`);
      ink.append(it.rect);
    }
    return it;
  }

  function paint() {
    if (input) input.el.style.translate = `${(input.x.x - input.lx).toFixed(2)}px ${(input.y.x - input.ly).toFixed(2)}px`;
    for (const [key, it] of items) {
      const k = Math.max(0, it.s.x);
      if (!it.gone) it.el.style.translate = `${(it.x.x - it.lx).toFixed(2)}px ${(it.y.x - it.ly).toFixed(2)}px`;
      // the ink is the tag's box, scaled about its centre: a drop when it buds or melts, the whole tag at rest
      const w = it.w * k, h = it.h * Math.min(1, 0.35 + k * 0.65), cx = it.x.x + it.w / 2, cy = it.y.x + it.h / 2;
      const r = it.rect;
      paintAttr(r, "x", (cx - w / 2).toFixed(2));
      paintAttr(r, "y", (cy - h / 2).toFixed(2));
      paintAttr(r, "width", Math.max(0, w).toFixed(2));
      paintAttr(r, "height", (k < 0.02 ? 0 : h).toFixed(2));
      paintAttr(r, "rx", Math.min(TAG_R, h / 2).toFixed(2));   // a drop while it buds, a rounded tag once it's in
      if (it.gone && it.s.x <= 0.02 && it.s.target === 0) { r.remove(); items.delete(key); }
    }
  }
  scope.frame(paint);
  scope.attr(root, "data-mounted", "");

  /**
   * Measure the new layout and play the way there.
   * @param {{ budFrom?: { x: number, y: number }, meltInto?: { x: number, y: number } }} [hint]
   *   budFrom: where new tags start (the typed text's centre, in root px); meltInto: where removed ones go
   */
  function sync(hint = {}) {
    const els = [...root.querySelectorAll(tag)];
    const seen = new Set();
    const fresh = [];
    for (const el of els) {
      const key = el.dataset.key ?? "";
      seen.add(key);
      let it = items.get(key);
      if (!it || it.gone) {
        it?.rect?.remove();
        it = track(el, key, true);
        items.set(key, it);
        fresh.push(it);
        continue;
      }
      it.el = el;
      Object.assign(it, layout(el));
      it.x.set(it.lx); it.y.set(it.ly);
    }
    // the tags that went: melt into the field (Backspace) or into the tag before them
    const order = [...items.keys()];
    for (const key of order) {
      const it = items.get(key);
      if (seen.has(key) || it.gone) continue;
      it.gone = true;
      let into = hint.meltInto;
      if (!into) {
        const prev = [...order.slice(0, order.indexOf(key))].reverse().find((k) => seen.has(k));
        const p = prev ? items.get(prev) : null;
        into = p ? { x: p.lx + p.w / 2, y: p.ly + p.h / 2 } : null;
      }
      if (into) { it.x.set(into.x - it.w / 2); it.y.set(into.y - it.h / 2); }
      it.s.set(0);
    }
    // the field glides too
    const f = root.querySelector(field);
    if (f && (!input || input.el !== f)) input = track(f, "", false);
    else if (input) { Object.assign(input, layout(f)); input.x.set(input.lx); input.y.set(input.ly); }
    // new tags bud out of the text, one after another
    fresh.forEach((it, k) => {
      const from = hint.budFrom;
      if (from && !reduced()) { it.x.jump(from.x - it.w / 2); it.y.jump(from.y - it.h / 2); it.x.set(it.lx); it.y.set(it.ly); }
      it.el.style.setProperty(`--${prefix}-wait`, `${reduced() ? 0 : k * STAGGER_MS}ms`);
      it.el.setAttribute("data-budding", "");   // the shell's cue to settle its words in
      const grow = () => { it.s.jump(LIFE.BUD_FROM); it.s.set(1); };
      if (reduced()) { it.s.jump(1); return; }
      it.s.jump(0);
      if (!k) grow();
      else { const t = setTimeout(() => { waiting.delete(t); grow(); }, k * STAGGER_MS); waiting.add(t); }
    });
    paint();
  }

  /* the first measure: everything already there is at rest */
  for (const el of root.querySelectorAll(tag)) { const key = el.dataset.key ?? ""; items.set(key, track(el, key, true)); }
  const f0 = root.querySelector(field);
  if (f0) input = track(f0, "", false);
  paint();
  /* a resize reflows the row: glide everything to where it now sits */
  scope.resize(root, () => sync());

  return {
    sync,
    /** A tag that was added again: it pops, so the eye finds it. */
    pop(el) {
      const it = items.get(el?.dataset.key ?? "");
      if (it) it.s.kick(POP_KICK);
    },
  };
}
