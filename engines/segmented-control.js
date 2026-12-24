/*
  Segmented Control (and Tabs): choosing as letting go.

  Pick another option and the indicator doesn't just slide over. It springs to
  the new option, but a share of it stays on the old one and melts back. For a
  moment the two are one stretched blob; then a waist forms, thins and pinches
  off, and the indicator lands with a small squash. The choice reads as leaving
  one option for another.

  Two looks, one motion:
    pill       a filled capsule behind the option, for a segmented control
    underline  a short bar under the tab, for tabs

  The pill goes whichever way the options are laid out: in a row it travels
  sideways, in a column (flex-direction: column) it travels up and down, and
  the stretch, the squash and the waist turn with it.

  The engine is only the motion. React keeps the state, the keys and the ARIA:
  the engine finds the chosen item by aria-checked or aria-selected, and
  update() plays the move to whichever item that is now.

    const { api } = mount(list, segmentedControl, { variant: "pill", item: ".dl-segmented-control-item", prefix: "dl-segmented-control" });
    api.update();

  The goo layer can already be in the list (server-rendered by the React
  shell); it's adopted if so. Its shapes are drawn on the first frame, from the
  items' real sizes.
*/

import { spring } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { neck } from "../core/neck.js";
import { letGoShare } from "../core/lifecycle.js";
import { paintAttr } from "../core/paint.js";

const THUMB_R_MAX = 13;      // the thumb's corner radius at most, so it runs parallel to the track's (segmented-control.css)
const NS = "http://www.w3.org/2000/svg";

const TRAVEL = { stiffness: 380, damping: 30 };   // quick, a hint of overshoot
const LET_GO = { stiffness: 150, damping: 22 };   // the old option's share melting, a beat slower than the move
const SQUASH = { stiffness: 520, damping: 16 };   // stretched while it leaves, a wobble as it lands
const SQUASH_KICK = 4;
const SQUASH_W_PX = 40;                           // how much longer the squash makes it, per unit of squash

/* The two looks. neck: the waist's width as a share of the indicator's height.
   The pill also flattens as it stretches and its old share shrinks both ways;
   the underline is too thin for that, so only its length changes. */
const LOOKS = {
  /* big soft shapes: a wide blur so the waist is round, crisp so the capsule's edge stays sharp */
  pill: { neck: .5, flatten: .6, shrinkTail: true, inset: 0, bar: 0, goo: { blur: 3, alpha: 20, bias: -8, crisp: true, region: [20, 60] } },
  /* a 3px bar: a tight blur, or the bar swells; the region is tall because the bar is so thin */
  underline: { neck: 1, flatten: 0, shrinkTail: false, inset: 10, bar: 3, goo: { blur: 1.3, alpha: 20, bias: -8, crisp: true, region: [10, 400] } },
};

/** The underline's thickness, shared with tabs.css for the look before the engine starts. */
export const UNDERLINE = Object.freeze({ BAR_PX: LOOKS.underline.bar, INSET_PX: LOOKS.underline.inset });

/**
 * @param {HTMLElement} root  the list; must be positioned, with the items as its children
 * @param {import("../core/mount.js").Scope} scope
 * @param {{ variant?: "pill" | "underline", item: string, prefix: string, chosen?: () => number }} options
 *   chosen: which item is chosen, when it isn't marked with ARIA on the items
 *   (a two-sided toggle whose state is on the button itself, say)
 */
