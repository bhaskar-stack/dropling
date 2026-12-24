/*
  Progress Steps: what's done as growth, one bar that grows with every step.

  The finished steps aren't a row of ticks; they're one body of goo. Each
  finished step's node sits on a bar that runs back to the first step, and the
  filter fuses the nodes and the bar into one piece, so what's done reads as a
  single thing that has grown. The step you're on hangs off the bar's end on a
  thin neck: joined, but not yet part of it.

  Finish a step and the bar's end pours along to it, unhurried, and swallows
  the node with a small swell, a gulp; the next node buds in at the far end of
  a neck that stretches out from the bar as it travels. Step back and the bar
  draws back, and the step you left melts away. Finish the last one and the
  whole bar ripples once, end to end.

  Work can also be shown inside a step: data-progress (0 to 1) creeps the
  bar's end along the neck towards the step you're on, so a build or a scroll
  moves it smoothly, and it swallows the node as it gets there. When the step
  then turns over, the bar is already in place: nothing jumps. The first step
  has no bar behind it yet, so its progress doesn't show.

  The engine is only the motion. React keeps the steps, the labels and the
  ARIA; the engine reads the current step from data-value (and data-progress) on the root and the
  nodes from .dl-progress-steps-node, and update() plays the change. Everything
  is kept in step indices, not pixels, so a resize or a reflow just measures
  again and nothing jumps.

    const { api } = mount(root, progressSteps);
    api.update();   // after data-value changes
    api.place();    // after the steps themselves change
*/

