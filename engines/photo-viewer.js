/*
  Photo Viewer: a photo pours out of its thumbnail, and is drawn back into it.

  Opening, the thumbnail swells, then a round blob of the photo lifts out of
  its slot on a thick neck of ink. The neck stretches as the blob travels,
  thinning toward the slot, and snaps half way, leaving a drop in the empty
  slot to show where it goes back to. The blob lands where the photo opens
  and floods out into it, tongues running ahead of its edge while it's fast
  and falling back in as it slows, so it settles as a clean, sharp frame.
  Closing, the photo gathers itself back into a blob, the neck reaches out of
  the drop for it, and it drips home along the neck, filling its slot back out
  into the thumbnail, which takes over with a pop the moment it's home:
  nothing lingers. Moving to another photo
  with one open, the open one gathers and drips home as the next pours out of
  its own slot.

  A photo can be held, too. Swiped sideways it goes with the finger, and past
  a point (or on a flick) it lets go: it's off home, and the next one pours
  out. Pulled down it shrinks in the hand and the grid comes back up round it,
  with the drop there in its slot, so you can see where letting go will send
  it. Short of that it springs back. With no photo that way it only gives a
  little, like something tied on. A finger going up is left to the page.

  Only the shapes are goo, never the photo: the photo is shown through a mask
  made of goo shapes (the blob, the flood and its tongues), so its edge goes
  liquid while the picture stays sharp, and once it's landed the mask is a
  plain rounded rect. The ink (the drop, the neck and a body just inside the
  photo for the neck to join) is a goo layer of its own under it.

  Markup (the shell renders it): the root holds the thumbnails, each
  [data-dl-photo] (its index) with an <img>, and a stage (.dl-photo-viewer-
  stage) that the photo opens over, holding a frame (.dl-photo-viewer-frame)
  whose box is where a photo may open to. The engine adds the flight layer.

  Options:
    index()        the photo open, or null
    src(i)         a photo's full-size source
    aspect(i)      its width over its height, if known (else read from the thumbnail)
    onStep(by)     swiped to the previous (-1) or the next (1)
    onClose()      pulled down and let go
*/

import { spring, reduced } from "../core/spring.js";
import { ensureGooFilter, GOO } from "../core/filter.js";
import { paintAttr } from "../core/paint.js";

const SVG = "http://www.w3.org/2000/svg";
const DROP_PX = 6;            // the drop left in the slot: big enough to see over a dimmed grid, small beside a thumbnail
const RADIUS_PX = 12;         // an open photo's corners
const BLOB = [26, 58, 0.2];   // the travelling blob's radius: at least, at most, and as a share of the open photo's short side
const NECK = 1.1;             // the neck's width where it meets the blob, as a share of the blob's radius: pulled goo, not a string
const NECK_SLOT = 2.6;        // and where it leaves the slot, as a share of the drop's
const INK_INSET_PX = 10;      // the ink body sits this far inside the photo, so none of it shows where the goo edge dips in
const TONGUES = 10;
const REACH_PX = 54;          // the most a tongue leads the flood's edge by
const FULL_SPEED = 3;         // the flood's speed (share per second) at which the tongues reach all the way
const SWELL_MS = 110;         // the thumbnail swells this long before the blob lets go of it: the anticipation

/* the blob lifts and travels in about half a second; the flood spreads a touch slower, so its tongues show */
const FLY = { stiffness: 140, damping: 19 };
const FLOOD = { stiffness: 110, damping: 19 };
/* closing: it gathers quicker than it spread, then is pulled home a little slower than it was thrown */
const GATHER = { stiffness: 160, damping: 22 };
const HOME = { stiffness: 120, damping: 18 };
const SWELL = { stiffness: 420, damping: 15 };    // a quick, springy bulge
const SWELL_KICK = 2.6;                            // peaks at about a tenth bigger
const DROP = { stiffness: 380, damping: 16 };     // the drop: underdamped, so it buds with a wobble
/* the neck holds while the blob lifts, then thins and snaps half way across */
const SNAP_FROM = 0.38, SNAP_AT = 0.7;
const FLOOD_FROM = 0.82;      // the flood starts as the blob arrives, not after it's stopped
const HOME_FROM = 0.42;       // closing, it heads home once it's gathered most of the way
const HOME_AT = 0.03;         // and it's home this close: the thumbnail takes over rather than wait out the spring's crawl

