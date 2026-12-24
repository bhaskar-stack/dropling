/*
  Reaction Picker: the reactions come out of the button, and your pick goes
  back into it.

  The button, the tray and every reaction's own drop are one goo surface. Open
  it and a drop rises out of the top of the button on a neck and widens into
  the tray, while the reactions bud along it one after another, each out of
  the one before, so the row is seen to grow out of the button rather than
  appear over it. The neck thins and lets go as the tray settles.

  The reaction you're on swells and lifts, bulging out of the tray's top edge,
  so the one a press would pick is never in doubt.

  Pick one and the row gathers into it: its neighbours melt into it from both
  sides and the tray tightens round it until it's one drop. That drop, carrying
  its emoji, is then tossed into the button on an arc: up a little, then down.
  The gathering reads as the wind-up for the throw, not as a second thing
  going on behind it. As it comes in, the
  button's old emoji sinks and is swallowed; the drop melts into the button,
  which squashes under it and springs back, and the new emoji drops into
  place with a bounce. The count pops a beat later. The rest gather back the way they came: the
  row runs back along itself towards the button, each reaction drawn into the
  one before as the end reaches it, and once it's one drop again it sinks into
  the button on the neck. It's one eased motion, so nothing is left behind to
  blink out. Close without picking and they all just gather back.

  The emoji and the count are real HTML over the goo. The engine is only the
  motion: React keeps the value, the open state, the active reaction, the keys
  and the ARIA, and calls open(i), highlight(i), close(picked) and bump().

    const { api } = mount(root, reactionPicker);
    api.open(0); api.highlight(2); api.close(2);
*/

