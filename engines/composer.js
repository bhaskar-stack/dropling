/*
  Composer: a message field that takes attachments, all one goo surface.

  The field, a tray above it and every attachment are drawn as one surface
  under the real content. Pick a kind that needs choosing (Photos, Location)
  and the tray pours up out of the attach button: a drop that rises and
  spreads into the panel, held to the button on a neck the whole time it's
  open, so you can see where it came from. Done with it, it pours back down
  into the button.

  What you pick buds off the tray and drops into the field on its own little
  slab of goo, letting go of the tray as it leaves and joining the field as it
  lands. The field makes room for it: its top edge rises into a pocket that
  holds what's attached. Remove one and it melts down into the field; the
  pocket closes once it's empty.

  Send and a drop of the field lifts off its top edge on a neck that thins and
  lets go: what you wrote leaves the field.

  The engine is only the motion. React keeps the text, the attachments, which
  tray is open and the focus, and calls pour(open), arrive(ids, from),
  remove(id) and lift(); it hears back through onTrayAway() and onRemoved(id).

    const { api } = mount(root, composer, { onTrayAway, onRemoved });
*/

import { spring, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { neck } from "../core/neck.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";
const R_MAX = 16;                 // the kit's largest corner
const CHIP_CORNER = 12;           // an attachment's slab
const CHIP_PAD = 3;               // the slab shows this much round the attachment while it travels
const TRAY_NECK_PX = 12;          // the neck holding the tray to the button while it's open
const CHIP_NECK_PX = 14;          // the necks an attachment leaves the tray on and lands in the field on
const LIFT_PX = 46;               // sending: how far the drop rises before it lets go
const LIFT_MS = 420;
const LIFT_R = 13;
const STAGGER_MS = 70;            // several attachments arrive one after another
const POUR = { stiffness: 200, damping: 23 };      // the tray rising and spreading: unhurried, the slightest overshoot
const EDGE = { stiffness: 260, damping: 24 };      // the field's top edge making room
const FLY = { stiffness: 190, damping: 22 };       // an attachment dropping into the field
const MELT = { stiffness: 260, damping: 26 };
/* big flat surfaces, kept sharp: only where they join goes soft */
const SURFACE_GOO = { blur: 4, alpha: 22, bias: -9, crisp: true, region: [20, 60] };

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (v) => v * v * (3 - 2 * v);

/**
 * @param {HTMLElement} root
 * @param {import("../core/mount.js").Scope} scope
 * @param {{ prefix?: string, onTrayAway?: () => void, onRemoved?: (id: string) => void }} [options]
 */
export function composer(root, scope, { prefix = "gk-composer", onTrayAway, onRemoved } = {}) {
  const field = /** @type {HTMLElement} */ (root.querySelector(`.${prefix}-field`));
  const tray = /** @type {HTMLElement} */ (root.querySelector(`.${prefix}-tray`));

  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", `${prefix}-goo`);
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = `<g><line/><line/><rect/><rect/><rect/></g>`;
  const g = /** @type {SVGGElement} */ (svg.firstElementChild);
  g.setAttribute("filter", ensureGooFilter(`${prefix}-filter`, SURFACE_GOO));
  scope.append(root, svg, root.firstChild);
  const [trayNeck, liftNeck, fieldRect, trayRect, liftDrop] = /** @type {SVGElement[]} */ ([...g.children]);
  [trayNeck, liftNeck].forEach((l) => l.setAttribute("stroke-linecap", "round"));

  // where an element sits inside the root, by layout (what the engine moves with translate doesn't count)
  const rel = (/** @type {HTMLElement} */ el) => {
    let x = 0, y = 0, e = /** @type {HTMLElement | null} */ (el);
    while (e && e !== root) { x += e.offsetLeft; y += e.offsetTop; e = /** @type {HTMLElement | null} */ (e.offsetParent); }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
  };
  const button = () => {
    const b = root.querySelector(`.${prefix}-attach .gk-action-button-trigger`);
    return b ? rel(/** @type {HTMLElement} */ (b)) : { x: 0, y: 0, w: 0, h: 0 };
  };

  const box = (el, x, y, w, h, corner = R_MAX) => {
    w = Math.max(0, w); h = Math.max(0, h);
    paintAttr(el, "x", x.toFixed(2)); paintAttr(el, "y", y.toFixed(2));
    paintAttr(el, "width", w.toFixed(2)); paintAttr(el, "height", h.toFixed(2));
    paintAttr(el, "rx", Math.min(corner, w / 2, h / 2).toFixed(2));
  };
  const hide = (el) => box(el, 0, 0, 0, 0);

  // the field's top edge rises to make room for what's attached; its foot stays put
  let top = spring(rel(field).y, EDGE);
  const pour = spring(0, POUR);
  let trayOpen = false, trayShown = false;
  // how far the tray's foot sits above the button, noted as it closes: the field may grow under it as it goes,
  // and it should pour back down from where you left it, not get bumped up first
  let trayRise = 0;

  /** @type {Map<string, { el: HTMLElement, slab: SVGRectElement, necks: [SVGLineElement, SVGLineElement], f: ReturnType<typeof spring>, melt: ReturnType<typeof spring> | null, from: { x: number, y: number, w: number, h: number } | null, origin: { x: number, y: number } | null }>} */
  const chips = new Map();
  const chipEl = (id) => /** @type {HTMLElement | null} */ (root.querySelector(`.${prefix}-chip[data-id="${CSS.escape(id)}"]`));
  function adopt(id) {
    const el = chipEl(id);
    if (!el) return null;
    const slab = /** @type {SVGRectElement} */ (document.createElementNS(NS, "rect"));
    const a = /** @type {SVGLineElement} */ (document.createElementNS(NS, "line"));
    const b = /** @type {SVGLineElement} */ (document.createElementNS(NS, "line"));
    [a, b].forEach((l) => l.setAttribute("stroke-linecap", "round"));
    g.insertBefore(a, fieldRect); g.insertBefore(b, fieldRect); g.append(slab);
    const c = { el, slab, necks: /** @type {[SVGLineElement, SVGLineElement]} */ ([a, b]), f: spring(1, FLY), melt: null, from: null, origin: null };
    chips.set(id, c);
    return c;
  }
  function drop(id) {
    const c = chips.get(id);
    if (!c) return;
    c.slab.remove(); c.necks.forEach((l) => l.remove());
    c.el.style.translate = c.el.style.scale = c.el.style.opacity = "";
    chips.delete(id);
  }

  let liftMs = -1, liftX = 0, liftY = 0;

  function paint() {
    const fb = rel(field);
    if (Math.abs(top.target - fb.y) > 0.5) top.set(fb.y);
    const fTop = Math.min(top.x, fb.y + fb.h - 20), fBottom = fb.y + fb.h;
    box(fieldRect, fb.x, fTop, fb.w, fBottom - fTop);

    // the tray pours up out of the button and spreads into the panel; content shows once it's nearly there
    const btn = button(), bx = btn.x + btn.w / 2, by = btn.y + btn.h / 2;
    const p = pour.x;
    if (trayShown && p > 0.002) {
      const t = rel(tray), q = clamp01(p);
      const held = trayOpen ? 0 : btn.y - trayRise - (t.y + t.h);
      t.y += held;
      tray.style.translate = held ? `0 ${held.toFixed(2)}px` : "";
      const w = lerp(btn.w * 0.5, t.w, smooth(q)), h = lerp(btn.h * 0.5, t.h, q);
      // the button is near the field's left end, so half way out the drop would bulge past it: it stops at the edge
      const x = Math.max(t.x, lerp(bx - w / 2, t.x, smooth(q))), y = lerp(by - h / 2, t.y, Math.min(1, p));
      box(trayRect, x, y, w, h);
      neck(/** @type {SVGLineElement} */ (trayNeck), { x: bx, y: by }, { x: bx, y: y + h - 6 }, TRAY_NECK_PX * smooth(clamp01(p * 2)));
      tray.style.opacity = smooth(clamp01((p - 0.7) / 0.3)).toFixed(3);
    } else {
      hide(trayRect);
      neck(/** @type {SVGLineElement} */ (trayNeck), { x: 0, y: 0 }, { x: 0, y: 0 }, 0);
    }
    if (trayShown && !trayOpen && p < 0.02) {
      trayShown = false;
      root.removeAttribute("data-tray");
      tray.style.opacity = tray.style.translate = "";
      onTrayAway?.();
    }

    // each attachment: its slab travels from where it was picked to its place in the pocket
    for (const [id, c] of chips) {
      if (!c.el.isConnected) { drop(id); continue; }
      const s = rel(c.el), f = clamp01(c.f.x), m = c.melt ? clamp01(c.melt.x) : 0;
      const from = c.from ?? s, e = smooth(f);
      let x = lerp(from.x, s.x, e), y = lerp(from.y, s.y, e) - Math.sin(Math.PI * f) * 18;   // a little arc as it drops in
      let w = lerp(from.w, s.w, e), h = lerp(from.h, s.h, e);
      // melting: it shrinks down into the field
      if (m > 0) { const k = 1 - m; x += (w * (1 - k)) / 2; y += (h * (1 - k)) / 2 + m * 10; w *= k; h *= k; }
      box(c.slab, x - CHIP_PAD, y - CHIP_PAD, w + CHIP_PAD * 2, h + CHIP_PAD * 2, CHIP_CORNER);
      // it lets go of the tray as it leaves, and joins the field as it lands
      const cx = x + w / 2, cy = y + h / 2;
      neck(c.necks[0], { x: cx, y: cy }, c.origin ?? { x: cx, y: cy }, CHIP_NECK_PX * (c.origin ? 1 - smooth(clamp01(f / 0.35)) : 0));
      neck(c.necks[1], { x: cx, y: cy }, { x: cx, y: fTop + 8 }, CHIP_NECK_PX * smooth(clamp01((f - 0.55) / 0.35)) * (1 - m));
      c.el.style.translate = `${(x - s.x + (w - s.w) / 2).toFixed(2)}px ${(y - s.y + (h - s.h) / 2).toFixed(2)}px`;
      c.el.style.scale = (w / Math.max(1, s.w)).toFixed(3);
      c.el.style.opacity = m > 0 ? (1 - smooth(m)).toFixed(3) : "";
      if (c.melt && m > 0.97) { drop(id); onRemoved?.(id); }
    }

    // sending: a drop lifts off the field's top edge on a neck that thins and lets go
    if (liftMs >= 0) {
      const t = clamp01(liftMs / LIFT_MS), up = 1 - (1 - t) ** 2;
      const y = liftY - 4 - up * LIFT_PX, r = LIFT_R * (1 - t * t) * smooth(clamp01(t * 5));
      box(liftDrop, liftX - r, y - r, r * 2, r * 2);
      neck(/** @type {SVGLineElement} */ (liftNeck), { x: liftX, y: liftY + 6 }, { x: liftX, y }, 12 * (1 - smooth(clamp01(t / 0.5))));
    } else {
      hide(liftDrop);
      neck(/** @type {SVGLineElement} */ (liftNeck), { x: 0, y: 0 }, { x: 0, y: 0 }, 0);
    }
  }

  scope.frame(paint);
  scope.resize(root, paint);
  scope.attr(root, "data-mounted", "");
  scope.defer(() => { for (const id of [...chips.keys()]) drop(id); });
  scope.defer(() => { tray.style.opacity = tray.style.translate = ""; root.removeAttribute("data-tray"); });
  // attachments already there at mount are simply in place
  root.querySelectorAll(`.${prefix}-chip`).forEach((el) => adopt(/** @type {HTMLElement} */ (el).dataset.id ?? ""));
  paint();

  return {
    /** Open the tray (React has rendered its content) or pour it back into the button; away: gone at once. */
    pour(open, away = false) {
      if (!open && trayOpen) { const t = rel(tray); trayRise = button().y - (t.y + t.h); }
      trayOpen = open;
      // away: what was in the tray has gone somewhere else (into the chat), so the tray is simply gone
      if (!open && away) { pour.jump(0); paint(); return; }
      if (open) {
        trayShown = true;
        root.setAttribute("data-tray", "");
        if (reduced()) pour.jump(1); else pour.set(1);
      } else if (reduced()) { pour.jump(0); paint(); }
      else pour.set(0);
    },
    /**
     * New attachments are in the pocket (React has rendered them): each drops in from where it was picked.
     * @param {string[]} ids
     * @param {(DOMRect | null)[]} [from]  where each was on screen as it was picked, or null to bud in where it is
     */
    arrive(ids, from = []) {
      const at = root.getBoundingClientRect();
      ids.forEach((id, i) => {
        const c = chips.get(id) ?? adopt(id);
        if (!c) return;
        const r = from[i];
        c.from = r ? { x: r.left - at.left, y: r.top - at.top, w: r.width, h: r.height } : null;
        c.origin = c.from ? { x: c.from.x + c.from.w / 2, y: c.from.y + c.from.h / 2 } : null;
        if (reduced()) { c.f.jump(1); return; }
        if (!c.from) { const s = rel(c.el); c.from = { x: s.x + s.w / 2, y: s.y + s.h / 2 + 10, w: 0, h: 0 }; }
        c.f.jump(0);
        c.el.style.scale = "0";
        if (i === 0) c.f.set(1);
        else scope.timeout(() => c.f.set(1), i * STAGGER_MS);
      });
      paint();
    },
    /** Remove an attachment: it melts down into the field, then onRemoved(id). */
    remove(id) {
      const c = chips.get(id);
      if (!c || reduced()) { drop(id); onRemoved?.(id); return; }
      c.melt = spring(0, MELT);
      c.melt.set(1);
    },
    /** Sent: a drop lifts off the field. */
    lift() {
      if (reduced()) return;
      const fb = rel(field), btn = rel(/** @type {HTMLElement} */ (root.querySelector(`.${prefix}-send`) ?? field));
      liftX = btn.x + btn.w / 2; liftY = Math.min(top.x, fb.y);
      liftMs = 0;
      scope.animate((dt) => {
        liftMs += dt * 1000;
        if (liftMs >= LIFT_MS) { liftMs = -1; paint(); return false; }
      });
    },
  };
}

/*
  Finding you: Composer's location tray. Where you are starts as a big soft
  drop of the accent over the map, as wide as the first guess, and each new
  fix pulls it in tighter, wobbling as it settles, until it's a small drop on
  your spot with a dot in it. Two satellite drops wander round its edge and
  are drawn back in as it tightens, so the doubt is seen to gather up.

  React keeps the readout (±1,200 m to ±12 m) and the Share button, and hears
  each fix through onFix(metres) and the last through onFound().

    const { api } = mount(map, locate, { onFix, onFound }); api.start();
*/

const FIXES = [[0, 1200, 1], [650, 380, 0.62], [1250, 90, 0.36], [1850, 12, 0.16]];   // [ms, metres, radius as a share of the map]
const FIX = { stiffness: 120, damping: 11 };       // each fix: the drop pulls in and wobbles

/**
 * @param {HTMLElement} root
 * @param {import("../core/mount.js").Scope} scope
 * @param {{ prefix?: string, onFix?: (metres: number) => void, onFound?: () => void }} [options]
 */
export function locate(root, scope, { prefix = "gk-composer-locate", onFix, onFound } = {}) {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", `${prefix}-goo`);
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = `<g><circle/><circle/><circle/></g><circle class="${prefix}-dot"/>`;
  const g = /** @type {SVGGElement} */ (svg.firstElementChild);
  g.setAttribute("filter", ensureGooFilter(`${prefix}-filter`, { blur: 6, alpha: 18, bias: -7, crisp: false, region: [40, 40] }));
  scope.append(root, svg);
  const [blob, satA, satB] = /** @type {SVGCircleElement[]} */ ([...g.children]);
  const dot = /** @type {SVGCircleElement} */ (svg.lastElementChild);

  const r = spring(0, FIX), found = spring(0, { stiffness: 300, damping: 16 });
  let ms = 0, running = false, next = 0;
  const circle = (el, x, y, rad) => { paintAttr(el, "cx", x.toFixed(2)); paintAttr(el, "cy", y.toFixed(2)); paintAttr(el, "r", Math.max(0, rad).toFixed(2)); };

  function paint() {
    const w = root.offsetWidth, h = root.offsetHeight, cx = w / 2, cy = h / 2, span = Math.min(w, h) / 2;
    const R = r.x * span;
    circle(blob, cx, cy, R);
    // the doubt at its edge: two drops wandering round it, drawn in and swallowed as it tightens
    const k = clamp01((r.x - 0.2) / 0.8), a = ms / 900;
    circle(satA, cx + Math.cos(a) * R * 0.95, cy + Math.sin(a) * R * 0.95, R * 0.32 * k);
    circle(satB, cx + Math.cos(a * -1.3 + 2) * R * 0.9, cy + Math.sin(a * -1.3 + 2) * R * 0.9, R * 0.26 * k);
    circle(dot, cx, cy, 5 * clamp01(found.x));
  }

  scope.frame(paint);
  scope.resize(root, paint);
  paint();

  return {
    /** Start finding: the first guess, then each fix tighter, until found. */
    start() {
      ms = 0; next = 0; found.jump(0);
      if (reduced()) { r.jump(FIXES[FIXES.length - 1][2]); found.jump(1); onFix?.(FIXES[FIXES.length - 1][1]); onFound?.(); paint(); return; }
      r.jump(0.15);
      if (running) return;
      running = true;
      scope.animate((dt) => {
        ms += dt * 1000;
        while (next < FIXES.length && ms >= FIXES[next][0]) {
          const [, metres, share] = FIXES[next++];
          r.set(share); onFix?.(metres);
          if (next === FIXES.length) { found.set(1); onFound?.(); }
        }
        if (next >= FIXES.length && ms > FIXES[FIXES.length - 1][0] + 900) { running = false; return false; }
      });
    },
  };
}