import { spring, requestPaint, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { neck } from "../core/neck.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";

const NODE_R = 12;              // px: a 24px node, so its number or tick sits inside it
const BAR_W = 8;                // px: the bar between finished nodes, thinner than a node so each one still shows as a knot
const CLEAR = 0.25;             // share of a pitch: the bar's end this far short of a node has left it
const NECK_W = 3.5;             // px: the thread from the bar's end to the step you're on
const BUD_DELAY_MS = 150;       // the next node waits for the neck to start out before it buds, and staggers on a jump
const GULP = 3;                 // the swell as the bar swallows a node (a kick on its size, per second)
const FINISH_KICK = 2.4;        // the ripple when the last step is done
const RIPPLE_MS = 70;           // between one node's ripple and the next
const FINISH_DELAY_MS = 260;    // the ripple starts once the bar has reached the end

const BAR = { stiffness: 170, damping: 19 };    // the bar's end pouring along: unhurried, a touch past and back
const NODE = { stiffness: 420, damping: 18 };   // a node budding or melting, with a small ripple
/* nodes and a bar of similar weight: a soft blur so the joins fillet into one piece rather than meeting at corners */
const STEPS_GOO = { blur: 3, alpha: 20, bias: -8, crisp: false, region: [40, 60] };

/**
 * The point a fractional step index falls on, between two node centres.
 * @param {{x: number, y: number}[]} centres
 * @param {number} t
 */
export function pointAt(centres, t) {
  if (!centres.length) return { x: 0, y: 0 };
  const c = Math.max(0, Math.min(centres.length - 1, t));
  const i = Math.floor(c), f = c - i;
  const a = centres[i], b = centres[Math.min(centres.length - 1, i + 1)];
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}

/** @param {HTMLElement} root  @param {import("../core/mount.js").Scope} scope */
export function progressSteps(root, scope) {
  const goo = root.querySelector(":scope > .dl-progress-steps-goo") || scope.append(root, (() => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "dl-progress-steps-goo");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `<g><line class="dl-progress-steps-bar"/><line class="dl-progress-steps-neck"/></g>`;
    return svg;
  })());
  const ink = /** @type {SVGGElement} */ (goo.querySelector("g"));
  scope.attr(ink, "filter", ensureGooFilter("dl-progress-steps-filter", STEPS_GOO));
  const bar = /** @type {SVGLineElement} */ (ink.querySelector(".dl-progress-steps-bar"));
  const thread = /** @type {SVGLineElement} */ (ink.querySelector(".dl-progress-steps-neck"));

  const nodes = () => [...root.querySelectorAll(".dl-progress-steps-node")];
  const read = () => Math.max(0, Math.min(nodes().length, Math.round(Number(root.dataset.value) || 0)));
  const readProgress = () => Math.max(0, Math.min(1, Number(root.dataset.progress) || 0));
  /* where the bar's end belongs: the last finished node, plus how far into the step you're on */
  const endOf = (step, part) => (step > 0 && step < nodes().length ? step - 1 + part : Math.max(0, step - 1));

  let at = read();                       // the step you're on; the count of steps means all done
  let part = readProgress();             // how far into it
  /** @type {{x: number, y: number}[]} */
  let centres = [];
  /** @type {{ c: SVGCircleElement, r: ReturnType<typeof spring> }[]} */
  const dots = [];
  const end = spring(endOf(at, part), BAR);       // the bar's end, as a step index
  let reached = Math.floor(end.x);       // the last node the bar has swallowed, for the gulp

  /* where each node's centre is, in the root's own pixels (the goo layer covers the root) */
  function measure() {
    const o = root.getBoundingClientRect();
    centres = nodes().map((n) => {
      const r = n.getBoundingClientRect();
      return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2 };
    });
    while (dots.length < centres.length) {
      // through the scope, so an unmount (Strict Mode's included) takes them off again
      const c = scope.append(ink, /** @type {SVGCircleElement} */ (document.createElementNS(NS, "circle")));
      dots.push({ c, r: spring(dots.length <= at ? 1 : 0, NODE) });
    }
    while (dots.length > centres.length) dots.pop()?.c.remove();
  }

  function paint() {
    if (!centres.length) return;
    dots.forEach((d, i) => {
      paintAttr(d.c, "cx", centres[i].x.toFixed(2));
      paintAttr(d.c, "cy", centres[i].y.toFixed(2));
      paintAttr(d.c, "r", (NODE_R * Math.max(0, d.r.x)).toFixed(2));
    });
    const e = Math.max(0, Math.min(centres.length - 1, end.x));
    const tip = pointAt(centres, e);
    neck(bar, centres[0], tip, e > 0.001 ? BAR_W : 0);
    // the step you're on hangs off the bar's end; with all done, or on the first step, there's nothing to hang
    const cur = at < centres.length && at > 0 ? dots[at] : null;
    neck(thread, tip, cur ? centres[at] : tip, cur ? NECK_W * Math.min(1, Math.max(0, cur.r.x)) : 0);
    // the bar swallowing a node as it reaches it: a gulp
    const now = Math.floor(e + 0.04);
    if (now > reached) for (let k = reached + 1; k <= now; k++) dots[k]?.r.kick(GULP);
    reached = now;
    // drawing back, the bar still lies over the steps it's leaving: their numbers wait until it's past, or it would
    // run straight through them
    nodes().forEach((n, i) => {
      const step = n.closest(".dl-progress-steps-step"), under = i > at && end.target < i - 0.5 && e > i - CLEAR;
      if (step && step.hasAttribute("data-covered") !== under) step.toggleAttribute("data-covered", under);
    });
  }

  measure();
  scope.frame(paint);
  scope.attr(root, "data-mounted", "");
  scope.defer(() => nodes().forEach((n) => n.closest(".dl-progress-steps-step")?.removeAttribute("data-covered")));
  paint();
  scope.resize(root, () => { measure(); paint(); requestPaint(); });
  document.fonts?.ready.then(() => { if (scope.alive()) { measure(); paint(); } });

  return {
    /** The current step or its progress changed: pour the bar along (or draw it back), bud or melt the nodes. */
    update() {
      const next = read(), nextPart = readProgress();
      if (next === at && nextPart === part) return;
      const was = at;
      at = next;
      part = nextPart;
      measure();
      end.set(endOf(at, part));
      if (at === was) return;            // only the progress moved: the bar creeps, the nodes stay
      dots.forEach((d, i) => {
        const want = i <= at;
        if (!want) { d.r.set(0); return; }
        if (d.r.target > 0.5) return;
        // with motion off it's simply there: waiting its turn would only leave a gap where the step should be
        if (reduced()) { d.r.set(1); return; }
        // a node that's new to the bar buds once the neck is on its way, one after another on a jump
        scope.timeout(() => { if (i <= at) d.r.set(1); }, BUD_DELAY_MS * Math.max(1, i - was));
      });
      if (at === centres.length && was < at) {
        dots.forEach((d, i) => scope.timeout(() => d.r.kick(FINISH_KICK), FINISH_DELAY_MS + (at - was) * BUD_DELAY_MS + i * RIPPLE_MS));
      }
    },
    /** The steps changed: measure again and jump to where everything belongs, no motion. */
    place() {
      measure();
      at = read();
      part = readProgress();
      dots.forEach((d, i) => d.r.jump(i <= at ? 1 : 0));
      end.jump(endOf(at, part));
      reached = Math.floor(end.x);
      paint();
    },
  };
}
