/*
  Side Nav: going from one page to another.

  Down the side of the list runs a rail with a small dot for every page, and
  the page you're on is a drop of ink sitting on its dot. Go to another page
  and the drop leaves on a neck, pinches off the old dot and lands on the new
  one. Behind the names a soft wash does the same: it stretches out of the old
  row, and what it left there melts back. So you see which page you left as
  well as which one you're on.

  Without the rail (a list with an icon or a face on each row, where a dot
  would be one mark too many) the wash does it alone.

  The two layers are two different sizes of goo, so each has a filter of its
  own: the drop is small and soft all over, the wash keeps its corners and is
  only soft where it stretches.

  The engine is only the motion. React keeps the links: the engine finds the
  page you're on by aria-current="page", and update() plays the move to
  whichever link that is now.

    const { api } = mount(nav, sideNav, { prefix: "dl-side-nav" });
    api.update();

  The layers can already be in the nav (drawn on the server by the React
  shell); they're adopted if so.
*/

import { spring } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { neck } from "../core/neck.js";
import { letGoShare } from "../core/lifecycle.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";

const DROP_R = 4;            // over a 5px dot (side-nav.css)
const NECK_PX = 4;
const SNAP_PX = 30;          // the neck is gone by the time the drop is this far from the old dot
const WASH_NECK = .6;        // the wash's waist, as a share of a row's height

const TRAVEL = { stiffness: 320, damping: 26 };   // quick, a hint of overshoot
const LET_GO = { stiffness: 140, damping: 20 };   // what stays behind melting, a beat slower than the move
const ARRIVE = { stiffness: 380, damping: 32 };   // coming from a page that isn't in the list, or going to one

const DROP_GOO = { blur: 2, alpha: 18, bias: -7, crisp: false, region: /** @type {[number, number]} */ ([150, 150]) };
const WASH_GOO = { blur: 4, alpha: 22, bias: -9, crisp: true, region: /** @type {[number, number]} */ ([20, 60]) };

/**
 * @param {HTMLElement} root  the nav; must be positioned
 * @param {import("../core/mount.js").Scope} scope
 * @param {{ prefix: string, rail?: boolean }} options
 */
