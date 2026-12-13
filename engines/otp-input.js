/*
  OTP Input: a code that grows one digit at a time, and closes up once it's accepted.

  Behind each cell sits a blob of ink. Type a digit and its blob buds out of
  the one before: it starts as a small drop on that blob, slides across into
  its own cell and swells as it goes, pulling free of its neighbour with a
  neck that thins and snaps. So the code reads as one thing growing, not six
  boxes lighting up. Delete and the last blob slides back into its neighbour
  and melts into it. Paste a whole code and the blobs come out one after
  another, a beat apart.

  A whole code stays as separate cells while it's checked: joining is what
  says "it worked" everywhere in the kit, so it's kept for that. Once the code
  is accepted (zip(true)) the gaps close: each blob reaches for the next, left
  to right, and the code zips up into one pill. That's the commitment: it's in.
  Take a digit away and the pill lets go back into cells. A wrong code never
  joins: it shakes the whole row, ink and characters together (shake()), and
  the shell colours it.

  The engine is only the ink. React keeps the text, the one real input, the
  caret, whether the code was accepted, and the ARIA; set(n) plays the change
  to n digits.

    const { api } = mount(svg, otpInput, { length: 6, value: 2 });
    api.set(6);
    api.zip(true);   // the code was accepted

  The blobs can already be in the svg (server-rendered); they're adopted if
  there's one per cell.
*/

