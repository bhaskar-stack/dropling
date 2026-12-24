/*
  Date Picker: the calendar buds out of the field, and your day is drawn back in.

  Open it and the calendar drips out of the bottom of the field, the way
  Select's menu does: a small drop that swells and widens as it falls into
  place, held on a neck that thins and lets go as it lands, and wobbles like
  jelly once it's there. The month, the weekdays and the weeks come in one
  after another.

  Your day wears a drop of ink. Pick another and the ink stretches across the
  grid to it: a share stays on the old day and melts back, joined to the rest
  by a neck, so it reads as the ink pulled over rather than jumping. It snaps
  onto the new day; a beat later the whole calendar is drawn back up into the
  field, which gulps it down and wobbles, and the old date melts into the new
  one as it does.

  Changing month, the grid slides across and the ink goes with it: the old
  month slides out one side with its ink still on it, and the new one in from
  the other, wearing the ink if your day is in it. A month shows only the
  weeks it has, so when the count changes the calendar eases to its new
  height as the months pass.

  Picking a range, the first press drops the ink on the start day and the
  days between fuse into one tinted band as you move: it grows along the
  week from the start and, at the week's end, melts out of it and buds into
  the next, so it wraps rather than jumps. The second press drops ink on the
  end day, and the calendar is drawn back in with the gulp. Press a day after
  that and a new range starts there: the start's ink stretches over to it,
  and the old band and end melt away.

  The field's surface and the calendar's are one goo layer, drawn sharp with
  only the join going soft. All the text is real HTML over it.

  The engine is only the motion. React keeps the value, the month, the open
  state, the focus, the keys and the ARIA; it calls open(), close(picked),
  mark(i, how) (or span(...) for a range) and slide(dir), and the engine
  measures the parts and plays them.

    const { api } = mount(root, datePicker);
    api.open(); api.mark(17, "pick"); api.close(true);
*/

