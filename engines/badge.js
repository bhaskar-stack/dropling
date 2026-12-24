/*
  Badge: a count that comes out of the thing it counts.

  When there's something to count, the badge buds out of its icon: a drop
  swells just inside the corner and moves out to it on a neck, which thins
  and lets go, and the number fades in. A new number is fed to it: a
  drop leaves the icon, runs up the neck and merges in, and the badge swells
  and wobbles as it lands (one fewer, and a drop goes back). Past nine it
  stretches into a pill rather than being swapped for a bigger one. When it's back to nothing, the icon takes
  it back: it slides in toward where it came from, the neck reaching out to
  meet it, and is gone. A dot does the same without a number.

  The shell renders the child, the number (.gk-badge-mark) and the goo, and
  says what the count is in data-count ("" for none, "dot" for a dot); it
  calls sync() when that changes. The badge is drawn only: the count belongs
  in the name of the control it sits on.

    const { api } = mount(root, badge);
    api.sync();
*/

import { spring, reduced, requestPaint } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { neck } from "../core/neck.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";

const H = 18;                   // the badge's height, and its width for one digit
const DOT = 10;
const SOURCE_R = 3.5;             // the drop inside the icon a badge buds out of, and goes back into
const SOURCE_IN = 0.2;         // how far in from the corner that is, of the child's size
const NECK_W = 4;
const GROW_DELAY_MS = 70;      // it starts to swell once it's on its way out, so it never sits over the icon whole
const LET_GO_MS = 240;          // the neck holds this long once the badge is out, then lets go
const TAKE_MS = 170;            // and the icon takes a badge back over this long
const POP_KICK = 26;            // enough to see: the badge swells about an eighth as a drop lands in it
const FEED_R = 7;               // the lobe a new number swells into;             // a drop on its way between the icon and the badge
const FEED_MS = 150;            // out, then back;            // how long it takes to get there and merge

const MOVE = { stiffness: 260, damping: 18 };     // out to the corner and back: a little overshoot as it lands
const SIZE = { stiffness: 340, damping: 20 };     // swelling, stretching into a pill, shrinking away
const SQUASH = { stiffness: 560, damping: 13 };   // the swell as a drop lands, and its wobble after
const FEED = { stiffness: 300, damping: 20 };     // the drop running along the neck
const BADGE_GOO = { blur: 2, alpha: 18, bias: -7, crisp: false, region: [60, 60] };

/** The text a count shows: up to max, then "max+". */
export function badgeText(count, max = 99) {
  if (!(count > 0)) return "";
  return count > max ? `${max}+` : String(Math.floor(count));
}

/**
 * @param {HTMLElement} root  the shell's root (.gk-badge): the child, .gk-badge-mark and the goo
 * @param {import("../core/mount.js").Scope} scope
 * @param {{ inset?: number, placement?: "top-end" | "top-start" | "bottom-end" | "bottom-start" }} opts
 */
