/*
  Like Button: the heart gives your like to the total.

  Press it and the hollow heart closes up solid and wakes. It gets a face and an
  antenna with a drop on the end, lifts a little, and tosses the drop into the number. The
  number takes it in, and it's under the drop that the last digit changes, so
  the one it goes up by is seen to be yours. It looks at that for a moment,
  then shuts its eyes, draws its antenna in and is a plain solid heart again.
  The movements are small and none of them hurries.

  Sparkles go with it: round the heart once it's awake, then over the number as
  it takes the drop in. Each is a dot that draws out into a star and closes up
  again, one after another and never all at once. How many depends on where the
  heart is: none in a row of comments, where they'd be specks, a few on a post,
  and more and finer ones on a big heart (data-sparkles on the root). Taking a
  like back has none.

  Take the like back and the same drop wells up out of the number, which is one
  less without it, and flies home. The heart draws it in and is hollow again.

  There's one drop, and it's always somewhere: at home in the heart, on its way,
  or in the number. Change your mind while it's in the air and it turns round
  where it is, so pressing quickly never leaves two of them, or none.

  Without a number there's nobody to throw it to: the heart wags it and draws it
  back in.

  Everything's drawn in the heart's own units, 24 to its width, so it's the same
  at any size. The heart itself is drawn sharp. Only the antenna, the drop and
  what the drop does to the number go through the goo.

    const { api } = mount(root, likeButton, { liked: false, onArrive });
    api.set(true, "666");      // liked, and what the number will say
*/

import { spring, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { neck } from "../core/neck.js";
import { paintAttr } from "../core/paint.js";

/* in the heart's units, 24 across */
export const WALL = 1.7;          // how thick the hollow heart is
const SOLID = 9;                  // and thick enough that there's no hollow left
const HALF = 0.15;                // taking it back: it's still this much thicker until the drop is home
const GIVE = 0.88;                // how far it gives under a press
const FOOT = 20.8;                // the heart's lowest point, which stays put when it squashes
const ROOT = { x: 12, y: 7.6 };   // where the antenna comes out, just inside the dip
const STALK = 1.35;               // the antenna, this thick
const DROP = 2.9;                 // the drop
const BUD = 2.15;                 // the smaller one left on the antenna once the drop has gone
const TIP_Y = -3.6;               // how high the antenna stands
const WIND = 2.2;                 // it leans this far away before it throws
const HOP = 2.4;                  // the lift it throws from
const ARC = 5.5;                  // how far the drop rises on its way
const LETS_GO = 0.24;             // the antenna is pulled out this far along the way before it snaps
const PAD = [0.8, 2.2];           // the drop covers the digits it changes by this much, across and up

/* the moments of a like, ms after the press */
const CROUCH = 100, THROW = 370, HOP_MS = 560, LOOKS_BACK = 1340, SHUTS = 1580, SLEEPS = 1820;
const FLIGHT_MS = 580, HOME_MS = 500;
const SPREAD_MS = 130, SOAK_MS = 320, WELL_MS = 150, GATHER_MS = 110;

const BODY = { stiffness: 230, damping: 22 };     // squashing: it gives and comes back, hardly a wobble
const LIFT = { stiffness: 500, damping: 42 };     // keeps to the hop, without a jump if it's cut short
const TIP = { stiffness: 220, damping: 19 };      // the antenna trails what it's on
const FILL = { stiffness: 170, damping: 24 };
const FACE = { stiffness: 190, damping: 25 };

/* the sparkles: where each ends up, how far across it reaches from its middle, and when it comes (ms). Those round the heart
   go from its middle and are timed from the press. With a number they're mirrored if it's on the left, and keep out of the
   drop's way; on its own the heart has them on every side. Those over the number are in halves of the space the drop covers
   there, timed from the drop going in. A big heart has more of them and finer ones: the same few blown up would be clumsy */
const SPARKLES = {
  few: {
    heart: [[-14.4, -11, 3.1, 420], [-15.4, 3.8, 1.9, 640], [15.4, -11, 2.3, 860]],
    count: [[1.25, -1.3, 2.9, 40], [-0.95, -1.5, 1.9, 230]],
    alone: [[-14.4, -10.6, 2.9, 420], [15, -8.6, 2.1, 620], [14.2, 6.4, 2.6, 820], [-14.8, 5, 1.8, 1000]],
  },
  many: {
    heart: [[-14.6, -11, 2.2, 420], [-18, -4.4, 1.1, 540], [-15.4, 5, 1.6, 660], [-8.4, -15.8, 1.2, 780], [15.6, -11.4, 1.9, 880], [13.4, 8.4, 1.2, 1000]],
    count: [[1.35, -1.25, 2.1, 40], [-0.9, -1.5, 1.4, 180], [0.35, -2, 1, 320]],
    alone: [[-14.6, -11, 2.2, 420], [15.6, -10, 1.7, 540], [-18, -3.4, 1.1, 640], [14.4, 7, 2.1, 760], [-14, 7.4, 1.5, 860], [18.4, -1.4, 1, 960], [-7.6, -16, 1.2, 1060], [8.6, -15.6, 0.9, 1160]],
  },
};
const SPARK_MS = 780, DRIFT = 2.6;    // how long each lasts, and how far it floats out as it does

/* soft all over where the drop leaves and lands, in the heart's units */
const INK = { blur: 0.95, alpha: 20, bias: -7.6, crisp: true, region: [90, 90] };

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a, b, k) => a + (b - a) * k;
const arc = (t) => 4 * clamp(t) * (1 - clamp(t));

