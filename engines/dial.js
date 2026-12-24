/*
  Dial: a knob with stops, and each stop as something the marker has to let go of.

  The marker is a drop of ink riding in the dial's groove. Turn the dial and the
  marker doesn't just slide: it clings to its stop. Pull, and it stretches out
  of the stop on a neck that runs along the groove, the way a real detent
  resists before it clicks. Pull past halfway and it lets go: the share left at
  the old stop follows it a little way and melts, and the marker snaps into the next stop with a
  squash along the groove. Let go of the dial and the marker settles back into
  its stop. Picking a stop any other way (a tap on its label, the arrow keys)
  sends the marker round the ring to it, on the same neck from where it was.

  With fill on, the groove fills from the first stop up to the marker, in the
  same ink: the marker is the bead on its end, so the fill stretches and lets
  go with it. That's for amounts (a timer, a speed); modes leave it off.

  It always travels round the groove, never across the face: the marker's
  position is an angle, and the springs move the angle.

  The engine does the motion and the pointer; React keeps the value, the keys
  and the ARIA. A drag that crosses a stop calls onPick(i); update() plays a
  change that came from anywhere else.

    const { api } = mount(root, dial, { count: () => 5, index: () => at, onPick });
    api.update();

  Geometry is a share of the dial's size, so the CSS can size it with one
  variable: the groove's centreline sits at RING of the width from the centre.

  Options: prefix, count() → stops, index() → the current stop, sweep (degrees
  the stops spread over, centred on the top), start (where the first stop
  sits, if not centred: 0 and a sweep of 360 is a full ring from the top, a
  wind-up timer), disabled(), onPick(i) while dragging, onCommit() when a drag
  ends, focus (the element to focus on press), fill (fill the groove up to the
  marker), fillFrom (the stop the fill starts from: the first, or the middle
  one for a dial that goes both ways), firm(i) (a stop that holds on harder:
  every fifth minute, a mixer's 0), position() (a place between stops to show
  instead, a timer running down: the marker glides there and clings to
  nothing, and lands with a bounce when it's let go of), ghost() (a second,
  faint marker for where things are now, a room's temperature: while it's away
  from the marker, drops run along the groove from it into the marker).

  A full ring winds: turning past the top doesn't jump to the other end, it
  strains against the end, the way a timer's knob stops at its last minute.

  The marker's angle is also --dl-dial-turn on the root, every frame, so a
  knob drawn on the face can turn with it.
*/

