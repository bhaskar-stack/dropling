/*
  Delete Items: what you delete is drawn into it as goo, and Undo pours it back out.

  Delete something and the bin buds in where it's kept, its lid swinging
  open on its left (hinged on the right, so it opens toward what's coming).
  Each thing you delete is drawn into it like a window into the Dock: it
  keeps its own colour, a band of that colour reaches from its left
  end up and over into the bin's mouth, and the thing's left part narrows
  into it like a funnel. Then it's sucked in, left end first: it slides left
  into the funnel's mouth, which stays where its left end was, and whatever
  crosses the mouth is eaten, content and all, until the last of it has gone
  in. The band's tail runs up after it and the bin gives a gulp; its place
  closes up, and the lid swings shut.

  Undo runs it backwards: the places open again, the lid swings open, and
  each thing pours back out of the bin and fills back out into its place,
  its colour coming back as it lands.

  The bin's own icon is real HTML (the shell draws HugeIcons' bin in two
  parts, can and lid, so the lid can hinge). The goo travels in a layer over
  the page, so it can cross whatever's between the thing and the bin.

    const { api } = mount(binEl, deleteItems);
    await api.swallow([rowA, rowB]);    // then take them out of the list
    await api.release([rowA, rowB]);    // after putting them back, for Undo
    api.hide();
*/

import { spring, reduced, requestPaint } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";

const LID_DEG = 58;              // how far the lid swings open
const REACH_AT = 60, REACH_MS = 380;    // the band reaching from its left end into the bin
const DRAIN_AT = 320, DRAIN_MS = 480;   // the thing draining into it, left end first
const TAIL_AT = 720, TAIL_MS = 300;     // the band's tail running up after it once it's gone
const POUR_MS = TAIL_AT + TAIL_MS + 40;
const LIFT_PX = 6, LIFT_R = 10;  // a bare thing's lift: how far past its content it reaches, and its rounding
const LIFT_IN_MS = 220;          // the lift coming up as it's picked, like a hover
/* pulled by hand (a swipe): a little slack while the band reaches out for the bin, then the thing goes with the
   pointer one to one; let go short and it springs back */
const PULL_SLACK_PX = 18, PULL_REACH_PX = 70, PULL_LIFT_PX = 14, RETURN_MS = 260;
const BEADS = 40, BEAD_PX = 5;   // drops along the band, and never further apart than this, so the goo melts them into one shape however far off the bin is
const HEAD_PX = 5;               // the band's tip, going into the bin
const ROOT_MAX_PX = 24;          // the band's root at most (a tall thing squashes down to meet it)
const STAGGER_MS = 90;           // between one thing and the next
const CLOSE_MS = 240;            // a place closing up, or opening again
const ARC_PX = 40;               // how high the stream rises as it leaves the thing
const GULP_KICK = 5;
const SHOW = { stiffness: 300, damping: 18 };     // the bin budding in, with a little overshoot
const LID = { stiffness: 260, damping: 20 };      // the lid's swing: a small bounce at the end
const GULP = { stiffness: 520, damping: 12 };
/* a stream of drops 6–14px across: blur enough that they melt into one line, cut hard so it keeps an edge */
const BIN_GOO = { blur: 3.4, alpha: 20, bias: -8.6, crisp: false, region: [20, 20] };

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => 1 - (1 - t) ** 3;
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeIn = (t) => t * t * t;

/** a point on the arc from a thing into the bin: it leaves upward and comes into the mouth from the left, where
    the lid's open, staying low enough not to rise past the bin */
function along(a, b, u) {
  const c1 = { x: a.x, y: Math.max(b.y, a.y - ARC_PX) }, c2 = { x: b.x - 36, y: b.y - 8 };
  const v = 1 - u;
  return {
    x: v * v * v * a.x + 3 * v * v * u * c1.x + 3 * v * u * u * c2.x + u * u * u * b.x,
    y: v * v * v * a.y + 3 * v * v * u * c1.y + 3 * v * u * u * c2.y + u * u * u * b.y,
  };
}

