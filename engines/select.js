/*
  Select: the menu is a drop out of its trigger, and your pick is drawn back in.

  Open it and the menu drips out of the bottom of the trigger: a small drop
  that swells and widens as it falls into place, held to the trigger by a
  neck that thins and lets go just as the menu settles. Its options come in
  one after another. One blob of tinted ink sits under the option you're on
  and follows the pointer or the arrow keys down the list; moving far, it
  leaves a share of itself behind that melts back, joined by a neck, so it
  reads as the ink travelling rather than jumping.

  Pick one and the ink lifts off the option, rounds into a drop and is drawn
  up into the trigger, which takes it with a small pop, while the menu shrinks
  back up into the trigger it came out of. As it lands, the old value melts
  into the new one: the letters blur into blobs that run together and come
  apart as the new word. Close it without picking and the menu just goes
  back up.

  The trigger's surface and the menu's are one goo layer, drawn sharp with
  only the join going soft. The text is real HTML over it.

  The engine is only the motion. React keeps the value, the open state, the
  active option, the keys and the ARIA; it calls open(i), close(picked) and
  highlight(i), and the engine measures the parts and plays them.

    const { api } = mount(root, select);
    api.open(2); api.highlight(3); api.close(true);
*/

import { spring, reduced, requestPaint } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { neck } from "../core/neck.js";
import { letGoShare } from "../core/lifecycle.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";

const EDGE_PX = 2;                   // how far inside its box the shape is drawn: the goo swells a pixel past it, and the edge line takes the other
const TRIGGER_R = 12;                // the trigger's corner radius, shared with select.css
const BARE_R = 10;                   // a bare trigger's: it's a small button, not a field (popover.css)
const MENU_R = 14;
const OVERLAP_PX = 8;                // the drop starts this far up inside the trigger
const NECK_PX = 16;                  // the neck between trigger and menu at its thickest
const SUB_GAP = 6;                   // between a menu and its submenu: the goo bridges it
const SUB_NECK_PX = 14;              // the bridge from an item to its submenu
const HOLD_PX = 9;                   // a bare trigger's menu stays joined to it by a stem this thick while it's open
const PICK_R = 6;                    // the picked ink, rounded into a drop on its way up
const POP_KICK = 26;
const FILL_BELOW = 0.12;             // a bare button is full of goo by this much open, before the drop leaves it, and only empties once the drop is back in
const SHRINK_BELOW = 0.2;            // under this much open, the drop shrinks to nothing rather than blinking out
const OPEN = { stiffness: 200, damping: 28 };      // the drop falling into place, no overshoot: the wobble is its own
const CLOSE = { stiffness: 240, damping: 31 };     // and going back up: no bounce, it just goes
const SIZE = { stiffness: 380, damping: 26 };
const TRAVEL = { stiffness: 420, damping: 32 };    // the ink under the active option
const LET_GO = { stiffness: 110, damping: 18 };    // the share it leaves behind, melting back
const LIFT = { stiffness: 230, damping: 22 };      // the pick, drawn up into the trigger
const POP = { stiffness: 520, damping: 14 };       // the trigger taking it in
const WOBBLE = { stiffness: 180, damping: 4.4 };   // the menu landing like jelly: a few soft bounces over about 1.2 s
const WOBBLE_KICK = 0.8;
const WOBBLE_AT = 0.9;               // how far open it is when it lands and starts to wobble
const MORPH = { stiffness: 110, damping: 21 };     // the value melting into the new one, about half a second
const MORPH_BLUR_PX = 2.5;           // how soft the letters go at the crossover, where the two words run together
/* the text goo: no blur of its own (each word blurs itself), just the hard alpha cut that melts them together */
const TEXT_GOO = { blur: 0, alpha: 24, bias: -5, crisp: false, region: [10, 60] };   // a low cut, so thin strokes join rather than break into specks
/* big flat surfaces, kept sharp: only the neck between trigger and menu goes soft */
const PANEL_GOO = { blur: 4, alpha: 22, bias: -9, crisp: true, region: [20, 30] };
/* the ink under the options, sharp, soft where it stretches */
const INK_GOO = { blur: 3.5, alpha: 20, bias: -8, crisp: true, region: [10, 40] };

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

/** @param {HTMLElement} root  @param {import("../core/mount.js").Scope} scope */
/**
 * Popover reuses this: its items are menu items (or a panel of its own), and its trigger has no value to melt.
 * @param {{ prefix?: string, item?: string, bare?: boolean }} [opts]  item: what counts as an option in the list;
 *   bare: the trigger has no surface at rest (an icon button), and the goo fills it only as the menu grows out
 */