import { spring, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { neck } from "../core/neck.js";
import { letGoShare } from "../core/lifecycle.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";

const EDGE_PX = 2;                   // how far inside its box the shape is drawn: the goo swells a pixel past it, and the edge line takes the other
const TRIGGER_R = 12;                // the field's corner radius, shared with date-picker.css
const PANEL_R = 16;
const DAY_R = 10;                   // a day's corners (date-picker.css): its ink, a range's ends and band are rounded squares too
const OVERLAP_PX = 8;                // the drop starts this far up inside the field
const NECK_PX = 18;                  // the neck between field and calendar at its thickest
const SHRINK_BELOW = 0.2;            // under this much open, the drop shrinks to nothing rather than blinking out
const GULP_AT = 0.2;                 // closing on a pick, the field gulps when the calendar is this far from gone
const GULP_KICK = 34;
const SLIDE_FADE = 0.6;              // a month fades out over this much of its slide
const OPEN = { stiffness: 200, damping: 28 };      // the drop falling into place, no overshoot: the wobble is its own
const CLOSE = { stiffness: 320, damping: 35 };     // and drawn back up: brisk, no bounce, it just goes
const WOBBLE = { stiffness: 170, damping: 5 };     // the calendar landing like jelly: a few soft bounces
const WOBBLE_KICK = 0.55;            // gentler than Select's: it's a bigger thing to shake
const WOBBLE_AT = 0.9;               // how far open it is when it lands and starts to wobble
const GULP = { stiffness: 420, damping: 9 };       // the field swallowing the calendar: a squash that wobbles out
const TRAVEL = { stiffness: 380, damping: 30 };    // the ink stretching across to the new day, and snapping on
const BAND = { stiffness: 240, damping: 26 };      // a range's band reaching along the days: it sweeps rather than snaps
const LET_GO = { stiffness: 120, damping: 18 };    // the share left on the old day, melting back
const SIZE = { stiffness: 380, damping: 24 };
const SLIDE = { stiffness: 260, damping: 30 };     // the months sliding past: brisk, no overshoot
const MORPH = { stiffness: 110, damping: 21 };     // the old date melting into the new one
const MORPH_BLUR_PX = 2.5;
/* the text goo: no blur of its own (each date blurs itself), just the hard cut that melts them together */
const TEXT_GOO = { blur: 0, alpha: 24, bias: -5, crisp: false, region: [10, 60] };
/* big flat surfaces, kept sharp: only the neck between field and calendar goes soft */
const PANEL_GOO = { blur: 4, alpha: 22, bias: -9, crisp: true, region: [20, 30] };
/* the ink on your day, sharp, soft where it stretches */
const INK_GOO = { blur: 3.5, alpha: 20, bias: -8, crisp: true, region: [20, 40] };

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

/** @param {HTMLElement} root  @param {import("../core/mount.js").Scope} scope */
export function datePicker(root, scope, { prefix = "gk-date-picker" } = {}) {
  const trigger = /** @type {HTMLElement} */ (root.querySelector(`.${prefix}-trigger`));
  const cal = /** @type {HTMLElement} */ (root.querySelector(`.${prefix}-calendar`));
  const view = /** @type {HTMLElement} */ (root.querySelector(`.${prefix}-view`));
  const grid = /** @type {HTMLElement} */ (root.querySelector(`.${prefix}-grid`));
  const words = /** @type {HTMLElement} */ (root.querySelector(`.${prefix}-text`));
  const value = /** @type {HTMLElement} */ (root.querySelector(`.${prefix}-value`));

  const layer = (cls, filterId, goo, inner) => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", cls);
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `<g>${inner}</g>`;
    svg.firstElementChild.setAttribute("filter", ensureGooFilter(filterId, goo));
    return svg;
  };
  // under everything: the field's surface, the neck and the calendar's
  const panel = scope.append(root, layer(`${prefix}-panel`, `${prefix}-panel-filter`, PANEL_GOO, "<rect/><line/><rect/>"), root.firstChild);
  const [trigRect, calNeck, calRect] = panel.firstElementChild.children;
  // under the days, inside the grid (so it slides with them): the ink on your day (and a range's end)
  const ink = scope.append(grid, layer(`${prefix}-ink`, `${prefix}-ink-filter`, INK_GOO, "<line/><rect/><rect/><rect/>"), grid.firstChild);
  const [inkNeck, tailRect, inkRect, endRect] = ink.firstElementChild.children;
  // under the ink: a range's band, one pill a week, fused where the weeks touch
  const band = scope.append(grid, layer(`${prefix}-band`, `${prefix}-ink-filter`, INK_GOO, "<rect/>".repeat(6)), grid.firstChild);
  const bandRects = [...band.firstElementChild.children];
  // the old date, shown over the new one while it melts away
  // inline (Range Calendar) there's no field: the calendar is simply on the page, and no date melts
  const inline = !trigger;
  const ghost = inline ? null : scope.append(words, document.createElement("span"));
  if (ghost) { ghost.className = `${prefix}-value ${prefix}-ghost`; ghost.setAttribute("aria-hidden", "true"); }
  calNeck.setAttribute("stroke-linecap", "round");
  inkNeck.setAttribute("stroke-linecap", "round");

  let tW = 0, tH = 0, cLeft = 0, cTop = 0, cW = 0, chrome = 0;   // chrome: the calendar without its weeks
  /** @type {{x: number, y: number, w: number, h: number}[]} */
  let cells = [];
  function measure() {
    tW = trigger?.offsetWidth ?? 0; tH = trigger?.offsetHeight ?? 0;
    cLeft = cal.offsetLeft; cTop = cal.offsetTop; cW = cal.offsetWidth; chrome = cal.offsetHeight - view.offsetHeight;
    // offsets add up to the grid: the weeks fade in on a transform, which makes each its days' offset parent
    cells = [...grid.querySelectorAll('[role="gridcell"]')].map((c) => {
      const el = /** @type {HTMLElement} */ (c);
      let x = 0, y = 0;
      for (let at = /** @type {HTMLElement | null} */ (el); at && at !== grid; at = /** @type {HTMLElement | null} */ (at.offsetParent)) { x += at.offsetLeft; y += at.offsetTop; }
      return { x, y, w: el.offsetWidth, h: el.offsetHeight };
    });
  }
  measure();

  // one spring opens and another closes, and each takes over where the other was, speed and all
  const opener = spring(0, OPEN), closer = spring(0, CLOSE);
  let o = closer;
  const drive = (next, to) => {
    if (next !== o) { next.jump(o.x); next.v = o.v; o.jump(o.x); o = next; }
    o.set(to);
  };
  const gulp = spring(0, GULP), wob = spring(0, WOBBLE), morph = spring(1, MORPH);
  const inkX = spring(0, TRAVEL), inkY = spring(0, TRAVEL), inkSize = spring(0, SIZE), tail = spring(0, LET_GO);
  const slider = spring(1, SLIDE);
  const weeksH = spring(0, SLIDE);
  // a range: its band runs from lo to hi, in cells (fractions between), and its end has its own drop
  const bandLo = spring(0, BAND), bandHi = spring(0, BAND), bandOn = spring(0, SIZE), endSize = spring(0, SIZE);
  let ended = -1;   // the height the weeks take, eased when a month has more or fewer
  let shown = false, closing = false, picking = false, wobbled = false, openWas = -1;
  let marked = -1, tailX = 0, tailY = 0;
  let slideDir = 0, slideFrom = 0;
  /** @type {HTMLElement | null} */
  let leaving = null;                // the month sliding out
  let words0 = value?.textContent ?? "";
  let melting = false, waiting = false, waitGulp = false;

  const rect = (el, x, y, w, h, r) => {
    w = Math.max(0, w); h = Math.max(0, h);
    paintAttr(el, "x", x.toFixed(2)); paintAttr(el, "y", y.toFixed(2));
    paintAttr(el, "width", w.toFixed(2)); paintAttr(el, "height", h.toFixed(2));
    paintAttr(el, "rx", Math.min(r, w / 2, h / 2).toFixed(2));
  };
  const centre = (i) => ({ x: cells[i].x + cells[i].w / 2, y: cells[i].y + cells[i].h / 2 });

  function paint() {
    // the field: closing on a pick, it gulps the calendar down, squashing and wobbling back out
    if (picking && o === closer && o.x <= GULP_AT) {
      picking = false;
      gulp.kick(GULP_KICK);
      if (waitGulp) { waitGulp = false; if (waiting) melt(); }
    }
    const p = gulp.x;
    rect(trigRect, EDGE_PX - p * 2.5, EDGE_PX + p * 1.2, tW - EDGE_PX * 2 + p * 5, tH - EDGE_PX * 2 - p * 2.4, TRIGGER_R - EDGE_PX);

    // the calendar: a drop out of the field's bottom that swells, widens and falls into place, all on
    // the one spring, so it lands as one; as it lands it wobbles like jelly, hanging from the top
    if (o === opener && !wobbled && o.x >= WOBBLE_AT) { wobbled = true; wob.kick(WOBBLE_KICK); }
    const t = Math.max(0, o.x), u = Math.min(1, t);
    const natural = grid.offsetHeight, settledH = weeksH.settled && Math.abs(weeksH.x - natural) < 0.5;
    view.style.height = shown && !settledH ? `${weeksH.x.toFixed(2)}px` : "";
    const cH = chrome + (shown ? weeksH.x : natural);
    if (shown && t > 0.002) {
      const size = smooth(clamp01(t / SHRINK_BELOW));
      const top = lerp(tH - OVERLAP_PX, cTop, u);
      // jelly keeps its area: as much narrower, proportionally, as it is taller
      const w = (lerp(Math.min(tW, cW) * 0.3, cW, u) * (1 - wob.x * 0.6) - Math.max(0, t - 1) * cW * 1.5) * size;
      const h = cH * (t + wob.x * 0.6);
      const cx = lerp(tW / 2, cLeft + cW / 2, u);
      rect(calRect, cx - w / 2 + EDGE_PX, top, w - EDGE_PX * 2, h, PANEL_R);
      // what's inside only shows within the drop as it grows, and the clip comes off once it's whole
      const whole = t >= 0.999 && o === opener && o.settled && wob.settled;
      const cut = (v) => Math.max(0, v).toFixed(1);
      cal.style.clipPath = whole ? "" : `inset(${cut(top - cTop)}px ${cut(cLeft + cW - (cx + w / 2))}px ${cut(cTop + cH - (top + h))}px ${cut(cx - w / 2 - cLeft)}px round ${Math.max(0, Math.min(PANEL_R, w / 2, h / 2)).toFixed(1)}px)`;
      // the neck holds the drop to the field while it's close, and lets go as the calendar settles; inline
      // there's no field to hang from, so no neck (with no field it would run from the corner to the top's middle)
      const gap = top - tH, full = Math.max(1, cTop - tH - 2);
      neck(calNeck, { x: tW / 2, y: tH - 4 }, { x: cx, y: top + 4 }, inline ? 0 : NECK_PX * clamp01(1 - gap / full) * size);
    } else {
      rect(calRect, 0, 0, 0, 0, 0);
      neck(calNeck, { x: 0, y: 0 }, { x: 0, y: 0 }, 0);
    }
    const open = shown ? u : 0;
    if (Math.abs(open - openWas) > 1e-3) { openWas = open; cal.style.setProperty(`--${prefix}-open`, open.toFixed(3)); }
    if (closing && o === closer && o.settled && o.x <= 0.001) {
      closing = false; shown = false;
      cal.hidden = true;
      cal.style.clipPath = "";
      root.removeAttribute("data-shown");
      endSlide();
    }

    // the ink on your day, and the share it leaves on the old one as it stretches across
    if (cells[marked]) {
      const c = cells[marked], k = Math.max(0, inkSize.x), w = c.w * k, h = c.h * k;
      rect(inkRect, inkX.x - w / 2, inkY.x - h / 2, w, h, DAY_R);
      const share = letGoShare(tail.x), ts = c.w * share;
      rect(tailRect, tailX - ts / 2, tailY - ts / 2, ts, ts, ts / 2);
      neck(inkNeck, { x: tailX, y: tailY }, { x: inkX.x, y: inkY.x }, share > 0.05 ? c.h * 0.5 * share * k : 0);
    } else {
      rect(inkRect, 0, 0, 0, 0, 0);
      rect(tailRect, 0, 0, 0, 0, 0);
      neck(inkNeck, { x: 0, y: 0 }, { x: 0, y: 0 }, 0);
    }

    // a range's end, and its band: a pill a week from lo to hi. Past a week's end it doesn't jump: the
    // band fills the week, then buds into the next one's first day as hi passes the gap between them
    if (cells[ended] && endSize.x > 0.01) {
      const c = cells[ended], k = endSize.x, w = c.w * k, h = c.h * k;
      rect(endRect, c.x + (c.w - w) / 2, c.y + (c.h - h) / 2, w, h, DAY_R);
    } else rect(endRect, 0, 0, 0, 0, 0);
    const lo = Math.min(bandLo.x, bandHi.x), hi = Math.max(bandLo.x, bandHi.x), on = Math.max(0, bandOn.x);
    const step = cells.length > 1 ? cells[1].x - cells[0].x : 0;
    bandRects.forEach((el, r) => {
      const first = r * 7, last = first + 6, c = cells[first];
      if (!c || on < 0.01 || hi < first - 1 || lo > last + 1) { rect(el, 0, 0, 0, 0, 0); return; }
      const h = c.h * on, cy = c.y + c.h / 2, x0 = c.x + c.w / 2;
      let a = Math.max(lo, first), b = Math.min(hi, last), k = 1;
      if (a > b) {
        // the range is in the gap next to this week: a bud on its near end, as big as it's got across
        if (hi < first) { k = hi - (first - 1); a = b = first; } else { k = last + 1 - lo; a = b = last; }
      }
      const xa = x0 + (a - first) * step, xb = x0 + (b - first) * step, hk = h * clamp01(k);
      rect(el, xa - hk / 2, cy - hk / 2, xb - xa + hk, hk, DAY_R);
    });

    // the months sliding past: the new one in from one side, the old one out the other
    if (slideDir) {
      const s = slider.x, W = view.offsetWidth;
      grid.style.translate = `${((1 - s) * slideDir * W).toFixed(2)}px 0`;
      grid.style.opacity = s >= 1 ? "" : smooth(clamp01(s / SLIDE_FADE + 0.15)).toFixed(3);
      if (leaving) {
        leaving.style.translate = `${(slideFrom - s * slideDir * W).toFixed(2)}px 0`;
        leaving.style.opacity = (1 - smooth(clamp01(s / SLIDE_FADE))).toFixed(3);
      }
      if (slider.settled && s >= 1) endSlide();
    }
    paintWords();
  }
  function endSlide() {
    leaving?.remove(); leaving = null;
    slideDir = 0;
    grid.style.translate = grid.style.opacity = "";
  }

  /* The old date melting into the new one. Each blurs itself (the old one more and more, the new one
     less and less) and fades, and the whole is cut hard by the text goo, so where the two are both soft
     their letters run together as blobs and come apart as the new date. A pick waits for the gulp. */
  const soften = (el, f) => {
    el.style.filter = f >= 1 ? "" : `blur(${Math.min(MORPH_BLUR_PX / Math.max(f, 1e-3) - MORPH_BLUR_PX, 40).toFixed(2)}px)`;
    el.style.opacity = f >= 1 ? "" : Math.pow(Math.max(0, f), 0.4).toFixed(3);
  };
  function melt() {
    waiting = false; melting = true;
    words.style.filter = ensureGooFilter(`${prefix}-text-filter`, TEXT_GOO);
    morph.jump(0);
    morph.set(1);
  }
  function settleWords() {
    melting = waiting = false;
    if (inline) return;
    words.style.filter = "";
    soften(value, 1);
    ghost.style.visibility = "";
    ghost.style.filter = ghost.style.opacity = "";
  }
  if (!inline) scope.observe(new MutationObserver(() => {
    const now = value.textContent ?? "";
    if (now === words0) return;
    const was = words0;
    words0 = now;
    if (reduced()) { settleWords(); return; }
    // the old date stays up, crisp, over the new one (hidden) until the melt starts
    ghost.textContent = was;
    ghost.style.visibility = "visible";
    soften(ghost, 1); ghost.style.opacity = "1";
    value.style.opacity = "0";
    words.style.filter = "";
    melting = false; waiting = true;
    morph.jump(0);                     // wakes the frame loop: the next paint decides when to start
  })).observe(value, { characterData: true, childList: true, subtree: true });
  function paintWords() {
    if (inline) return;
    // a change that isn't a pick on its way in (a parent setting the value) melts at once
    if (waiting && !waitGulp) melt();
    if (!melting) return;
    const f = clamp01(morph.x);
    soften(value, f);
    soften(ghost, 1 - f);
    if (f >= 0.97) { morph.jump(1); settleWords(); }
  }

  scope.frame(paint);
  scope.defer(settleWords);
  scope.defer(endSlide);
  scope.defer(() => cal.style.removeProperty(`--${prefix}-open`));
  scope.defer(() => root.removeAttribute("data-shown"));
  scope.defer(() => { cal.style.clipPath = ""; });
  scope.attr(root, "data-mounted", "");
  scope.resize(root, () => { if (shown) { measure(); jumpInk(); } });
  paint();

  function jumpInk() {
    if (!cells[marked]) return;
    const c = centre(marked);
    inkX.jump(c.x); inkY.jump(c.y);
  }

  /* your day's ink (a range's start) to cell i: "travel" stretches it over from where it was, leaving a
     share on the old day that melts back on a neck; "jump" puts it there */
  /** @param {number} i  @param {"jump" | "travel"} how */
  function move(i, how) {
    const was = marked, k = inkSize.x;
    marked = cells[i] ? i : -1;
    if (marked < 0) { if (how === "jump") inkSize.jump(0); else inkSize.set(0); tail.jump(0); return; }
    const c = centre(marked);
    if (how === "jump" || !shown || reduced()) { inkX.jump(c.x); inkY.jump(c.y); inkSize.jump(1); tail.jump(0); return; }
    if (was < 0 || k < 0.05) { inkX.jump(c.x); inkY.jump(c.y); inkSize.jump(0.3); inkSize.set(1); return; }
    if (was === marked) { inkSize.set(1); return; }
    tailX = inkX.x; tailY = inkY.x;
    tail.jump(1);
    tail.set(0);
    inkX.set(c.x); inkY.set(c.y);
  }

  return {
    /** Open the calendar out of the field; now: it's simply there (inline, on the page from the start). */
    open(now = false) {
      cal.hidden = false;
      root.setAttribute("data-shown", "");
      shown = true; closing = false; picking = false;
      measure();
      weeksH.jump(grid.offsetHeight);
      jumpInk();
      tail.jump(0);
      wob.jump(0); wobbled = !!now;
      drive(opener, 1);
      if (now) { opener.jump(1); paint(); }
    },
    /** Draw it back up into the field; on a pick, the field gulps it down and the date melts. */
    close(picked) {
      if (!shown) return;
      closing = true;
      picking = !!picked && !reduced();
      if (!picking && waitGulp) { waitGulp = false; }
      wob.jump(0); wobbled = true;
      drive(closer, 0);
      if (picked && reduced()) gulp.kick(GULP_KICK);
      paint();
    },
    /**
     * Your day is now cell i (-1 for none in this month). "pick": the ink stretches over from where it
     * was, and the date waits for the gulp to change; "jump": it's simply there (a new month, a resize).
     * @param {number} i  @param {"pick" | "jump"} how
     */
    mark(i, how) {
      measure();
      // a month with more or fewer weeks: the calendar eases to fit them
      if (shown) weeksH.set(grid.offsetHeight); else weeksH.jump(grid.offsetHeight);
      if (how === "pick") waitGulp = true;
      move(i, how === "jump" ? "jump" : "travel");
    },
    /**
     * A range, in this month's cells: the start's drop (-1 if it's in another month), the end's (-1 until
     * it's picked, or in another month), and the band from lo to hi (null for none). How it got here:
     * "jump" (opened, a new month), "start" (a new start: its ink stretches over, the old end and band melt
     * into it), "preview" (the band follows the pointer or the keys), "end" (the end is picked: its drop
     * buds and the date waits for the gulp).
     * @param {{ start: number, end: number, lo: number | null, hi: number | null }} r
     * @param {"jump" | "start" | "preview" | "end"} how
     */
    span({ start, end, lo, hi }, how) {
      measure();
      if (shown) weeksH.set(grid.offsetHeight); else weeksH.jump(grid.offsetHeight);
      const jump = how === "jump" || !shown || reduced();
      if (how === "end") waitGulp = true;
      // (picked before the start, the end becomes the start: its ink stretches back there, and the end buds where it was)
      if (how !== "preview") move(start, jump ? "jump" : "travel");
      // the end's drop
      if (end >= 0 && cells[end]) {
        if (jump) { ended = end; endSize.jump(1); }
        else if (ended !== end || endSize.x < 0.05) { ended = end; endSize.jump(0.3); endSize.set(1); }
      } else if (jump) { ended = -1; endSize.jump(0); } else endSize.set(0);
      // the band
      if (lo === null || hi === null) { if (jump) bandOn.jump(0); else bandOn.set(0); return; }
      if (jump || bandOn.x < 0.05) { bandLo.jump(lo); bandHi.jump(hi); }
      else { bandLo.set(lo); bandHi.set(hi); }
      if (jump) bandOn.jump(1); else bandOn.set(1);
    },
    /** Call before the month changes (dir 1: a later month, -1: an earlier one): the old one slides out. */
    slide(dir) {
      if (!shown || reduced()) return;
      // a slide over a slide: the one going out now is wherever the grid has got to
      const at = slideDir ? (1 - slider.x) * slideDir * view.offsetWidth : 0;
      leaving?.remove();
      leaving = /** @type {HTMLElement} */ (grid.cloneNode(true));
      leaving.removeAttribute("id");
      leaving.removeAttribute("role");
      leaving.setAttribute("aria-hidden", "true");
      leaving.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
      leaving.querySelectorAll("[tabindex]").forEach((el) => el.removeAttribute("tabindex"));
      leaving.classList.add(`${prefix}-leaving`);
      leaving.style.left = `${grid.offsetLeft}px`;
      leaving.style.top = `${grid.offsetTop}px`;
      leaving.style.width = `${grid.offsetWidth}px`;
      view.append(leaving);
      slideFrom = at;
      slideDir = dir;
      slider.jump(0);
      slider.set(1);
    },
    /** Measure again (the field's width changed). */
    measure() { measure(); jumpInk(); paint(); },
  };
}