import { spring, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { neck } from "../core/neck.js";
import { LIFE } from "../core/lifecycle.js";
import { paintAttr } from "../core/paint.js";

const DROP_CORNER = 10;      // a reaction's drop's corners: rounded squares, inside the tray's 16px
const SURFACE_R_MAX = 16;    // the tray and the trigger's corners; the drops in it stay round
const NS = "http://www.w3.org/2000/svg";

const BUD_R = 17;                 // a reaction's own drop, inside the tray until it's the active one
const ACTIVE_R = 23;              // the active one, swollen: big enough to bulge out of the tray's top edge
const LIFT_PX = 9;                // and lifted this far
const EMOJI_GROW = 0.32;          // the active emoji, this much bigger
const DROP_R = 6;                 // the tray's first drop, as it leaves the button
const CARRY_SIZE = 0.62;          // the picked drop shrinks to about the button's emoji as it falls
const NECK_PX = 14;               // the neck between button and tray, at its thickest
const STAGGER_MS = LIFE.GROW_IN_STAGGER_MS * 0.8;   // each reaction buds a beat after the one before
const SINK_AT = 0.32;             // closing: how much of the gather is left when the row, back to one drop, starts to sink into the button
const POP_KICK = 22;              // the button taking the pick in
const COUNT_KICK = 5;             // and the count, a beat later
const COUNT_DELAY_MS = 90;
const RISE = { stiffness: 210, damping: 24 };      // the tray rising out of the button, the slightest overshoot
const PICK_GATHER_MS = 260;       // picking: the row gathering into the pick before it's thrown
const TOSS_AT = 0.85;             // and the throw starts this far into it: by then the tray is all but the pick's drop, so there's no pause between
const GATHER_MS = 640;            // closing, end to end: the row running back and sinking in, on one ease, no bounce
const SHRINK_STEPS = 1.5;         // a reaction shrinks into the one before over this many reactions' worth of the row's run
const BUD = { stiffness: 300, damping: 22 };       // a reaction travelling out along the row
const SIZE = { stiffness: 380, damping: 24 };      // swelling and shrinking
const HOVER = { stiffness: 420, damping: 24 };     // the active one lifting
const CARRY = { stiffness: 230, damping: 27 };     // the pick tossed into the button: brisk, but it still reads as an arc
const ARC_PX = 26;                // the toss: how far it rises before it comes down
const SWALLOW_FROM = 0.4;         // how far into the toss the old emoji starts to sink
const SINK_PX = 5;                // and how far it sinks as it goes
const ARRIVE_FROM = 0.3;          // the new emoji lands this small, from this far up,
const ARRIVE_DROP_PX = 7;
const ARRIVE = { stiffness: 420, damping: 13 };    // and bounces into place, settling a little sooner
const POP = { stiffness: 520, damping: 14 };
/* big flat surfaces, kept sharp: only where they join goes soft */
const PANEL_GOO = { blur: 4, alpha: 22, bias: -9, crisp: true, region: [30, 60] };

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;

/** @param {HTMLElement} root  @param {import("../core/mount.js").Scope} scope */
export function reactionPicker(root, scope, { prefix = "gk-reaction-picker" } = {}) {
  const trigger = /** @type {HTMLElement} */ (root.querySelector(`.${prefix}-trigger`));
  const tray = /** @type {HTMLElement} */ (root.querySelector(`.${prefix}-tray`));
  const count = /** @type {HTMLElement | null} */ (root.querySelector(`.${prefix}-count`));
  const options = /** @type {HTMLElement[]} */ ([...tray.querySelectorAll('[role="option"]')]);
  const emojis = options.map((o) => /** @type {HTMLElement} */ (o.querySelector(`.${prefix}-emoji`)));
  const n = options.length;

  // one goo surface under everything: the button, the neck, the tray and a drop for each reaction
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", `${prefix}-panel`);
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = `<g><rect/><line/><rect/>${"<rect/>".repeat(n)}</g>`;
  const g = /** @type {SVGGElement} */ (svg.firstElementChild);
  g.setAttribute("filter", ensureGooFilter(`${prefix}-filter`, PANEL_GOO));
  scope.append(root, svg, root.firstChild);
  const [trigRect, trayNeck, trayRect, ...dropEls] = /** @type {SVGElement[]} */ ([...g.children]);
  trayNeck.setAttribute("stroke-linecap", "round");

  let tX = 0, tY = 0, tW = 0, tH = 0, eX = 0;        // the button, and where its emoji sits
  let rX = 0, rY = 0, rH = 0;                        // the tray at rest
  /** @type {number[]} */
  let slot = [];                                     // each reaction's centre, along the tray
  function measure() {
    tX = trigger.offsetLeft; tY = trigger.offsetTop; tW = trigger.offsetWidth; tH = trigger.offsetHeight;
    const cur = /** @type {HTMLElement | null} */ (root.querySelector(`.${prefix}-current`));
    eX = cur ? tX + cur.offsetLeft + cur.offsetWidth / 2 : tX + tH / 2;
    const hidden = tray.hidden;
    tray.hidden = false;                             // measured even while it's away
    rX = tray.offsetLeft; rY = tray.offsetTop; rH = tray.offsetHeight;
    slot = options.map((o) => rX + o.offsetLeft + o.offsetWidth / 2);
    tray.hidden = hidden;
  }
  measure();

  // the tray rises out of the button on one spring; closing, one more spring gathers it all back in
  const rise = spring(0, RISE);
  // closing runs on time, not a spring: a spring's first kick would snap the row back; this eases in and out
  let gather = 1, gathering = false;
  const easeInOut = (p) => (1 - Math.cos(Math.PI * p)) / 2;
  const drops = options.map(() => ({ x: spring(0, BUD), size: spring(0, SIZE), lift: spring(0, HOVER), fall: spring(0, CARRY) }));
  const pop = spring(0, POP), countPop = spring(0, POP), arrive = spring(1, ARRIVE);
  /** @type {HTMLElement | null} */
  let ghost = null;                                  // the old emoji, being swallowed while the new one is on its way
  let before = "";
  const current = () => /** @type {HTMLElement | null} */ (root.querySelector(`.${prefix}-current:not(.${prefix}-ghost)`));
  const dropGhost = () => { ghost?.remove(); ghost = null; };
  let shown = false, closing = false, active = -1, risen = 0;
  // what was last drawn, so an open that interrupts a close carries on from there
  const drawn = options.map(() => ({ x: 0, k: 0 }));
  const smooth = (v) => v * v * (3 - 2 * v);
  /** @type {{ i: number, landed: boolean } | null} */
  let carried = null;
  /** @type {number[]} */
  let timers = [];
  const later = (fn, ms) => { if (ms <= 0 || reduced()) fn(); else timers.push(scope.timeout(fn, ms)); };
  const cancel = () => { timers.forEach((t) => clearTimeout(t)); timers = []; };

  const rect = (el, x, y, w, h) => {
    w = Math.max(0, w); h = Math.max(0, h);
    paintAttr(el, "x", x.toFixed(2)); paintAttr(el, "y", y.toFixed(2));
    paintAttr(el, "width", w.toFixed(2)); paintAttr(el, "height", h.toFixed(2));
    paintAttr(el, "rx", Math.min(SURFACE_R_MAX, Math.min(w, h) / 2).toFixed(2));   // round-ended, to the kit's 16px at most
  };
  // a reaction's drop: a rounded square like the tray it sits in, and a plain drop while it's small
  const circle = (el, x, y, r) => {
    r = Math.max(0, r);
    paintAttr(el, "x", (x - r).toFixed(2)); paintAttr(el, "y", (y - r).toFixed(2));
    paintAttr(el, "width", (r * 2).toFixed(2)); paintAttr(el, "height", (r * 2).toFixed(2));
    paintAttr(el, "rx", Math.min(DROP_CORNER, r).toFixed(2));
  };

  function paint() {
    // the button: it squashes under the pick as it swallows it, then springs back up past its size and settles
    const p = pop.x;
    rect(trigRect, tX - p * 3, tY + p * 2.4, tW + p * 6, tH - p * 3);   // its foot stays put
    // the new emoji, dropping into place with a bounce
    const cur = current();
    if (cur) {
      const a = arrive.x;
      cur.style.scale = a === 1 ? "" : Math.max(0, a).toFixed(3);
      cur.style.translate = a === 1 ? "" : `0 ${((1 - a) * -ARRIVE_DROP_PX / (1 - ARRIVE_FROM)).toFixed(2)}px`;
    }
    if (count) count.style.scale = countPop.x ? (1 + countPop.x * 0.06).toFixed(3) : "";

    // closing, the gather runs from 1 to 0: first the row's end runs back to the button, then, from SINK_AT, it sinks in
    // picking, the row gathers into the pick (q, 0 to 1) instead, and stays up there while it does
    const into = closing && carried ? carried.i : -1, q = into >= 0 ? 1 - gather : 0, sq = smooth(q);
    const c = closing && into < 0 ? gather : 1, sinking = closing && into < 0 ? smooth(clamp01(c / SINK_AT)) : 1;
    const t = Math.max(0, closing ? Math.min(rise.x, sinking) : rise.x), u = Math.min(1, t);
    risen = t;
    const mid = rY + rH / 2, restGap = tY - (rY + rH);
    if (shown && (t > 0.002 || carried)) {
      // each reaction's place and size this frame. Closing, the row's end (front) runs back towards the button, and a
      // reaction it reaches is drawn along with it and shrinks into the one before, so the row melts back into itself
      const step = n > 1 ? slot[1] - slot[0] : rH, front = lerp(eX, slot[n - 1], clamp01((c - SINK_AT * 0.6) / (1 - SINK_AT * 0.6)));
      drops.forEach((d, i) => {
        let x = d.x.x, k = Math.max(0, d.size.x);
        if (into >= 0) {
          // drawn into the pick from either side, melting into it as it arrives
          if (i !== into) { x = lerp(x, slot[into], q); k *= 1 - smooth(clamp01((q - 0.35) / 0.65)); }
        } else if (closing) {
          x = Math.min(x, Math.max(eX, front));
          k *= smooth(clamp01(1 + (front - slot[i]) / (step * SHRINK_STEPS))) * sinking;
        }
        drawn[i].x = x; drawn[i].k = k;
      });
      // the tray: a drop out of the button's top that rises and widens into place, its right end
      // following the furthest reaction that's out
      let h = lerp(DROP_R * 2, rH, u), y = lerp(tY + DROP_R, rY, t);
      if (into < 0) {
        let right = eX + h / 2;
        drops.forEach((_, i) => { if (!(carried && carried.i === i)) right = Math.max(right, drawn[i].x + BUD_R * drawn[i].k + (rH / 2 - BUD_R)); });
        // the left end grows out from the button's emoji too, so the drop never pokes out past the button's edge
        const left = Math.min(lerp(eX - h / 2, rX, u), eX - h / 2);
        rect(trayRect, left, y, Math.max(h, right - left), h);
      } else if (drops[into].fall.x > 0.001) {
        rect(trayRect, 0, 0, 0, 0);                  // by now it is the pick's drop, which takes it from here
      } else {
        // the tray tightens round the pick until it's exactly the pick's drop
        const rp = lerp(BUD_R, ACTIVE_R, drops[into].lift.x) * drawn[into].k, pad = lerp(rH / 2 - BUD_R, 0, sq);
        h = lerp(rH, 2 * rp, sq); y = mid - h / 2;
        let left = Infinity, right = -Infinity;
        drops.forEach((_, i) => {
          const e = (i === into ? rp : BUD_R * drawn[i].k) + pad;
          left = Math.min(left, drawn[i].x - e); right = Math.max(right, drawn[i].x + e);
        });
        rect(trayRect, left, y, Math.max(h, right - left), h);
      }
      // the neck holds it to the button while it's close, and lets go as it settles
      const gap = tY - (y + h);
      neck(trayNeck, { x: eX, y: tY + 4 }, { x: eX, y: y + h - 4 }, NECK_PX * clamp01(1 - gap / Math.max(1, restGap - 1)) * clamp01(t * 4));
      const cy = y + h / 2;
      drops.forEach((d, i) => {
        const k = drawn[i].k, lift = d.lift.x, f = clamp01(d.fall.x);
        // the active one swells and lifts out of the tray; the picked one falls into the button
        const r = lerp(lerp(BUD_R, ACTIVE_R, lift) * k, ACTIVE_R * CARRY_SIZE * k, f);
        // the pick's path is a toss: it rises off the row, then comes down into the button
        const x = lerp(drawn[i].x, eX, smooth(f)), dy = lerp(cy - mid - lift * LIFT_PX, tY + tH / 2 - mid, f * f) - ARC_PX * Math.sin(Math.PI * f);
        circle(dropEls[i], x, mid + dy, r);
        // the emoji rides on its drop
        const s = k * (1 + lift * EMOJI_GROW) * lerp(1, CARRY_SIZE, f);
        emojis[i].style.translate = `${(x - slot[i]).toFixed(2)}px ${dy.toFixed(2)}px`;
        emojis[i].style.scale = s.toFixed(3);
        emojis[i].style.opacity = carried && carried.i === i && carried.landed ? "0" : "";
      });
      // the old emoji sinks into the button as the pick comes in
      if (ghost && carried) {
        const w = smooth(clamp01((clamp01(drops[carried.i].fall.x) - SWALLOW_FROM) / (0.94 - SWALLOW_FROM)));
        ghost.style.scale = (1 - w).toFixed(3);
        ghost.style.translate = `0 ${(w * SINK_PX).toFixed(2)}px`;
      }
      if (carried && !carried.landed && drops[carried.i].fall.x > 0.94) land();
    } else {
      rect(trayRect, 0, 0, 0, 0);
      neck(trayNeck, { x: 0, y: 0 }, { x: 0, y: 0 }, 0);
      dropEls.forEach((el) => circle(el, 0, 0, 0));
    }
    // it's away once it has gathered back in and nothing is still on its way down
    if (closing && !gathering && !carried) {
      closing = false; shown = false;
      rise.jump(0);
      drops.forEach((d) => { d.size.jump(0); d.x.jump(eX); d.lift.jump(0); d.fall.jump(0); });
      tray.hidden = true;
      root.removeAttribute("data-shown");
      emojis.forEach((e) => { e.style.translate = e.style.scale = e.style.opacity = ""; });
    }
    if (carried && carried.landed && drops[carried.i].size.x < 0.03) carried = null;
  }

  /* the pick lands: the button swallows it and takes its emoji, and the count pops a beat later */
  function land() {
    if (!carried) return;
    carried.landed = true;
    drops[carried.i].size.set(0);
    dropGhost();
    root.removeAttribute("data-carrying");
    arrive.jump(ARRIVE_FROM);
    arrive.set(1);
    pop.kick(POP_KICK);
    later(() => countPop.kick(COUNT_KICK), COUNT_DELAY_MS);
  }

  scope.frame(paint);
  scope.resize(root, () => { measure(); paint(); });
  scope.attr(root, "data-mounted", "");
  scope.defer(() => { root.removeAttribute("data-shown"); root.removeAttribute("data-carrying"); });
  scope.defer(() => emojis.forEach((e) => { e.style.translate = e.style.scale = e.style.opacity = ""; }));
  scope.defer(() => { if (count) count.style.scale = ""; });
  scope.defer(() => { dropGhost(); const c = current(); if (c) c.style.scale = c.style.translate = ""; });
  scope.defer(cancel);
  paint();

  return {
    /** Open, with reaction i active (-1 for none): the tray rises out of the button and the reactions bud along it. */
    open(i) {
      cancel();
      measure();
      tray.hidden = false;
      root.setAttribute("data-shown", "");
      // what the button wears now: if a pick replaces it, this is what gets swallowed
      before = current()?.innerHTML ?? "";
      // opened again mid-close: everything carries on from where it was drawn, and grows back out
      if (closing) {
        rise.jump(risen);
        drops.forEach((d, j) => { d.x.jump(drawn[j].x); d.size.jump(drawn[j].k); });
      }
      gather = 1; gathering = false;
      shown = true; closing = false;
      if (carried) { carried = null; root.removeAttribute("data-carrying"); dropGhost(); }
      active = i;
      drops.forEach((d, j) => {
        // each starts as a small drop on the end of the one before (the first, on the button) and swells out to its place
        if (d.size.x < 0.05) { d.size.jump(0); d.x.jump(j > 0 ? slot[j - 1] : eX); }
        d.fall.jump(0);
        d.lift.jump(0);
        later(() => {
          if (d.size.x < 0.05) d.size.jump(LIFE.BUD_FROM);
          d.size.set(1); d.x.set(slot[j]);
          if (j === active) d.lift.set(1);
        }, 40 + j * STAGGER_MS);
      });
      rise.set(1);
    },
    /** Reaction i is now the active one: it swells and lifts, and the last one settles back. */
    highlight(i) {
      if (i === active) return;
      active = i;
      drops.forEach((d, j) => { if (d.size.x > 0.05 || reduced()) d.lift.set(j === i ? 1 : 0); });
    },
    /** Close; with a reaction's index, that one falls into the button first. */
    close(picked = -1) {
      if (!shown || closing) return;
      cancel();
      closing = true;
      active = -1;
      const d = drops[picked];
      if (d && !reduced()) {
        carried = { i: picked, landed: false };
        root.setAttribute("data-carrying", "");
        // the old emoji stays where it was, to be swallowed as the pick comes in
        const cur = current();
        if (cur && before) {
          dropGhost();
          ghost = /** @type {HTMLElement} */ (cur.cloneNode(false));
          ghost.classList.add(`${prefix}-ghost`);
          ghost.innerHTML = before;
          ghost.style.left = `${cur.offsetLeft}px`;
          ghost.style.top = `${cur.offsetTop}px`;
          trigger.append(ghost);                       // last, out of the way of what React keeps in the button
        }
        d.lift.set(0);
      } else if (d) {
        pop.kick(POP_KICK);
        countPop.kick(COUNT_KICK);
      }
      drops.forEach((o) => o.lift.set(0));
      if (reduced()) { gather = 0; return; }
      gathering = true;
      const toss = carried, length = toss ? PICK_GATHER_MS : GATHER_MS;
      let ms = 0;
      scope.animate((dt) => {
        if (!closing || !gathering) return false;           // opened again: the open takes it from here
        ms += dt * 1000;
        const p = Math.min(1, ms / length);
        gather = 1 - easeInOut(p);
        if (toss && carried === toss && p >= TOSS_AT && drops[toss.i].fall.target !== 1) drops[toss.i].fall.set(1);   // all but gathered: thrown
        if (p >= 1) { gathering = false; return false; }
      });
    },
    /** The count changed some other way (a pick taken back, others reacting): it pops. */
    bump() { countPop.kick(COUNT_KICK); pop.kick(POP_KICK * 0.5); },
    /** Measure again (the button's width changed). */
    measure() { measure(); paint(); },
  };
}
