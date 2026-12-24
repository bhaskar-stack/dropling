/*
  Avatar Group: faces that belong together.

  At rest the faces overlap, and under them their plates of goo melt into one
  soft body, so the stack reads as one group rather than a row of discs.
  Point at the group (or move focus into it) and the faces fan out, each a
  touch behind the one before like jelly, still joined to their neighbours on
  necks, so they read as people side by side but still together. The face
  you're on pulls away a little: it lifts out of the row, its neighbours lean
  back from it, and the necks to it stretch thin. Leave and they gather back
  into the stack.

  The engine is the motion. React keeps who is shown, which face is active,
  the keys and the ARIA, and tells the engine with set().

    const { api } = mount(root, avatarGroup);
    api.set({ open: true, active: 2 });     // spread, face 2 pulled away
    api.set({ open: false, active: -1 });   // gathered

  Faces are elements marked data-face, laid out overlapping by the CSS; the
  engine moves them with a transform and paints their plates in a goo layer
  under them. Under reduced motion they still spread and gather, but jump
  there, with no give.
*/

import { spring, SPRINGS, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { neck } from "../core/neck.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";

const GAP_OPEN_PX = 8;          // between faces once they've fanned out: apart, but close enough to stay joined
const RIM_PX = 3;               // how far a plate reaches past its face: the body's soft edge round the stack
const LIFT_PX = 6;              // the active face rising out of the row
const GROW = 0.06;              // and swelling a little as it does
const NUDGE_PX = 4;             // its neighbours leaning back from it
const NECK_SHARE = 0.5;         // a neck is about half as thick as a face, while the faces are close
const LET_GO_PX = 26;           // the gap between plates at which a neck has thinned away (never reached when spread)
const STAGGER = 0.07;           // each face after the first a touch softer, so the fan ripples out
const POUR_MS = 120;            // between one face budding (or melting) and the next, so a crowd pours rather than pops
const STRAND_LET_GO_PX = 70;    // a face pouring out (or draining in) stays on a strand to its "+N" this far: it stretches, then lets go
const GULP = 2.4;               // the "+N" squeezes as it pushes a face out, and swells as it swallows one back
const ARRIVE_FROM = 1.6;        // a face arriving at the very front slides in from this many radii before the start edge
const MELT_HOLD = 0.72;         // a leaver travels at this size, and only shrinks away once it's arrived
const MELT_ARRIVE_MS = 300;     // which is about this long after it sets off
/** How long a leaving face needs before React can drop it: the last of a crowd melting, with time to spare. */
export const LEAVE_MS = 2000;
/* the fan and the gathering: quick, with a little give at the end */
const FAN = { stiffness: 320, damping: 24 };
/* a face pouring out of "+N" or draining back into it: loose and bouncy, so it wobbles into its place like a drop */
const POUR = { stiffness: 170, damping: 11 };
/* and its size as it buds: overshoots and jiggles before it settles */
const BUD = { stiffness: 240, damping: 10 };
/* the lift: softer, so the pulled face floats up rather than jumps */
const LIFT = { stiffness: 260, damping: 18 };
/* plates a few px apart: a light blur, enough to fill the cusps between faces and carry the necks */
const PLATE_GOO = { blur: 3, alpha: 20, bias: -8, crisp: false, region: [20, 60] };

/** @param {HTMLElement} root  @param {import("../core/mount.js").Scope} scope  @param {{ prefix?: string }} [options] */
export function avatarGroup(root, scope, { prefix = "dl-avatar-group" } = {}) {
  const goo = scope.append(root, (() => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", `${prefix}-goo`);
    svg.setAttribute("aria-hidden", "true");
    svg.append(document.createElementNS(NS, "g"));
    return svg;
  })(), root.firstChild);
  const layer = /** @type {SVGGElement} */ (goo.firstChild);
  layer.setAttribute("filter", ensureGooFilter(`${prefix}-filter`, PLATE_GOO));

  /** @typedef {{ el: HTMLElement, cx: number, cy: number, r: number, fan: number, x: any, y: any, s: any, plate: SVGCircleElement, line: SVGLineElement, held: boolean, queued: boolean, leaving: boolean, into: Face | null, from: Face | null, strand: boolean, shrink: boolean, soft: { stiffness: number, damping: number } }} Face *
  /** @type {Face[]} */
  let faces = [];
  /** @type {Face[]} the faces that stay: the fan, the lift and the frame are worked out on these */
  let live = [];
  let open = false, active = -1, first = true;
  /* which way the fan grows: from the start edge (0), the end (1), or both (0.5); "auto" picks the side with room */
  let anchor = /** @type {number | "auto"} */ ("auto");

  /* move a spring by d without losing its speed: the face stays where it is on screen while its layout slot moves */
  const shift = (sp, d) => { sp.x += d; sp.target += d; };

  /* the faces where the layout puts them (transforms don't move offsets), and a plate and neck for each. A face that
     has just been told to leave is pinned where it was and taken out of the flow, so the row closes up at once (the
     others glide, rather than jump, to their new slots) while it melts away */
  function measure() {
    const els = /** @type {HTMLElement[]} */ ([...root.querySelectorAll("[data-face]")]);
    const old = faces;
    for (const el of els) {
      const pinned = el.style.position === "absolute";
      if ("leaving" in el.dataset && !pinned) Object.assign(el.style, { position: "absolute", left: `${el.offsetLeft}px`, top: `${el.offsetTop}px`, margin: "0" });
      // back before it had gone: into the flow again, and it grows back where it is
      if (!("leaving" in el.dataset) && pinned) {
        Object.assign(el.style, { position: "", left: "", top: "", margin: "" });
        const f = old.find((g) => g.el === el);
        if (f) Object.assign(f, { held: false, queued: true, into: null });
      }
    }
    faces = els.map((el, i) => {
      const w = el.offsetWidth;
      const at = { cx: el.offsetLeft + w / 2, cy: el.offsetTop + el.offsetHeight / 2, r: w / 2 };
      const was = old.find((f) => f.el === el);
      if (was) {
        const leaving = "leaving" in el.dataset;
        if (leaving && !was.leaving) was.queued = false;   // a face going: its melt is queued below
        // a slot that moved (the row closed up, or the face wrapped to the next row): it glides there from where it was
        if (was.cx !== at.cx) shift(was.x, was.cx - at.cx);
        if (was.cy !== at.cy) shift(was.y, was.cy - at.cy);
        return Object.assign(was, at, { leaving });
      }
      const line = /** @type {SVGLineElement} */ (layer.appendChild(document.createElementNS(NS, "line")));
      line.setAttribute("stroke-linecap", "round");
      const plate = /** @type {SVGCircleElement} */ (layer.appendChild(document.createElementNS(NS, "circle")));
      const soft = { stiffness: FAN.stiffness * (1 - STAGGER * Math.min(i, 8)), damping: FAN.damping };
      // a face arriving after the first paint is held at nothing until its turn to bud
      const fresh = !first && !("leaving" in el.dataset);
      return { el, ...at, fan: 0, x: spring(0, fresh ? POUR : soft), y: spring(0, LIFT), s: spring(fresh ? 0 : 1, fresh ? BUD : SPRINGS.pop), plate, line,
        held: fresh, queued: false, leaving: "leaving" in el.dataset, into: null, from: null, strand: false, shrink: false, soft };
    });
    old.filter((f) => !faces.includes(f)).forEach((f) => { f.plate.remove(); f.line.remove(); });
    live = faces.filter((f) => !f.leaving);

    // the newcomers bud one after another: out of the "+N" face if there's one after them (it's pouring out who it
    // held), else out of the face before
    let n = 0;
    const wait = () => (reduced() ? 0 : n++ * POUR_MS);
    live.forEach((f, i) => {
      if (!f.held || f.queued) return;
      f.queued = true;
      // poured out of "+N" if it lands after it; else out of the face before; the first face slides in from the start edge
      const more = live.findIndex((g) => "more" in g.el.dataset);
      const from = more >= 0 && more < i ? live[more] : live[i - 1];
      // it buds from wherever that face is when its turn comes: a "+N" sliding along lays the faces down as it goes
      const isMore = !!from && "more" in from.el.dataset;
      const bud = () => {
        if (from) { f.x.jump(from.cx + from.x.x - f.cx); f.y.jump(from.cy + from.y.x - f.cy); }
        else f.x.jump(-f.r * ARRIVE_FROM);
        if (isMore) from.s.kick(-GULP);   // the "+N" squeezes as it pushes this one out
        Object.assign(f, { held: false, from, strand: !!from });
        f.s.set(1);
        aim();
        // once it's wobbled into place, its strand lets go and it moves with the others again
        scope.timeout(() => {
          f.strand = false;
          const x = spring(f.x.x, f.soft); x.set(f.x.target); f.x = x;
        }, 900);
      };
      if (from) { f.x.jump(from.cx + from.x.x - f.cx); f.y.jump(from.cy + from.y.x - f.cy); } else f.x.jump(-f.r * ARRIVE_FROM);
      scope.timeout(bud, wait());
    });
    // the leavers melt, the last first, into the "+N" face if they're going back into it, else into the face before
    n = 0;
    [...faces].reverse().forEach((f) => {
      if (!f.leaving || f.queued) return;
      f.queued = true;
      const at = faces.indexOf(f);
      const more = faces.slice(at + 1).find((g) => !g.leaving && "more" in g.el.dataset);
      f.into = more ?? [...faces.slice(0, at)].reverse().find((g) => !g.leaving) ?? null;
      f.held = true;
      const into = f.into, isMore = !!into && "more" in into.el.dataset;
      scope.timeout(() => {
        // it sets off loose and bouncy, on a strand to where it's going, and only shrinks away once it's there
        const x = spring(f.x.x, POUR); x.set(f.x.target); f.x = x;
        Object.assign(f, { held: false, strand: !!into });
        aim();
        scope.timeout(() => { f.shrink = true; if (isMore) into.s.kick(GULP); aim(); }, reduced() ? 0 : MELT_ARRIVE_MS);
      }, wait());
    });
    first = false;
  }

  /* where each face should be now: fanned or gathered, the active one lifted and its neighbours leaning back */
  function aim() {
    // how much wider the row gets fanned out, and so how far it has to shift back to stay in its frame
    // (the faces either side of the pulled one lean out by NUDGE_PX, so the row's ends move too)
    // only a single row fans out: rows of faces fanning would outgrow their frame, so there the face you're on just lifts
    const fan = open && new Set(live.map((f) => Math.round(f.cy))).size === 1;
    const lean = fan && active >= 0, before = lean && active > 0 ? NUDGE_PX : 0, after = lean && active < live.length - 1 ? NUDGE_PX : 0;
    // faces can wrap onto more rows: each row fans out on its own, and the widest one decides the shift
    let wide = 0, row = before + after;
    live.forEach((f, i) => { const p = beside(i); row = p ? row + Math.max(0, p.r + f.r + GAP_OPEN_PX - (f.cx - p.cx)) : before + after; wide = Math.max(wide, row); });
    // with too little room for the whole fan, the faces spread only as far as fits (and never less than together)
    const room = fan && anchor === "auto" ? roomAround() : null;
    const fit = room ? Math.max(0, Math.min(1, (room.before + room.after) / Math.max(1, wide))) : 1;
    wide *= fit;
    const back = fan ? wide * share(wide, room) - before * fit : 0;
    live.forEach((f, i) => {
      const prev = beside(i);
      // fanned, each face moves on by however much it overlapped the one before, plus the gap
      const spread = prev ? Math.max(0, prev.r + f.r + GAP_OPEN_PX - (f.cx - prev.cx)) : 0;
      let dx = fan && prev ? prev.fan + spread * fit : 0;
      f.fan = dx;
      if (lean && i !== active) dx += Math.sign(i - active) * NUDGE_PX * fit;
      if (f.held) return;   // still waiting to bud: it stays where it comes from
      f.x.set(dx - back);
      f.y.set(i === active ? -LIFT_PX : 0);
      f.s.set(i === active ? 1 + GROW : 1);
    });
    // a leaver slides into the face it's going into, shrinking as it goes
    faces.forEach((f) => {
      if (!f.leaving || f.held) return;
      if (f.into) { f.x.set(f.into.cx + f.into.x.target - f.cx); f.y.set(f.into.cy + f.into.y.target - f.cy); }
      f.s.set(f.shrink || !f.into ? 0 : MELT_HOLD);
    });
  }

  /* the face before this one in its row, if it isn't the first in its row */
  function beside(i) { const p = live[i - 1]; return p && Math.abs(p.cy - live[i].cy) < 1 ? p : null; }

  function paint() {
    faces.forEach((f) => {
      const x = f.x.x, y = f.y.x, s = Math.max(0, f.s.x);
      // the face moves as a whole but only its picture grows and shrinks, so its name pill keeps its real size
      f.el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
      const disc = /** @type {HTMLElement | null} */ (f.el.firstElementChild);
      if (disc) disc.style.transform = `scale(${s.toFixed(3)})`;
      const cx = f.cx + x, cy = f.cy + y, r = (f.r + RIM_PX) * s;
      paintAttr(f.plate, "cx", cx.toFixed(2));
      paintAttr(f.plate, "cy", cy.toFixed(2));
      paintAttr(f.plate, "r", r.toFixed(2));
      // the neck back to the face before: thick while they overlap, thinning as they part. A leaver keeps its neck to
      // the face it's melting into, and a bud to the one it's coming out of, so nothing ever floats free
      // (the first face in a row has no neck back: its plate fuses with the row above, which is close enough to touch)
      const at = live.indexOf(f);
      const p = f.leaving ? f.into : f.strand ? f.from : at > 0 ? beside(at) : null;
      if (!p) { neck(f.line, { x: cx, y: cy }, { x: cx, y: cy }, 0); return; }
      const pcx = p.cx + p.x.x, pcy = p.cy + p.y.x, pr = (p.r + RIM_PX) * Math.max(0, p.s.x);
      const gap = Math.hypot(cx - pcx, cy - pcy) - r - pr;
      const k = Math.max(0, Math.min(1, 1 - gap / (f.strand ? STRAND_LET_GO_PX : LET_GO_PX)));
      neck(f.line, { x: pcx, y: pcy }, { x: cx, y: cy }, Math.min(r, pr) * 2 * NECK_SHARE * k);
    });
  }

  /** Fan out or gather, and which face (by index, -1 for none) is pulled away. */
  function set(next) {
    if (next.open !== undefined) open = next.open;
    if (next.active !== undefined) active = next.active;
    aim();
  }

  /** After React changes who is shown (a face added or gone): measure again and settle there. */
  /* the share of the extra width that goes toward the start: all of it when there's no room past the end (a group at
     the end of a header grows back into it), none when there is, half when neither side has the room */
  function share(wide, room) {
    if (anchor !== "auto") return anchor;
    if (!room || wide <= 0) return 0;
    const { before, after } = room;
    return after >= wide ? 0 : before >= wide ? 1 : Math.max(0, Math.min(1, (wide - after) / wide));
  }

  /* the room either side of the group: to the parent's edge, or to a neighbour on the same line (a button beside the
     group), less a gap */
  function roomAround() {
    // the faces' own extent at rest, not the group's box (which a column can stretch to its full width)
    const parent = root.parentElement, o = root.getBoundingClientRect();
    if (!live.length) return { before: Infinity, after: Infinity };
    const me = { left: o.left + Math.min(...live.map((f) => f.cx - f.r)), right: o.left + Math.max(...live.map((f) => f.cx + f.r)), top: o.top, bottom: o.bottom };
    if (!parent) return { before: Infinity, after: Infinity };
    // the parent's content box (its padding isn't room), less the rim the goo draws round the faces
    const b = parent.getBoundingClientRect(), cs = getComputedStyle(parent);
    const frame = { left: b.left + parseFloat(cs.paddingLeft) + RIM_PX, right: b.right - parseFloat(cs.paddingRight) - RIM_PX };
    const level = (el) => { const b = el?.getBoundingClientRect(); return b && b.width && b.bottom > me.top && b.top < me.bottom ? b : null; };
    const next = level(root.nextElementSibling), prev = level(root.previousElementSibling);
    return {
      after: Math.max(0, (next ? next.left - GAP_OPEN_PX : frame.right) - me.right),
      before: Math.max(0, me.left - (prev ? prev.right + GAP_OPEN_PX : frame.left)),
    };
  }

  /** Which way the fan grows: "start", "end", "center", or "auto" (the side with room, in the parent's box). */
  function setAnchor(a) { anchor = a === "start" ? 0 : a === "end" ? 1 : a === "center" ? 0.5 : "auto"; aim(); }

  function sync() { measure(); aim(); paint(); }

  scope.frame(paint);
  scope.attr(root, "data-mounted", "");
  scope.resize(root, () => { measure(); aim(); faces.forEach((f) => { if (!f.held && !f.leaving) { f.x.jump(f.x.target); f.y.jump(f.y.target); f.s.jump(f.s.target); } }); paint(); });
  scope.defer(() => { layer.replaceChildren(); faces.forEach((f) => { f.el.style.transform = ""; const d = /** @type {HTMLElement | null} */ (f.el.firstElementChild); if (d) d.style.transform = ""; }); });
  sync();
  if (reduced()) paint();

  /** Where the row is headed: its first face's left edge and its last face's right edge, once the motion settles. */
  function rowOf() {
    const o = root.getBoundingClientRect();
    let left = Infinity, right = -Infinity;
    for (const f of live) { left = Math.min(left, o.left + f.cx + f.x.target - f.r); right = Math.max(right, o.left + f.cx + f.x.target + f.r); }
    return { left, right };
  }

  /** Where a face is headed: its layout box moved by where the engine is taking it, so a label can be placed for where it lands. */
  function targetOf(el) {
    const f = faces.find((g) => g.el === el), o = root.getBoundingClientRect();
    if (!f) return null;
    const x = o.left + f.cx + f.x.target, y = o.top + f.cy + f.y.target, r = f.r * Math.max(0, f.s.target);
    return { left: x - r, right: x + r, top: y - r, bottom: y + r, width: r * 2 };
  }

  return { set, sync, setAnchor, targetOf, rowOf };
}