import { spring, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { letGoShare } from "../core/lifecycle.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";

export const RING = 0.29;         // the groove's centreline, as a share of the dial's width from its centre
export const DOT = 0.032;         // the marker's radius, as a share of the width
const NECK = 0.62;                // the neck's width, as a share of the marker's diameter
export const FILL = 0.44;         // the fill's width, as a share of the marker's diameter: thinner, so the marker still reads as a bead
const PULL = 0.42;                // how far the marker follows a pull away from its stop: the rest is the detent holding it
const SQUASH_KICK = 5;
const TRAIL_DEG = 34;          // the furthest the melting share falls behind the marker: a long run drags a short tail, never a thread
const TRAVEL = { stiffness: 380, damping: 30 };   // quick round the groove, the slightest overshoot as it lands
const LET_GO = { stiffness: 150, damping: 22 };   // the old stop's share melting back, slower than the marker leaves
const CHASE = { stiffness: 140, damping: 24 };    // and following it round the groove as it melts, so a long run is a drop with a trail, not a thread
const SQUASH = { stiffness: 520, damping: 16 };   // a wobble on landing that settles in two
const HOLD = { stiffness: 380, damping: 26 };     // the stop's own share of the marker, budding as the marker arrives
/* a small drop: a tight blur, so the neck pinches rather than smears */
const DIAL_GOO = { blur: 2, alpha: 20, bias: -8, crisp: false, region: [20, 20] };

const FIRM = 0.8;                 // a firm stop lets go only this far towards the next (an ordinary one, at half way)
const LAND_KICK = 9;              // the bounce when a running marker comes to rest
const STRAIN_DEG = 24;            // how far past an end a full ring can be pulled, before the pull stops counting
const FLOW_EVERY_MS = 520;        // drops running from where things are to where they're set to
const FLOW_MS = 1100;
const FLOW_SHARE = 0.62;          // a running drop's size, as a share of the marker
const FLOWS = 3;

/** Where stop i (or a place between stops) sits, in degrees clockwise from the top. */
export function stopAngle(i, count, sweep = 270, start = -sweep / 2) {
  return count < 2 ? start : start + (i * sweep) / (count - 1);
}

/**
 * @typedef {object} DialOptions
 * @property {string} [prefix]
 * @property {() => number} [count]
 * @property {() => number} [index]
 * @property {number} [sweep]
 * @property {() => boolean} [disabled]
 * @property {(i: number) => void} [onPick]
 * @property {() => void} [onCommit]
 * @property {HTMLElement | null} [focus]
 * @property {boolean} [fill]
 * @property {number} [fillFrom]
 * @property {number} [start]
 * @property {(i: number) => boolean} [firm]
 * @property {() => number | null} [position]
 * @property {() => number | null} [ghost]
 */

/** @param {HTMLElement} root  @param {import("../core/mount.js").Scope} scope  @param {DialOptions} [options] */
export function dial(root, scope, {
  prefix = "dl-dial", count = () => 2, index = () => 0, sweep = 270, start = -sweep / 2, disabled = () => false,
  onPick = () => {}, onCommit = () => {}, focus = null, fill = false, fillFrom = 0,
  firm = () => false, position = () => null, ghost = () => null,
} = {}) {
  const ring = sweep >= 360;
  const goo = root.querySelector(`:scope > .${prefix}-goo`) || scope.append(root, (() => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", `${prefix}-goo`);
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `<g><path class="${prefix}-fill"/><path class="${prefix}-neck"/><path class="${prefix}-neck"/><circle class="${prefix}-tail" r="0"/>`
      + `<circle class="${prefix}-anchor" r="0"/>${`<circle class="${prefix}-flow" r="0"/>`.repeat(FLOWS)}<ellipse class="${prefix}-marker"/></g><circle class="${prefix}-ghost" r="0"/>`;
    return svg;
  })());
  const ink = goo.querySelector("g");
  scope.attr(ink, "filter", ensureGooFilter(`${prefix}-filter`, DIAL_GOO));
  const [tailNeck, holdNeck] = ink.querySelectorAll(`.${prefix}-neck`);
  const fillPath = ink.querySelector(`.${prefix}-fill`);
  const tail = ink.querySelector(`.${prefix}-tail`);
  const anchor = ink.querySelector(`.${prefix}-anchor`);
  const marker = ink.querySelector(`.${prefix}-marker`);
  const ghostDot = goo.querySelector(`.${prefix}-ghost`);
  const flowDots = [...ink.querySelectorAll(`.${prefix}-flow`)];

  let size = root.clientWidth || 200;
  const angleOf = (i) => stopAngle(i, count(), sweep, start);
  let at = index();
  const turn = spring(angleOf(at), TRAVEL);   // the marker's angle
  const tailR = spring(0, LET_GO);            // the share left at the stop it let go of
  const hold = spring(0, HOLD);               // the stop's share while the marker is pulled away from it
  const squash = spring(0, SQUASH);
  const tailAt = spring(turn.x, CHASE);       // where that share is: it chases the marker
  let dragging = false, pull = 0, running = false;
  /** @type {{ t: number }[]} */
  let flows = [];
  let flowClock = 0, flowing = false;

  const point = (deg) => {
    const a = (deg * Math.PI) / 180, r = RING * size;
    return { x: size / 2 + r * Math.sin(a), y: size / 2 - r * Math.cos(a) };
  };
  /* a neck along the groove from one angle to another, so the marker is seen to travel round the dial */
  const arc = (path, from, to, width) => {
    if (width <= 0.2 || Math.abs(to - from) < 0.5) { paintAttr(path, "d", ""); return; }
    // in two halves, so a whole ring (or more than half of one) still draws
    const a = point(from), m = point((from + to) / 2), b = point(to), r = RING * size, cw = to > from ? 1 : 0;
    const seg = (p) => `A${r.toFixed(2)} ${r.toFixed(2)} 0 0 ${cw} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
    paintAttr(path, "d", `M${a.x.toFixed(2)} ${a.y.toFixed(2)}${seg(m)}${seg(b)}`);
    paintAttr(path, "stroke-width", width.toFixed(2));
  };
  const placeAt = (f) => stopAngle(f, count(), sweep, start);

  function paint() {
    const dot = DOT * size, neckPx = 2 * dot * NECK;
    arc(fillPath, angleOf(fillFrom), turn.x, fill ? 2 * dot * FILL : 0);
    root.style.setProperty("--dl-dial-turn", `${turn.x.toFixed(2)}deg`);
    const m = point(turn.x), s = squash.x;
    paintAttr(marker, "cx", m.x.toFixed(2));
    paintAttr(marker, "cy", m.y.toFixed(2));
    // stretched along the groove, the way it moved, and flattened across it
    paintAttr(marker, "rx", (dot * (1 + s)).toFixed(2));
    paintAttr(marker, "ry", (dot * (1 - s * 0.6)).toFixed(2));
    paintAttr(marker, "transform", `rotate(${turn.x.toFixed(2)} ${m.x.toFixed(2)} ${m.y.toFixed(2)})`);

    const tr = dot * letGoShare(tailR.x / dot);
    const behind = Math.max(-TRAIL_DEG, Math.min(TRAIL_DEG, turn.x - tailAt.x));
    const tailDeg = turn.x - behind;
    const t = point(tailDeg);
    paintAttr(tail, "cx", t.x.toFixed(2));
    paintAttr(tail, "cy", t.y.toFixed(2));
    paintAttr(tail, "r", tr.toFixed(2));
    arc(tailNeck, tailDeg, turn.x, tr > 0.3 ? neckPx * Math.min(1, tr / dot) : 0);

    /* the stop holding on: its share stays put, and the neck to the marker thins as the pull stretches it */
    /* the stop only holds a marker that's within a pull of it: one still on its way there isn't held yet */
    const home = angleOf(at), gap = count() < 2 ? sweep : sweep / (count() - 1);
    const reach = gap * PULL * 0.5, off = Math.abs(turn.x - home);
    const near = Math.max(0, Math.min(1, 1 - (off - reach) / (gap * 0.15)));
    const hr = dot * 0.9 * Math.max(0, hold.x) * near;
    const h = point(home);
    paintAttr(anchor, "cx", h.x.toFixed(2));
    paintAttr(anchor, "cy", h.y.toFixed(2));
    paintAttr(anchor, "r", hr.toFixed(2));
    const stretch = Math.min(1, off / reach);
    arc(holdNeck, home, turn.x, hr > 0.3 ? neckPx * hold.x * near * (1 - 0.45 * stretch) : 0);

    /* where things are now: a faint marker of its own, out of the ink, and drops running from it into the marker */
    const g = ghost();
    const gp = point(g == null ? 0 : placeAt(g));
    paintAttr(ghostDot, "cx", gp.x.toFixed(2));
    paintAttr(ghostDot, "cy", gp.y.toFixed(2));
    paintAttr(ghostDot, "r", g == null ? "0" : (dot * 0.8).toFixed(2));
    flowDots.forEach((el, k) => {
      const f = flows[k];
      if (!f || g == null) { paintAttr(el, "r", "0"); return; }
      const e = f.t * f.t * (3 - 2 * f.t);              // eases out of where things are and into the marker
      const p = point(placeAt(g) + (turn.x - placeAt(g)) * e);
      paintAttr(el, "cx", p.x.toFixed(2));
      paintAttr(el, "cy", p.y.toFixed(2));
      paintAttr(el, "r", (dot * FLOW_SHARE * Math.min(1, f.t * 6)).toFixed(2));
    });
  }

  /* the drops run while where things are and where they're set to differ */
  function flow() {
    if (flowing || reduced()) { paint(); return; }   // under reduced motion: the faint marker, and no drops
    flowing = true;
    scope.animate((dt) => {
      const g = ghost();
      const apart = g != null && !running && Math.abs(placeAt(g) - angleOf(at)) > 2;
      flowClock += dt * 1000;
      if (apart && flowClock >= FLOW_EVERY_MS && flows.length < FLOWS) { flowClock = 0; flows.push({ t: 0 }); }
      flows.forEach((f) => { f.t += (dt * 1000) / FLOW_MS; });
      flows = flows.filter((f) => f.t < 1);
      paint();
      if (!apart && !flows.length) { flowing = false; return false; }
    });
  }
  scope.frame(paint);
  scope.attr(root, "data-mounted", "");
  scope.defer(() => root.style.removeProperty("--dl-dial-turn"));

  /** Snap to the current stop, no motion (first paint, a resize). */
  function place() {
    size = root.clientWidth || size;
    turn.jump(angleOf(at) + (dragging ? pull : 0));
    paint();
  }
  scope.resize(root, place);
  place();

  /** The marker lets go of where it is and travels round the groove to stop i. */
  function letGo(i) {
    tailAt.jump(turn.x);
    tailAt.set(angleOf(i));
    tailR.jump(DOT * size);
    tailR.set(0);
    at = i;
    squash.kick(SQUASH_KICK);
  }

  /* ---- the pointer: press anywhere on the dial to pick the nearest stop, then turn it ---- */
  let wound = 0;   // a ring's angle from its start, followed round so it can strain past either end
  const pointerAngle = (e, pressed = false) => {
    const r = root.getBoundingClientRect();
    const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    const deg = (Math.atan2(x, -y) * 180) / Math.PI;   // clockwise from the top, -180..180
    if (ring) {
      // the nearest way round to where it was: from the marker on a press, from the last move after that
      const was = pressed ? turn.x - start : wound;
      let rel = deg - start;
      rel += 360 * Math.round((was - rel) / 360);
      wound = Math.max(-STRAIN_DEG, Math.min(sweep + STRAIN_DEG, rel));
      return start + wound;
    }
    /* in the gap between the ends, take the nearer end */
    let rel = (((deg - start) % 360) + 360) % 360;
    if (rel > sweep) rel = rel - sweep < 360 - rel ? sweep : 0;
    return start + rel;
  };
  const nearest = (deg) => {
    const n = count();
    if (n < 2) return 0;
    return Math.max(0, Math.min(n - 1, Math.round(((deg - start) / sweep) * (n - 1))));
  };
  const follow = (deg) => {
    let i = nearest(deg);
    // a firm stop holds on further before it lets go
    const gap = sweep / Math.max(1, count() - 1);
    if (i !== at && firm(at) && Math.abs(deg - angleOf(at)) < gap * FIRM) i = at;
    if (i !== at) {
      letGo(i);
      hold.jump(0);
      onPick(i);
    }
    pull = (deg - angleOf(at)) * PULL;
    hold.set(1);
    turn.set(angleOf(at) + pull);
  };
  scope.on(root, "pointerdown", (/** @type {PointerEvent} */ e) => {
    if (disabled() || e.button !== 0) return;
    e.preventDefault();
    (focus ?? root).focus({ preventScroll: true });
    try { root.setPointerCapture(e.pointerId); } catch { /* a pointer that's already gone: the drag still follows it over the dial */ }
    dragging = true;
    root.setAttribute("data-dragging", "");
    root.setAttribute("data-pointer", "");   // focused by a press: no keyboard ring

    running = false;
    follow(pointerAngle(e, true));
  });
  scope.on(root, "pointermove", (/** @type {PointerEvent} */ e) => { if (dragging) follow(pointerAngle(e)); });
  const end = () => {
    if (!dragging) return;
    dragging = false;
    pull = 0;
    root.removeAttribute("data-dragging");
    hold.set(0);                    // the stop takes the marker back
    turn.set(angleOf(at));
    onCommit();
  };
/* a key, or focus leaving (and maybe coming back by Tab), brings the keyboard ring back */
  scope.on(root, "keydown", () => root.removeAttribute("data-pointer"));
  scope.on(root, "focusout", () => root.removeAttribute("data-pointer"));
  scope.on(root, "pointerup", end);
  scope.on(root, "pointercancel", end);
  scope.on(root, "lostpointercapture", end);

  return {
    /** The stop changed some other way (a key, a label, a controlled value): travel there round the groove. */
    update() {
      const p = position();
      // running: the marker glides to where it is between stops, clinging to none of them
      if (p != null && !dragging) {
        running = true;
        at = index();
        hold.set(0);
        turn.set(placeAt(p));
        if (ghost() != null) flow();
        return;
      }
      // and once it's let go of, it lands on its stop with a bounce
      if (running && p == null) {
        running = false;
        at = index();
        turn.set(angleOf(at));
        squash.kick(LAND_KICK);
        return;
      }
      if (ghost() != null) flow();
      const next = index();
      if (next === at) return;
      letGo(next);
      turn.set(angleOf(next) + (dragging ? pull : 0));
    },
    place,
  };
}
