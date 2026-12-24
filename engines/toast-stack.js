/*
  Toast Stack: toasts of a kind belong together.

  A toast rises out of the bottom edge as a drop and grows into a card. One of
  a kind that's already showing doesn't stack up beside it: it rises into it
  and the two become one, the older ones sitting just above as layers of the
  same goo, with a count: each layer a card of its own, a shade back and a
  little narrower, its rim showing above the one in front. Point at it, or move focus into it, and it pulls
  apart into its toasts, still joined by necks, so each can be read and
  dismissed: compact, a line each, with the one under the pointer or the
  focus opened up in full, and no more than a handful at a time (older ones
  wait behind the topmost as layers); let go and they melt back into one. Kinds stay apart: a gap the
  goo can't bridge.

  Timers pause while the pointer or the focus is on the stack, so nothing
  leaves while it's being read. A toast leaves by shrinking back to a drop,
  and the rest close up.

  The shell renders the toasts (a group per kind, its toasts oldest first) and
  removes one when onRemove says its leaving is done; the engine owns where
  they are, the goo, the timers, and hover and focus.

    const { api } = mount(root, toastStack, { onRemove: (id) => drop(id), onPause });
    api.dismiss(id);
*/

import { spring, reduced, requestPaint } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";

const GROUP_GAP = 12;           // between kinds: wider than the goo can bridge, so they stay apart
const SPLIT_GAP = 4;            // between a kind's toasts pulled apart: narrow enough that necks join them
const PEEK = 8;                 // how far each older toast shows above the newest when they're one
const OPEN_MAX = 4;             // a kind pulled apart shows at most this many; older ones stay layered behind
const PEEK_DEPTH = 2;           // and how many show
const NARROW = 0.05;            // each layer back is this much narrower
const RADIUS = 12;
const RIM = 1;                  // each card's rim: the same goo, this much bigger, under it
const RISE_FROM = 14;           // a new toast starts this far below the edge
const OVER = 0.25;              // how much of its overshoot a landing toast shows sideways
const CLOSE_DELAY_MS = 140;     // the pointer crossing a gap between toasts doesn't snap them back together
const LEAVE_MS = 320;
const TICK_MS = 100;
const JOIN_KICK = 3;            // the wobble as a toast merges into its kind

const MOVE = { stiffness: 260, damping: 24 };     // toasts finding their places
const GROW = { stiffness: 300, damping: 20 };     // the drop growing into a card, and shrinking back
const FADE = { stiffness: 160, damping: 26 };     // the words coming and going: a little behind the goo
const SQUASH = { stiffness: 520, damping: 14 };
const STACK_GOO = { blur: 3, alpha: 20, bias: -8, crisp: false, region: [20, 60] };

/**
 * @param {HTMLElement} root  the shell's root; its .dl-toast-stack-list holds a [data-group] per kind
 * @param {import("../core/mount.js").Scope} scope
 * @param {{ onRemove?: (id: string) => void, onPause?: (paused: boolean) => void, hotkey?: string | null }} opts
 */