export function sideNav(root, scope, { prefix, rail = true }) {
  /* a goo layer: what's left behind, the neck, and what moves */
  const layer = (name, shape, before, goo) => {
    const svg = root.querySelector(`:scope > .${prefix}-${name}`) || scope.append(root, (() => {
      const made = document.createElementNS(NS, "svg");
      made.setAttribute("class", `${prefix}-${name}`);
      made.setAttribute("aria-hidden", "true");
      made.innerHTML = `<g><line/><${shape}/><${shape}/></g>`;
      return made;
    })(), before);
    const g = svg.querySelector("g");
    scope.attr(g, "filter", ensureGooFilter(`${prefix}-${name}-filter`, goo));
    const [line, tail, head] = g.children;
    return { line: /** @type {SVGLineElement} */ (line), tail, head };
  };
  const wash = layer("wash", "rect", root.firstChild, WASH_GOO);
  const drop = rail ? layer("drop", "circle", null, DROP_GOO) : null;

  const dotY = spring(0, TRAVEL), rowY = spring(0, TRAVEL);   // the drop's centre, and the middle of the wash
  const dotShare = spring(0, LET_GO), rowShare = spring(0, LET_GO);
  const here = spring(0, ARRIVE);                             // 1 while the page you're on is in the list
  let dotX = 0, dotTail = 0, rowTail = 0, rowTailH = 0;
  let row = { x: 0, w: 0, h: 0, r: 0 };
  /** @type {string | null} */
  let at = null;

  /* where the page you're on is, in the nav's own pixels, however the nav itself has been moved or scaled */
  function find() {
    const link = root.querySelector('a[aria-current="page"]');
    const dot = link?.parentElement?.querySelector(`.${prefix}-dot`);
    const n = root.getBoundingClientRect();
    if (!link || !n.width) return null;
    // offsetWidth is whole pixels, so a width that isn't would read as a slight scale and put the drop a pixel out far down a long list
    const k = Math.abs(root.offsetWidth - n.width) < 1 ? 1 : root.offsetWidth / n.width;
    const a = link.getBoundingClientRect(), d = dot?.getBoundingClientRect();
    return {
      key: link.getAttribute("href"),
      dot: d ? { x: (d.left + d.width / 2 - n.left) * k, y: (d.top + d.height / 2 - n.top) * k } : { x: 0, y: 0 },
      row: { x: (a.left - n.left) * k, y: (a.top + a.height / 2 - n.top) * k, w: a.width * k, h: a.height * k, r: parseFloat(getComputedStyle(link).borderTopLeftRadius) || 0 },
    };
  }

  /* a row's wash, drawn from its middle, so it shrinks into itself */
  function rect(el, y, h, size) {
    const w = row.w * size, t = h * size;
    paintAttr(el, "x", (row.x + (row.w - w) / 2).toFixed(2));
    paintAttr(el, "y", (y - t / 2).toFixed(2));
    paintAttr(el, "width", w.toFixed(2));
    paintAttr(el, "height", t.toFixed(2));
    paintAttr(el, "rx", Math.min(row.r, w / 2, t / 2).toFixed(2));
  }
  function circle(el, y, r) {
    paintAttr(el, "cx", dotX.toFixed(2));
    paintAttr(el, "cy", y.toFixed(2));
    paintAttr(el, "r", r.toFixed(2));
  }

  function paint() {
    const size = Math.max(0, here.x);
    if (drop) {
      const left = Math.max(0, dotShare.x), stretch = Math.max(0, 1 - Math.abs(dotY.x - dotTail) / SNAP_PX);
      circle(drop.head, dotY.x, DROP_R * size);
      circle(drop.tail, dotTail, DROP_R * left);
      neck(drop.line, { x: dotX, y: dotTail }, { x: dotX, y: dotY.x }, NECK_PX * stretch * Math.min(1, left));
    }
    const s = letGoShare(rowShare.x), mid = row.x + row.w / 2;
    rect(wash.head, rowY.x, row.h, size);
    rect(wash.tail, rowTail, rowTailH, s);
    neck(wash.line, { x: mid, y: rowTail }, { x: mid, y: rowY.x }, s > .02 ? row.h * WASH_NECK * s : 0);
  }

  /* be there at once: the first paint, and whenever the sizes change */
  function place() {
    const to = find();
    at = to ? to.key : null;
    dotShare.jump(0); rowShare.jump(0); here.jump(to ? 1 : 0);
    if (to) { dotX = to.dot.x; row = to.row; dotY.jump(to.dot.y); rowY.jump(to.row.y); }
    paint();
  }

  scope.resize(root, place);
  scope.frame(paint);
  scope.attr(root, "data-mounted", "");
  place();

  return {
    /** Move to the page you're on now. Leaves from wherever the drop has got to, so a quick second pick turns it round on its way. */
    update() {
      const to = find();
      if (!to) { at = null; here.set(0); dotShare.set(0); rowShare.set(0); return; }
      if (at === null) {
        // from a page that isn't in the list: it grows where it is
        at = to.key; dotX = to.dot.x; row = to.row;
        dotY.jump(to.dot.y); rowY.jump(to.row.y); here.set(1);
        return;
      }
      if (to.key === at) {
        // the same page, unless the list round it has changed
        if (Math.abs(to.row.y - rowY.target) > .5) place();
        return;
      }
      at = to.key;
      dotTail = dotY.x; rowTail = rowY.x; rowTailH = row.h;
      dotX = to.dot.x; row = to.row;
      dotShare.jump(1); dotShare.set(0); rowShare.jump(1); rowShare.set(0);
      dotY.set(to.dot.y); rowY.set(to.row.y); here.set(1);
    },
  };
}
