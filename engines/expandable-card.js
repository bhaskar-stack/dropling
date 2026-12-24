/*
  Expandable Card: a card pours out of its place in the list into its detail,
  and is drawn back into it.

  Photo Viewer's pour, for content. Opening, the card swells and its face
  melts away, then its surface lifts out of the slot as a round blob on a
  thick neck, turning to ink as it goes. The neck stretches, thins toward the
  slot and snaps half way, leaving a drop in the empty slot to show where it
  goes back to. The blob lands and floods out into the detail panel, tongues
  running ahead of its edge while it's fast, and pales back to the card's
  surface as it spreads, so it settles as a plain panel, and the detail comes
  up in it. Closing, the detail sinks, the panel gathers back into an ink
  blob, the neck reaches out of the drop for it, and it drips home, filling
  its slot back out as the card it was, which takes over with a pop.

  Ink means it's moving: the blob, the neck and the drop are the accent's ink,
  the card and the panel at rest are their surface (a card may have its own,
  such as an event's tint: it leaves as it and comes home as it). All of it is one goo shape,
  so the neck pulls out of the blob and the blob out of the slot; once it's
  landed and still the goo comes off and the panel is a plain rounded rect.

  Markup (the shell renders it): the root holds the cards, each [data-dl-card]
  (its index), and a stage (.dl-expandable-card-stage) over the root's box,
  holding the panel (.dl-expandable-card-panel), whose box is where a card
  opens to and which holds its detail. The engine adds the flight layer under
  the panel, and drives the panel's reveal (--dl-expandable-card-reveal) and
  its clip, so the detail only shows inside the goo.

  Options:
    index()        the card open, or null
*/

import { spring, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { paintAttr } from "../core/paint.js";

const SVG = "http://www.w3.org/2000/svg";
const DROP_PX = 6;            // the drop left in the slot
const BLOB = [24, 46, 0.16];  // the travelling blob's radius: at least, at most, and as a share of the panel's short side
const NECK = 1.1;             // the neck's width where it meets the blob, as a share of the blob's radius
const NECK_SLOT = 2.6;        // and where it leaves the slot, as a share of the drop's
const TONGUES = 10;
const REACH_PX = 42;          // the most a tongue leads the flood's edge by
const FULL_SPEED = 3;         // the flood's speed (share per second) at which the tongues reach all the way
const SWELL_MS = 110;         // the card swells this long before the blob lets go of it

const FLY = { stiffness: 140, damping: 19 };
const FLOOD = { stiffness: 110, damping: 19 };
const GATHER = { stiffness: 170, damping: 22 };
const HOME = { stiffness: 120, damping: 18 };
const SWELL = { stiffness: 420, damping: 15 };
const SWELL_KICK = 2;         // a card is bigger than a thumbnail: a smaller bulge reads the same
const DROP = { stiffness: 380, damping: 16 };
const SNAP_FROM = 0.38, SNAP_AT = 0.7;
const FLOOD_FROM = 0.82;
const HOME_FROM = 0.42;
const HOME_AT = 0.03;
/* the detail comes up late in the flood, once there's room for it, and sinks early as it gathers */
const REVEAL_OUT = [0.6, 0.97], REVEAL_BACK = [0.72, 1];
const PALE = [0.04, 0.42];    // the share of the flood over which the ink pales to the surface

/* soft all over, so the neck is pulled goo; tight enough that tongues don't join */
const POUR_GOO = { blur: 7, alpha: 22, bias: -9.5, crisp: false, region: [50, 50] };   // room past a small blob for its blur, or its edge is cut straight

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (t) => Math.max(0, Math.min(1, t));
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const ease = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t), r: lerp(a.r, b.r, t) });
const round = (c, r) => ({ x: c.x - r, y: c.y - r, w: r * 2, h: r * 2, r });
const centre = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
const grow = (r, by) => ({ x: r.x - by, y: r.y - by, w: r.w + by * 2, h: r.h + by * 2, r: Math.max(0, r.r + by) });
const scale = (r, k) => grow(r, (Math.min(r.w, r.h) / 2) * (k - 1));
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
const respring = (old, feel, to) => {
  const s = spring(old.x, feel);
  s.v = old.v;
  s.set(to);
  return s;
};

/**
 * @param {HTMLElement} root
 * @param {import("../core/mount.js").Scope} scope
 * @param {{ index: () => number | null }} opts
 */
