/*
  Action Button: a floating button whose few actions come out of it.

  The button, every action's drop, their labels and the necks between them are
  one goo surface in the accent. Open it and the actions bud out one after
  another, each out of the one before (the first out of the button), joined on a
  neck while it travels that lets go as it lands. Then each label grows out of
  its action on a short neck and stays joined to it: a label belongs to its
  action. In a row (left or right) there's no room for every label, so only the
  one you're on grows its label, up out of its drop. A line can also turn
  (data-then): the first rises out of the button and the rest run off sideways
  from it, so a button beside a text field opens over the field, not on it.

  Or they fan out round it (data-fan): the button bursts, every action flying
  straight out of it on its own neck to a place on an arc, with a spray of
  small drops thrown out between them that thin away as they fly. There, too,
  only the one you're on grows its label, outward, away from the button.

  The one you're on (pointer or keys) swells: that's the focus, no ring.

  Close and they gather back the way they came: the labels go back into their
  drops, then the far end runs back into the one before, and so on down into
  the button. Pick one and it's the last to go: the others gather (those past
  it into it), then it's drawn back down into the button, which squashes as it
  takes it in.

  The icons and labels are real HTML over the goo; the engine carries them
  with their drops. React keeps the open state, the active action, the keys and
  the ARIA, and calls open(), highlight(i), close(picked) and lift(on).

    const { api } = mount(root, actionButton);
    api.open(); api.highlight(1); api.close(1);
*/

