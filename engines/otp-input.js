/*
  OTP Input: a code that grows out of itself one digit at a time, and closes up once it's accepted.

  Behind each cell sits a blob of ink. The caret is ink too: a text caret, an
  upright bar in the next cell, hanging off the last digit on a thin neck.
  (Not a dot: a dot in a cell reads as a hidden PIN digit, already filled.)
  Type and the caret swells into the digit, and a new one pulls out of it
  towards the next cell, so the code is seen to grow from itself rather than
  six boxes lighting up. Point at a digit to change it (or step back with the
  arrow keys) and the caret runs along the row, turning as it goes, and hangs
  under that digit as an underline instead. Delete and the
  last blob slides back into its neighbour and melts into it. Paste a whole
  code and the blobs bud out of one another, a beat apart.

  While a whole code is checked (check(true)) the cells draw in a little and
  reach for each other, a ripple running left to right, the nubs coming close
  but never touching: joining is what says "it worked" everywhere in the kit,
  so it's kept for that. Once the code is accepted (zip(true)) the gaps close:
  each blob reaches for the next, left to right, and the code zips up into one
  pill. That's the commitment: it's in. A wrong code (drip()) never joins: each
  cell sags and lets a drop fall, the drops land under the row and spread
  into one line, the place the error is written; the shell then clears the
  code, which melts back into the first cell. dry() takes the line away.

  The engine is only the ink. React keeps the text, the one real input, which
  digit is being changed, whether the code was accepted, and the ARIA; set(n)
  plays the change to n digits, caret() moves the bead.

    const { api } = mount(svg, otpInput, { length: 6, value: 2 });
    api.set(6);
    api.zip(true);   // the code was accepted

  The blobs can already be in the svg (server-rendered); they're adopted if
  there's one per cell. The bead, the nubs, the drops and the line are the
  engine's own.
*/

