/*
  Radio Group: the choice as letting go, along a column of rings.

  Pick another option and the dot springs out of its ring towards the new one,
  but a share of it stays behind in the old ring and melts back. While both
  are there a neck holds them together, so the dot reads as travelling from
  one choice to the next on a string of goo; as the old share melts, the neck
  thins and pinches off, and the dot lands in its new ring with a small squash
  along the way it came. With nothing chosen there's no dot; the first pick
  buds one in its ring, and clearing the choice melts it away.

  The engine is only the motion. React keeps the state, the keys and the ARIA:
  the engine reads the choice from aria-checked (or opts.chosen) and update()
  plays the move.

    const { api } = mount(group, radioGroup, { ring: ".dl-radio-group-ring" });
    api.update();

  The goo layer can already be in the group (server-rendered by the React
  shell); it's adopted if so. The rings are plain elements the shell draws.
  Pagination Dots runs this same engine with a smaller dot, along a row.

  Options: ring (selector for the rings), item (selector for the options),
  prefix (class prefix of the goo parts), chosen() → index (-1 for none;
  defaults to the option with aria-checked), dotR, neckPx.
*/

import { spring, SPRINGS } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { neck } from "../core/neck.js";
import { letGoShare } from "../core/lifecycle.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";

const DOT_R = 5;
const NECK_PX = 4;           // at DOT_R; a smaller dot gets a thinner neck
const SQUASH_KICK = 4;
const TRAVEL = { stiffness: 380, damping: 30 };   // quick, with the slightest overshoot as it lands
const LET_GO = { stiffness: 150, damping: 22 };   // the old ring's share melting back, slower than the dot leaves
const SQUASH = { stiffness: 520, damping: 16 };   // a wobble on landing that settles in two
/* a small dot: a tight blur, so the neck pinches rather than smears */
const RADIO_GOO = { blur: 1.8, alpha: 20, bias: -8, crisp: false, region: [80, 80] };

/** @param {HTMLElement} root  @param {import("../core/mount.js").Scope} scope */
export function radioGroup(root, scope, {
  ring = ".dl-radio-group-ring", item = '[role="radio"]', prefix = "dl-radio-group", chosen, dotR = DOT_R, neckPx = NECK_PX * dotR / DOT_R,
} = {}) {
  const goo = root.querySelector(`:scope > .${prefix}-goo`) || scope.append(root, (() => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", `${prefix}-goo`);
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `<g><line class="${prefix}-neck"/><circle class="${prefix}-tail" r="0"/><ellipse class="${prefix}-indicator"/></g>`;
    return svg;
  })());
  const ink = goo.querySelector("g");
  scope.attr(ink, "filter", ensureGooFilter(`${prefix}-filter`, RADIO_GOO));
  const dot = ink.querySelector(`.${prefix}-indicator`);
  const tail = ink.querySelector(`.${prefix}-tail`);
  const line = ink.querySelector(`.${prefix}-neck`);

  const pick = chosen ?? (() => [...root.querySelectorAll(item)].findIndex((el) => el.getAttribute("aria-checked") === "true"));
  /* each ring's centre, in the group's own pixels (the goo layer covers the group) */
  const centre = (i) => {
    const r = root.querySelectorAll(ring)[i];
    if (!r) return null;
    const a = r.getBoundingClientRect(), o = root.getBoundingClientRect();
    return { x: a.left - o.left + a.width / 2, y: a.top - o.top + a.height / 2 };
  };

  let at = pick();
  const start = centre(at) ?? { x: 0, y: 0 };
  const x = spring(start.x, TRAVEL), y = spring(start.y, TRAVEL);
  const size = spring(at >= 0 ? 1 : 0, SPRINGS.grow);   // 0 with nothing chosen
  const tailR = spring(0, LET_GO);
  const squash = spring(0, SQUASH);
  let from = { ...start }, alongX = false;               // where the melting share sits, and which way the dot last went

  function paint() {
    const r = dotR * Math.max(0, size.x), s = squash.x;
    paintAttr(dot, "cx", x.x.toFixed(2));
    paintAttr(dot, "cy", y.x.toFixed(2));
    // stretched along the way it travelled, flattened across it
    paintAttr(dot, alongX ? "rx" : "ry", (r * (1 + s)).toFixed(2));
    paintAttr(dot, alongX ? "ry" : "rx", (r * (1 - s * .6)).toFixed(2));
    const tr = dotR * letGoShare(tailR.x / dotR);         // the old ring's share, gone as the dot lands
    paintAttr(tail, "cx", from.x.toFixed(2));
    paintAttr(tail, "cy", from.y.toFixed(2));
    paintAttr(tail, "r", tr.toFixed(2));
    neck(line, from, { x: x.x, y: y.x }, tr > .3 && r > .3 ? neckPx * Math.min(1, tr / dotR) : 0);
  }
  scope.frame(paint);
  scope.attr(root, "data-mounted", "");
  paint();

  /** Jump to the chosen ring, no motion (first paint, a resize, a reflow). */
  function place() {
    const c = centre(at);
    if (!c) return;
    x.jump(c.x); y.jump(c.y);
    from = c;
  }
  scope.resize(root, place);
  document.fonts?.ready.then(() => { if (scope.alive()) place(); });

  return {
    /** The choice changed: travel there, bud in from nothing, or melt away to nothing. */
    update() {
      const next = pick();
      if (next === at) return;
      const c = centre(next);
      const was = at;
      at = next;
      if (!c) { size.set(0); return; }                      // cleared: the dot melts in its ring
      if (was < 0 || size.x < .05) {                          // nothing to leave from: bud in the new ring
        x.jump(c.x); y.jump(c.y);
        from = c;
        size.set(1);
        return;
      }
      from = { x: x.x, y: y.x };                              // leave from wherever the dot is now, mid-way included
      alongX = Math.abs(c.x - from.x) > Math.abs(c.y - from.y);
      tailR.jump(dotR);
      tailR.set(0);
      squash.kick(SQUASH_KICK);
      size.set(1);
      x.set(c.x); y.set(c.y);
    },
    place,
  };
}