/* half a heart, foot to dip, as the points of its curves: as an icon, and puffed up when it's awake */
const PLAIN = [12, 20.8, 11.3, 20.8, 10.7, 20.4, 10.1, 19.95, 6.6, 17.4, 2.1, 13.7, 2.1, 8.75, 2.1, 5.65, 4.4, 3.2, 7.35, 3.2, 9.2, 3.2, 10.6, 4.1, 11.45, 5.35, 11.65, 5.65, 11.8, 5.75, 12, 5.75];
const PUFFED = [12, 20.8, 10.9, 20.8, 9.9, 20.4, 8.9, 19.75, 5, 17.2, 1.3, 13.6, 1.3, 8.8, 1.3, 5.3, 3.9, 2.7, 7.1, 2.7, 9.1, 2.7, 10.5, 3.6, 11.3, 4.75, 11.55, 5.1, 11.75, 5.25, 12, 5.25];

/** The heart's outline, from an icon (0) to puffed up (1). @param {number} [puff] */
export function heart(puff = 0) {
  const at = PLAIN.map((v, i) => mix(v, PUFFED[i], puff));
  const flip = at.map((v, i) => (i % 2 ? v : 24 - v)), n = at.length;
  const say = (v) => v.toFixed(2);
  let d = `M${say(at[0])} ${say(at[1])}`;
  for (let i = 2; i < n; i += 6) d += `C${at.slice(i, i + 6).map(say).join(" ")}`;
  // and back down the other side
  for (let i = n - 2; i > 0; i -= 6) d += `C${[flip[i - 2], flip[i - 1], flip[i - 4], flip[i - 3], flip[i - 6], flip[i - 5]].map(say).join(" ")}`;
  return `${d}Z`;
}

/** How much a heart this wide sparkles, unless it's told. @param {number} size px @returns {"none" | "few" | "many"} */
export const sparklesFor = (size) => (size < 20 ? "none" : size < 64 ? "few" : "many");

/** A sparkle at x, y: a round dot (0) drawn out into a four-pointed star (1), reaching r from its middle.
    @param {number} x @param {number} y @param {number} r @param {number} star @param {number} [turn] degrees */