/**
 * @param {HTMLElement} root  the shell's .dl-delete-items: .dl-delete-items-icon with .dl-delete-items-lid inside
 * @param {import("../core/mount.js").Scope} scope
 */
export function deleteItems(root, scope) {
  const icon = /** @type {HTMLElement} */ (root.querySelector(".dl-delete-items-icon"));
  const lidEl = /** @type {SVGGElement} */ (root.querySelector(".dl-delete-items-lid"));
  // the goo's layer, over the page: drops can cross anything between a thing and the bin
  const layer = document.createElementNS(NS, "svg");
  layer.setAttribute("class", "dl-delete-items-goo");
  layer.setAttribute("aria-hidden", "true");
  const g = document.createElementNS(NS, "g");
  g.setAttribute("filter", ensureGooFilter("dl-delete-items-filter", BIN_GOO));
  layer.append(g);
  scope.append(document.body, layer);

  const show = spring(0, SHOW), lid = spring(0, LID), gulp = spring(0, GULP);
  /** @type {{ el: HTMLElement, from: DOMRect, start: number, back: boolean, parts: SVGElement[], done: () => void, landed: boolean }[]} */
  let drops = [];
  let raf = 0;

  function paintBin() {
    const s = Math.max(0, show.x), q = gulp.x;
    icon.style.transform = `scale(${(s * (1 + q * 0.06)).toFixed(3)}, ${(s * (1 - q * 0.05)).toFixed(3)})`;
    icon.style.opacity = clamp01(s * 3).toFixed(3);
    lidEl.style.transform = `rotate(${(LID_DEG * Math.max(0, lid.x)).toFixed(2)}deg)`;   // hinged on its right end: its left lifts
  }
  scope.frame(paintBin);
  scope.defer(() => { cancelAnimationFrame(raf); icon.style.transform = icon.style.opacity = lidEl.style.transform = ""; });

  const mouth = () => {
    const r = icon.getBoundingClientRect();
    return { x: r.left + r.width * 0.42, y: r.top + r.height * 0.36 };
  };

  /* one frame for every pour under way: the thing, the band out of its left end into the bin, and back */
  function tick(now) {
    raf = 0;
    const b = mouth();
    for (const d of drops) {
      const el = d.el, r = d.from, w = d.shape.w;
      let t = 0, ms = 0, k = 0, reach = 0, tail = 0, lit = 0, started = false;
      if (d.pull != null) {
        // under the pointer: whatever has been pulled past the mouth is what's gone; let go short and it eases home
        let px = d.pull;
        if (d.ret) { t = clamp01((now - d.ret.start) / RETURN_MS); px = d.ret.from * (1 - ease(t)); }
        reach = inOut(clamp01(px / PULL_REACH_PX));
        k = clamp01((px - PULL_SLACK_PX) / w);
        lit = clamp01(px / PULL_LIFT_PX);
        started = px > 0.5;
      } else {
        // coming back out of the bin is the same pour, run backwards
        t = clamp01((now - d.start) / POUR_MS); ms = (d.back ? 1 - t : t) * POUR_MS;
        k = ease(clamp01((ms - DRAIN_AT) / DRAIN_MS));        // how much of it has drained, 0..1
        reach = inOut(clamp01((ms - REACH_AT) / REACH_MS));
        tail = easeIn(clamp01((ms - TAIL_AT) / TAIL_MS));
        lit = clamp01(ms / LIFT_IN_MS);
        started = ms >= REACH_AT;
      }
      /* the thing, like a window into the Dock: the funnel's mouth stays where its left end was, and it slides
         left into it, whatever crosses the mouth eaten, content and all, while the rest follows. Its left part
         narrows to the band's width as it nears the mouth, so it reads as one shape pouring away. */
      // the shape that pours: its lift, if it has one, or the thing itself
      const { x0, y0, H } = d.shape, cy = H / 2;
      // always narrower than the thing at the mouth, even a short row, so it tapers into the band and never
      // slides in as a square-cornered slab
      const rootFull = Math.min(ROOT_MAX_PX, H * 0.32);
      const cut = w * k;                                   // how much has gone in, from its left end
      const funnel = reach * (1 - easeIn(tail));           // the narrowing comes in as the band reaches out
      const neckH = H / 2 + (rootFull - H / 2) * funnel;   // half its height at the mouth
      const T = Math.min(w * 0.45, Math.max(H * 1.1, 40)); // how long the narrowing is
      const pts = [];
      for (let j = 0; j <= 10; j++) {
        const u = j / 10, x = x0 + Math.min(w, cut + T * u);
        const half = neckH + (H / 2 - neckH) * (u * u * (3 - 2 * u));
        pts.push([x, y0 + cy - half]);
      }
      // past its right end by a pixel when it's a lift, so the lift's own rounding is what shows there
      const right = x0 + w + (d.lift ? 1 : 0), top = y0, bot = y0 + H;
      const poly = [...pts, [right, top], [right, bot], ...pts.map(([x, y]) => [x, 2 * y0 + H - y]).reverse()];
      if (d.lift) d.lift.style.opacity = lit.toFixed(3);
      el.style.translate = `${(-cut).toFixed(2)}px 0`;
      el.style.clipPath = funnel > 0.001 || k > 0 ? `polygon(${poly.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(", ")})` : "";
      el.style.opacity = k >= 0.999 ? "0" : "";
      /* the band: its root at the mouth, as wide as the thing's neck there, narrowing on the way into the bin */
      const rootR = neckH * (k >= 0.999 ? 1 - tail : 1);
      const a = { x: r.left + x0 + rootR * 0.35, y: r.top + y0 + cy };   // over the mouth, so the cut end is rounded off
      const grow = Math.min(1, reach * 4);
      d.parts.forEach((bead, i) => {
        const q = i / (d.parts.length - 1), u = tail + (reach - tail) * q, p = along(a, b, u);
        const rad = !started ? 0 : (HEAD_PX + (rootR - HEAD_PX) * (1 - q) ** 2.8) * grow;
        paintAttr(bead, "cx", p.x.toFixed(2));
        paintAttr(bead, "cy", p.y.toFixed(2));
        paintAttr(bead, "r", Math.max(0, rad).toFixed(2));
      });
      // the bin gulps as the last of each goes in (and as each starts to come back out)
      if (d.pull == null && !d.landed && (d.back ? ms < TAIL_AT + TAIL_MS * 0.5 : tail >= 0.85)) { d.landed = true; gulp.kick(GULP_KICK); requestPaint(); }
      if (t >= 1 && (d.pull == null || d.ret)) { d.parts.forEach((e) => e.remove()); d.done(); }
    }
    drops = drops.filter((d) => d.parts[0].isConnected);
    behind();
    if (drops.length) raf = requestAnimationFrame(tick);
  }

  /** While a row pours, the rows round it stand in front of the goo: the band passes behind their words, never
      across them. Only for plain rows, the ones that are lifted to pour; between solid things (photos) it would
      be lost behind them, so there it goes over. */
  const front = new Set(/** @type {HTMLElement[]} */ ([]));
  function behind() {
    // the bin too: what pours in is seen inside its lines, not over them
    icon.style.position = drops.length ? "relative" : "";
    icon.style.zIndex = drops.length ? "61" : "";
    const pouring = new Set(drops.map((d) => d.el)), want = new Set();
    for (const d of drops) {
      if (!d.lift) continue;
      for (const n of d.el.parentElement?.children ?? []) if (!pouring.has(/** @type {HTMLElement} */ (n))) want.add(n);
    }
    for (const n of front) if (!want.has(n)) { n.style.position = n.style.zIndex = ""; front.delete(n); }
    for (const n of want) if (!front.has(n)) { n.style.position = "relative"; n.style.zIndex = "61"; front.add(n); }   // the layer's own is 60
  }
  scope.defer(() => { drops = []; behind(); });

  /** One pour, starting now: its band, in its own colour, and the thing measured where it stands. */
  function begin(/** @type {HTMLElement} */ el, /** @type {boolean} */ back, /** @type {() => void} */ done) {
    const make = () => { const e = document.createElementNS(NS, "circle"); paintAttr(e, "r", "0"); g.append(e); return e; };
    // measured without anything left on it, so the mouth sits on its real left end
    el.style.translate = el.style.clipPath = "";
    const from = el.getBoundingClientRect(), to = mouth(), far = Math.hypot(to.x - from.left, to.y - from.top - from.height / 2) + ARC_PX;
    const parts = Array.from({ length: Math.min(200, Math.max(BEADS, Math.ceil(far / BEAD_PX))) }, make);
    // it pours in its own colour: what it looks like where it stands, or one it names (a photo, its photo's)
    const own = getComputedStyle(el).getPropertyValue("--dl-delete-items-color").trim();
    const seen = seenAs(el);
    const colour = own || seen.colour;
    parts.forEach((e) => { e.style.fill = colour; });
    // a thing with no background of its own is lifted while it goes, as a hover would lift it, or its funnel
    // would be invisible against what's behind it: a rounded lift round its content, a little past it, so it
    // reads as that row picked up and not as a slab cut out of the list (its dividers stay out of it)
    const lift = !own && seen.bare ? lifted(el, colour) : null;
    const shape = lift ? lift.box : { x0: 0, y0: 0, w: from.width, H: from.height };
    const d = { el, from, shape, lift: lift?.span, start: performance.now(), back, parts, colour, done, landed: false, pull: /** @type {number | null} */ (null), ret: /** @type {{ from: number, start: number } | null} */ (null) };
    drops.push(d);
    behind();
    if (!raf) raf = requestAnimationFrame(tick);
    return d;
  }

  /** @param {HTMLElement} el  @param {number} delay  @param {boolean} back */
  function drop(el, delay, back) {
    return new Promise((done) => {
      setTimeout(() => {
        if (!scope.alive()) return done(undefined);
        begin(el, back, () => done(undefined));
      }, delay);
    });
  }

  const wait = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms));
  /* the colour a thing is seen as: its background laid over its ancestors' (a canvas does the blending, so any
     colour syntax works); bare if it has next to none of its own, and then a faint lift of its text colour */
  const paint = document.createElement("canvas");
  paint.width = paint.height = 1;
  const pen = /** @type {CanvasRenderingContext2D} */ (paint.getContext("2d", { willReadFrequently: true }));
  const alphaOf = (/** @type {string} */ c) => { pen.clearRect(0, 0, 1, 1); pen.fillStyle = c; pen.fillRect(0, 0, 1, 1); return pen.getImageData(0, 0, 1, 1).data[3] / 255; };
  function seenAs(/** @type {HTMLElement} */ el) {
    const layers = [];
    for (let n = /** @type {Element | null} */ (el); n; n = n.parentElement) {
      const c = getComputedStyle(n).backgroundColor;
      layers.unshift(c);
      if (alphaOf(c) >= 0.99) break;
    }
    const bare = alphaOf(getComputedStyle(el).backgroundColor) < 0.03;
    pen.clearRect(0, 0, 1, 1);
    pen.fillStyle = getComputedStyle(document.body).backgroundColor || "#fff";
    pen.fillRect(0, 0, 1, 1);
    for (const c of layers) { pen.fillStyle = c; pen.fillRect(0, 0, 1, 1); }
    if (bare) { pen.globalAlpha = 0.08; pen.fillStyle = getComputedStyle(el).color; pen.fillRect(0, 0, 1, 1); pen.globalAlpha = 1; }
    const [R, G, B] = pen.getImageData(0, 0, 1, 1).data;
    return { colour: `rgb(${R}, ${G}, ${B})`, bare };
  }
  /** A bare thing's lift: a rounded tint behind its content, reaching a little past it, sliding and pouring
      with it. Its box is in the thing's own coordinates. */
  function lifted(/** @type {HTMLElement} */ el, /** @type {string} */ colour) {
    const cs = getComputedStyle(el), px = (/** @type {string} */ v) => parseFloat(v) || 0;
    // in its border box's coordinates, as the clip is (the lift itself is placed from inside its border)
    const x0 = px(cs.borderLeftWidth) + px(cs.paddingLeft) - LIFT_PX, y0 = px(cs.borderTopWidth) + px(cs.paddingTop) - LIFT_PX;
    const w = el.clientWidth - px(cs.paddingLeft) - px(cs.paddingRight) + 2 * LIFT_PX;
    const H = el.clientHeight - px(cs.paddingTop) - px(cs.paddingBottom) + 2 * LIFT_PX;
    if (cs.position === "static") el.style.position = "relative";
    el.style.isolation = "isolate";    // so the lift sits behind its content and still in front of the list
    el.querySelector(":scope > .dl-delete-items-lift")?.remove();
    const span = document.createElement("span");
    span.className = "dl-delete-items-lift";
    span.setAttribute("aria-hidden", "true");
    Object.assign(span.style, { position: "absolute", left: `${x0 - px(cs.borderLeftWidth)}px`, top: `${y0 - px(cs.borderTopWidth)}px`, width: `${w}px`, height: `${H}px`, borderRadius: `${LIFT_R}px`, background: colour, zIndex: "-1", pointerEvents: "none", opacity: "0" });
    el.append(span);
    return { span, box: { x0, y0, w, H } };
  }
  /** What the pour puts on a thing, taken off again. */
  const clear = (/** @type {HTMLElement} */ el) => {
    el.style.opacity = el.style.translate = el.style.clipPath = el.style.position = el.style.isolation = "";
    el.querySelector(":scope > .dl-delete-items-lift")?.remove();
  };
  /** When the first of a list goes, the next becomes the first, and usually loses the divider above it; that
      divider fades as the place closes, not all at once after (and comes back the same way on Undo). */
  const handing = new Set();
  function handOver(/** @type {HTMLElement} */ el, /** @type {boolean} */ open) {
    const next = /** @type {HTMLElement | null} */ (el.nextElementSibling);
    if (!next || el.previousElementSibling) return;
    const mine = parseFloat(getComputedStyle(el).borderTopWidth) || 0, theirs = getComputedStyle(next);
    if ((parseFloat(theirs.borderTopWidth) || 0) <= mine) return;
    const on = { borderTopColor: theirs.borderTopColor }, off = { borderTopColor: "transparent" };
    const a = next.animate(open ? [off, on] : [on, off], { duration: reduced() ? 0 : CLOSE_MS, easing: "ease-out", fill: open ? "none" : "forwards" });
    if (!open) handing.add(a);
  }
  /** A place closing up (to 0) or opening again (from 0): across, in a row; down, in a column. Its gap
      to the next one closes with it, so nothing jumps when it's finally taken out. */
  const fold = (/** @type {HTMLElement} */ el, open) => {
    const p = el.parentElement ? getComputedStyle(el.parentElement) : null;
    // in a grid a place can't close on its own: the others glide into it once it's gone (the shell's flip)
    if (p?.display.includes("grid")) return Promise.resolve();
    const across = !!p && p.display.includes("flex") && p.flexDirection.startsWith("row");
    const size = across ? "width" : "height", edge = across ? "marginRight" : "marginBottom";
    const n = across ? el.offsetWidth : el.offsetHeight, gap = parseFloat((across ? p?.columnGap : p?.rowGap) ?? "") || 0;
    const shut = { [size]: "0px", [edge]: `${-gap}px` }, full = { [size]: `${n}px`, [edge]: "0px" };
    if (!across) handOver(el, open);
    el.style.overflow = "hidden";
    el.style.flexShrink = "0";
    const a = el.animate(open ? [shut, full] : [full, shut], { duration: reduced() ? 0 : CLOSE_MS, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" });
    return a.finished.then(() => { if (open) { a.cancel(); el.style.overflow = el.style.flexShrink = ""; } }, () => {});
  };

  // pours under way: the lid shuts only once the last of them is in (deletes can overlap, one row then another)
  let pending = 0;
  const shut = async () => { if (--pending > 0) return; lid.set(0); requestPaint(); await wait(260); };

  return {
    /** Draw these into the bin. Resolves once they're in and the lid is shut; then take them out of the page. */
    async swallow(/** @type {HTMLElement[]} */ els) {
      show.set(1); lid.set(1);
      if (reduced()) { show.jump(1); lid.jump(0); els.forEach((e) => { e.style.opacity = "0"; }); requestPaint(); return; }
      pending++;
      requestPaint();
      await wait(140);
      await Promise.all(els.map(async (el, i) => {
        // its place closes up once it has drained, while the band's tail is still on its way in
        await Promise.all([drop(el, i * STAGGER_MS, false), wait(i * STAGGER_MS + DRAIN_AT + DRAIN_MS).then(() => fold(el, false))]);
      }));
      await shut();
    },
    /** Pour these back out (they're back in the page, where they were). Resolves once they're home. */
    async release(/** @type {HTMLElement[]} */ els) {
      els.forEach((e) => { e.style.opacity = "0"; });
      show.set(1); lid.set(1);
      if (reduced()) { show.jump(1); lid.jump(0); els.forEach((e) => { e.style.opacity = ""; }); requestPaint(); return; }
      pending++;
      requestPaint();
      await Promise.all(els.map((el) => fold(el, true)));
      await Promise.all(els.map((el, i) => drop(el, i * STAGGER_MS, true).then(() => clear(el))));
      await shut();
    },
    /** Take off what the pour left on these (once they're out of the list): a list that keys its rows by
        position reuses them, and they mustn't stay folded and faded. */
    settle(/** @type {HTMLElement[]} */ els) {
      els.forEach((el) => { el.getAnimations().forEach((a) => a.cancel()); clear(el); el.style.overflow = el.style.flexShrink = ""; });
      // the row that took the first's place has lost its divider for real now
      handing.forEach((a) => a.cancel());
      handing.clear();
    },
    /** Pull this one into the bin by hand, as a swipe does: to(px) as the pointer moves (how far it has been
        pulled toward its left end), then keep() to let it go in (resolves once it's in, its place closed and
        the lid shut) or back() to let it spring home (resolves once it's there). */
    grab(/** @type {HTMLElement} */ el) {
      show.set(1); lid.set(1);
      pending++;
      requestPaint();
      let finish = () => {};
      const d = begin(el, false, () => finish());
      d.pull = 0;
      const ended = () => new Promise((r) => { finish = () => r(undefined); });
      return {
        to(/** @type {number} */ px) { if (!d.ret) d.pull = Math.max(0, px); if (!raf) raf = requestAnimationFrame(tick); },
        async keep() {
          // the pour carries on from where the pointer left it: the moment of the timeline drained as far
          const k = clamp01(((d.pull ?? 0) - PULL_SLACK_PX) / d.shape.w);
          const ms = DRAIN_AT + DRAIN_MS * (1 - Math.cbrt(1 - k));
          d.start = performance.now() - ms;
          d.pull = null;
          if (reduced()) { d.start -= POUR_MS; el.style.opacity = "0"; }
          await Promise.all([ended(), wait(Math.max(0, DRAIN_AT + DRAIN_MS - ms)).then(() => fold(el, false))]);
          await shut();
        },
        async back() {
          d.ret = { from: d.pull ?? 0, start: performance.now() };
          await ended();
          clear(el);
          await shut();
        },
      };
    },
    /** The bin goes, back to nothing. */
    hide() { if (pending) return; show.set(0); lid.set(0); if (reduced()) show.jump(0); requestPaint(); },
  };
}