export function badge(root, scope, { inset = 3, placement = "top-end" } = {}) {
  const mark = /** @type {HTMLElement} */ (root.querySelector(":scope > .gk-badge-mark"));
  const goo = root.querySelector(":scope > .gk-badge-goo") || scope.append(root, (() => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "gk-badge-goo");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `<g><circle class="gk-badge-source"/><line class="gk-badge-neck"/><rect class="gk-badge-body"/><circle class="gk-badge-feed"/></g>`;
    return svg;
  })());
  const ink = /** @type {SVGGElement} */ (goo.querySelector("g"));
  scope.attr(ink, "filter", ensureGooFilter("gk-badge-filter", BADGE_GOO));
  const source = /** @type {SVGCircleElement} */ (ink.querySelector(".gk-badge-source"));
  const line = /** @type {SVGLineElement} */ (ink.querySelector(".gk-badge-neck"));
  const body = /** @type {SVGRectElement} */ (ink.querySelector(".gk-badge-body"));
  const feed = /** @type {SVGCircleElement} */ (ink.querySelector(".gk-badge-feed"));

  const right = placement.endsWith("end"), top = placement.startsWith("top");
  /** where the badge sits (its middle) and where it comes from, in the root's box */
  const corner = () => ({ x: right ? root.clientWidth - inset : inset, y: top ? inset : root.clientHeight - inset });
  const inside = () => {
    const c = corner(), w = root.clientWidth, h = root.clientHeight;
    return { x: c.x + (right ? -1 : 1) * w * SOURCE_IN, y: c.y + (top ? 1 : -1) * h * SOURCE_IN };
  };

  let shown = "";                                   // what it says now ("" none, "dot", or the number)
  const x = spring(0, MOVE), y = spring(0, MOVE);
  const w = spring(0, SIZE), h = spring(0, SIZE);
  const src = spring(0, SIZE);                      // the drop inside the icon, 0 to 1
  const sq = spring(0, SQUASH);
  const txt = spring(0, SIZE);                      // the number's opacity
  const fx = spring(0, FEED), fy = spring(0, FEED), fr = spring(0, SIZE);   // a drop between the icon and the badge

  const sizeFor = (/** @type {string} */ s) => {
    if (s === "dot") return { w: DOT, h: DOT };
    if (!s) return { w: 0, h: 0 };
    return { w: Math.max(H, mark.offsetWidth), h: H };   // the mark carries its own padding
  };

  function paint() {
    // the goo layer reaches past the root on every side, so the badge can sit over the corner
    const ox = 12, oy = 12;
    // the jelly: a gulp widens and flattens the badge, and it rebounds tall before it settles
    const s = sq.x, bw = Math.max(0, w.x * (1 + s * 0.26)), bh = Math.max(0, h.x * (1 - s * 0.2));
    paintAttr(body, "x", (ox + x.x - bw / 2).toFixed(2));
    paintAttr(body, "y", (oy + y.x - bh / 2).toFixed(2));
    paintAttr(body, "width", bw.toFixed(2));
    paintAttr(body, "height", bh.toFixed(2));
    paintAttr(body, "rx", (Math.min(bw, bh) / 2).toFixed(2));
    const p = inside(), r = SOURCE_R * Math.max(0, src.x);
    paintAttr(source, "cx", (ox + p.x).toFixed(2));
    paintAttr(source, "cy", (oy + p.y).toFixed(2));
    paintAttr(source, "r", r.toFixed(2));
    // a drop on its way is tied to the badge by its own neck; otherwise the neck is the budding one
    const feeding = fr.x > 0.6;
    const from = feeding ? { x: ox + fx.x, y: oy + fy.x } : { x: ox + p.x, y: oy + p.y };
    neck(line, from, { x: ox + x.x, y: oy + y.x }, feeding ? Math.min(NECK_W, fr.x * 0.8) : src.x > 0.05 && bh > 1 ? NECK_W * Math.min(1, src.x) : 0);
    paintAttr(feed, "cx", (ox + fx.x).toFixed(2));
    paintAttr(feed, "cy", (oy + fy.x).toFixed(2));
    paintAttr(feed, "r", Math.max(0, fr.x).toFixed(2));
    const k = Math.max(0, Math.min(1, txt.x));
    mark.style.transform = `translate(${(x.x - mark.offsetWidth / 2).toFixed(2)}px, ${(y.x - mark.offsetHeight / 2).toFixed(2)}px) scale(${(1 + s * 0.1).toFixed(3)})`;
    mark.style.opacity = k.toFixed(3);
  }
  scope.frame(paint);
  scope.attr(root, "data-mounted", "");
  scope.defer(() => { mark.style.transform = mark.style.opacity = ""; });

  /** Out of the icon: swell inside the corner, move out to it on a neck, let the neck go. */
  function bud(/** @type {string} */ next) {
    const p = inside(), c = corner(), size = sizeFor(next);
    x.jump(p.x); y.jump(p.y); w.jump(SOURCE_R * 2); h.jump(SOURCE_R * 2); src.jump(1); txt.jump(0);
    x.set(c.x); y.set(c.y);
    scope.timeout(() => { if (shown === next) { w.set(size.w); h.set(size.h); } }, reduced() ? 0 : GROW_DELAY_MS);
    scope.timeout(() => { if (shown === next) { src.set(0); if (next !== "dot") txt.set(1); } }, reduced() ? 0 : LET_GO_MS);
  }
  /** Back into the icon: the neck reaches out to meet it, and it slides in and is gone. */
  function take() {
    const p = inside();
    txt.set(0);
    src.set(1);
    x.set(p.x); y.set(p.y); w.set(SOURCE_R * 2); h.set(SOURCE_R * 2);
    scope.timeout(() => { if (!shown) { w.set(0); h.set(0); src.set(0); } }, reduced() ? 0 : TAKE_MS);
  }

  function sync() {
    const next = root.dataset.count ?? "";
    if (next === shown) return;
    const was = shown;
    shown = next;
    if (!was && next) bud(next);
    else if (was && !next) take();
    else {
      // a new number is fed to the badge: one more and a drop leaves the icon, runs up the neck and merges in, the
      // badge swelling and wobbling as it lands; one fewer and a drop pinches off and goes back into the icon
      const size = sizeFor(next), more = Number(next) > Number(was) || was === "dot";
      if (reduced()) { w.set(size.w); h.set(size.h); txt.set(next === "dot" ? 0 : 1); requestPaint(); return; }
      const c = corner(), mid = { x: root.clientWidth / 2, y: root.clientHeight / 2 };
      const len = Math.hypot(c.x - mid.x, c.y - mid.y) || 1, ux = (c.x - mid.x) / len, uy = (c.y - mid.y) / len;
      const p = { x: c.x - ux * 12, y: c.y - uy * 12 };   // where one fewer sinks back to, inside the icon
      if (more) {
        // the badge reaches out, away from its icon, into a second lobe on a neck; the lobe snaps back and the
        // badge gulps it, widening, then rebounding tall, the new number coming up as it settles
        fx.jump(c.x); fy.jump(c.y); fr.jump(H / 2 - 1);
        fx.set(c.x + ux * 11); fy.set(c.y + uy * 11); fr.set(FEED_R);
        txt.set(0.25);
        scope.timeout(() => {
          fx.set(c.x); fy.set(c.y);
          scope.timeout(() => {
            fr.jump(0); sq.kick(POP_KICK);
            w.set(size.w); h.set(size.h); txt.set(next === "dot" ? 0 : 1);
          }, FEED_MS * 0.6);
        }, FEED_MS);
      } else {
        fx.jump(c.x); fy.jump(c.y); fr.jump(FEED_R);
        fx.set(p.x); fy.set(p.y);
        sq.kick(-POP_KICK * 0.6);
        w.set(size.w); h.set(size.h); txt.set(next === "dot" ? 0 : 1);
        scope.timeout(() => { fr.set(0); }, FEED_MS);
      }
    }
    requestPaint();
  }

  scope.resize(root, () => {
    if (!shown) return;
    const c = corner();
    x.jump(c.x); y.jump(c.y);
    requestPaint();
  });
  // a badge that's there from the start is simply there
  shown = root.dataset.count ?? "";
  if (shown) {
    const c = corner(), size = sizeFor(shown);
    x.jump(c.x); y.jump(c.y); w.jump(size.w); h.jump(size.h); txt.jump(shown === "dot" ? 0 : 1);
  }
  paint();

  return { sync };
}