export function expandableCard(root, scope, { index }) {
  const stage = /** @type {HTMLElement} */ (root.querySelector(".dl-expandable-card-stage"));
  const panel = /** @type {HTMLElement} */ (root.querySelector(".dl-expandable-card-panel"));
  const svg = scope.append(stage, el("svg", { class: "dl-expandable-card-flight", "aria-hidden": "true" }), panel);
  const goo = ensureGooFilter("dl-expandable-card-pour", POUR_GOO);

  /** @type {Map<number, any>} */
  const panes = new Map();

  const box = (/** @type {Element} */ n) => {
    const s = stage.getBoundingClientRect(), r = n.getBoundingClientRect();
    return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height };
  };
  const card = (i) => /** @type {HTMLElement | null} */ (root.querySelector(`[data-dl-card="${i}"]`));
  const corners = (n) => parseFloat(getComputedStyle(n).borderTopLeftRadius) || 0;
  const slot = (i) => {
    const c = card(i);
    if (!c) return round({ x: stage.clientWidth / 2, y: stage.clientHeight / 2 }, 0);
    return { ...box(c), r: corners(c) };
  };
  const opened = () => ({ ...box(panel), r: corners(panel) });
  /* a card can have a surface of its own (set on it, or its list item), which the pour leaves from and comes home to */
  const surfaceOf = (i) => {
    const c = card(i);
    return (c && getComputedStyle(c).getPropertyValue("--dl-expandable-card-surface").trim()) || "var(--dl-expandable-card-surface)";
  };
  const blobOf = (o) => Math.max(BLOB[0], Math.min(BLOB[1], Math.min(o.w, o.h) * BLOB[2]));

  /* ---- a card in flight: one goo group, the surface (and its tongues) in the pour's colour, the neck and drop in ink ---- */
  const make = () => {
    const g = svg.appendChild(el("g", { filter: goo }));
    return {
      g,
      neck: g.appendChild(el("path", { class: "dl-expandable-card-ink" })),
      drop: g.appendChild(el("circle", { class: "dl-expandable-card-ink", r: "0" })),
      shape: g.appendChild(el("rect")),
      tongues: Array.from({ length: TONGUES }, (_, k) => ({
        a: (k / TONGUES) * Math.PI * 2 + (Math.random() - 0.5) * 0.5,
        lead: k % 2 ? 0.25 + Math.random() * 0.25 : 0.7 + Math.random() * 0.3,
        neck: g.appendChild(el("line", { "stroke-linecap": "round" })),
        head: g.appendChild(el("circle", { r: "0" })),
      })),
    };
  };
  const drop = (pane) => {
    pane.n.g.remove();
    panes.delete(pane.i);
  };

  const out = (i) => {
    let pane = panes.get(i);
    if (!pane) {
      pane = {
        i, way: "out", n: make(), lift: performance.now() + (reduced() ? 0 : SWELL_MS), home: surfaceOf(i),
        p: spring(0, FLY), f: spring(0, FLOOD), d: spring(0, DROP), s: spring(0, SWELL),
      };
      panes.set(i, pane);
      pane.s.kick(SWELL_KICK);
    } else {
      pane.lift = 0;
    }
    pane.way = "out";
    pane.d.set(DROP_PX);
    card(i)?.setAttribute("data-out", "");
  };
  const back = (i) => {
    const pane = panes.get(i);
    if (!pane || pane.way !== "out") return;
    pane.way = "back";
    pane.f = respring(pane.f, GATHER, 0);
  };

  const shapeOf = (pane, o) => {
    const S = slot(pane.i), c0 = centre(S), c1 = centre(o), p = pane.p.x;
    const blob = round({ x: lerp(c0.x, c1.x, p), y: lerp(c0.y, c1.y, p) }, blobOf(o));
    const r = scale(mix(S, blob, ease(ramp(p, 0, 0.32))), 1 + pane.s.x);
    return mix(r, o, ease(clamp(pane.f.x)));
  };

  const paint = () => {
    const now = performance.now();
    const o = opened();
    for (const pane of [...panes.values()]) {
      const { n, d, f } = pane;
      if (pane.way === "out" && pane.p.target !== 1 && now >= pane.lift) pane.p = respring(pane.p, FLY, 1);
      if (pane.way === "out" && pane.p.target === 1 && pane.p.x > FLOOD_FROM && pane.f.target !== 1) pane.f = respring(pane.f, FLOOD, 1);
      if (pane.way === "back" && pane.f.x < HOME_FROM && pane.p.target !== 0) pane.p = respring(pane.p, HOME, 0);
      // home: it's filled its slot back out as the card, so the card takes over at once, with a pop
      if (pane.way === "back" && pane.p.target === 0 && pane.p.x < HOME_AT && pane.f.x < 0.02) {
        const c = card(pane.i);
        c?.removeAttribute("data-out");
        if (!reduced()) c?.animate([{ scale: 0.97 }, { scale: 1.015 }, { scale: 1 }], { duration: 360, easing: "cubic-bezier(.3,1.4,.5,1)" });
        drop(pane);
        continue;
      }
      if (pane.way === "back" && pane.p.target === 0 && pane.d.target !== 0) pane.d.set(0);

      const S = slot(pane.i), c0 = centre(S);
      const r = shapeOf(pane, o), c = centre(r);
      const fx = clamp(pane.f.x);

      // ink while it's moving: it inks up as it rounds off the slot, and pales back to a surface early in the flood (and
      // as it fills its slot), so the panel spreads as a surface, never a wash of half ink
      const ink = reduced() ? 0 : ease(ramp(pane.p.x, 0, 0.32)) * (1 - ease(ramp(fx, PALE[0], PALE[1])));
      // what it pales to: the card's own surface near its slot (a tinted event, say), the panel's once it's out
      const base = pane.p.x > 0.5 ? "var(--dl-expandable-card-surface)" : pane.home;
      n.g.style.fill = `color-mix(in srgb, var(--dl-expandable-card-ink) ${(ink * 100).toFixed(1)}%, ${base})`;
      n.g.style.stroke = n.g.style.fill;

      const flooding = pane.f.x > 0.001 && pane.f.x < 0.999;
      const reach = reduced() || !flooding ? 0
        : REACH_PX * (pane.way === "out" ? 1 : 0.6) * Math.min(1, Math.abs(f.v) / FULL_SPEED) * Math.min(1, fx * 4, (1 - fx) * 6 + 0.3);
      const head = Math.max(5, Math.min(12, Math.min(r.w, r.h) * 0.08));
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
      // landed and still: a plain rounded rect, so the panel's edge is exact; at home before the hand-over, the card's
      const still = (pane.way === "out" && pane.f.x > 0.999 && f.settled) || (pane.p.x < 0.001 && pane.f.x < 0.001);
      n.g.setAttribute("filter", still || reduced() ? "none" : goo);

      const share = reduced() ? 0
        : pane.way === "out" ? 1 - ramp(pane.p.x, SNAP_FROM, SNAP_AT)
        : ramp(1 - fx, 1 - HOME_FROM - 0.25, 1 - HOME_FROM);
      const len = Math.hypot(c.x - c0.x, c.y - c0.y);
      const wide = blobOf(o) * NECK * share * Math.max(0.4, 1 - len / 700), narrow = Math.min(wide, DROP_PX * NECK_SLOT * share);
      if (share > 0.01 && len > 1) {
        const nx = -(c.y - c0.y) / len, ny = (c.x - c0.x) / len;
        const pt = (q, w, s) => `${(q.x + nx * w * s).toFixed(1)},${(q.y + ny * w * s).toFixed(1)}`;
        paintAttr(n.neck, "d", `M${pt(c0, narrow / 2, 1)}L${pt(c, wide / 2, 1)}L${pt(c, wide / 2, -1)}L${pt(c0, narrow / 2, -1)}Z`);
      } else paintAttr(n.neck, "d", "");
      paintAttr(n.drop, "cx", c0.x.toFixed(1));
      paintAttr(n.drop, "cy", c0.y.toFixed(1));
      paintAttr(n.drop, "r", Math.max(0, d.x).toFixed(2));
      pane.r = r;
    }

    // the panel's detail follows the card it belongs to: the one open, else the one on its way home
    const shown = index();
    let lead = shown != null ? panes.get(shown) : null;
    if (!lead) for (const q of panes.values()) if (!lead || q.f.x > lead.f.x) lead = q;
    const fx = lead ? clamp(lead.f.x) : 0;
    const reveal = !lead ? 0 : reduced() ? (lead.way === "out" ? 1 : 0)
      : lead.way === "out" ? ease(ramp(fx, REVEAL_OUT[0], REVEAL_OUT[1])) : ease(ramp(fx, REVEAL_BACK[0], REVEAL_BACK[1]));
    panel.style.setProperty("--dl-expandable-card-reveal", reveal.toFixed(3));
    // the detail shows only inside the goo, never past its edge
    if (lead?.r && reveal < 1) {
      const r = lead.r, inset = (v) => `${Math.max(0, v).toFixed(1)}px`;
      panel.style.clipPath = `inset(${inset(r.y - o.y)} ${inset(o.x + o.w - r.x - r.w)} ${inset(o.y + o.h - r.y - r.h)} ${inset(r.x - o.x)} round ${Math.max(0, r.r).toFixed(1)}px)`;
    } else panel.style.clipPath = "";

    let dim = 0;
    for (const q of panes.values()) dim = Math.max(dim, q.way === "out" ? Math.max(q.f.x, q.p.x * 0.5) : q.f.x);
    stage.style.setProperty("--dl-expandable-card-scrim", clamp(dim).toFixed(3));
    if (lead && lead.way === "out" && fx > 0.92) stage.setAttribute("data-landed", ""); else stage.removeAttribute("data-landed");
    if (!panes.size) stage.removeAttribute("data-busy"); else stage.setAttribute("data-busy", "");
    if (scope.alive() && [...panes.values()].some((q) => q.way === "out" && q.p.target !== 1)) requestAnimationFrame(paint);
  };
  scope.frame(paint);
  scope.resize(stage, paint);
  scope.defer(() => root.querySelectorAll("[data-out]").forEach((c) => c.removeAttribute("data-out")));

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
