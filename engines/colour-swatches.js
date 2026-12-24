/*
  Colour Swatches: the colour you pick pours out of its swatch into the thing
  it colours.

  Pick a swatch and its colour pulls out of it like a drop of paint: the drop
  stretches into a stream on a neck, narrow where it leaves the swatch and
  full at its head, and runs along a curve to the target (a T-shirt, a card,
  a wall), the way a window funnels into the Dock, the other way round. The
  head lands and splats: a few drops fly out ahead, and the new colour floods
  out after them over the old, its edge wobbling in lobes as it swallows
  them, until the whole target has changed; the stream drains into it as it
  goes. So the colour on the target is seen to come from the swatch.

  The engine draws the stream (a goo layer over the page, only while a pour
  is under way) and the flood (a goo layer it puts inside the target, under
  the target's own content). It also sets CSS variables on the target, for
  its background and for a target that would rather paint the flood itself:

    --<prefix>-from   the colour being covered
    --<prefix>-to     the colour flooding in
    --<prefix>-x, -y  where the drop landed, in px from the target's corner
    --<prefix>-r      how far the flood has spread, in px (0 when at rest)

  The target hears "<prefix>-land" the moment the drop lands (detail: the
  colour, and x and y in px from its corner) and "<prefix>-fill" when it's
  given a colour with no pour. A target without the class paints itself from
  those: a 3D model, say, that splashes the colour onto its own surface.

  The class .dl-colour-swatches-target (in the component's CSS) paints the
  colour that's there and keeps the flood layer under the target's content.

    const { api } = mount(root, colourSwatches, { prefix: "dl-colour-swatches" });
    api.fill(target, "#3b82f6");                     // say what it is now, with no pour
    api.pour(swatch, target, "#f43f5e", [0.5, 0.4]); // pour a pick into it, landing 40% down
*/

import { reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";

const TRAVEL_MS = 420;      // the head, from the swatch to where it lands
const TAIL_WAIT_MS = 110;   // the tail holds on to the swatch a moment, then lets go and follows
const TAIL_MS = 400;        // the tail's own run: slow to leave, then a rush, like the end of a genie
const SPLAT_MS = 240;       // the stream draining into the flood once the head lands
const FLOOD_MS = 900;       // the new colour spreading over the whole target, slow enough to see its edge wobble
const BEADS = 44;           // drops along the stream, close enough that the goo melts them into one line
const HEAD_PX = 10;         // the head's radius: full, a drop of paint
const TAIL_PX = 4.5;        // the tail's: a thread where it leaves the swatch
const SPLASH = 7;           // drops thrown ahead of the flood as the head splats
/* a stream of drops 6–18px across: blur enough that they melt into one line, cut hard so it keeps an edge */
const POUR_GOO = { blur: 3.4, alpha: 20, bias: -8.6, crisp: false, region: [20, 20] };
/* the flood: big shapes, a wide blur, so the lobes and the splash melt into one wobbling edge */
const FLOOD_GOO = { blur: 7, alpha: 24, bias: -11, crisp: false, region: [10, 10] };

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeIn = (t) => t * t * t;
const out = (t) => 1 - (1 - t) ** 3;

/** a point on the cubic from a to b that leaves a and enters b along their line apart, like paint poured from one to the other */
function along(a, b, u) {
  const dy = b.y - a.y;
  const c1 = { x: a.x, y: a.y + dy * 0.62 }, c2 = { x: b.x, y: b.y - dy * 0.38 };
  const v = 1 - u;
  return {
    x: v * v * v * a.x + 3 * v * v * u * c1.x + 3 * v * u * u * c2.x + u * u * u * b.x,
    y: v * v * v * a.y + 3 * v * v * u * c1.y + 3 * v * u * u * c2.y + u * u * u * b.y,
  };
}

/**
 * @param {HTMLElement} root  @param {import("../core/mount.js").Scope} scope
 * @param {{ prefix?: string }} [options]
 */
export function colourSwatches(root, scope, { prefix = "dl-colour-swatches" } = {}) {
  /** @type {SVGSVGElement | null} */
  let layer = null;
  /** @type {SVGGElement | null} */
  let ink = null;
  /** @typedef {{ swatch: HTMLElement, target: HTMLElement, colour: string, at: [number, number], t0: number | null,
   *   base: SVGCircleElement, beads: SVGCircleElement[], span: SVGRectElement, landed: boolean,
   *   flood: SVGCircleElement[], splash: SVGCircleElement[] }} Pour */
  /** @type {Pour | null} */
  let pour = null;

  const vars = (target, o) => { for (const k in o) target.style.setProperty(`--${prefix}-${k}`, o[k]); };

  /* the stream is drawn over the whole page, only while one is under way */
  function ensureLayer() {
    if (layer) return;
    layer = document.createElementNS(NS, "svg");
    layer.setAttribute("class", `${prefix}-pour`);
    layer.setAttribute("aria-hidden", "true");
    Object.assign(layer.style, { position: "fixed", inset: "0", width: "100vw", height: "100vh", overflow: "visible", pointerEvents: "none", zIndex: "2147483000" });
    ink = document.createElementNS(NS, "g");
    ink.setAttribute("filter", ensureGooFilter(`${prefix}-pour-filter`, POUR_GOO));
    layer.append(ink);
    scope.append(document.body, layer);
  }

  /* the flood is drawn in the target, under its content, so a shirt's shading and a card's text sit over it */
  function floodLayer(target) {
    let svg = target.querySelector(`:scope > .${prefix}-flood`);
    if (!svg) {
      svg = document.createElementNS(NS, "svg");
      svg.setAttribute("class", `${prefix}-flood`);
      svg.setAttribute("aria-hidden", "true");
      /* clipped to the target, round corners and all, so the flood never spills past its edge */
      Object.assign(svg.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none", zIndex: "-1",
        clipPath: `inset(0 round ${getComputedStyle(target).borderRadius})` });
      const g = document.createElementNS(NS, "g");
      g.setAttribute("filter", ensureGooFilter(`${prefix}-flood-filter`, FLOOD_GOO));
      svg.append(g);
      scope.append(target, svg, target.firstChild);
    }
    return svg.firstChild;
  }

  /** the pour under way ends now: its colour is the target's, and its stream goes */
  function finish() {
    if (!pour) return;
    vars(pour.target, { from: pour.colour, to: pour.colour, r: "0px" });
    pour.target.removeAttribute("data-pouring");
    pour.base.remove();
    pour.span.remove();
    pour.beads.forEach((b) => b.remove());
    pour.flood.forEach((c) => c.remove());
    pour.splash.forEach((c) => c.remove());
    pour = null;
  }
  scope.defer(finish);

  const centre = (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: Math.min(r.width, r.height) / 2 };
  };

  /* one frame of the pour; it stops itself once the pour is done */
  function step(_, now) {
    const p = pour;
    if (!p) return false;
    p.t0 ??= now;
    const ms = now - p.t0;
    const a = centre(p.swatch), box = p.target.getBoundingClientRect();
    const b = { x: box.left + box.width * p.at[0], y: box.top + box.height * p.at[1] };

    /* the stream: the head runs on ahead, the tail holds on to the swatch, then rushes after it */
    const head = inOut(clamp01(ms / TRAVEL_MS));
    const tail = easeIn(clamp01((ms - TAIL_WAIT_MS) / TAIL_MS));
    const drain = 1 - clamp01((ms - TRAVEL_MS) / SPLAT_MS);   // shrinks into the flood once it's landed
    p.beads.forEach((bead, i) => {
      const k = i / (BEADS - 1);
      const q = along(a, b, tail + (head - tail) * k);
      const r = (TAIL_PX + (HEAD_PX - TAIL_PX) * k ** 1.4) * Math.min(1, 0.4 + ms / 120) * drain;
      paintAttr(bead, "cx", q.x.toFixed(2));
      paintAttr(bead, "cy", q.y.toFixed(2));
      paintAttr(bead, "r", Math.max(0, r).toFixed(2));
    });
    /* a clear box round the swatch and the target, so the goo's area holds still while the stream stretches
       (an area that follows a fast-changing shape can drop a frame) */
    const x0 = Math.min(a.x - a.r, box.left), y0 = Math.min(a.y - a.r, box.top);
    paintAttr(p.span, "x", (x0 - 24).toFixed(1));
    paintAttr(p.span, "y", (y0 - 24).toFixed(1));
    paintAttr(p.span, "width", (Math.max(a.x + a.r, box.right) - x0 + 48).toFixed(1));
    paintAttr(p.span, "height", (Math.max(a.y + a.r, box.bottom) - y0 + 48).toFixed(1));

    /* the swatch's own drop, under the stream's root, so the stream necks out of the colour and lets go of it */
    paintAttr(p.base, "cx", a.x.toFixed(2));
    paintAttr(p.base, "cy", a.y.toFixed(2));
    paintAttr(p.base, "r", Math.max(0, a.r - 0.5).toFixed(2));

    /* the flood: from the landing, out past the farthest corner */
    if (ms >= TRAVEL_MS) {
      const x = b.x - box.left, y = b.y - box.top;
      const far = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y));
      if (!p.landed) {
        p.landed = true;
        vars(p.target, { x: `${x.toFixed(1)}px`, y: `${y.toFixed(1)}px` });
        p.target.dispatchEvent(new CustomEvent(`${prefix}-land`, { bubbles: true, detail: { colour: p.colour, x, y } }));
      }
      const g = clamp01((ms - TRAVEL_MS) / FLOOD_MS), f = 1 - (1 - g) ** 2;   // eases out gently, so the spread stays in view
      const R = HEAD_PX + (far * 1.2 - HEAD_PX) * f;   // past the far corner, so the wobbling edge clears it
      vars(p.target, { r: `${R.toFixed(1)}px` });
      /* the body of the flood: a ring of lobes round the landing, turning a little, so its edge wobbles as it spreads */
      p.flood.forEach((c, i) => {
        const th = (i / p.flood.length) * Math.PI * 2 + g * 1.4;
        const d = i === 0 ? 0 : R * (0.22 + 0.1 * ((i * 0.618) % 1));   // uneven, so the edge isn't a circle
        paintAttr(c, "cx", (x + Math.cos(th) * d).toFixed(1));
        paintAttr(c, "cy", (y + Math.sin(th) * d).toFixed(1));
        paintAttr(c, "r", (i === 0 ? R * 0.84 : R * (0.66 + 0.1 * ((i * 0.381) % 1))).toFixed(1));
      });
      /* the splash: drops thrown out ahead as the head lands, then swallowed as the flood catches up */
      const throwOut = out(clamp01(g * 3));   // the drops fly fast, then the flood takes its time catching them
      p.splash.forEach((c, i) => {
        const th = i * 2.39996 + 0.6;                    // the golden angle, so they fall unevenly, like a real splash
        const reach = far * (0.42 + 0.4 * ((i * 0.618) % 1)) * throwOut;
        paintAttr(c, "cx", (x + Math.cos(th) * reach).toFixed(1));
        paintAttr(c, "cy", (y + Math.sin(th) * reach).toFixed(1));
        paintAttr(c, "r", ((5 + 7 * ((i * 0.381) % 1)) * Math.min(1, g * 8) * (1 + 1.5 * f)).toFixed(1));
      });
    }
    if (ms >= TRAVEL_MS + Math.max(FLOOD_MS, SPLAT_MS)) { finish(); return false; }
    return true;
  }

  return {
    /** Say what colour the target is now, with no pour (on mount, or a change made elsewhere). */
    fill(target, colour) {
      if (pour?.target === target) finish();
      vars(target, { from: colour, to: colour, r: "0px" });
      target.dispatchEvent(new CustomEvent(`${prefix}-fill`, { bubbles: true, detail: { colour } }));
    },

    /**
     * Pour a picked colour from its swatch into the target.
     * @param {HTMLElement} swatch  @param {HTMLElement} target  @param {string} colour
     * @param {[number, number]} [at]  where it lands, as fractions of the target's width and height
     */
    pour(swatch, target, colour, at = [0.5, 0.5]) {
      /* a pick while one is still pouring: that one lands at once, and this one pours over it */
      finish();
      if (reduced() || !scope.alive()) { this.fill(target, colour); return; }
      vars(target, { to: colour, r: "0px" });
      target.setAttribute("data-pouring", "");
      ensureLayer();
      const make = (into = ink) => {
        const c = document.createElementNS(NS, "circle");
        c.style.fill = colour;
        paintAttr(c, "r", "0");
        into.append(c);
        return c;
      };
      /* the flood is drawn here only for a target that asks for it; any other paints its own */
      const pool = target.classList.contains(`${prefix}-target`) ? floodLayer(target) : null;
      const span = document.createElementNS(NS, "rect");
      paintAttr(span, "fill", "none");
      ink.append(span);
      pour = {
        swatch, target, colour, at, t0: null, base: make(), beads: Array.from({ length: BEADS }, () => make()), span, landed: false,
        flood: pool ? Array.from({ length: 6 }, () => make(pool)) : [], splash: pool ? Array.from({ length: SPLASH }, () => make(pool)) : [],
      };
      scope.animate(step);
    },
  };
}