/* held: how far (as a share of the photo's own side) or how fast (px per ms) it has to go before it lets go */
const SWIPE_AT = 0.24, PULL_AT = 0.26, FLICK = 0.4;
const SLOP_PX = 5;            // it has to move this far before a press is a drag, not a tap: far enough to tell which way it's going
const GIVE_PX = 44;           // the most a photo gives where there's nowhere to go
const PULL_SHRINK = 0.34;     // pulled all the way down, it's this much smaller
const RETURN = { stiffness: 340, damping: 27 };   // let go too soon: back to its place, with a touch of give

/* the goo the mask is made of: soft enough for round tongues on a neck, tight enough that tongues don't join */
const MASK_GOO = { blur: 7, alpha: 22, bias: -9.5, crisp: false, region: [20, 20] };

const lerp = (a, b, t) => a + (b - a) * t;
const ramp = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const ease = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t), r: lerp(a.r, b.r, t) });
const round = (c, r) => ({ x: c.x - r, y: c.y - r, w: r * 2, h: r * 2, r });
const centre = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
const grow = (r, by) => ({ x: r.x - by, y: r.y - by, w: r.w + by * 2, h: r.h + by * 2, r: Math.max(0, r.r + by) });
const scale = (r, k) => grow(r, (Math.min(r.w, r.h) / 2) * (k - 1));
/* the further it's pulled the less it moves, and never past the most */
const give = (d) => Math.sign(d) * GIVE_PX * (1 - Math.exp(-Math.abs(d) / (GIVE_PX * 2.5)));
const el = (tag, attrs = {}) => {
  const n = document.createElementNS(SVG, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  return n;
};
const put = (n, r) => {
  paintAttr(n, "x", r.x.toFixed(1));
  paintAttr(n, "y", r.y.toFixed(1));
  paintAttr(n, "width", Math.max(0, r.w).toFixed(1));
  paintAttr(n, "height", Math.max(0, r.h).toFixed(1));
  paintAttr(n, "rx", Math.max(0, Math.min(r.r, r.w / 2, r.h / 2)).toFixed(1));
};
/* the same value on a new feel: a spring's feel is fixed when it's made */
const respring = (old, feel, to) => {
  const s = spring(old.x, feel);
  s.v = old.v;
  s.set(to);
  return s;
};
let uid = 0;

/**
 * @param {HTMLElement} root
 * @param {import("../core/mount.js").Scope} scope
 * @param {{ index: () => number | null, src: (i: number) => string, aspect?: (i: number) => number | undefined, onStep?: (by: number) => void, onClose?: () => void }} opts
 */
export function photoViewer(root, scope, { index, src, aspect = () => undefined, onStep, onClose }) {
  const stage = /** @type {HTMLElement} */ (root.querySelector(".dl-photo-viewer-stage"));
  const frame = /** @type {HTMLElement} */ (root.querySelector(".dl-photo-viewer-frame"));
  const id = `dl-pv-${++uid}`;

  /* the flight layer, over the scrim: the ink under the photos, the photos through their goo masks over it */
  const svg = scope.append(stage, el("svg", { class: "dl-photo-viewer-flight", "aria-hidden": "true" }), frame);
  const defs = svg.appendChild(el("defs"));
  const ink = svg.appendChild(el("g", { class: "dl-photo-viewer-goo", filter: ensureGooFilter("dl-photo-viewer-goo", GOO.seats) }));
  const pics = svg.appendChild(el("g"));
  const maskGoo = ensureGooFilter("dl-photo-viewer-pour", MASK_GOO);

  /** @type {Map<number, any>} */
  const panes = new Map();

  /* ---- where things are, relative to the stage ---- */
  const box = (/** @type {Element} */ n) => {
    const s = stage.getBoundingClientRect(), r = n.getBoundingClientRect();
    return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height };
  };
  const thumb = (i) => /** @type {HTMLElement | null} */ (root.querySelector(`[data-dl-photo="${i}"]`));
  const slot = (i) => {
    const t = thumb(i);
    if (!t) return round({ x: stage.clientWidth / 2, y: stage.clientHeight / 2 }, 0);
    return { ...box(t), r: parseFloat(getComputedStyle(t).borderTopLeftRadius) || 0 };
  };
  const ratio = (i) => {
    const known = aspect(i);
    if (known) return known;
    const img = thumb(i)?.querySelector("img");
    return img && img.naturalWidth ? img.naturalWidth / img.naturalHeight : 4 / 3;
  };
  /* open: as big as fits in the frame, its own shape, centred */
  const opened = (i) => {
    const f = box(frame), a = ratio(i);
    const w = Math.min(f.w, f.h * a), h = w / a;
    return { x: f.x + (f.w - w) / 2, y: f.y + (f.h - h) / 2, w, h, r: RADIUS_PX };
  };
  /* how far down it's been pulled, 0 to 1, and where that leaves it: off with the finger, and smaller the lower it goes */
  const pulled = (pane, o) => ramp(pane.y.x, 0, o.h * 0.9);
  const held = (pane) => {
    const o = opened(pane.i), k = 1 - PULL_SHRINK * pulled(pane, o), w = o.w * k, h = o.h * k;
    return { x: o.x + (o.w - w) / 2 + pane.x.x, y: o.y + (o.h - h) / 2 + pane.y.x, w, h, r: o.r };
  };
  const blobOf = (o) => Math.max(BLOB[0], Math.min(BLOB[1], Math.min(o.w, o.h) * BLOB[2]));

  /* ---- a photo in flight ---- */
  const make = (i) => {
    const m = `${id}-${i}-${Math.random().toString(36).slice(2, 7)}`;
    const mask = defs.appendChild(el("mask", { id: m, maskUnits: "userSpaceOnUse", x: "0", y: "0" }));
    const goo = mask.appendChild(el("g", { fill: "#fff", filter: maskGoo }));
    const n = {
      body: ink.appendChild(el("rect")),
      neck: ink.appendChild(el("path", { class: "dl-photo-viewer-neck" })),
      drop: ink.appendChild(el("circle", { r: "0" })),
      mask, goo,
      shape: goo.appendChild(el("rect")),
      pic: pics.appendChild(el("image", { preserveAspectRatio: "xMidYMid slice", mask: `url(#${m})` })),
      /* the tongues: a round head on a thinner neck, long and short by turns so neighbours never close a pocket */
      tongues: Array.from({ length: TONGUES }, (_, k) => ({
        a: (k / TONGUES) * Math.PI * 2 + (Math.random() - 0.5) * 0.5,
        lead: k % 2 ? 0.25 + Math.random() * 0.25 : 0.7 + Math.random() * 0.3,
        neck: goo.appendChild(el("line", { stroke: "#fff", "stroke-linecap": "round" })),
        head: goo.appendChild(el("circle", { r: "0" })),
      })),
    };
    /* it leaves as the thumbnail it was (already loaded, so it never blinks), and sharpens once the full size is in */
    const full = src(i), small = thumb(i)?.querySelector("img")?.currentSrc;
    n.pic.setAttribute("href", small || full);
    if (small && small !== full) {
      const pre = new Image();
      pre.onload = () => { if (scope.alive()) n.pic.setAttribute("href", full); };
      pre.src = full;
    }
    return n;
  };
  const drop = (pane) => {
    [pane.n.body, pane.n.neck, pane.n.drop, pane.n.mask, pane.n.pic].forEach((x) => x.remove());
    panes.delete(pane.i);
  };

  /* send photo i out of its slot, or turn it round if it was on its way home */
  const out = (i) => {
    let pane = panes.get(i);
    if (!pane) {
      pane = {
        i, way: "out", n: make(i), lift: performance.now() + (reduced() ? 0 : SWELL_MS),
        p: spring(0, FLY), f: spring(0, FLOOD), d: spring(0, DROP), s: spring(0, SWELL),
        x: spring(0, RETURN), y: spring(0, RETURN),   // how far it's been swiped or pulled out of its place
      };
      panes.set(i, pane);
      pane.s.kick(SWELL_KICK);
    } else {
      pane.lift = 0;                                      // turned round: no swell, it goes straight back out
      pane.x.set(0);
      pane.y.set(0);
    }
    pane.way = "out";
    pane.d.set(DROP_PX);
    thumb(i)?.setAttribute("data-out", "");
  };
  /* draw photo i back home */
  const back = (i) => {
    const pane = panes.get(i);
    if (!pane || pane.way !== "out") return;
    pane.way = "back";
    // it gathers where it was let go of, rather than going back to the middle first
    pane.x.jump(pane.x.x);
    pane.y.jump(pane.y.x);
    pane.f = respring(pane.f, GATHER, 0);
  };

  /* where a pane's shape is: out of the thumbnail into a round blob, across, then the flood */
  const shapeOf = (pane, o) => {
    const S = slot(pane.i), c0 = centre(S), c1 = centre(o), p = pane.p.x;
    const home = S;
    const blob = round({ x: lerp(c0.x, c1.x, p), y: lerp(c0.y, c1.y, p) }, blobOf(o));
    const r = scale(mix(home, blob, ease(ramp(p, 0, 0.32))), 1 + pane.s.x);
    return mix(r, o, ease(Math.max(0, Math.min(1, pane.f.x))));
  };

  /* ---- paint ---- */
  const paint = () => {
    const now = performance.now();
    for (const pane of [...panes.values()]) {
      const { n, d } = pane;
      // out: it lifts once the thumbnail has swelled, and floods as it arrives. Home: it sets off once it's gathered
      if (pane.way === "out" && pane.p.target !== 1 && now >= pane.lift) pane.p = respring(pane.p, FLY, 1);
      if (pane.way === "out" && pane.p.target === 1 && pane.p.x > FLOOD_FROM && pane.f.target !== 1) pane.f = respring(pane.f, FLOOD, 1);
      if (pane.way === "back" && pane.f.x < HOME_FROM && pane.p.target !== 0) pane.p = respring(pane.p, HOME, 0);
      // home: it's filled its slot back out, so the thumbnail takes over at once, with a pop
      if (pane.way === "back" && pane.p.target === 0 && pane.p.x < HOME_AT && pane.f.x < 0.02) {
        const t = thumb(pane.i);
        t?.removeAttribute("data-out");
        if (!reduced()) t?.animate([{ scale: 0.94 }, { scale: 1.03 }, { scale: 1 }], { duration: 360, easing: "cubic-bezier(.3,1.4,.5,1)" });
        drop(pane);
        continue;
      }
      // the drop melts into the blob as it comes home
      if (pane.way === "back" && pane.p.target === 0 && pane.d.target !== 0) pane.d.set(0);

      const S = slot(pane.i), c0 = centre(S), o = held(pane), low = pulled(pane, opened(pane.i));
      const r = shapeOf(pane, o), c = centre(r);

      // the flood's tongues: they lead its edge by how fast it's spreading or gathering
      const f = pane.f, flooding = f.x > 0.001 && f.x < 0.999;
      const reach = reduced() || !flooding ? 0
        : REACH_PX * (pane.way === "out" ? 1 : 0.6) * Math.min(1, Math.abs(f.v) / FULL_SPEED) * Math.min(1, f.x * 4, (1 - f.x) * 6 + 0.3);
      const head = Math.max(5, Math.min(13, Math.min(r.w, r.h) * 0.09));   // slim: drips running ahead, not lumps
      for (const t of n.tongues) {
        const dx = Math.cos(t.a), dy = Math.sin(t.a);
        const edge = Math.min(r.w / 2 / Math.max(1e-3, Math.abs(dx)), r.h / 2 / Math.max(1e-3, Math.abs(dy)));
        const tip = { x: c.x + dx * (edge + t.lead * reach - head * 0.4), y: c.y + dy * (edge + t.lead * reach - head * 0.4) };
        const on = reach > 0.5;
        paintAttr(t.head, "cx", tip.x.toFixed(1));
        paintAttr(t.head, "cy", tip.y.toFixed(1));
        paintAttr(t.head, "r", on ? head.toFixed(1) : "0");
        paintAttr(t.neck, "x1", (c.x + dx * edge * 0.6).toFixed(1));
        paintAttr(t.neck, "y1", (c.y + dy * edge * 0.6).toFixed(1));
        paintAttr(t.neck, "x2", tip.x.toFixed(1));
        paintAttr(t.neck, "y2", tip.y.toFixed(1));
        paintAttr(t.neck, "stroke-width", on ? (head * 1.1).toFixed(1) : "0");
      }
      put(n.shape, r);
      // landed and still: a plain rounded rect, so the edge is exact; anywhere else the edge is goo
      const still = pane.way === "out" && f.x > 0.999 && f.settled;
      n.goo.setAttribute("filter", still || reduced() ? "none" : maskGoo);
      paintAttr(n.mask, "width", String(stage.clientWidth));
      paintAttr(n.mask, "height", String(stage.clientHeight));
      // the picture: the shape grown by room for the tongues, by how far through the flood it is (never by its
      // speed, or the photo would breathe in and out as it gathers), so it grows and shrinks as one piece
      put(n.pic, grow(r, reduced() ? 0 : REACH_PX * Math.sin(Math.PI * Math.max(0, Math.min(1, f.x)))));

      // the ink: a body just inside the photo, the neck from the slot, and the drop
      put(n.body, grow(r, -Math.min(INK_INSET_PX, Math.min(r.w, r.h) / 2 - 0.5)));
      const share = reduced() ? 0
        : pane.way === "out" ? 1 - ramp(pane.p.x, SNAP_FROM, SNAP_AT)
        : ramp(1 - f.x, 1 - HOME_FROM - 0.25, 1 - HOME_FROM);   // closing: it reaches out of the drop as the photo gathers
      // a tapered neck, thin at the slot and full where it meets the blob; the further it stretches, the thinner it gets
      const len = Math.hypot(c.x - c0.x, c.y - c0.y);
      const wide = blobOf(o) * NECK * share * Math.max(0.4, 1 - len / 700), narrow = Math.min(wide, DROP_PX * NECK_SLOT * share);
      if (share > 0.01 && len > 1) {
        const nx = -(c.y - c0.y) / len, ny = (c.x - c0.x) / len;
        const pt = (q, w, s) => `${(q.x + nx * w * s).toFixed(1)},${(q.y + ny * w * s).toFixed(1)}`;
        paintAttr(n.neck, "d", `M${pt(c0, narrow / 2, 1)}L${pt(c, wide / 2, 1)}L${pt(c, wide / 2, -1)}L${pt(c0, narrow / 2, -1)}Z`);
      } else paintAttr(n.neck, "d", "");
      paintAttr(n.drop, "cx", c0.x.toFixed(1));
      paintAttr(n.drop, "cy", c0.y.toFixed(1));
      // the scrim hides its slot once the photo's full, so the drop goes with it, and is back as the photo gathers or is pulled down
      paintAttr(n.drop, "r", (Math.max(0, d.x) * (1 - Math.max(0, Math.min(1, f.x)) * (1 - Math.min(1, low * 3)))).toFixed(2));
    }
    // the dim over the rest follows the photo: in as the blob flies and floods, out as it gathers, never on its own
    let dim = 0;
    for (const q of panes.values()) dim = Math.max(dim, (q.way === "out" ? Math.max(q.f.x, q.p.x * 0.5) : q.f.x) * (1 - 0.7 * pulled(q, opened(q.i))));
    stage.style.setProperty("--dl-photo-viewer-scrim", Math.max(0, Math.min(1, dim)).toFixed(3));
    const shown = index(), pane = shown != null ? panes.get(shown) : null;
    if (pane && pane.way === "out" && pane.f.x > 0.92 && pane.y.x < 8) stage.setAttribute("data-landed", ""); else stage.removeAttribute("data-landed");
    if (!panes.size) stage.removeAttribute("data-busy"); else stage.setAttribute("data-busy", "");
    // the swell's wait isn't a spring: keep painting until every blob that's waiting has lifted
    if (scope.alive() && [...panes.values()].some((q) => q.way === "out" && q.p.target !== 1)) requestAnimationFrame(paint);
  };
  scope.frame(paint);
  scope.resize(stage, paint);

  /* ---- held: swiped sideways, or pulled down ---- */
  /** @type {{ pane: any, sx: number, sy: number, ox: number, oy: number, way: "" | "side" | "down", trail: { t: number, x: number, y: number }[] } | null} */
  let hold = null;
  let swallowClick = false;
  const grab = (x, y) => {
    const i = index(), pane = i != null ? panes.get(i) : null;
    swallowClick = false;
    hold = pane && pane.way === "out" ? { pane, sx: x, sy: y, ox: 0, oy: 0, way: "", trail: [] } : null;
  };
  /* follow the finger; true once the photo has it (until then, and for a finger going up, it's the page's) */
  const follow = (x, y) => {
    if (!hold) return false;
    const { pane } = hold, dx = x - hold.sx, dy = y - hold.sy;
    if (pane.way !== "out") { hold = null; return false; }
    if (!hold.way) {
      if (Math.hypot(dx, dy) <= SLOP_PX) return false;
      swallowClick = true;
      hold.way = Math.abs(dx) > Math.abs(dy) ? "side" : "down";
      if (hold.way === "down" && dy < 0) { hold = null; return false; }
      // from where it is, not where it was pressed: caught on its way back, it doesn't jump
      Object.assign(hold, { sx: x, sy: y, ox: pane.x.x, oy: pane.y.x });
      stage.setAttribute("data-dragging", "");
      return true;
    }
    hold.trail.push({ t: performance.now(), x, y });
    if (hold.trail.length > 12) hold.trail.shift();
    const mx = hold.ox + x - hold.sx, my = hold.oy + y - hold.sy;
    if (hold.way === "side") pane.x.jump(thumb(pane.i + (mx < 0 ? 1 : -1)) ? mx : give(mx));
    else { pane.x.jump(mx); pane.y.jump(my > 0 ? my : give(my)); }
    return true;
  };
  const letGo = (done) => {
    if (!hold) return;
    const { pane, way, trail } = hold;
    hold = null;
    stage.removeAttribute("data-dragging");
    if (!way || pane.way !== "out") return;
    // how fast it was going as it left the hand: over the last moment only, so a pause before letting go counts as still
    const now = performance.now(), last = trail[trail.length - 1], from = trail.find((q) => now - q.t < 90);
    const speed = (k) => (from && last.t > from.t ? (last[k] - from[k]) / (last.t - from.t) : 0);
    const o = opened(pane.i), x = pane.x.x, y = pane.y.x;
    // far enough, or flicked; but flicked back the other way is a change of mind
    const goes = (d, v, side, share) => d * v >= 0 ? Math.abs(d) > side * share || (Math.abs(d) > 10 && Math.abs(v) > FLICK) : Math.abs(d) > side * share && Math.abs(v) < FLICK / 2;
    const by = x < 0 ? 1 : -1;
    pane.x.set(0);
    pane.y.set(0);
    if (!done) return;
    if (way === "side" && thumb(pane.i + by) && goes(x, speed("x"), o.w, SWIPE_AT)) onStep?.(by);
    else if (way === "down" && y > 0 && goes(y, speed("y"), o.h, PULL_AT)) onClose?.();
  };

  // touch: the first few px say whose it is, since once the page has started scrolling it can't be taken back
  scope.on(stage, "touchstart", /** @type {EventListener} */ ((/** @type {TouchEvent} */ e) => {
    if (e.touches.length > 1) return letGo(false);   // a second finger is a pinch
    grab(e.touches[0].clientX, e.touches[0].clientY);
  }), { passive: true });
  scope.on(stage, "touchmove", /** @type {EventListener} */ ((/** @type {TouchEvent} */ e) => {
    if (follow(e.touches[0].clientX, e.touches[0].clientY) && e.cancelable) e.preventDefault();
  }), { passive: false });
  scope.on(stage, "touchend", () => letGo(true));
  scope.on(stage, "touchcancel", () => letGo(false));

  // the mouse (and a pen) can do the same
  let mouse = -1;
  scope.on(stage, "pointerdown", /** @type {EventListener} */ ((/** @type {PointerEvent} */ e) => {
    if (e.pointerType === "touch" || e.button !== 0) return;
    mouse = e.pointerId;
    grab(e.clientX, e.clientY);
  }));
  scope.on(window, "pointermove", /** @type {EventListener} */ ((/** @type {PointerEvent} */ e) => {
    if (e.pointerId === mouse) follow(e.clientX, e.clientY);
  }));
  for (const type of ["pointerup", "pointercancel"]) scope.on(window, type, /** @type {EventListener} */ ((/** @type {PointerEvent} */ e) => {
    if (e.pointerId !== mouse) return;
    mouse = -1;
    letGo(type === "pointerup");
  }));
  // the click that ends a drag isn't a click on whatever's under it
  scope.on(stage, "click", (e) => { if (swallowClick) { e.stopPropagation(); e.preventDefault(); swallowClick = false; } }, { capture: true });
  scope.defer(() => root.querySelectorAll("[data-out]").forEach((t) => t.removeAttribute("data-out")));

  /** Bring the engine in line with the index: send the new one out, draw the rest home. */
  function update() {
    const want = index();
    for (const pane of panes.values()) if (pane.i !== want) back(pane.i);
    if (want != null) out(want);
    paint();
  }
  update();
  return { update };
}
