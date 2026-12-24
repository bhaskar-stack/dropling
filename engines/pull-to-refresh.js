/*
  Pull to Refresh: where new things come from, poured out of the top edge.

  The goo here isn't a spinner; it's the new content on its way in. When new
  items are waiting, a pill ("3 new") hangs from the top edge on a neck. Tap
  it, or pull it down, and it pours: it shrinks into a drop that sends one bud
  down into the list per new item, and each new row grows out of the place its
  bud lands, pushing the rows below it down, one after another. What you
  asked for comes out of the thing you pulled.

  With nothing waiting, pull down at the top and a drop stretches out of the
  edge on a neck, swelling until it arms (a little squash says letting go will
  fetch). Let go short and it snaps back. Let go past it and the drop hangs in
  the gap and bobs while it fetches; then it pours into whatever arrived, or,
  with nothing new, the edge swallows it back. If the fetch fails, the drop
  shakes its head first.

  At rest a little of the swell peeks out of the edge: a bump of goo that is
  also a button. Point at it or focus it and it swells; tap it and it
  refreshes, for anyone who can't (or would rather not) drag.

  The drop leans toward the finger that pulls it, so the neck runs from the
  edge to wherever you're holding, and a word beside it says what letting go
  will do. Pulls come from a finger, a mouse drag, a trackpad scrolled past
  the top, or the Up arrow pressed while the list is focused and already at
  the top (the keyboard's way of pulling past it).
  New rows are whatever [data-pull-item] elements appear in the region while a
  refresh is running: the app inserts them (in onRefresh) and the engine grows
  them in. The shell keeps the pill's button and the live region (onState).

    const { api } = mount(root, pullToRefresh, { onRefresh, onState });
    api.sync();      // after the waiting count (data-waiting) changes
    api.refresh();   // a Refresh button, or the pill
*/

import { spring, reduced, requestPaint } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { neck } from "../core/neck.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";

const THRESHOLD_PX = 64;        // pull this far and letting go fetches (the threshold option)
const LEAN = 0.45;              // how far the drop leans toward the finger, of the finger's distance from the middle
const LEAN_MAX = 0.22;          // and never more than this much of the width
const MAX_PX = 120;             // the pull gives less and less towards here (a rubber band)
const HOLD_PX = 52;             // the gap held open while it fetches
const DROP_R = 9;               // the drop at full size
const SOURCE_R = 18;            // the swell at the edge, mostly above it, that the drop and the pill hang from
const NECK_W = 10;              // the neck at its thickest, thinning as it stretches
const NECK_THIN = 0.36;         // and by how much at full stretch: any more and the blur eats it, leaving a faint hair
const PILL_Y = 24;              // where the pill hangs at rest: its middle, below the edge, far enough for its neck to show
const PILL_SWELL = 1.5;         // how far the swell shows over a pill at rest: only enough to flare the neck where it leaves the edge
const HINT_MARGIN = 12;         // the word keeps this far from the sides
const NUB_PX = 5;               // how far the swell peeks out of the edge at rest
const NUB_HOT = 1.8;            // and how much more when it's pointed at or focused
const PILL_GAP = 46;            // the room the content makes for the pill while it hangs
const BUD_R = 6;                // a bud on its way to its row
const BUD_GAP_MS = 60;          // between one bud setting off and the next
const BUD_TRAVEL_MS = 240;      // a bud's trip to the top
const ROW_GAP_MS = 110;         // between one row opening and the next
const POUR_WINDOW_MS = 600;     // rows that appear this long after a refresh still count as poured
const START_PX = 6;             // a mouse has to move this far down before it's a pull, so a click stays a click
const WHEEL_REST_MS = 160;      // a trackpad pull ends when the scrolling stops for this long
const WHEEL_GAIN = 0.5;         // a scroll past the top counts for half its distance
const ARM_KICK = 3;             // the squash as it arms
const BOB_KICK = 2.2;           // each bob while it fetches
const BOB_MS = 720;
const SHUDDER_MS = 70;          // between the shudder's shakes when it fails
const SHUDDER_PX = 5;
const MIN_FETCH_MS = 600;       // a fetch that comes back at once still shows the drop for a moment