import { spring, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { neck } from "../core/neck.js";
import { LIFE } from "../core/lifecycle.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";
const R_MAX = 16;                 // the kit's largest corner
const CORNER = 1 / 3;             // corners are a third of the size (16px at most), so a small button stays a rounded square, never a circle
const NECK_PX = 16;               // the neck an action travels out on, at its thickest
const LABEL_NECK_PX = 12;         // the neck that keeps a label on its action
const SWELL = 0.12;               // the action you're on, this much bigger
const TRIGGER_SWELL = 0.07;       // the button with keyboard focus
const STAGGER_MS = LIFE.GROW_IN_STAGGER_MS;   // each action buds a beat after the one before
const LABEL_DELAY_MS = 160;       // a label starts growing once its action is nearly out
const GATHER_STEP_MS = 55;        // closing: each action starts back this long after the one past it
const GATHER_MS = 240;            // and takes this long to run into the one before
const PICK_MS = 300;              // the pick, drawn back into the button
const SQUASH_KICK = 20;           // the button taking the pick in
const LABEL_FADE = 0.6;           // a label's text shows once its pill is this far grown
const BUD = { stiffness: 260, damping: 21 };       // an action travelling out: the slightest overshoot as it lands
const SIZE = { stiffness: 360, damping: 22 };
const LABEL = { stiffness: 320, damping: 26 };
const SWELL_SPRING = { stiffness: 420, damping: 22 };
const POP = { stiffness: 520, damping: 14 };
const SPRAY = 7;                  // the drops thrown out as a fan bursts
const SPRAY_MS = 460;             // how long one flies before it's gone
const SPRAY_R = [3, 6];         // their sizes, smallest to largest
/* sharp shapes, soft only where they join */
const ACTION_GOO = { blur: 4, alpha: 22, bias: -9, crisp: true, region: [60, 60] };

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (v) => v * v * (3 - 2 * v);
const ease = (p) => (1 - Math.cos(Math.PI * p)) / 2;

/** @param {HTMLElement} root  @param {import("../core/mount.js").Scope} scope */
export function actionButton(root, scope, { prefix = "dl-action-button" } = {}) {
  const trigger = /** @type {HTMLElement} */ (root.querySelector(`.${prefix}-trigger`));
  const menu = /** @type {HTMLElement} */ (root.querySelector(`.${prefix}-menu`));
  const items = /** @type {HTMLElement[]} */ ([...menu.querySelectorAll(`.${prefix}-item`)]);
  const icons = items.map((it) => /** @type {HTMLElement} */ (it.querySelector(`.${prefix}-icon`)));
  const labels = items.map((it) => /** @type {HTMLElement} */ (it.querySelector(`.${prefix}-label`)));
  const n = items.length;
  const fan = () => root.hasAttribute("data-fan");
  // only the one you're on shows its label: in a row and in a fan there's no room for them all
  const onDemand = () => fan() || root.hasAttribute("data-then") || root.dataset.direction === "left" || root.dataset.direction === "right";

  // one goo surface under it all: the necks first, then the button, the labels and the drops
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", `${prefix}-goo`);
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = `<g>${"<line/>".repeat(n * 2)}<rect/>${"<rect/>".repeat(n * 2 + SPRAY)}</g>`;
  const g = /** @type {SVGGElement} */ (svg.firstElementChild);
  g.setAttribute("filter", ensureGooFilter(`${prefix}-filter`, ACTION_GOO));
  scope.append(root, svg, root.firstChild);
  const els = /** @type {SVGElement[]} */ ([...g.children]);
  const necks = els.slice(0, n), labelNecks = els.slice(n, n * 2);
  const trigRect = els[n * 2], pills = els.slice(n * 2 + 1, n * 3 + 1), drops = els.slice(n * 3 + 1, n * 4 + 1), spray = els.slice(n * 4 + 1);
  [...necks, ...labelNecks].forEach((l) => l.setAttribute("stroke-linecap", "round"));

  let cx = 0, cy = 0, tW = 0, tH = 0;                         // the button
  /** @type {{ x: number, y: number, r: number, lx: number, ly: number, lw: number, lh: number }[]} */
  let slot = [];                                              // each action at rest: its drop, and its label's box
  function measure() {
    tW = trigger.offsetWidth; tH = trigger.offsetHeight;
    cx = trigger.offsetLeft + tW / 2; cy = trigger.offsetTop + tH / 2;
    const hidden = menu.hidden;
    menu.hidden = false;                                      // measured even while it's away
    // a label's box as laid out (a row centres it over its drop with a transform), without what the engine has moved
    labels.forEach((l) => { l.style.translate = l.style.scale = ""; });
    const at = root.getBoundingClientRect();
    slot = items.map((it, i) => {
      const b = labels[i].getBoundingClientRect();
      return {
        x: it.offsetLeft + it.offsetWidth / 2, y: it.offsetTop + it.offsetHeight / 2, r: it.offsetWidth / 2,
        lx: b.left - at.left + b.width / 2, ly: b.top - at.top + b.height / 2, lw: b.width, lh: b.height,
      };
    });
    menu.hidden = hidden;
  }
  measure();

  const acts = items.map(() => ({ out: spring(0, BUD), size: spring(0, SIZE), label: spring(0, LABEL), swell: spring(0, SWELL_SPRING) }));
  const trig = { swell: spring(0, SWELL_SPRING), pop: spring(0, POP) };
  const drawn = items.map(() => ({ x: 0, y: 0, k: 0 }));
  let shown = false, closing = false, active = -1, picked = -1, ms = 0, total = 0;
  /** @type {number[]} */
  let order = [];                                             // closing: when each action starts back, in ms
  /** @type {number[]} */
  let timers = [];
  const later = (fn, t) => { if (t <= 0 || reduced()) fn(); else timers.push(scope.timeout(fn, t)); };
  const cancel = () => { timers.forEach((t) => clearTimeout(t)); timers = []; };

  const box = (el, x, y, w, h, corner = R_MAX) => {
    w = Math.max(0, w); h = Math.max(0, h);
    paintAttr(el, "x", (x - w / 2).toFixed(2)); paintAttr(el, "y", (y - h / 2).toFixed(2));
    paintAttr(el, "width", w.toFixed(2)); paintAttr(el, "height", h.toFixed(2));
    paintAttr(el, "rx", Math.min(corner, w / 2, h / 2).toFixed(2));
  };
  const hide = (el) => box(el, 0, 0, 0, 0);

  function paint() {
    // the button: it swells a little with keyboard focus, and squashes as it takes a pick in, its foot staying put
    const s = 1 + trig.swell.x * TRIGGER_SWELL, p = trig.pop.x;
    box(trigRect, cx, cy + p * 1.2, tW * s + p * 6, tH * s - p * 2.4, Math.min(R_MAX, tW * CORNER));

    // the spray: each drop flies out from inside the button, swelling as it leaves and thinning to nothing as it goes
    spray.forEach((el, j) => {
      const d = sprays[j], t = d ? (sprayMs - d.delay) / SPRAY_MS : -1;
      if (!d || t <= 0 || t >= 1) { hide(el); return; }
      const go = 1 - (1 - t) ** 3, far = lerp(tW * 0.3, d.dist, go);
      const r = d.r * Math.sin(Math.PI * Math.min(1, t * 1.15));
      box(el, cx + Math.cos(d.a) * far, cy - Math.sin(d.a) * far, r * 2, r * 2);
    });
    if (!shown) {
      [...necks, ...labelNecks].forEach((l) => neck(/** @type {SVGLineElement} */ (l), { x: 0, y: 0 }, { x: 0, y: 0 }, 0));
      [...pills, ...drops].forEach(hide);
      return;
    }
    for (let i = 0; i < n; i++) {
      const a = acts[i], at = slot[i];
      // in a line each comes out of the one before; in a fan, every one out of the button
      const from = i > 0 && !fan() ? drawn[i - 1] : { x: cx, y: cy, k: 1 };
      let x, y, k, joined;
      if (closing) {
        // gathering: it runs back into the one before (the pick, straight into the button) and melts into it
        const q = ease(clamp01((ms - order[i]) / (i === picked ? PICK_MS : GATHER_MS)));
        const to = i === picked || fan() ? { x: cx, y: cy } : from;
        x = lerp(at.x, to.x, q); y = lerp(at.y, to.y, q);
        k = q >= 1 ? 0 : lerp(1, 0.35, q) * Math.max(0, a.size.x);
        joined = smooth(clamp01(q * 2.5)) * (i === picked ? smooth(clamp01((q - 0.3) / 0.4)) : 1);
      } else {
        // budding: from the one before to its place, joined while it travels and let go as it lands
        const o = a.out.x, anchor = i > 0 && !fan() ? slot[i - 1] : { x: cx, y: cy };
        x = lerp(anchor.x, at.x, o); y = lerp(anchor.y, at.y, o);
        k = Math.max(0, a.size.x);
        joined = 1 - smooth(clamp01((o - 0.55) / 0.4));
      }
      drawn[i].x = x; drawn[i].y = y; drawn[i].k = k;
      const r = at.r * k * (1 + a.swell.x * SWELL);
      box(drops[i], x, y, r * 2, r * 2, Math.min(R_MAX, at.r * 2 * CORNER));
      neck(/** @type {SVGLineElement} */ (necks[i]), from, { x, y }, NECK_PX * Math.min(k, from.k || 1) * joined);

      // the label grows out of its drop on a short neck: from the drop's centre to its box
      const l = clamp01(a.label.x) * (k > 0.05 ? 1 : 0);
      const lx = lerp(x, at.lx + (x - at.x), l), ly = lerp(y, at.ly + (y - at.y), l);
      box(pills[i], lx, ly, at.lw * l, at.lh * l);
      neck(/** @type {SVGLineElement} */ (labelNecks[i]), { x, y }, { x: lx, y: ly }, LABEL_NECK_PX * smooth(clamp01(l * 3)));

      // the icon rides on its drop; the label's text shows once its pill is nearly grown
      icons[i].style.translate = `${(x - at.x).toFixed(2)}px ${(y - at.y).toFixed(2)}px`;
      icons[i].style.scale = (k * (1 + a.swell.x * SWELL)).toFixed(3);
      labels[i].style.translate = `${(lx - at.lx).toFixed(2)}px ${(ly - at.ly).toFixed(2)}px`;
      labels[i].style.scale = lerp(0.6, 1, l).toFixed(3);   // the text grows with its pill, so it never spills past it
      labels[i].style.opacity = smooth(clamp01((l - LABEL_FADE) / (1 - LABEL_FADE))).toFixed(3);
    }
  }

  function done() {
    closing = false; shown = false; picked = -1;
    acts.forEach((a) => { a.out.jump(0); a.size.jump(0); a.label.jump(0); a.swell.jump(0); });
    menu.hidden = true;
    root.removeAttribute("data-shown");
    [...icons, ...labels].forEach((e) => { e.style.translate = e.style.scale = e.style.opacity = ""; });
    paint();
  }

  /* labels to grow: all of them in a column, only the one you're on in a row or a fan */
  // in a row the shell names the one you're on with a sliding hint instead, so no label grows
  const labelTarget = (i) => (root.hasAttribute("data-hints") ? 0 : onDemand() ? (i === active ? 1 : 0) : 1);

  /* a fan bursting: drops thrown out between the actions and past the ends, a little further than they go */
  /** @type {{ a: number, dist: number, r: number, delay: number }[]} */
  let sprays = [];
  let sprayMs = 0;
  function burst() {
    const angles = slot.map((at) => Math.atan2(cy - at.y, at.x - cx));
    const reach = Math.max(...slot.map((at) => Math.hypot(at.x - cx, at.y - cy)));
    const lo = Math.min(...angles), hi = Math.max(...angles), pad = (hi - lo) / Math.max(1, n - 1) / 2;
    sprays = Array.from({ length: SPRAY }, (_, j) => {
      const f = (j + 0.5) / SPRAY, wobble = ((j * 0.618) % 1) - 0.5;     // spread evenly, each a little off
      return {
        a: lo - pad + (hi - lo + pad * 2) * f + wobble * 0.18,
        dist: reach * (1.05 + ((j * 0.37) % 1) * 0.5),
        r: lerp(SPRAY_R[0], SPRAY_R[1], (j * 0.71) % 1),
        delay: 10 + ((j * 0.43) % 1) * 90,
      };
    });
    sprayMs = 0;
    scope.animate((dt) => {
      sprayMs += dt * 1000;
      if (sprayMs > SPRAY_MS + 120) { sprays = []; return false; }
    });
  }

  scope.frame(paint);
  scope.resize(root, () => { measure(); paint(); });
  scope.attr(root, "data-mounted", "");
  scope.defer(() => root.removeAttribute("data-shown"));
  scope.defer(() => [...icons, ...labels].forEach((e) => { e.style.translate = e.style.scale = e.style.opacity = ""; }));
  scope.defer(cancel);
  paint();

  return {
    /** Open: the actions bud out of the button, one out of the next, and grow their labels. */
    open() {
      cancel();
      measure();
      menu.hidden = false;
      root.setAttribute("data-shown", "");
      // opened again mid-close: each carries on from where it was drawn
      if (closing) {
        acts.forEach((a, i) => {
          const at = slot[i], anchor = i > 0 && !fan() ? slot[i - 1] : { x: cx, y: cy };
          const span = Math.hypot(at.x - anchor.x, at.y - anchor.y) || 1;
          a.out.jump(clamp01(1 - Math.hypot(at.x - drawn[i].x, at.y - drawn[i].y) / span));
          a.size.jump(drawn[i].k);
        });
      }
      if (fan() && !closing && !reduced()) burst();
      closing = false; shown = true; picked = -1;
      acts.forEach((a, i) => {
        a.swell.set(i === active ? 1 : 0);
        later(() => {
          if (a.size.x < 0.05) { a.out.jump(0); a.size.jump(LIFE.BUD_FROM); }
          a.out.set(1); a.size.set(1);
          later(() => { if (shown && !closing) a.label.set(labelTarget(i)); }, LABEL_DELAY_MS);
        }, 20 + i * STAGGER_MS);
      });
      if (reduced()) acts.forEach((a, i) => { a.out.jump(1); a.size.jump(1); a.label.jump(labelTarget(i)); });
    },
    /** Action i is the one you're on (-1 for none): it swells, and in a row, grows its label. */
    highlight(i) {
      active = i;
      acts.forEach((a, j) => {
        if (reduced()) a.swell.jump(j === i ? 1 : 0); else a.swell.set(j === i ? 1 : 0);
        if (shown && !closing && a.size.x > 0.5) a.label.set(labelTarget(j));
      });
    },
    /** Close; with an action's index, that one is the last back, drawn into the button, which takes it in. */
    close(pick = -1) {
      if (!shown || closing) return;
      cancel();
      if (reduced()) { done(); return; }
      closing = true; picked = pick >= 0 && pick < n ? pick : -1; ms = 0;
      acts.forEach((a) => { a.label.set(0); a.swell.set(0); });
      if (picked >= 0) acts[picked].swell.jump(1);
      // the far end goes first; the pick waits until the rest are in, then goes straight to the button
      const rest = items.map((_, i) => i).filter((i) => i !== picked).reverse();
      order = Array(n).fill(0);
      const LABEL_IN_MS = 90;
      rest.forEach((i, r) => { order[i] = LABEL_IN_MS + r * GATHER_STEP_MS; });
      const restEnd = rest.length ? LABEL_IN_MS + (rest.length - 1) * GATHER_STEP_MS + GATHER_MS * 0.7 : LABEL_IN_MS;
      if (picked >= 0) order[picked] = restEnd;
      total = Math.max(...items.map((_, i) => order[i] + (i === picked ? PICK_MS : GATHER_MS)));
      let landed = picked < 0;
      scope.animate((dt) => {
        if (!closing) return false;                           // opened again: the open takes it from here
        ms += dt * 1000;
        if (!landed && ms >= order[picked] + PICK_MS * 0.85) { landed = true; trig.pop.kick(SQUASH_KICK); }
        if (ms >= total) { done(); return false; }
      });
    },
    /** The button has keyboard focus: it swells a little (the kit shows focus with the goo, never a ring). */
    lift(on) { trig.swell.set(on ? 1 : 0); },
    /** Measure again (the labels or the layout changed). */
    measure() { measure(); paint(); },
  };
}