import { spring, SPRINGS, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { LIFE } from "../core/lifecycle.js";

const NS = "http://www.w3.org/2000/svg";

/** The geometry, shared with the React shell and otp-input.css. */
export const CELL = Object.freeze({ WIDTH_PX: 44, HEIGHT_PX: 52, GAP_PX: 8, RADIUS_PX: 12 });
export const cellX = (i) => CELL.WIDTH_PX / 2 + i * (CELL.WIDTH_PX + CELL.GAP_PX);   // a cell's centre
export const rowWidth = (length) => length * (CELL.WIDTH_PX + CELL.GAP_PX) - CELL.GAP_PX;

/* how far a blob reaches into the gap when the code closes up: half the gap to
   meet its neighbour, plus a corner's worth of overlap so the seam is flat, not
   notched where two rounded corners meet */
const REACH_PX = CELL.GAP_PX / 2 + CELL.RADIUS_PX;
const STAGGER_MS = 55;        // a pasted code: each digit a beat after the last
const ZIP_STAGGER_MS = 40;    // closing up runs left to right, like a zip…
const ZIP_AFTER_MS = 150;     // …never before the last digit's blob has all but landed…
const ZIP_SETTLE_MS = 240;    // …and the last blob has met its neighbour about this long after it starts reaching
/* the close-up overshoots a little, so the pill settles rather than just stops */
const ZIP = { stiffness: 380, damping: 20 };
/* a wrong code: a quick side-to-side that dies out in three or four swings, like a head shake */
const SHAKE = { stiffness: 900, damping: 11 };
const SHAKE_KICK = 420;       // px/s
/* blobs 8px apart: blur low enough that they stay apart at rest, so only a
   budding blob (or the close-up) joins two of them */
const INK_GOO = { blur: 2.6, alpha: 20, bias: -8, crisp: false, region: [10, 40] };

/**
 * @param {SVGSVGElement} svg  @param {import("../core/mount.js").Scope} scope
 * @param {{ length: number, value?: number, zipped?: boolean, prefix?: string }} options
 *   value: how many digits are in; zipped: a whole code that's already accepted
 */
export function otpInput(svg, scope, { length, value = 0, zipped: startZipped = false, prefix = "gk-otp-input" }) {
  let g = svg.querySelector(`g.${prefix}-goo`) ?? svg.querySelector("g");
  if (!g || g.children.length !== length) {
    g = document.createElementNS(NS, "g");
    for (let i = 0; i < length; i++) {
      const r = document.createElementNS(NS, "rect");
      r.setAttribute("class", `${prefix}-ink`);
      g.append(r);
    }
    scope.append(svg, g);
  }
  scope.attr(g, "filter", ensureGooFilter(`${prefix}-filter`, INK_GOO));
  const rects = [...g.children];
  const y = CELL.HEIGHT_PX / 2;

  let count = Math.min(value, length);
  let zipped = startZipped && count === length;
  let landsAt = 0;   // when the last blob to bud will have all but landed, so the zip can wait for it
  const blobs = rects.map((_, i) => {
    const x = cellX(i < count ? i : Math.max(0, count - 1));
    return { x: spring(x, SPRINGS.unit), s: spring(i < count ? 1 : 0, SPRINGS.unitScale), reach: spring(zipped ? 1 : 0, ZIP) };
  });
  const shake = spring(0, SHAKE);
  const row = svg.parentElement;   // the shake moves the whole row, so the characters go with their ink
  scope.defer(() => { if (row) row.style.translate = ""; });
  const waiting = new Map();   // blob index → the timer that will grow it (a paste), or reach it (the zip)
  scope.defer(() => waiting.forEach(clearTimeout));

  function paint() {
    if (row) row.style.translate = shake.x ? `${shake.x.toFixed(2)}px 0` : "";
    blobs.forEach((b, i) => {
      const k = Math.max(0, b.s.x), w = CELL.WIDTH_PX * k, h = CELL.HEIGHT_PX * k;
      const reach = Math.max(0, b.reach.x) * REACH_PX * k;
      const left = i > 0 ? reach : 0, right = i < length - 1 ? reach : 0;
      const r = rects[i];
      r.setAttribute("x", (b.x.x - w / 2 - left).toFixed(2));
      r.setAttribute("y", (y - h / 2).toFixed(2));
      r.setAttribute("width", (w + left + right).toFixed(2));
      r.setAttribute("height", h.toFixed(2));
      r.setAttribute("rx", (CELL.RADIUS_PX * k).toFixed(2));
    });
  }
  scope.frame(paint);
  scope.attr(svg, "data-mounted", "");
  paint();

  /* blob i joins: out of the one before it (or from nothing, if it's the first) */
  function grow(i) {
    const b = blobs[i];
    if (b.s.x < 0.05) {
      b.x.jump(i > 0 ? blobs[i - 1].x.x : cellX(0));
      b.s.jump(i > 0 ? LIFE.BUD_FROM : 0);
    }
    b.x.set(cellX(i));
    b.s.set(1);
  }
  /* blob i leaves: back into the last one that stays, shrinking as it goes */
  function shrink(i, into) {
    blobs[i].x.set(cellX(into));
    blobs[i].s.set(0);
  }
  function clearWaiting() { waiting.forEach(clearTimeout); waiting.clear(); }
  function clearZip() {
    waiting.forEach((t, key) => { if (typeof key === "string") { clearTimeout(t); waiting.delete(key); } });
  }
  /* the zip: each blob reaches for its neighbour, left to right; letting go, they all part at once */
  function sweep() {
    blobs.forEach((b, i) => {
      if (reduced()) b.reach.set(1);
      else waiting.set(`zip${i}`, setTimeout(() => { waiting.delete(`zip${i}`); b.reach.set(1); }, i * ZIP_STAGGER_MS));
    });
  }
  function unzip() {
    clearZip();
    zipped = false;
    blobs.forEach((b) => b.reach.set(0));
  }

  return {
    /** Show n digits. A code that loses a digit lets go of its pill. */
    set(n) {
      n = Math.max(0, Math.min(length, n));
      if (n === count) return;
      if (zipped || n < length) unzip();
      // blobs still waiting their turn: grow the ones that stay now, drop the rest
      waiting.forEach((t, key) => { clearTimeout(t); if (typeof key === "number" && key < n) grow(key); });
      waiting.clear();
      const was = count;
      count = n;
      if (n > was) {
        // a paste: the blobs come out one after another
        for (let i = was; i < n; i++) {
          const k = i - was;
          if (!k || reduced()) grow(i);
          else waiting.set(i, setTimeout(() => { waiting.delete(i); grow(i); }, k * STAGGER_MS));
        }
        landsAt = performance.now() + (n - was - 1) * STAGGER_MS + ZIP_AFTER_MS;
      } else {
        for (let i = n; i < was; i++) shrink(i, Math.max(0, n - 1));
      }
    },
    /** The code was accepted (true): close it into one pill, once its last blob has landed, so the two read as
        cause and effect. false lets it go back into cells. Only a whole code zips. Returns how long until the
        pill is whole (ms), so the shell can change what's written on it then; null if it won't zip. */
    zip(on) {
      if (!on) { if (zipped || waiting.has("zip")) unzip(); return null; }
      if (count !== length) return null;
      if (zipped) return 0;
      zipped = true;
      if (reduced()) { sweep(); return 0; }
      const wait = Math.max(0, landsAt - performance.now());
      if (!wait) sweep();
      else waiting.set("zip", setTimeout(() => { waiting.delete("zip"); sweep(); }, wait));
      return wait + (length - 1) * ZIP_STAGGER_MS + ZIP_SETTLE_MS;
    },
    /** A wrong code: the row shakes side to side and settles. Nothing under reduced motion. */
    shake() { shake.kick(-SHAKE_KICK); },
    /** Clear everything at once, with no melt: for a reset after a wrong code, say. */
    reset() {
      clearWaiting();
      count = 0;
      zipped = false;
      blobs.forEach((b) => { b.s.set(0); b.reach.jump(0); });
    },
    get count() { return count; },
  };
}