const BACK = { stiffness: 260, damping: 24 };    // the content, the drop and the pill going back: firm, a slight settle
const SIZE = { stiffness: 380, damping: 22 };    // the drop and the pill budding and being swallowed
const SQUASH = { stiffness: 520, damping: 13 };  // the arm and the bobs: a wobble that settles in two
const LEAN_BACK = { stiffness: 300, damping: 20 }; // the drop swinging back to the middle once it's let go
const GLIDE = { stiffness: 300, damping: 35 };    // the word following it back: critically damped, no overshoot
const BUD = { stiffness: 210, damping: 19 };     // a bud falling to its row: a little overshoot as it lands
const ROW = { stiffness: 190, damping: 22 };     // a row growing out of its bud
/* drops, a pill and a swell: a soft blur, so the necks read as drips rather than strings */
const PULL_GOO = { blur: 4, alpha: 22, bias: -9, crisp: false, region: [40, 60] };

/** How far the content moves for a raw pull: one to one at first, giving less and less towards MAX_PX. */
export function rubber(raw) {
  if (raw <= 0) return 0;
  return MAX_PX * (1 - Math.exp(-raw / MAX_PX));
}

/**
 * @param {HTMLElement} root  the shell's root; its .dl-pull-to-refresh-scroll scrolls
 * @param {import("../core/mount.js").Scope} scope
 * @param {{ onRefresh?: () => unknown, onState?: (s: "idle" | "pulling" | "armed" | "refreshing" | "done" | "failed", added?: number) => void, threshold?: number, haptics?: boolean }} opts
 */