export function select(root, scope, { prefix = "dl-select", item = '[role="option"]', bare = false } = {}) {
  const trigger = /** @type {HTMLElement} */ (root.querySelector(`.${prefix}-trigger`));
  const list = /** @type {HTMLElement} */ (root.querySelector(`.${prefix}-list`));
  const chevron = /** @type {HTMLElement | null} */ (root.querySelector(`.${prefix}-chevron`));
  const words = /** @type {HTMLElement | null} */ (root.querySelector(`.${prefix}-text`));
  const value = /** @type {HTMLElement | null} */ (root.querySelector(`.${prefix}-value`));

  const layer = (cls, filterId, goo, inner) => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", cls);
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `<g>${inner}</g>`;
    svg.firstElementChild.setAttribute("filter", ensureGooFilter(filterId, goo));
    return svg;
  };
  // under everything: the trigger's surface, the neck and the menu's
  const panel = scope.append(root, layer(`${prefix}-panel`, `${prefix}-panel-filter`, PANEL_GOO, "<rect/><line/><rect/><line/><rect/>"), root.firstChild);
  const [trigRect, menuNeck, menuRect, subNeck, subRect] = panel.firstElementChild.children;
  subNeck.setAttribute("stroke-linecap", "round");
  // a submenu (Popover's nested menus), if there is one: beside the menu, out from behind its edge
  const subList = /** @type {HTMLElement | null} */ (root.querySelector(`:scope > .${prefix}-sub`));
  // over the options: the pick on its way up
  const lift = scope.append(root, layer(`${prefix}-lift`, `${prefix}-ink-filter`, INK_GOO, "<rect/>"));
  const drop = lift.firstElementChild.firstElementChild;
  // under the options, inside the list (so it scrolls with them): the ink on the active one
  const glow = scope.append(list, layer(`${prefix}-glow`, `${prefix}-ink-filter`, INK_GOO, "<line/><rect/><rect/>"), list.firstChild);
  const [inkNeck, tailRect, inkRect] = glow.firstElementChild.children;
  // the old value, shown over the new one while it melts away
  const ghost = words && value ? scope.append(words, document.createElement("span")) : null;
  if (ghost) {
    ghost.className = `${prefix}-value ${prefix}-ghost`;
    ghost.setAttribute("aria-hidden", "true");
  }
  menuNeck.setAttribute("stroke-linecap", "round");
  inkNeck.setAttribute("stroke-linecap", "round");

  let tW = 0, tH = 0, lLeft = 0, lTop = 0, lW = 0, lH = 0;
  /** @type {{x: number, y: number, w: number, h: number}[]} */
  let opts = [];
  function measure() {
    tW = trigger.offsetWidth; tH = trigger.offsetHeight;
    lLeft = list.offsetLeft; lTop = list.offsetTop; lW = list.offsetWidth; lH = list.offsetHeight;
    opts = [...list.querySelectorAll(item)].map((o) => {
      const el = /** @type {HTMLElement} */ (o);
      return { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
    });
    glow.style.height = `${list.scrollHeight}px`;
  }
  measure();

  // one spring opens and another closes, and each takes over where the other was, speed and all
  const opener = spring(0, OPEN), closer = spring(0, CLOSE);
  let o = closer;
  const drive = (next, to) => {
    if (next !== o) { next.jump(o.x); next.v = o.v; o.jump(o.x); o = next; }
    o.set(to);
  };
  const pop = spring(0, POP);
  const wob = spring(0, WOBBLE);
  const morph = spring(1, MORPH);
  let words0 = { text: value?.textContent ?? "", placeholder: !!value?.hasAttribute("data-placeholder") };
  let melting = false, waiting = false;
  let wobbled = false;
  const inkY = spring(0, TRAVEL), inkSize = spring(0, SIZE), tail = spring(0, LET_GO);
  const liftY = spring(0, LIFT), liftSize = spring(0, SIZE);
  let shown = false, closing = false, active = -1, tailY = 0, openWas = -1, turnWas = -1, firstWas = -1;
  /** @type {{fromX: number, fromY: number, w: number, h: number, landed: boolean} | null} */
  let carried = null;
  const centre = (i) => opts[i].y + opts[i].h / 2;
  let box = { x: 0, y: 0, w: 0, h: 0 };                // the menu as it's drawn just now

  const rect = (el, x, y, w, h, r) => {
    w = Math.max(0, w); h = Math.max(0, h);
    paintAttr(el, "x", x.toFixed(2)); paintAttr(el, "y", y.toFixed(2));
    paintAttr(el, "width", w.toFixed(2)); paintAttr(el, "height", h.toFixed(2));
    paintAttr(el, "rx", Math.min(r, w / 2, h / 2).toFixed(2));
  };

  function paint() {
    // the trigger, with a pop when it takes the pick in
    const p = pop.x;
    if (bare) {
      // a bare button fills with goo from its middle before the menu comes out, and empties once it's back in
      const k = smooth(clamp01((shown ? Math.max(0, o.x) : 0) / FILL_BELOW)) + Math.max(0, p) * 0.04;
      rect(trigRect, tW * (1 - k) / 2 - p * 2, tH * (1 - k) / 2 - p * 3, tW * k + p * 4, tH * k + p * 6, BARE_R);
    } else rect(trigRect, EDGE_PX - p * 2, EDGE_PX - p * 3, tW - EDGE_PX * 2 + p * 4, tH - EDGE_PX * 2 + p * 6, TRIGGER_R - EDGE_PX);

    // the menu: a drop out of the trigger's bottom that swells, widens and falls into place,
    // all on the one spring, so it lands as one. As it lands it wobbles like jelly, hanging
    // from the top: a touch taller and narrower, then shorter and wider, a few times, settling
    if (o === opener && !wobbled && o.x >= WOBBLE_AT) { wobbled = true; wob.kick(WOBBLE_KICK); }
    const t = Math.max(0, o.x), u = Math.min(1, t);
    if (shown && t > 0.002) {
      const size = smooth(clamp01((bare ? t - FILL_BELOW * 0.7 : t) / SHRINK_BELOW));
      // a menu placed above its trigger (no room below) drips up out of it: the same drop, mirrored about the
      // trigger's middle, so it hangs from its trigger's side either way. Worked out as if below, then turned over.
      const up = lTop + lH <= tH;
      const mTop = up ? tH - lTop - lH : lTop;
      // out of a bare button the drop starts in its middle: starting at its foot, it would be left as a bead under it
      const top = lerp(bare ? tH / 2 : tH - OVERLAP_PX, mTop, u);
      // jelly keeps its area: as much narrower, proportionally, as it is taller
      const w = (lerp(tW * 0.3, lW, u) * (1 - wob.x) - Math.max(0, t - 1) * lW * 1.5) * size;
      const h = lH * (t + wob.x) * (bare ? size : 1);
      // a small button's menu lines up with one of its edges, so its middle is off to one side: the drop still
      // comes out of the button, and goes back into it, rather than closing on a spot beside it
      const cx = bare ? lerp(tW / 2, lLeft + lW / 2, u) : lLeft + lW / 2;
      const y = up ? tH - top - h : top;
      const edge = bare ? 0 : EDGE_PX;   // in line with the field over it
      rect(menuRect, cx - w / 2 + edge, y, w - edge * 2, h, MENU_R);
      box = { x: cx - w / 2, y, w, h };
      // the options only show inside the drop as it grows, and the clip comes off once it's whole
      const whole = t >= 0.999 && o === opener && o.settled && wob.settled;
      const cut = (v) => Math.max(0, v).toFixed(1);
      list.style.clipPath = whole ? "" : `inset(${cut(y - lTop)}px ${cut(lLeft + lW - (cx + w / 2))}px ${cut(lTop + lH - (y + h))}px ${cut(cx - w / 2 - lLeft)}px round ${Math.max(0, Math.min(MENU_R, w / 2, h / 2)).toFixed(1)}px)`;
      // the neck holds the drop to the trigger while it's close, and lets go as the menu settles
      const gap = top - tH, full = Math.max(1, mTop - tH - 2);
      // a bare trigger's menu stays joined to it: a stem straight down from the button, wherever the menu lines up
      const nx = bare ? Math.min(Math.max(tW / 2, cx - w / 2 + MENU_R), cx + w / 2 - MENU_R) : cx;
      const thick = NECK_PX * clamp01(1 - gap / full);
      const flipY = (v) => (up ? tH - v : v);
      neck(menuNeck, { x: tW / 2, y: flipY(tH - 4) }, { x: nx, y: flipY(top + 4) }, (bare ? Math.max(HOLD_PX * u, thick) : thick) * size);
    } else {
      rect(menuRect, 0, 0, 0, 0, 0);
      neck(menuNeck, { x: 0, y: 0 }, { x: 0, y: 0 }, 0);
    }
    const open = shown ? u : 0;
    if (Math.abs(open - openWas) > 1e-3) { openWas = open; list.style.setProperty(`--${prefix}-open`, open.toFixed(3)); }
    // the options come in from the first one in view, wherever the list is scrolled to
    if (shown && opts.length) {
      const top = list.scrollTop;
      let first = opts.findIndex((p) => p.y + p.h > top);
      if (first < 0) first = 0;
      if (first !== firstWas) { firstWas = first; list.style.setProperty(`--${prefix}-first`, String(first)); }
    }
    // the chevron turns on the same spring, so it lands with the menu
    const turn = Math.min(1.04, t) * 180;
    if (chevron && Math.abs(turn - turnWas) > 0.1) { turnWas = turn; chevron.style.rotate = `${turn.toFixed(1)}deg`; }
    if (closing && o === closer && o.settled && o.x <= 0.001) {
      closing = false; shown = false;
      list.hidden = true;
      list.style.clipPath = "";
      root.removeAttribute("data-shown");
    }

    // the ink under the active option, and the share it leaves behind when it travels
    const a = opts[active];
    if (a && shown) {
      const k = Math.max(0, inkSize.x), y = inkY.x, h = a.h * k;
      rect(inkRect, a.x + (a.w * (1 - k)) / 2, y - h / 2, a.w * k, h, 8);
      const share = letGoShare(tail.x);
      const th = a.h * share, tw = a.w * (0.7 + 0.3 * share);
      rect(tailRect, a.x + (a.w - tw) / 2, tailY - th / 2, tw, th, 8);
      neck(inkNeck, { x: a.x + a.w / 2, y: tailY }, { x: a.x + a.w / 2, y }, share > 0.05 ? a.h * 0.55 * share * k : 0);
    } else {
      rect(inkRect, 0, 0, 0, 0, 0);
      rect(tailRect, 0, 0, 0, 0, 0);
      neck(inkNeck, { x: 0, y: 0 }, { x: 0, y: 0 }, 0);
    }

    // the pick, lifted off its option and drawn up into the trigger
    if (carried) {
      const span = Math.max(1, Math.abs(carried.fromY - tH / 2));
      const prog = clamp01(1 - Math.abs(liftY.x - tH / 2) / span), e = smooth(prog);
      const w = lerp(carried.w, PICK_R * 2, e), h = lerp(carried.h, PICK_R * 2, e), k = Math.max(0, liftSize.x);
      const x = lerp(carried.fromX, tW / 2, e);
      rect(drop, x - (w * k) / 2, liftY.x - (h * k) / 2, w * k, h * k, lerp(8, PICK_R, e));
      if (!carried.landed && prog > 0.96) { carried.landed = true; liftSize.set(0); pop.kick(POP_KICK); if (waiting) melt(); }
      if (carried.landed && liftSize.x < 0.02) { carried = null; rect(drop, 0, 0, 0, 0, 0); }
    }
    paintWords();
  }
  /* The value melting into the new one. Each word blurs itself (the old one more and more,
     the new one less and less) and fades, and the whole is cut hard by the text goo, so where
     the two are both soft their letters run together as blobs and come apart as the new word.
     A pick waits for its drop to land in the trigger, so the word changes as the ink arrives. */
  const soften = (el, f) => {
    el.style.filter = f >= 1 ? "" : `blur(${Math.min(MORPH_BLUR_PX / Math.max(f, 1e-3) - MORPH_BLUR_PX, 40).toFixed(2)}px)`;
    el.style.opacity = f >= 1 ? "" : Math.pow(Math.max(0, f), 0.4).toFixed(3);
  };
  function melt() {
    if (!words || !value || !ghost) { waiting = false; return; }
    waiting = false; melting = true;
    words.style.filter = ensureGooFilter(`${prefix}-text-filter`, TEXT_GOO);
    morph.jump(0);
    morph.set(1);
  }
  function settleWords() {
    melting = waiting = false;
    if (!words || !value || !ghost) return;
    words.style.filter = "";
    soften(value, 1);
    ghost.style.visibility = "";
    ghost.style.filter = ghost.style.opacity = "";
  }
  if (words && value && ghost) scope.observe(new MutationObserver(() => {
    const now = { text: value.textContent ?? "", placeholder: value.hasAttribute("data-placeholder") };
    if (now.text === words0.text) return;
    const was = words0;
    words0 = now;
    if (reduced()) { settleWords(); return; }
    // the old word stays up, crisp, over the new one (hidden) until the melt starts
    ghost.textContent = was.text;
    ghost.toggleAttribute("data-placeholder", was.placeholder);
    ghost.style.visibility = "visible";
    soften(ghost, 1); ghost.style.opacity = "1";
    value.style.opacity = "0";
    words.style.filter = "";
    melting = false; waiting = true;
    morph.jump(0);                     // wakes the frame loop: the next paint decides when to start
  })).observe(value, { characterData: true, childList: true, subtree: true, attributes: true, attributeFilter: ["data-placeholder"] });

  function paintWords() {
    if (!value || !ghost) return;
    // a change that isn't a pick on its way up (a parent setting the value) melts at once
    if (waiting && !(carried && !carried.landed)) melt();
    if (!melting) return;
    const f = clamp01(morph.x);
    soften(value, f);
    soften(ghost, 1 - f);
    // the goo cuts the edges hard, so it comes off as soon as the new word is whole
    if (f >= 0.97) { morph.jump(1); settleWords(); }
  }
  scope.defer(settleWords);
  scope.frame(paint);
  scope.defer(() => list.style.removeProperty(`--${prefix}-open`));
  scope.defer(() => list.style.removeProperty(`--${prefix}-first`));
  scope.defer(() => { if (chevron) chevron.style.rotate = ""; });
  scope.defer(() => root.removeAttribute("data-shown"));
  scope.defer(() => { list.style.clipPath = ""; });
  scope.attr(root, "data-mounted", "");
  scope.resize(root, () => { if (shown) measure(); });
  paint();

  /* ---- the submenu ----
     It's tucked behind the menu's edge, level with the item it belongs to. Out, it slides from behind the
     edge and grows from that corner, joined to its item by a bridge of goo across the gap; with one already
     out, pointing at another item glides it up or down to that one rather than closing it and opening again.
     Let go, it slides back in behind the menu and the goo takes it in. When the menu itself closes, it goes
     in with it: held to the menu's edge as that draws up, and gone inside it well before the button takes it. */
  const SUB_IN = 0.35;               // how far open the menu still is when its submenu is all the way in
  const subOut = spring(0, OPEN), subY = spring(0, TRAVEL);
  let subOn = false, subRow = -1, subLeftSide = false, sW = 0, sH = 0;
  let ride = 0, rideFrom = 1;        // closing with the menu: how far out it was, and how open the menu was, as it began
  function paintSub() {
    if (!subList) return;
    const riding = ride > 0;
    const t = riding ? ride * smooth(clamp01((o.x / rideFrom - SUB_IN) / (1 - SUB_IN))) : Math.max(0, subOut.x), u = Math.min(1, t);
    if (t < 0.002 && !subOn) {
      ride = 0;
      rect(subRect, 0, 0, 0, 0, 0); neck(subNeck, { x: 0, y: 0 }, { x: 0, y: 0 }, 0);
      if (subOut.settled && !subList.hidden) subList.hidden = true;
      return;
    }
    const small = riding ? lerp(0.3, 1, u) : 1;                 // the menu it hides in is shrinking too
    const w = sW * (0.4 + 0.6 * u) * small, h = sH * (0.3 + 0.7 * u) * small;
    const edge = riding ? (subLeftSide ? box.x : box.x + box.w) : subLeftSide ? lLeft : lLeft + lW;
    // tucked: wholly behind the menu; out: a gap's width off its edge
    const left = subLeftSide ? lerp(edge, edge - SUB_GAP - w, u) : lerp(edge - w, edge + SUB_GAP, u);
    const inside = (v, room) => Math.max(box.y + room, Math.min(box.y + box.h - room, v));
    const top = riding ? lerp(inside(subY.x + h / 2, h / 2) - h / 2, subY.x, u) : subY.x;
    rect(subRect, left, top, w, h, MENU_R);
    const row = opts[subRow];
    const at = row ? lTop + row.y - list.scrollTop + row.h / 2 : top + 18, cy = riding ? inside(at, 8) : at;
    neck(subNeck, { x: subLeftSide ? edge + 8 : edge - 8, y: cy }, { x: subLeftSide ? left + w - 8 : left + 8, y: Math.max(top + 12, Math.min(top + h - 12, cy)) }, SUB_NECK_PX * u);
    // the items ride in the panel, and never show in front of the menu while it's behind it
    const hidden = subLeftSide ? Math.max(0, left + w - edge) : Math.max(0, edge - left);
    subList.style.transform = `translate(${left.toFixed(2)}px, ${top.toFixed(2)}px) scale(${(w / sW).toFixed(4)}, ${(h / sH).toFixed(4)})`;
    subList.style.clipPath = subLeftSide ? `inset(0 ${(hidden * sW / w).toFixed(1)}px 0 0)` : `inset(0 0 0 ${(hidden * sW / w).toFixed(1)}px)`;
    subList.style.setProperty(`--${prefix}-sub-open`, u.toFixed(3));
  }
  if (subList) scope.frame(paintSub);
  const subTopFor = (i) => lTop + opts[i].y - list.scrollTop - 6;

  return {
    /**
     * A submenu out beside item i, or put back (-1). The shell has already put item i's items in it.
     * @param {number} i
     */
    sub(i) {
      if (!subList) return;
      if (i < 0 || !opts[i]) {
        if (!subOn) return;
        subOn = false; subOut.set(0);
        if (reduced()) subOut.jump(0);
        requestPaint();
        return;
      }
      measure();
      subList.hidden = false;
      sW = subList.offsetWidth; sH = subList.offsetHeight;
      if (!subOn) {
        // which side: the right if there's room for it there, inside the nearest section of the page (or the window);
        // else whichever side has more
        const bound = (root.closest("section") ?? document.body).getBoundingClientRect(), r = list.getBoundingClientRect();
        subLeftSide = r.right + SUB_GAP + sW > bound.right && r.left - bound.left > bound.right - r.right;
        subY.jump(subTopFor(i));
        subOut.jump(Math.max(0, subOut.x));
      } else subY.set(subTopFor(i));
      subOn = true; subRow = i;
      subOut.set(1);
      if (reduced()) { subOut.jump(1); subY.jump(subTopFor(i)); }
      requestPaint();
    },
    /** Open, with option i active (-1 for none). */
    open(i) {
      list.hidden = false;
      root.setAttribute("data-shown", "");
      shown = true; closing = false;
      measure();
      active = opts[i] ? i : -1;
      if (active >= 0) { inkY.jump(centre(active)); inkSize.jump(1); } else inkSize.jump(0);
      tail.jump(0);
      wob.jump(0); wobbled = false;
      if (ride) { subOut.jump(ride * clamp01(o.x)); subOut.set(0); ride = 0; }    // opened again before it was all in
      drive(opener, 1);
    },
    /** Close; picked, the active option's ink is drawn up into the trigger. */
    close(picked) {
      if (!shown) return;
      closing = true;
      // a submenu that's out goes in with it (the shell may have let go of it already, a moment ago)
      if (subList && subOut.x > 0.002) { ride = reduced() ? 0 : Math.min(1, subOut.x); rideFrom = Math.max(0.01, o.x); }
      subOn = false; subOut.jump(0);
      const a = opts[active];
      if (picked && a && !reduced()) {
        // the drop starts exactly where the ink is, at the size it is, and the two swap in one frame
        const k = Math.max(0, inkSize.x);
        const fromY = lTop + inkY.x - list.scrollTop;
        carried = { fromX: lLeft + a.x + a.w / 2, fromY, w: a.w * k, h: a.h * k, landed: false };
        liftY.jump(fromY);
        liftY.set(tH / 2);
        liftSize.jump(1);
        inkSize.jump(0);
        tail.jump(0);
      }
      wob.jump(0); wobbled = true;
      drive(closer, 0);
      paint(); paintSub();
    },
    /** Option i is now the active one: the ink travels to it. */
    highlight(i) {
      if (i === active) return;
      const was = active;
      active = opts[i] ? i : -1;
      if (!shown || active < 0) { if (active >= 0) inkY.jump(centre(active)); inkSize.set(active >= 0 ? 1 : 0); return; }
      if (was < 0 || inkSize.x < 0.05) { inkY.jump(centre(active)); inkSize.jump(0.3); inkSize.set(1); return; }
      // a share stays where it was and melts back, joined by a neck, while the rest travels,
      // so the ink reads as pulled from the old option to the new one, not as jumping
      tailY = inkY.x;
      tail.jump(1);
      tail.set(0);
      inkY.set(centre(active));
    },
  };
}