export function toastStack(root, scope, { onRemove, onPause, hotkey = "alt+KeyT" } = {}) {
  const list = /** @type {HTMLElement} */ (root.querySelector(".dl-toast-stack-list"));
  /* the goo in layers, back to front: a merged kind's older cards sit in the layers behind its newest, so each
     shows as a card of its own (its rim, a shade back) rather than melting into one shape. Each layer is a rim
     pass and a card pass through the same goo, so the rim follows every merge and neck. */
  const goo = root.querySelector(":scope > .dl-toast-stack-goo") || scope.append(root, (() => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "dl-toast-stack-goo");
    svg.setAttribute("aria-hidden", "true");
    for (let d = PEEK_DEPTH; d >= 0; d--) {
      for (const part of ["rim", "card"]) {
        const g = document.createElementNS(NS, "g");
        g.setAttribute("class", `dl-toast-stack-${part}`);
        g.setAttribute("data-depth", String(d));
        svg.appendChild(g);
      }
    }
    return svg;
  })(), root.firstChild);
  const filter = ensureGooFilter("dl-toast-stack-filter", STACK_GOO);
  /** @type {{ rim: SVGGElement, card: SVGGElement }[]} */
  const layers = [];
  for (let d = 0; d <= PEEK_DEPTH; d++) {
    const rim = /** @type {SVGGElement} */ (goo.querySelector(`.dl-toast-stack-rim[data-depth="${d}"]`));
    const card = /** @type {SVGGElement} */ (goo.querySelector(`.dl-toast-stack-card[data-depth="${d}"]`));
    scope.attr(rim, "filter", filter);
    scope.attr(card, "filter", filter);
    layers.push({ rim, card });
  }
  const ink = layers[0].card;
  /** Put a toast's card in the layer for how far back it is. */
  const setDepth = (/** @type {Toast} */ t, /** @type {number} */ d) => {
    if (t.depth === d) return;
    t.depth = d;
    layers[d].rim.appendChild(t.rim);
    layers[d].card.appendChild(t.rect);
  };

  /** @typedef {{ id: string, el: HTMLElement, rect: SVGRectElement, rim: SVGRectElement, depth: number, hNat: number, top: ReturnType<typeof spring>, h: ReturnType<typeof spring>, w: ReturnType<typeof spring>, o: ReturnType<typeof spring>, s: ReturnType<typeof spring>, leaving: boolean }} Toast */
  /** @type {Map<string, Toast>} */
  const toasts = new Map();
  /** @type {Map<string, { left: number, open: boolean }>} */
  const groups = new Map();
  let hoverKey = "", focusKey = "", closeTimer = 0, paused = false;
  let hoverId = "", focusId = "";                   // the toast being read: shown in full while its kind is apart

  const groupEls = () => /** @type {HTMLElement[]} */ ([...list.querySelectorAll(":scope > [data-group]")]);
  const toastEls = (/** @type {HTMLElement} */ g) => /** @type {HTMLElement[]} */ ([...g.querySelectorAll(":scope > [data-toast]")]);
  const keyOf = (/** @type {Element | null} */ el) => /** @type {HTMLElement | null} */ (el?.closest("[data-group]"))?.dataset.group ?? "";

  /* ---- reading the DOM: new toasts rise in, a new one of a kind resets its timer ---- */

  function sync() {
    const seen = new Set();
    for (const g of groupEls()) {
      const key = g.dataset.group ?? "";
      let group = groups.get(key);
      const fresh = !group;
      if (!group) { group = { left: 0, open: false }; groups.set(key, group); }
      const els = toastEls(g);
      els.forEach((el) => {
        const id = el.dataset.toast ?? "";
        seen.add(id);
        if (toasts.has(id)) { toasts.get(id).el = el; return; }
        const rect = scope.append(ink, /** @type {SVGRectElement} */ (document.createElementNS(NS, "rect")));
        const rim = scope.append(layers[0].rim, /** @type {SVGRectElement} */ (document.createElementNS(NS, "rect")));
        const t = {
          id, el, rect, rim, depth: 0, hNat: el.offsetHeight,
          top: spring(list.clientHeight + RISE_FROM, MOVE), h: spring(el.offsetHeight * 0.5, GROW),
          w: spring(0.2, GROW), o: spring(0, FADE), s: spring(0, SQUASH), leaving: false,
        };
        toasts.set(id, t);
        // a new toast restarts its kind's timer; one joining a kind that's showing lands with a wobble
        group.left = Number(g.dataset.duration) || 0;
        if (!fresh && !reduced()) scope.timeout(() => t.s.kick(JOIN_KICK), 180);
      });
    }
    for (const [id, t] of toasts) if (!seen.has(id)) { t.rect.remove(); t.rim.remove(); toasts.delete(id); }
    for (const key of groups.keys()) if (!groupEls().some((g) => g.dataset.group === key)) groups.delete(key);
    layout();
  }

  /* ---- where everything goes: kinds from the bottom up, newest kind lowest ---- */

  function layout() {
    let bottom = list.clientHeight;
    for (const g of groupEls().reverse()) {
      const key = g.dataset.group ?? "";
      const group = groups.get(key);
      if (!group) continue;
      group.open = !!key && (hoverKey === key || focusKey === key);
      g.toggleAttribute("data-open", group.open);
      const active = focusId || hoverId;
      toastEls(g).forEach((el) => el.toggleAttribute("data-active", group.open && el.dataset.toast === active));
      const ts = toastEls(g).map((el) => toasts.get(el.dataset.toast ?? "")).filter((t) => t && !t.leaving);
      g.toggleAttribute("data-many", ts.length > 1);
      if (!ts.length) continue;
      ts.forEach((t) => { t.hNat = t.el.offsetHeight; });
      const newest = ts[ts.length - 1];
      // a kind with no room left above (another pulled apart below it) waits as a drop at the top until there is
      const shown = group.open ? ts.slice(-OPEN_MAX) : ts;
      const tall = group.open
        ? shown.reduce((a, t) => a + t.hNat, 0) + SPLIT_GAP * (shown.length - 1) + PEEK * Math.min(ts.length - shown.length, PEEK_DEPTH)
        : newest.hNat + PEEK * Math.min(ts.length - 1, PEEK_DEPTH);
      // the kind being read always gets its room; it's the others that wait
      const waits = bottom - tall < 0 && !group.open;
      g.toggleAttribute("data-waiting", waits);
      if (waits) {
        ts.forEach((t) => { setDepth(t, 0); t.top.set(0); t.h.set(0); t.w.set(0.2); t.o.set(0); t.el.inert = true; });
        continue;
      }
      let top;
      if (group.open) {
        // pulled apart: the newest few, newest at the bottom, a neck's width between them; any older ones stay
        // layered behind the topmost, as they were behind the front one
        let y = bottom;
        for (let i = shown.length - 1; i >= 0; i--) {
          const t = shown[i];
          setDepth(t, 0);
          t.top.set(y - t.hNat); t.h.set(t.hNat); t.w.set(1); t.o.set(1);
          t.el.inert = false;
          y -= t.hNat + SPLIT_GAP;
        }
        top = y + SPLIT_GAP;
        const last = shown[0];
        for (let i = ts.length - shown.length - 1, d = 1; i >= 0; i--, d++) {
          const t = ts[i], depth = Math.min(d, PEEK_DEPTH);
          setDepth(t, depth);
          t.top.set(top - PEEK * depth); t.h.set(last.hNat); t.w.set(1 - NARROW * depth); t.o.set(0);
          t.el.inert = true;
        }
        top -= PEEK * Math.min(ts.length - shown.length, PEEK_DEPTH);
      } else {
        // one: the newest in front, the older ones as layers of the same goo just above it
        const hn = newest.hNat;
        setDepth(newest, 0);
        newest.top.set(bottom - hn); newest.h.set(hn); newest.w.set(1); newest.o.set(1);
        newest.el.inert = false;
        for (let i = ts.length - 2, d = 1; i >= 0; i--, d++) {
          const t = ts[i], depth = Math.min(d, PEEK_DEPTH);
          setDepth(t, depth);
          t.top.set(bottom - hn - PEEK * depth); t.h.set(hn); t.w.set(1 - NARROW * depth); t.o.set(0);
          t.el.inert = true;
        }
        top = bottom - hn - PEEK * Math.min(ts.length - 1, PEEK_DEPTH);
      }
      bottom = top - GROUP_GAP;
    }
    requestPaint();
  }

  function paint() {
    const W = list.clientWidth, x0 = list.offsetLeft, y0 = list.offsetTop;
    for (const t of toasts.values()) {
      // it lands a touch wider than it rests, never so wide that it runs into the edges of what it's in
      const s = t.s.x, wide = t.w.x > 1 ? 1 + (t.w.x - 1) * OVER : t.w.x;
      const h = Math.max(0, t.h.x * (1 + s * 0.05)), w = Math.max(0, W * wide * (1 - s * 0.03));
      const y = t.top.x - (h - t.h.x) / 2;
      const x = x0 + (W - w) / 2, rx = Math.min(RADIUS, h / 2, w / 2), seen = h > 0.5 && w > 0.5 ? RIM : 0;
      paintAttr(t.rect, "x", x.toFixed(2));
      paintAttr(t.rect, "y", (y0 + y).toFixed(2));
      paintAttr(t.rect, "width", w.toFixed(2));
      paintAttr(t.rect, "height", h.toFixed(2));
      paintAttr(t.rect, "rx", rx.toFixed(2));
      paintAttr(t.rim, "x", (x - seen).toFixed(2));
      paintAttr(t.rim, "y", (y0 + y - seen).toFixed(2));
      paintAttr(t.rim, "width", (w + seen * 2).toFixed(2));
      paintAttr(t.rim, "height", (h + seen * 2).toFixed(2));
      paintAttr(t.rim, "rx", (rx + seen).toFixed(2));
      t.el.style.transform = `translateY(${t.top.x.toFixed(2)}px)`;
      // one that has gone behind a newer toast loses its words at once, so they never show through or beside it
      t.el.style.opacity = Math.max(0, Math.min(1, t.depth ? t.o.x * 4 - 3 : t.o.x)).toFixed(3);
      // the words only ever show inside their own goo: they come out as it spreads and go in as it shrinks, so
      // none are left hanging in the air for the next toast to slide over
      const up = Math.max(0, y - t.top.x), down = Math.max(0, t.hNat - (y - t.top.x) - h), side = Math.max(0, (W - w) / 2);
      t.el.style.clipPath = up + down + side > 1.5 ? `inset(${up.toFixed(1)}px ${side.toFixed(1)}px ${down.toFixed(1)}px round ${rx.toFixed(1)}px)` : "";
    }
  }
  scope.frame(paint);
  scope.attr(root, "data-mounted", "");
  scope.defer(() => toasts.forEach((t) => { t.el.style.transform = t.el.style.opacity = t.el.style.clipPath = ""; t.el.inert = false; }));

  /* ---- leaving: back to a drop, then gone ---- */

  function leave(/** @type {Toast} */ t) {
    if (t.leaving) return;
    t.leaving = true;
    t.el.inert = true;
    t.w.set(0.2); t.h.set(0); t.o.set(0);
    scope.timeout(() => onRemove?.(t.id), reduced() ? 0 : LEAVE_MS);
    layout();
  }
  function dismissGroup(/** @type {string} */ key) {
    const g = groupEls().find((el) => el.dataset.group === key);
    if (g) toastEls(g).forEach((el) => { const t = toasts.get(el.dataset.toast ?? ""); if (t) leave(t); });
  }

  /* ---- timers: a kind's clock runs from its newest toast, and stops while anything is being read ---- */

  function setPaused(/** @type {boolean} */ p) {
    if (p === paused) return;
    paused = p;
    root.toggleAttribute("data-paused", p);
    onPause?.(p);
  }
  const tick = () => {
    if (!scope.alive()) return;
    if (!paused && !document.hidden) {
      for (const [key, group] of groups) {
        if (group.left <= 0) continue;
        group.left -= TICK_MS;
        if (group.left <= 0) dismissGroup(key);
      }
    }
    scope.timeout(tick, TICK_MS);
  };
  scope.timeout(tick, TICK_MS);

  /* ---- hover and focus pull a kind apart, and pause the clocks ---- */

  const settle = () => { setPaused(!!hoverKey || !!focusKey); layout(); };
  const idOf = (/** @type {Element | null} */ el) => /** @type {HTMLElement | null} */ (el?.closest("[data-toast]"))?.dataset.toast ?? "";
  scope.on(list, "pointerover", /** @type {EventListener} */ ((/** @type {PointerEvent} */ e) => {
    const key = keyOf(/** @type {Element} */ (e.target));
    if (!key) return;
    clearTimeout(closeTimer);
    const id = idOf(/** @type {Element} */ (e.target));
    if (hoverKey !== key || hoverId !== id) { hoverKey = key; hoverId = id; settle(); }
  }));
  scope.on(list, "pointerout", /** @type {EventListener} */ ((/** @type {PointerEvent} */ e) => {
    if (keyOf(/** @type {Element | null} */ (e.relatedTarget)) === hoverKey) return;
    clearTimeout(closeTimer);
    closeTimer = scope.timeout(() => { hoverKey = ""; hoverId = ""; settle(); }, CLOSE_DELAY_MS);
  }));
  scope.on(list, "focusin", /** @type {EventListener} */ ((/** @type {FocusEvent} */ e) => {
    focusKey = keyOf(/** @type {Element} */ (e.target));
    focusId = idOf(/** @type {Element} */ (e.target));
    settle();
  }));
  scope.on(list, "focusout", /** @type {EventListener} */ ((/** @type {FocusEvent} */ e) => {
    const next = /** @type {Element | null} */ (e.relatedTarget);
    focusKey = next && list.contains(next) ? keyOf(next) : "";
    focusId = next && list.contains(next) ? idOf(next) : "";
    settle();
  }));

  // Escape dismisses the toast that has focus, and focus moves to the next one (or leaves the stack)
  scope.on(list, "keydown", /** @type {EventListener} */ ((/** @type {KeyboardEvent} */ e) => {
    if (e.key !== "Escape") return;
    const el = /** @type {HTMLElement | null} */ (/** @type {Element} */ (e.target).closest("[data-toast]"));
    const t = el && toasts.get(el.dataset.toast ?? "");
    if (!t) return;
    e.preventDefault();
    const rest = [...toasts.values()].filter((x) => x !== t && !x.leaving && !x.el.inert);
    leave(t);
    const next = rest.find((x) => x.el.compareDocumentPosition(t.el) & Node.DOCUMENT_POSITION_FOLLOWING) ?? rest[rest.length - 1];
    /** @type {HTMLElement | null} */ (next?.el.querySelector("button"))?.focus();
  }));

  // a key to reach the stack from anywhere: focus the newest toast
  if (hotkey) {
    const [mod, code] = hotkey.split("+");
    scope.on(window, "keydown", /** @type {EventListener} */ ((/** @type {KeyboardEvent} */ e) => {
      if (e.code !== code || !(mod === "alt" ? e.altKey : mod === "ctrl" ? e.ctrlKey : mod === "meta" ? e.metaKey : e.shiftKey)) return;
      const last = groupEls().pop();
      const t = last && toastEls(last).pop();
      const btn = /** @type {HTMLElement | null} */ (t?.querySelector("button"));
      if (!btn) return;
      e.preventDefault();
      btn.focus();
    }));
  }

  const watch = new MutationObserver(sync);
  watch.observe(list, { childList: true, subtree: true, characterData: true });
  scope.observe(watch);
  scope.resize(list, layout);
  sync();

  return {
    /** Dismiss one toast: it shrinks back to a drop and the rest close up; onRemove follows. */
    dismiss(/** @type {string} */ id) {
      const t = toasts.get(id);
      if (t) leave(t);
    },
    /** Dismiss every toast of a kind. */
    dismissKind: dismissGroup,
  };
}