export function pullToRefresh(root, scope, { onRefresh, onState, threshold = THRESHOLD_PX, haptics = true } = {}) {
  const ARM_PX = Math.min(threshold, MAX_PX * 0.8);   // past this the rubber band could never get there
  const scroller = /** @type {HTMLElement} */ (root.querySelector(".dl-pull-to-refresh-scroll"));
  const pillEl = /** @type {HTMLElement | null} */ (root.querySelector(".dl-pull-to-refresh-pill"));
  const hint = /** @type {HTMLElement | null} */ (root.querySelector(".dl-pull-to-refresh-hint"));
  const tap = /** @type {HTMLElement | null} */ (root.querySelector(".dl-pull-to-refresh-tap"));
  const goo = root.querySelector(":scope > .dl-pull-to-refresh-goo") || scope.append(root, (() => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "dl-pull-to-refresh-goo");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `<g><circle class="dl-pull-to-refresh-source"/><line class="dl-pull-to-refresh-neck"/><ellipse class="dl-pull-to-refresh-drop"/><rect class="dl-pull-to-refresh-pill-ink"/></g>`;
    return svg;
  })());
  const ink = /** @type {SVGGElement} */ (goo.querySelector("g"));
  scope.attr(ink, "filter", ensureGooFilter("dl-pull-to-refresh-filter", PULL_GOO));
  const source = /** @type {SVGCircleElement} */ (ink.querySelector(".dl-pull-to-refresh-source"));
  const line = /** @type {SVGLineElement} */ (ink.querySelector(".dl-pull-to-refresh-neck"));
  const drop = /** @type {SVGEllipseElement} */ (ink.querySelector(".dl-pull-to-refresh-drop"));
  const pillInk = /** @type {SVGRectElement} */ (ink.querySelector(".dl-pull-to-refresh-pill-ink"));

  let state = /** @type {"idle" | "pulling" | "refreshing" | "settling"} */ ("idle");
  let side = 1, sided = false, swallowClick = false;  // which side of the drop its word sits on, chosen once a pull
  let raw = 0, armed = false, shake = 0, pourUntil = 0, pourFrom = 0;
  const waiting = () => Number(root.dataset.waiting) > 0;
  const pull = spring(0, BACK);                     // how far the content is down, px
  const size = spring(0, SIZE);                     // the drop, 0 to 1
  const pill = spring(waiting() ? 1 : 0, SIZE);     // the pill, 0 to 1
  let hot = false;                                  // the bump is pointed at or focused
  const nubAt = () => (waiting() || !tap ? 0 : hot ? NUB_HOT : 1);
  const nub = spring(nubAt(), SQUASH);              // the bump at the edge: a little wobble as it swells
  const room = spring(waiting() ? 1 : 0, BACK);     // the gap the content leaves for the pill, 0 to 1: it outlasts the pill, until what poured has landed
  const squash = spring(0, SQUASH);
  const lean = spring(0, LEAN_BACK);                // how far the drop leans toward the finger, px
  const hintX = spring(0, GLIDE);                   // where the word is anchored: the drop, without its wobble
  /** @type {{ c: SVGCircleElement, x: ReturnType<typeof spring>, y: ReturnType<typeof spring>, r: ReturnType<typeof spring> }[]} */
  let buds = [];
  /** @type {{ el: HTMLElement, h: ReturnType<typeof spring>, c: ReturnType<typeof spring>, full: number, reach: number, pt: number, pb: number }[]} */
  let rows = [];

  const tell = (s, n) => onState?.(s, n);
  const atTop = () => scroller.scrollTop <= 0;
  const holderY = () => {
    const d = Math.max(0, pull.x);
    // the pill comes down out of the edge as it buds; the drop hangs low in the gap, clear of the content
    return pill.x > 0.02 ? PILL_Y * Math.min(1, pill.x) + d : Math.max(DROP_R + 4, d - DROP_R * Math.max(0, size.x) - 8);
  };

  function paint() {
    const d = Math.max(0, pull.x), w = root.clientWidth, cx = w / 2 + shake;
    const k = Math.max(0, size.x), p = Math.max(0, pill.x), there = Math.max(k, p);
    // the content makes room for the pill while it hangs, and follows a pull
    const down = d + PILL_GAP * Math.max(0, Math.min(1, room.x));
    scroller.style.transform = down > 0.2 ? `translateY(${down.toFixed(2)}px)` : "";
    // the swell at the edge sinks into view a little as anything hangs from it
    // (over a pill it hardly shows until it's pulled: any lower and it meets the pill's flat top as a square stub, not a neck)
    const shows = p > k ? PILL_SWELL : 6;
    const sy = -SOURCE_R + Math.max(Math.max(0, nub.x) * NUB_PX, Math.min(SOURCE_R * 0.55, shows + d * 0.35) * Math.min(1, there * 1.5));
    paintAttr(source, "cx", cx.toFixed(2));
    paintAttr(source, "cy", sy.toFixed(2));
    paintAttr(source, "r", (there > 0.01 || nub.x > 0.01 ? SOURCE_R : 0).toFixed(2));
    const y = holderY();
    // the drop: hangs in the gap, swelling as it's pulled, bobbing while it fetches
    const r = DROP_R * k, s = squash.x, dx = cx + lean.x;
    paintAttr(drop, "cx", dx.toFixed(2));
    paintAttr(drop, "cy", y.toFixed(2));
    paintAttr(drop, "rx", Math.max(0, r * (1 - s * 0.12)).toFixed(2));
    paintAttr(drop, "ry", Math.max(0, r * (1 + s * 0.18)).toFixed(2));
    // the pill: the ink under the shell's button, the same size, following a pull
    if (pillEl) {
      const pw = pillEl.offsetWidth * p, ph = pillEl.offsetHeight * Math.min(1, p * 1.2);
      paintAttr(pillInk, "x", (cx - pw / 2).toFixed(2));
      paintAttr(pillInk, "y", (y - ph / 2).toFixed(2));
      paintAttr(pillInk, "width", Math.max(0, pw).toFixed(2));
      paintAttr(pillInk, "height", Math.max(0, ph).toFixed(2));
      paintAttr(pillInk, "rx", (ph / 2).toFixed(2));
      pillEl.style.transform = `translate(calc(-50% + ${shake.toFixed(2)}px), ${(y - pillEl.offsetHeight / 2).toFixed(2)}px)`;
      pillEl.style.opacity = p > 0.85 ? "1" : "0";
    }
    const stretch = Math.min(1, Math.max(0, (y - sy - SOURCE_R) / (ARM_PX * 0.7)));
    // the word beside the drop: on whichever side has the room, there once the drop is
    if (hint) {
      // it keeps the side it was given when the pull began, and follows the drop's lean while the finger holds
      // it; let go and the drop swings back past the middle with a wobble, while the word glides there smoothly
      if (state === "pulling") hintX.jump(dx); else hintX.set(cx);
      const gap = DROP_R + 10, ax = hintX.x;
      // a long word wraps to the room on its side of the middle (the lean only ever adds room, the finger being on
      // the other side), and is kept inside the edges whatever happens
      const room = `${Math.max(48, Math.floor(w / 2 - gap - HINT_MARGIN))}px`;
      if (hint.style.maxWidth !== room) hint.style.maxWidth = room;
      hint.style.textAlign = side > 0 ? "left" : "right";
      const hw = hint.offsetWidth, hh = hint.offsetHeight;
      const hx = Math.max(HINT_MARGIN, Math.min(w - HINT_MARGIN - hw, side > 0 ? ax + gap : ax - gap - hw));
      hint.style.transform = `translate(${hx.toFixed(2)}px, ${(y - hh / 2).toFixed(2)}px)`;
      // it's there once the drop is, and only while the gap has room for it: as the content glides back up the
      // word fades before the rows reach it
      const over = y + hh / 2 - (down - 2);
      const roomy = Math.min(1, Math.max(0, 1 - over / 8));
      hint.style.opacity = p < 0.02 && k > 0.35 ? (Math.min(1, (k - 0.35) * 3) * roomy).toFixed(2) : "0";
    }
    neck(line, { x: cx, y: sy }, { x: p > 0.02 ? cx : dx, y }, there > 0.05 ? NECK_W * Math.min(1, there) * (1 - stretch * NECK_THIN) : 0);
    // the buds on their way down, and the rows growing out of them
    for (const b of buds) {
      paintAttr(b.c, "cx", b.x.x.toFixed(2));
      paintAttr(b.c, "cy", b.y.x.toFixed(2));
      paintAttr(b.c, "r", Math.max(0, b.r.x).toFixed(2));
    }
    for (const row of rows) {
      // its padding opens with it, or a row with padding couldn't start from nothing
      const f = Math.min(1, Math.max(0, row.h.x / row.full));
      row.el.style.height = `${Math.max(0, row.h.x).toFixed(2)}px`;
      row.el.style.paddingTop = `${(row.pt * f).toFixed(2)}px`;
      row.el.style.paddingBottom = `${(row.pb * f).toFixed(2)}px`;
      row.el.style.clipPath = `circle(${Math.max(0, row.c.x).toFixed(1)}px at 50% 0)`;
    }
  }
  scope.frame(paint);
  scope.attr(root, "data-mounted", "");
  scope.defer(() => {
    scroller.style.transform = "";
    if (pillEl) { pillEl.style.transform = ""; pillEl.style.opacity = ""; }
    rows.forEach((r) => clear(r.el));
  });
  paint();

  /* ---- new rows: grown out of a bud each ---- */

  const clear = (/** @type {HTMLElement} */ el) => {
    el.style.height = el.style.clipPath = el.style.overflow = el.style.paddingTop = el.style.paddingBottom = "";
  };
  const seen = new WeakSet();
  root.querySelectorAll("[data-pull-item]").forEach((el) => seen.add(el));
  let pourAt = 0;                                   // when the next bud may set off
  let landing = 0;                                  // when the last bud under way lands
  /** Pour a new row in: a bud leaves the drop or pill for the top of the list, through the gap the content is still
      holding open, so it never crosses the words; once they've all landed the content glides up and the rows grow
      out of the top, one after another. */
  function pour(/** @type {HTMLElement} */ el) {
    const full = el.offsetHeight, reach = Math.hypot(el.offsetWidth / 2, full) + 4;
    if (reduced() || !full) return;
    const cs = getComputedStyle(el), pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0;
    el.style.overflow = "hidden";
    el.style.height = el.style.paddingTop = el.style.paddingBottom = "0px";
    el.style.clipPath = "circle(0px at 50% 0)";
    const row = { el, h: spring(0, ROW), c: spring(0, ROW), full, reach, pt, pb };
    rows.push(row);
    const now = performance.now(), delay = Math.max(0, pourAt - now), nth = rows.length - 1;
    pourAt = Math.max(now, pourAt) + BUD_GAP_MS;
    landing = now + delay + BUD_TRAVEL_MS;
    const cx = root.clientWidth / 2, from = pourFrom;
    scope.timeout(() => {
      const c = scope.append(ink, /** @type {SVGCircleElement} */ (document.createElementNS(NS, "circle")));
      const bud = { c, x: spring(cx, BUD), y: spring(from, BUD), r: spring(BUD_R, SIZE) };
      buds.push(bud);
      bud.y.set(4);
      scope.timeout(() => {
        // it lands, and melts into the top; its row opens in its turn, once they're all down
        bud.r.set(0);
        scope.timeout(() => { c.remove(); buds = buds.filter((b) => b !== bud); }, 400);
        scope.timeout(() => {
          row.h.set(full);
          row.c.set(reach);
          scope.timeout(() => { rows = rows.filter((r) => r !== row); clear(el); }, 700);
        }, Math.max(0, landing - performance.now()) + nth * ROW_GAP_MS);
      }, BUD_TRAVEL_MS);
    }, delay);
    requestPaint();
  }
  /** @type {HTMLElement[]} */
  let arrived = [];
  const watch = new MutationObserver(() => {
    root.querySelectorAll("[data-pull-item]").forEach((n) => {
      const el = /** @type {HTMLElement} */ (n);
      if (seen.has(el)) return;
      seen.add(el);
      if (state === "refreshing" || performance.now() < pourUntil) { arrived.push(el); pour(el); }
    });
  });
  watch.observe(scroller, { childList: true, subtree: true });
  scope.observe(watch);

  /* ---- a pull ---- */

  /** Lean the drop toward where the finger is (a client x), or back to the middle. */
  function aim(clientX) {
    if (clientX == null) { lean.set(0); return; }
    const b = root.getBoundingClientRect(), off = clientX - (b.left + b.width / 2);
    const most = b.width * LEAN_MAX;
    // the word goes on the side away from the finger, so the hand doesn't cover it
    if (!sided) { side = off > 0 ? -1 : 1; sided = true; }
    lean.jump(Math.max(-most, Math.min(most, off * LEAN)));
  }

  function follow(px, clientX) {
    raw = Math.max(0, px);
    aim(clientX);
    const d = rubber(raw);
    pull.jump(d);
    if (!waiting()) size.jump(Math.min(1, d / ARM_PX));
    const now = d >= ARM_PX;
    if (now !== armed) {
      armed = now;
      if (armed) {
        squash.kick(ARM_KICK);
        // a tick under the finger as it arms, where the device has one
        if (haptics && !reduced()) navigator.vibrate?.(8);
      }
      tell(armed ? "armed" : "pulling");
    }
    root.toggleAttribute("data-armed", armed);
    requestPaint();
  }
  function begin() {
    state = "pulling";
    raw = 0;
    side = 1;
    sided = false;
    root.setAttribute("data-pulling", "");
    // a mouse drag starts a text selection before it becomes a pull: drop it, so the pull doesn't paint the rows blue
    window.getSelection()?.removeAllRanges();
    tell("pulling");
  }
  function release() {
    if (state !== "pulling") return;
    root.removeAttribute("data-pulling");
    root.removeAttribute("data-armed");
    lean.set(0);
    // a pull that began on the pill isn't also a tap on it
    swallowClick = true;
    setTimeout(() => { swallowClick = false; }, 350);
    if (armed) run();
    else { state = "idle"; pull.set(0); size.set(0); tell("idle"); }
    armed = false;
  }

  /* ---- the refresh: pour what was waiting, or hang and fetch, then pour what came (or swallow the drop) ---- */

  async function run() {
    state = "refreshing";
    arrived = [];
    root.setAttribute("data-refreshing", "");
    tell("refreshing");
    const hadPill = waiting();
    let bobbing = false;
    if (!hadPill) {
      // nothing waiting: hang a drop in the gap and bob while it fetches
      pull.set(HOLD_PX);
      size.set(1);
      bobbing = true;
      const bob = () => { if (!bobbing || !scope.alive()) return; squash.kick(BOB_KICK); scope.timeout(bob, BOB_MS); };
      if (!reduced()) scope.timeout(bob, 260);
    } else {
      // the pill pours: it gives up its ink to the buds and goes back into the edge
      // (the content stays where it is until they've landed)
      pourFrom = holderY();
      pill.set(0);
    }
    const started = performance.now();
    let ok = true;
    try { await onRefresh?.(); } catch { ok = false; }
    if (!hadPill) {
      const left = MIN_FETCH_MS - (performance.now() - started);
      if (left > 0) await new Promise((r) => setTimeout(r, left));
    }
    bobbing = false;
    if (!scope.alive()) return;
    if (!hadPill) pourFrom = holderY();
    pourUntil = performance.now() + POUR_WINDOW_MS;
    await new Promise((r) => setTimeout(r, 60));    // let the rows the app just added be committed and seen
    const back = () => {
      state = "settling";
      root.removeAttribute("data-refreshing");
      pull.set(0);
      size.set(0);
      pill.set(waiting() ? 1 : 0);
      room.set(waiting() ? 1 : 0);
      nub.set(nubAt());
      scope.timeout(() => { if (state === "settling") state = "idle"; }, 400);
    };
    if (!ok && !reduced()) {
      tell("failed");
      [1, -1, 0.7, -0.5, 0].forEach((f, i) => scope.timeout(() => { shake = f * SHUDDER_PX; requestPaint(); if (i === 4) back(); }, i * SHUDDER_MS));
      return;
    }
    tell(ok ? "done" : "failed", arrived.length);
    // the gap stays open until the last bud is down, then the edge takes what's left and the content glides up
    scope.timeout(back, arrived.length ? Math.max(0, landing - performance.now()) : 0);
  }

  /* ---- the gestures ---- */

  let touchY = -1;
  scope.on(root, "touchstart", /** @type {EventListener} */ ((/** @type {TouchEvent} */ e) => {
    touchY = state === "idle" && atTop() && e.touches.length === 1 ? e.touches[0].clientY : -1;
  }), { passive: true });
  scope.on(root, "touchmove", /** @type {EventListener} */ ((/** @type {TouchEvent} */ e) => {
    if (touchY < 0) return;
    const dy = e.touches[0].clientY - touchY;
    if (state === "idle" && dy > 0 && atTop()) begin();
    if (state !== "pulling") return;
    e.preventDefault();
    follow(dy, e.touches[0].clientX);
  }), { passive: false });
  const touchEnd = () => { touchY = -1; release(); };
  scope.on(root, "touchend", touchEnd);
  scope.on(root, "touchcancel", touchEnd);

  let mouseY = -1;
  scope.on(root, "pointerdown", /** @type {EventListener} */ ((/** @type {PointerEvent} */ e) => {
    mouseY = e.pointerType === "mouse" && e.button === 0 && state === "idle" && atTop() ? e.clientY : -1;
  }));
  scope.on(window, "pointermove", /** @type {EventListener} */ ((/** @type {PointerEvent} */ e) => {
    if (mouseY < 0 || e.pointerType !== "mouse") return;
    const dy = e.clientY - mouseY;
    if (state === "idle" && dy > START_PX && atTop()) begin();
    if (state === "pulling") { e.preventDefault(); follow(dy - START_PX, e.clientX); }
  }));
  scope.on(root, "click", (e) => { if (swallowClick) { e.stopPropagation(); e.preventDefault(); swallowClick = false; } }, { capture: true });
  // while a pull runs, no selection can start or grow
  scope.on(document, "selectstart", (e) => { if (state === "pulling") e.preventDefault(); });
  scope.on(window, "pointerup", () => { mouseY = -1; release(); });
  scope.on(window, "pointercancel", () => { mouseY = -1; release(); });

  let wheelTimer = 0;
  scope.on(scroller, "wheel", /** @type {EventListener} */ ((/** @type {WheelEvent} */ e) => {
    if (e.ctrlKey) return;                                   // a pinch zoom, not a scroll
    if (state === "idle" && e.deltaY < 0 && atTop()) begin();
    if (state !== "pulling") return;
    e.preventDefault();
    follow(raw - e.deltaY * WHEEL_GAIN);
    clearTimeout(wheelTimer);
    wheelTimer = scope.timeout(release, WHEEL_REST_MS);
  }), { passive: false });

  // the bump: swells under the pointer or the focus, and a tap on it refreshes (the shell's button calls refresh)
  if (tap) {
    const heat = (/** @type {boolean} */ on) => { hot = on; nub.set(nubAt()); if (on && !reduced()) nub.kick(2); };
    scope.on(tap, "pointerenter", () => heat(true));
    scope.on(tap, "pointerleave", () => heat(false));
    scope.on(tap, "focus", () => heat(true));
    scope.on(tap, "blur", () => heat(false));
  }

  // the keyboard: Up while focused and already at the top pulls past it, as a trackpad would
  scope.on(scroller, "keydown", /** @type {EventListener} */ ((/** @type {KeyboardEvent} */ e) => {
    if (e.key !== "ArrowUp" || e.repeat || e.altKey || e.ctrlKey || e.metaKey || !atTop()) return;
    if (state !== "idle" && state !== "settling") return;
    e.preventDefault();
    run();
  }));

  return {
    /** The waiting count changed: the pill buds out of the edge, or goes back into it. */
    sync() {
      if (state === "idle" || state === "settling") { pill.set(waiting() ? 1 : 0); room.set(waiting() ? 1 : 0); }
      nub.set(nubAt());
      requestPaint();
    },
    /** Refresh as if pulled (or the pill tapped): for a Refresh button. */
    refresh() {
      if (state !== "idle" && state !== "settling") return;
      scroller.scrollTo({ top: 0, behavior: reduced() ? "auto" : "smooth" });
      run();
    },
  };
}