export function sparkle(x, y, r, star, turn = 0) {
  const waist = r * mix(0.92, 0.13, star), a = turn * Math.PI / 180;
  const at = (far, k) => `${(x + Math.sin(a + k * Math.PI / 4) * far).toFixed(2)} ${(y - Math.cos(a + k * Math.PI / 4) * far).toFixed(2)}`;
  return `M${at(r, 0)}${[2, 4, 6, 8].map((k) => `Q${at(waist * Math.SQRT2, k - 1)} ${at(r, k)}`).join("")}Z`;
}

/** The characters that change between two numbers: from the first that differs, or all of it if none do.
    @param {string} a @param {string} b @returns {number} */
export function changesFrom(a, b) {
  if (a === b || a.length !== b.length) return 0;
  let i = 0;
  while (a[i] === b[i]) i++;
  return i;
}

/**
 * @param {HTMLElement} root
 * @param {import("../core/mount.js").Scope} scope
 * @param {{ prefix?: string, liked?: boolean, onArrive?: (there: boolean) => void }} [options]
 *   onArrive: the drop is in the number (true), or out of it (false): time for the number to change
 */
export function likeButton(root, scope, { prefix = "dl-like-button", liked = false, onArrive = () => {} } = {}) {
  const $ = (name) => /** @type {any} */ (root.querySelector(`.${prefix}-${name}`));
  const svg = /** @type {SVGSVGElement} */ ($("art")), body = $("body"), wall = $("wall"), edge = $("edge"), face = $("face"), goo = $("goo"), sparks = $("sparks");
  const [base, stalk, tip, drop] = /** @type {SVGElement[]} */ ([...goo.children]);
  const [leftEye, rightEye, mouth] = /** @type {SVGElement[]} */ ([...face.children]);
  goo.setAttribute("filter", ensureGooFilter(`${prefix}-filter`, INK));

  const fill = spring(liked ? 1 : 0, FILL), awake = spring(0, FACE), out = spring(0, FACE), bud = spring(0, FACE);
  const tall = spring(1, BODY), up = spring(0, LIFT), swell = spring(0, BODY), lid = spring(1, { stiffness: 380, damping: 38 });
  const look = spring(0, { stiffness: 130, damping: 21 }), tx = spring(ROOT.x, TIP), ty = spring(ROOT.y, TIP), taken = spring(0, BODY);

  let want = liked, pressed = false, hovered = false, clock = SLEEPS, running = false;
  /** @type {"home" | "air" | "in" | "number" | "out"} */
  let where = liked ? "number" : "home";
  const shine = spring(0, FACE);          // the sparkles go if you change your mind
  let sincePress = 1e4, sinceIn = 1e4;    // ms
  /** @type {{ heart: number[][], count: number[][] }} */
  let lit = { heart: [], count: [] };
  const showing = (list, since) => list.some((s) => since < s[3] + SPARK_MS);
  const sparkling = () => shine.x > 0.01 && (showing(lit.heart, sincePress) || showing(lit.count, sinceIn));
  /* which ones, for the like that's starting */
  function light() {
    const set = SPARKLES[root.dataset.sparkles ?? "few"];
    lit = !set ? { heart: [], count: [] } : $("count") ? set : { heart: set.alone, count: [] };
    sincePress = 0; sinceIn = 1e4; shine.jump(1);
  }
  let p = 0, part = 0, told = liked, next = "";
  const from = { x: 12, y: TIP_Y };
  let to = { x: 40, y: 12, w: 8, h: 12 }, side = 1;

  /* where the digits that change are, in the heart's units */
  function find() {
    const count = $("count"), text = count?.firstChild;
    if (!text || !text.length) return false;
    const box = svg.getBoundingClientRect(), u = box.width / 24, range = document.createRange();
    if (!u) return false;
    const now = text.data;
    range.setStart(text, Math.min(now.length - 1, changesFrom(now, next || now)));
    range.setEnd(text, now.length);
    const r = range.getBoundingClientRect(), high = parseFloat(getComputedStyle(count).fontSize) / u * 0.74;
    to = { x: (r.left + r.width / 2 - box.left) / u, y: (r.top + r.height / 2 - box.top) / u, w: r.width / u / 2 + PAD[0], h: high / 2 + PAD[1] };
    side = Math.sign(to.x - 12) || 1;
    return true;
  }

  /* its way there: most of the going across is early, so it comes down on its digit and not over the ones before it */
  const path = (p) => {
    const t = mix(p, p * p * (3 - 2 * p), 0.6);      // it eases off and eases in: tossed, not flung
    return { x: mix(from.x, to.x, 1 - Math.max(0, 1 - t) ** 1.9), y: mix(from.y, to.y, t * t * 0.55 + t * 0.45) - ARC * 4 * t * (1 - t) };
  };

  const tell = (there) => { if (told !== there) { told = there; onArrive(there); } };

  function step(dt) {
    const ms = dt * 1000, thrown = where !== "home";
    clock += ms; sincePress += ms; sinceIn += ms;
    if (want) {
      const t = clock, hop = (t - CROUCH) / HOP_MS;
      fill.set(1);
      up.set(arc(hop) * HOP);
      if (t < SLEEPS) {
        awake.set(t > CROUCH * 0.6 ? 1 : 0); out.set(t > CROUCH * 0.6 ? 1 : 0);
        bud.set(thrown ? BUD : DROP);
        look.set(t < THROW || t > LOOKS_BACK ? 0 : side);
        lid.set(t > SHUTS ? 0 : 1);
      } else { awake.set(0); out.set(0); look.set(0); }
      tall.set(pressed || t < CROUCH ? GIVE : hop < 0.7 ? 1.05 : hop < 1.25 ? 0.95 : 1);
    } else {
      up.set(0); awake.set(0); look.set(0);
      tall.set(pressed ? GIVE : 1);
      if (where === "home") { out.set(0); fill.set(0); } else fill.set(HALF);
    }
    // the antenna's tip: over the head, leaning away before the throw and after the drop once it's gone
    const lean = want && !thrown ? (clock > THROW * 0.55 ? -WIND * side : 0) + (clock > THROW + 60 ? Math.sin((clock - THROW) / 120) * 2 + WIND * side : 0) : side * 2.2;
    const topY = FOOT - (FOOT - ROOT.y) * tall.x - up.x;
    tx.set(mix(ROOT.x, 12 + lean, out.target)); ty.set(mix(topY, TIP_Y + (thrown ? 2.6 : 0) - up.x, out.target));

    // and the drop
    if (where === "home" && want && clock >= THROW && clock < SLEEPS && find()) {
      where = "air"; p = 0; from.x = tx.x; from.y = ty.x; bud.jump(0);
    } else if (where === "air") {
      p += want ? ms / FLIGHT_MS : -ms / HOME_MS;
      if (p >= 1) { p = 1; where = "in"; part = 0; }
      else if (p <= 0) { p = 0; where = "home"; tx.jump(from.x); ty.jump(from.y); bud.jump(DROP); out.jump(1); out.set(0); tall.kick(-1.6); }
    } else if (where === "in") {
      part += ms;
      if (part >= SPREAD_MS) tell(true);
      if (part >= SPREAD_MS && part - ms < SPREAD_MS) { taken.kick(5); sinceIn = 0; }
      if (part >= SPREAD_MS + SOAK_MS) where = "number";
    } else if (where === "number" && !want) {
      if (find()) { where = "out"; part = 0; } else { where = "home"; tell(false); }
    } else if (where === "out") {
      part += ms;
      if (part >= WELL_MS) tell(false);
      if (part >= WELL_MS + GATHER_MS) { where = "air"; p = 1; from.x = 12 + side * 1.5; from.y = TIP_Y + 1.5; }
    }
    const quiet = where === (want ? "number" : "home") || (want && where === "home" && clock > THROW);
    if (quiet && clock > SLEEPS + 200 && !sparkling()) { running = false; return false; }
  }

  function run() { if (!running) { running = true; scope.animate(step); } }

  const round = (el, x, y, r) => { paintAttr(el, "cx", x.toFixed(2)); paintAttr(el, "cy", y.toFixed(2)); paintAttr(el, "r", Math.max(0, r).toFixed(2)); };
  const pill = (x, y, w, h, turn = 0) => {
    paintAttr(drop, "x", (-w).toFixed(2)); paintAttr(drop, "y", (-h).toFixed(2));
    paintAttr(drop, "width", (w * 2).toFixed(2)); paintAttr(drop, "height", (h * 2).toFixed(2)); paintAttr(drop, "rx", Math.min(w, h).toFixed(2));
    paintAttr(drop, "transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${turn.toFixed(1)})`);
  };

  /* it's round as it comes and goes and a star in between, floating out and turning a little */
  function spark(x, y, awayX, awayY, r, t) {
    if (t <= 0 || t >= 1) return "";
    const big = t < 0.42 ? 1 - (1 - t / 0.42) ** 2 : (1 + Math.cos(Math.PI * (t - 0.42) / 0.58)) / 2, size = r * big * clamp(shine.x);
    const short = (1 - t) ** 2 * DRIFT, far = Math.hypot(awayX, awayY) || 1;
    return size < 0.2 ? "" : sparkle(x - awayX / far * short, y - awayY / far * short, size, clamp(big * 2.4 - 0.45), mix(-16, 10, t));
  }
  function sparkles() {
    let d = "";
    for (const [x, y, r, at] of lit.heart) d += spark(12 + x * side, 12 + y, x * side, y, r, (sincePress - at) / SPARK_MS);
    for (const [x, y, r, at] of lit.count) d += spark(to.x + x * to.w, to.y + y * to.h, x, y, r, (sinceIn - at) / SPARK_MS);
    return d;
  }

  function paint() {
    paintAttr(sparks, "d", sparkles());
    const high = tall.x * (1 + swell.x), wide = (1 + (1 - tall.x) * 0.62) * (1 + swell.x), a = clamp(awake.x);
    const d = heart(a);
    paintAttr(wall, "d", d); paintAttr(edge, "d", d);
    // it closes up from its wall inwards
    paintAttr(wall, "stroke-width", (2 * mix(WALL, SOLID, clamp(fill.x))).toFixed(2));
    paintAttr(body, "transform", `translate(12 ${(FOOT - up.x).toFixed(2)}) scale(${wide.toFixed(4)} ${high.toFixed(4)}) translate(-12 ${-FOOT})`);

    const awakeNow = a > 0.3 && fill.x > 0.8;
    paintAttr(face, "display", awakeNow ? "inline" : "none");
    if (awakeNow) {
      const open = a * mix(0.12, 1, clamp(lid.x)), at = look.x * 1.5, lift = out.x * 0.5;
      for (const [eye, x] of /** @type {[SVGElement, number][]} */ ([[leftEye, 8.75], [rightEye, 15.25]])) {
        const h = 3.5 * open, w = 2.1 * a;
        paintAttr(eye, "x", (x + at - w / 2).toFixed(2)); paintAttr(eye, "y", (9.7 - lift - h / 2).toFixed(2));
        paintAttr(eye, "width", w.toFixed(2)); paintAttr(eye, "height", h.toFixed(2)); paintAttr(eye, "rx", (Math.min(w, h) / 2).toFixed(2));
      }
      const m = 2 * a, my = 13 - lift;
      paintAttr(mouth, "d", `M${(12 + at - m).toFixed(2)} ${my.toFixed(2)}Q${(12 + at).toFixed(2)} ${(my + 1.9 * a).toFixed(2)} ${(12 + at + m).toFixed(2)} ${my.toFixed(2)}`);
      paintAttr(mouth, "opacity", clamp(a * 2 - 1).toFixed(2));
    }

    const o = clamp(out.x), air = where === "air", some = o > 0.02 || where === "in" || where === "out" || air;
    paintAttr(goo, "display", some ? "inline" : "none");
    if (some) {
      // hollow, it has only its wall to come out of
      const f = clamp(fill.x), root = { x: ROOT.x, y: FOOT - (FOOT - mix(6.7, ROOT.y, f)) * high - up.x };
      // it holds on to the drop for the first of the way, thinning till it snaps
      const pull = air && p < LETS_GO ? 1 - p / LETS_GO : 0;
      const { x, y } = path(p);
      const grown = clamp(o * 1.5);
      const end = pull > grown ? { x, y } : { x: tx.x, y: ty.x };
      round(base, root.x, root.y, mix(1.2, 2.6, f) * Math.max(o, pull));
      neck(/** @type {any} */ (stalk), root, end, STALK * Math.max(pull > 0 ? 0.85 + 0.15 * pull : 0, clamp(grown * 5)));
      round(tip, tx.x, ty.x, bud.x * grown);
      if (air) {
        // longer the faster it's going, and along the way it's going
        const on = path(p + 0.01), vx = (on.x - x) * 100, vy = (on.y - y) * 100, long = 1 + 0.2 * Math.min(1, Math.hypot(vx, vy) / 40);
        pill(x, y, DROP * long, DROP / long, Math.atan2(vy, vx) * 180 / Math.PI);
      } else if (where === "in") {
        const s = clamp(part / SPREAD_MS), k = clamp((part - SPREAD_MS) / SOAK_MS), left = 1 - k * k;
        pill(to.x, to.y, mix(DROP, to.w, s) * left, mix(DROP, to.h, s) * left);
      } else if (where === "out") {
        const s = clamp(part / WELL_MS), k = clamp((part - WELL_MS) / GATHER_MS), e = s * (2 - s);
        pill(to.x, to.y, mix(to.w, DROP, k) * e, mix(to.h, DROP, k) * e);
      } else pill(0, 0, 0, 0);
    }
    // it keeps its colour till the drop is home
    root.toggleAttribute("data-warm", want || where !== "home" || o > 0.3);
    const count = $("count");
    if (count) count.style.scale = Math.abs(taken.x) < 0.002 ? "" : `${(1 + taken.x * 0.16).toFixed(3)} ${(1 - taken.x * 0.2).toFixed(3)}`;
  }

  scope.frame(paint);
  scope.attr(root, "data-mounted", "");
  scope.defer(() => { root.removeAttribute("data-warm"); const c = $("count"); if (c) c.style.scale = ""; });

  const settle = () => {
    where = want ? "number" : "home"; clock = SLEEPS; p = 0;
    fill.jump(want ? 1 : 0); [awake, out, look, up, bud, swell, taken].forEach((s) => s.jump(0)); tall.jump(1);
    sincePress = sinceIn = 1e4; shine.jump(0);
    tell(want);
  };
  const sizes = () => swell.set(hovered && !pressed ? 0.07 : 0);
  /* it gives under the finger, and swells a little when the mouse is on it */
  const press = (on) => { pressed = on; if (!running) tall.set(on ? GIVE : 1); sizes(); };
  scope.on(root, "pointerdown", (e) => { if (/** @type {PointerEvent} */ (e).button === 0 && !(/** @type {any} */ (root).disabled)) press(true); });
  for (const type of ["pointerup", "pointercancel"]) scope.on(window, type, () => { if (pressed) press(false); });
  scope.on(root, "pointerenter", (e) => { hovered = /** @type {PointerEvent} */ (e).pointerType === "mouse"; sizes(); });
  scope.on(root, "pointerleave", () => { hovered = false; pressed = false; sizes(); });
  paint();

  return {
    /** Liked or not, and what the number will say once the drop is where it's going. @param {boolean} on @param {string} [text] */
    set(on, text = "") {
      if (on === want) return;
      want = on; next = text;
      if (reduced()) { settle(); return; }
      clock = 0; shine.set(on ? 1 : 0);
      if (on && !sparkling()) light();
      if (on) { lid.jump(1); if (where !== "home") clock = CROUCH; }
      else tall.kick(-1.8);
      run();
    },
  };
}