export function segmentedControl(root, scope, { variant = "pill", item, prefix, chosen: readChosen }) {
  const look = LOOKS[variant];
  const goo = root.querySelector(`:scope > .${prefix}-goo`) || scope.append(root, (() => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", `${prefix}-goo`);
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `<g><line class="${prefix}-neck"/><rect class="${prefix}-tail"/><rect class="${prefix}-indicator"/></g>`;
    return svg;
  })(), root.firstChild);
  const ink = goo.querySelector("g");
  scope.attr(ink, "filter", ensureGooFilter(`${prefix}-filter`, look.goo));
  const head = ink.querySelector(`.${prefix}-indicator`);
  const tail = ink.querySelector(`.${prefix}-tail`);
  const line = ink.querySelector(`.${prefix}-neck`);

  /** @returns {HTMLElement[]} */
  const items = () => [...root.querySelectorAll(item)];
  const chosen = readChosen ?? (() => items().findIndex((el) => el.getAttribute("aria-checked") === "true" || el.getAttribute("aria-selected") === "true"));

  /* where the indicator sits on item i, in the list's own pixels */
  function box(i) {
    const el = items()[i];
    if (!el) return null;
    const left = el.offsetLeft, top = el.offsetTop, w = el.offsetWidth, h = el.offsetHeight;
    return variant === "pill"
      ? { cx: left + w / 2, w, cy: top + h / 2, h }
      : { cx: left + w / 2, w: Math.max(8, w - 2 * look.inset), cy: top + h - look.bar / 2, h: look.bar }; // on the list's hairline
  }

  /* the axis it travels along: down a column, or along a row (tabs always go along) */
  let vertical = false, round = THUMB_R_MAX;
  function readAxis() {
    const [a, b] = items();
    vertical = variant === "pill" && !!a && !!b && Math.abs(b.offsetLeft - a.offsetLeft) < 1 && b.offsetTop > a.offsetTop;
    round = (vertical && parseFloat(getComputedStyle(a).borderTopLeftRadius)) || THUMB_R_MAX;   // stacked, it has the corners the css gives an item
  }
  /* an item's box, as a place and length along the axis and across it */
  const along = (b) => (vertical ? { m: b.cy, ms: b.h, c: b.cx, cs: b.w } : { m: b.cx, ms: b.w, c: b.cy, cs: b.h });

  const pos = spring(0, TRAVEL);     // the indicator's centre, along the axis
  const size = spring(0, TRAVEL);    // and its length along it
  const share = spring(0, LET_GO);   // how much of it is still on the old item
  const squash = spring(0, SQUASH);
  let cross = 0, thick = 0, tailPos = 0, tailSize = 0, at = -1;

  function rect(el, x, y, width, height) {
    paintAttr(el, "x", x.toFixed(2));
    paintAttr(el, "y", y.toFixed(2));
    paintAttr(el, "width", Math.max(0, width).toFixed(2));
    paintAttr(el, "height", Math.max(0, height).toFixed(2));
    // a capsule, but never rounder than the track allows: its 16px corners less the 3px it sits in from them
    paintAttr(el, "rx", Math.min(round, Math.max(0, Math.min(width, height)) / 2).toFixed(2));
  }

  /* a shape centred at m along the axis and c across it, ms long and cs thick */
  const put = (el, m, c, ms, cs) => (vertical ? rect(el, c - cs / 2, m - ms / 2, cs, ms) : rect(el, m - ms / 2, c - cs / 2, ms, cs));
  const pt = (m, c) => (vertical ? { x: c, y: m } : { x: m, y: c });

  function paint() {
    const s = squash.x, t = letGoShare(share.x); // the old item's share, gone as the indicator lands
    put(head, pos.x, cross, size.x + s * SQUASH_W_PX, thick * (1 - s * look.flatten));
    put(tail, tailPos, cross, t > .01 ? tailSize * t : 0, look.shrinkTail ? thick * t : thick);
    neck(line, pt(tailPos, cross), pt(pos.x, cross), t > .02 ? thick * look.neck * t : 0);
  }

  /* put it on the chosen item at once: the first paint, and whenever the sizes change */
  function place() {
    readAxis();
    at = chosen();
    const b = box(at);
    if (!b) { size.jump(0); share.jump(0); paint(); return; }
    const a = along(b);
    pos.jump(a.m); size.jump(a.ms); share.jump(0); squash.jump(0);
    cross = a.c; thick = a.cs;
    paint();
  }

  const ro = scope.observe(new ResizeObserver(() => place()));
  const watch = () => { ro.observe(root); items().forEach((el) => ro.observe(el)); };
  watch();
  scope.frame(paint);
  scope.attr(root, "data-mounted", "");
  place();

  return {
    /** Move to the chosen item. Leaves from wherever the indicator is now, so a quick second pick turns it around mid-way. */
    update() {
      watch(); // items added since
      const next = chosen();
      if (next === at) return;
      const b = box(next);
      if (at < 0 || !b) return place();
      at = next;
      const a = along(b);
      tailPos = pos.x; tailSize = size.x;
      share.jump(1);
      share.set(0);
      squash.kick(SQUASH_KICK);
      pos.set(a.m); size.set(a.ms);
      cross = a.c; thick = a.cs;
    },
  };
}