import { spring, SPRINGS, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { neck } from "../core/neck.js";
import { LIFE } from "../core/lifecycle.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";

/** The geometry, shared with the React shell and otp-input.css. */
export const CELL = Object.freeze({ WIDTH_PX: 44, HEIGHT_PX: 52, GAP_PX: 8, RADIUS_PX: 12 });
export const cellX = (i) => CELL.WIDTH_PX / 2 + i * (CELL.WIDTH_PX + CELL.GAP_PX);   // a cell's centre
export const rowWidth = (length) => length * (CELL.WIDTH_PX + CELL.GAP_PX) - CELL.GAP_PX;
/** Where a wrong code's drops land and spread into a line, from the row's top: the shell writes the error under it. */
export const FLOOR_PX = CELL.HEIGHT_PX + 22;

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
/* a wrong code, without the drip: a quick side-to-side that dies out in three or four swings, like a head shake */
const SHAKE = { stiffness: 900, damping: 11 };
const SHAKE_KICK = 420;       // px/s

/* the caret: a bar of ink on a neck, breathing slowly while it waits */
const CARET_HALF_PX = 11;     // half its length: about a character's height
const CARET_WIDTH_PX = 4.5;   // thick enough to keep its body through the goo's blur
const BEAD_R = 5.5;           // the drop it starts as, swelling into a digit
const BEAD_NECK_PX = 4;
const BREATH = 0.1;           // ± this share of its length
const BREATH_MS = 1500;
const UNDER_PX = 12;          // changing a digit: the caret lies under it as an underline, this far below the cell
/* the caret turning between upright (typing on the end) and lying flat (an underline under a digit) */
const TURN = { stiffness: 260, damping: 22 };

/* checking: the cells draw in, and nubs on their sides reach for each other in a ripple, never quite touching */
const CHECK_SCALE = 0.9;
const NUB_R = 4;
const NUB_REACH_PX = 3;       // how far a nub reaches out of its cell at the top of the ripple
const RIPPLE_MS = 900;        // one pass of the ripple along the row
const RIPPLE_LAG = 0.75;      // radians between one gap and the next: the ripple runs left to right

/* a wrong code: each cell sags and lets a drop go, a beat after the one before; the drops fall and spread into one line */
const DRIP_STAGGER_MS = 60;
const SWELL_MS = 220;         // the drop gathering under its cell before it lets go
const SAG_PX = 5;             // how far the cell's bottom sags as the drop gathers
const DROP_R = 5;
const GRAVITY = 2400;         // px/s²: quick, so it reads as a drop, not a float
const SPREAD = { stiffness: 260, damping: 18 };   // a landed drop flattening out, with a little splash of overshoot
const LINE_RY = 2.2;          // the line's half-height once the drops have joined
const LINE_RX = (CELL.WIDTH_PX + CELL.GAP_PX) / 2 + 12;   // each drop's share of the line: past halfway to its neighbours, so the thin ends overlap and it reads as one
export const DRIP_LANDED_MS = 640;   // from drip() until the last drop has spread (the shell clears the code after this)

/* blobs 8px apart: blur low enough that they stay apart at rest, so only a
   budding blob (or the close-up) joins two of them */
const INK_GOO = { blur: 2.6, alpha: 20, bias: -8, crisp: false, region: [10, 60] };

/**
 * @param {SVGSVGElement} svg  @param {import("../core/mount.js").Scope} scope
 * @param {{ length: number, value?: number, zipped?: boolean, prefix?: string }} options
 *   value: how many digits are in; zipped: a whole code that's already accepted
 */
export function otpInput(svg, scope, { length, value = 0, zipped: startZipped = false, prefix = "dl-otp-input" }) {
  let g = svg.querySelector(`g.${prefix}-goo`) ?? svg.querySelector("g");
  if (!g || g.querySelectorAll(`.${prefix}-ink`).length !== length) {
    g = document.createElementNS(NS, "g");
    g.setAttribute("class", `${prefix}-goo`);
    for (let i = 0; i < length; i++) {
      const r = document.createElementNS(NS, "rect");
      r.setAttribute("class", `${prefix}-ink`);
      g.append(r);
    }
    scope.append(svg, g);
  }
  scope.attr(g, "filter", ensureGooFilter(`${prefix}-filter`, INK_GOO));
  const rects = [...g.querySelectorAll(`.${prefix}-ink`)];
  /* the engine's own shapes, in the same goo: the bead and its neck, a nub each side of each gap, a drop and a puddle per cell */
  const make = (tag, cls) => {
    const el = document.createElementNS(NS, tag);
    el.setAttribute("class", `${prefix}-${cls}`);
    return scope.append(g, el);
  };
  const beadNeck = make("line", "bead-neck");
  const beadEl = make("line", "bead");
  const nubs = Array.from({ length: Math.max(0, length - 1) }, () => [make("circle", "nub"), make("circle", "nub")]);
  const dropEls = rects.map(() => make("circle", "drop"));
  const puddleEls = rects.map(() => make("ellipse", "drop"));
  const H = CELL.HEIGHT_PX, MID = H / 2;

  let count = Math.min(value, length);
  let zipped = startZipped && count === length;
  let landsAt = 0;   // when the last blob to bud will have all but landed, so the zip can wait for it
  const blobs = rects.map((_, i) => {
    const x = cellX(i < count ? i : Math.max(0, count - 1));
    return {
      x: spring(x, SPRINGS.unit), s: spring(i < count ? 1 : 0, SPRINGS.unitScale), reach: spring(zipped ? 1 : 0, ZIP),
      sag: 0,
      drop: /** @type {{ y: number, v: number, r: number, landed: boolean } | null} */ (null),
      puddle: { rx: spring(0, SPREAD), ry: spring(0, SPREAD) },
    };
  });
  const bead = { x: spring(cellX(0), SPRINGS.unit), y: spring(MID, SPRINGS.unit), s: spring(0, SPRINGS.unitScale), flat: spring(0, TURN) };
  let caretOn = false, editAt = -1, breath = 1;
  const nubIn = spring(0, SPRINGS.grow);   // how much the checking nubs are there
  let checking = false, checkT0 = 0, dripT0 = -1;
  const shake = spring(0, SHAKE);
  const row = svg.parentElement;   // the shake moves the whole row, so the characters go with their ink
  scope.defer(() => { if (row) row.style.translate = ""; });
  const waiting = new Map();   // blob index → the timer that will grow it (a paste), or reach it (the zip)
  scope.defer(() => waiting.forEach(clearTimeout));

  function paint() {
    if (row) row.style.translate = shake.x ? `${shake.x.toFixed(2)}px 0` : "";
    blobs.forEach((b, i) => {
      const k = Math.max(0, b.s.x), w = CELL.WIDTH_PX * k, h = H * k;
      const reach = Math.max(0, b.reach.x) * REACH_PX * k;
      const left = i > 0 ? reach : 0, right = i < length - 1 ? reach : 0;
      const r = rects[i];
      paintAttr(r, "x", (b.x.x - w / 2 - left).toFixed(2));
      paintAttr(r, "y", (MID - h / 2).toFixed(2));
      paintAttr(r, "width", (w + left + right).toFixed(2));
      paintAttr(r, "height", (h + b.sag * SAG_PX).toFixed(2));
      paintAttr(r, "rx", (CELL.RADIUS_PX * k).toFixed(2));
      /* its drop, falling, and the puddle it makes */
      const d = dropEls[i], p = puddleEls[i];
      if (b.drop && !b.drop.landed) {
        paintAttr(d, "cx", b.x.x.toFixed(2));
        paintAttr(d, "cy", b.drop.y.toFixed(2));
        paintAttr(d, "r", (DROP_R * Math.min(1, b.drop.r)).toFixed(2));
      } else paintAttr(d, "r", "0");
      paintAttr(p, "cx", cellX(i).toFixed(2));
      paintAttr(p, "cy", FLOOR_PX.toFixed(2));
      paintAttr(p, "rx", Math.max(0, b.puddle.rx.x).toFixed(2));
      paintAttr(p, "ry", Math.max(0, b.puddle.ry.x).toFixed(2));
    });

    /* the bead, and the neck it hangs from: the last digit's side, or the bottom of the digit being changed */
    const k = Math.max(0, bead.s.x), half = CARET_HALF_PX * k * breath, turn = Math.max(0, Math.min(1, bead.flat.x)) * Math.PI / 2;
    const dx = Math.sin(turn) * half, dy = Math.cos(turn) * half;
    neck(beadEl, { x: bead.x.x - dx, y: bead.y.x - dy }, { x: bead.x.x + dx, y: bead.y.x + dy }, CARET_WIDTH_PX * Math.min(1, k * 1.6));
    const br = CARET_WIDTH_PX * k;
    const from = editAt >= 0 ? editAt : count - 1;
    if (from >= 0 && br > 0.3) {
      const b = blobs[from], k = Math.max(0, b.s.x);
      const a = editAt >= 0 ? { x: b.x.x, y: MID + H * k / 2 - 6 } : { x: b.x.x + CELL.WIDTH_PX * k / 2 - 6, y: MID };
      neck(beadNeck, a, { x: bead.x.x, y: bead.y.x }, BEAD_NECK_PX * Math.min(1, bead.s.x, k));
    } else neck(beadNeck, { x: 0, y: 0 }, { x: 0, y: 0 }, 0);

    /* the checking ripple: a nub each side of each gap, reaching out in turn */
    const t = checking ? (performance.now() - checkT0) / RIPPLE_MS * Math.PI * 2 : 0;
    nubs.forEach(([l, r], j) => {
      const lean = Math.max(0, Math.sin(t - j * RIPPLE_LAG)) ** 2 * Math.max(0, nubIn.x);
      const a = blobs[j], b = blobs[j + 1];
      const out = lean * NUB_REACH_PX, rad = NUB_R * Math.min(1, Math.max(0, nubIn.x) * 1.5);
      paintAttr(l, "cx", (a.x.x + CELL.WIDTH_PX * Math.max(0, a.s.x) / 2 - NUB_R + out).toFixed(2));
      paintAttr(r, "cx", (b.x.x - CELL.WIDTH_PX * Math.max(0, b.s.x) / 2 + NUB_R - out).toFixed(2));
      for (const n of [l, r]) { paintAttr(n, "cy", MID.toFixed(2)); paintAttr(n, "r", rad.toFixed(2)); }
    });
  }
  scope.frame(paint);
  scope.attr(svg, "data-mounted", "");
  paint();

  /* one ticker for everything that isn't a spring: the bead's breathing, the ripple, the drops; it stops when none is going */
  let ticking = false;
  function life(dt, now) {
    breath = caretOn && !reduced() ? 1 + BREATH * Math.sin((now / BREATH_MS) * Math.PI * 2) : 1;
    let busy = (caretOn && !reduced()) || checking;
    if (dripT0 >= 0) {
      let falling = false;
      blobs.forEach((b, i) => {
        if (!b.drop) return;
        const ms = now - dripT0 - i * DRIP_STAGGER_MS;
        if (ms < 0) { falling = true; return; }
        if (ms < SWELL_MS) {
          /* gathering: the cell's bottom sags and the drop swells under it, still part of it */
          const f = ms / SWELL_MS;
          b.sag = f;
          b.drop.r = f;
          b.drop.y = H - DROP_R * 0.6 + f * (SAG_PX + DROP_R * 0.4);
          falling = true;
          return;
        }
        b.sag = Math.max(0, b.sag - dt * 8);   // let go: the cell springs back up
        if (!b.drop.landed) {
          b.drop.v += GRAVITY * dt;
          b.drop.y += b.drop.v * dt;
          if (b.drop.y >= FLOOR_PX) {
            /* it lands and spreads, far enough to meet its neighbours: one line */
            b.drop.landed = true;
            b.puddle.rx.jump(DROP_R * 1.2);
            b.puddle.ry.jump(DROP_R * 0.9);
            b.puddle.rx.set(LINE_RX);
            b.puddle.ry.set(LINE_RY);
          }
        }
        if (!b.drop.landed || b.sag > 0) falling = true;
      });
      if (falling) busy = true;
      else { dripT0 = -1; placeBead(); }   // all down: the caret can come back
    }
    return busy;
  }
  function wake() {
    if (ticking) return;
    ticking = true;
    scope.animate((dt, now) => { const go = life(dt, now); if (!go) ticking = false; return go; });
  }

  /** Where the bead should be: after the last digit, or under the one being changed; gone without focus or room. */
  function placeBead() {
    const show = caretOn && dripT0 < 0 && (editAt >= 0 || (count < length && !zipped && !checking));
    const at = editAt >= 0 ? editAt : Math.min(count, length - 1);
    bead.x.set(cellX(at));
    bead.y.set(editAt >= 0 ? H + UNDER_PX : MID);
    bead.flat.set(editAt >= 0 ? 1 : 0);
    bead.s.set(show ? 1 : 0);
    if (show) wake();
  }

  /* blob i joins: the bead swells into it if it's waiting there, otherwise it buds out of the one before */
  function grow(i) {
    const b = blobs[i];
    if (b.s.x < 0.05) {
      const fromBead = bead.s.x > 0.5 && Math.abs(bead.x.x - cellX(i)) < 4 && editAt < 0;
      if (fromBead) {
        b.x.jump(cellX(i));
        b.s.jump((BEAD_R * 2) / CELL.WIDTH_PX);
        bead.s.jump(0.3);   // and a new bead pulls out of it, on its way to the next cell
      } else {
        b.x.jump(i > 0 ? blobs[i - 1].x.x : cellX(0));
        b.s.jump(i > 0 ? LIFE.BUD_FROM : 0);
      }
    }
    b.x.set(cellX(i));
    b.s.set(checking ? CHECK_SCALE : 1);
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
      placeBead();
    },
    /** Move the caret: shown or not (focus), and the digit being changed (-1 for none: it waits after the last). */
    caret(on, at = -1) {
      caretOn = on;
      editAt = at >= 0 && at < count ? at : -1;
      placeBead();
    },
    /** A whole code is being checked: the cells draw in and reach for each other, never touching. */
    check(on) {
      if (on === checking) return;
      checking = on && count === length;
      if (checking) checkT0 = performance.now();
      nubIn.set(checking ? 1 : 0);
      blobs.forEach((b, i) => { if (i < count) b.s.set(checking ? CHECK_SCALE : 1); });
      placeBead();
      if (checking && !reduced()) wake();
    },
    /** The code was accepted (true): close it into one pill, once its last blob has landed, so the two read as
        cause and effect. false lets it go back into cells. Only a whole code zips. Returns how long until the
        pill is whole (ms), so the shell can change what's written on it then; null if it won't zip. */
    zip(on) {
      if (!on) { if (zipped || waiting.has("zip")) unzip(); return null; }
      if (count !== length) return null;
      if (zipped) return 0;
      this.check(false);
      zipped = true;
      placeBead();
      if (reduced()) { sweep(); return 0; }
      const wait = Math.max(0, landsAt - performance.now());
      if (!wait) sweep();
      else waiting.set("zip", setTimeout(() => { waiting.delete("zip"); sweep(); }, wait));
      return wait + (length - 1) * ZIP_STAGGER_MS + ZIP_SETTLE_MS;
    },
    /** A wrong code: each cell lets a drop fall, and the drops spread into a line under the row. Returns how long
        until they've all landed (ms); under reduced motion the line is simply there. */
    drip() {
      this.check(false);
      blobs.forEach((b, i) => { if (i < count) b.drop = { y: H, v: 0, r: 0, landed: false }; });
      if (reduced()) {
        blobs.forEach((b) => { if (b.drop) { b.drop.landed = true; b.puddle.rx.jump(LINE_RX); b.puddle.ry.jump(LINE_RY); } });
        return 0;
      }
      dripT0 = performance.now();
      placeBead();
      wake();
      return DRIP_LANDED_MS;
    },
    /** Take the wrong code's line away: it shrinks back to nothing. */
    dry() {
      dripT0 = -1;
      blobs.forEach((b) => { b.drop = null; b.sag = 0; b.puddle.rx.set(0); b.puddle.ry.set(0); });
      placeBead();
    },
    /** A wrong code, the short way: the row shakes side to side and settles. Nothing under reduced motion. */
    shake() { shake.kick(-SHAKE_KICK); },
    /** Clear everything at once, with no melt: for a reset after a wrong code, say. */
    reset() {
      clearWaiting();
      count = 0;
      zipped = false;
      blobs.forEach((b) => { b.s.set(0); b.reach.jump(0); });
      placeBead();
    },
    get count() { return count; },
  };
}
