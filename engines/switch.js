/*
  Switch: on and off as letting go.

  Flip it and the knob springs to the other side, but a share of it stays
  behind on the old side and shrinks. While both are there the goo holds them
  together as one stretched blob; as the old share melts, a waist forms
  between them, thins and pinches off, and the knob lands on its new side with
  a small squash. It reads as the knob leaving, not just moving.

  The engine is only the motion. React keeps the state, the click and the ARIA:
  the engine reads where the knob starts from aria-checked, and set(checked)
  plays the move. (The factory is gooSwitch because switch is a reserved word.)

    const { api } = mount(button, gooSwitch);
    api.set(true);

  The goo layer can already be in the button (server-rendered by the React
  shell, knob in place, so the first paint is right); it's adopted if so.
*/

import { spring } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { neck } from "../core/neck.js";
import { letGoShare } from "../core/lifecycle.js";
import { paintAttr } from "../core/paint.js";

const NS = "http://www.w3.org/2000/svg";

/** The geometry, shared with the React shell and switch.css: a 52 × 30 track and a 24px knob. */
export const SWITCH = Object.freeze({ WIDTH_PX: 52, HEIGHT_PX: 30, KNOB_R: 12 });
const CY = SWITCH.HEIGHT_PX / 2;
const OFF_X = SWITCH.HEIGHT_PX / 2;                     // the knob's centre, off
const ON_X = SWITCH.WIDTH_PX - SWITCH.HEIGHT_PX / 2;    // and on
export const knobX = (on) => (on ? ON_X : OFF_X);

const NECK_PX = 7;
const SQUASH_KICK = 5;
const TRAVEL = { stiffness: 420, damping: 30 };   // quick, with the slightest overshoot
const LET_GO = { stiffness: 90, damping: 18 };    // the old side's share melting back, slower than the knob leaves
const SQUASH = { stiffness: 520, damping: 16 };   // a wobble on landing that settles in two
/* small shapes close together: a tight blur, so the waist pinches rather than smears */
const SWITCH_GOO = { blur: 2.4, alpha: 20, bias: -8, crisp: false, region: [40, 60] };

/** @param {HTMLElement} root  @param {import("../core/mount.js").Scope} scope */
export function gooSwitch(root, scope) {
  const goo = root.querySelector(":scope > .dl-switch-goo") || scope.append(root, (() => {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "dl-switch-goo");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("viewBox", `0 0 ${SWITCH.WIDTH_PX} ${SWITCH.HEIGHT_PX}`);
    svg.innerHTML = `<g><line class="dl-switch-neck"/><circle class="dl-switch-tail" r="0"/><ellipse class="dl-switch-knob"/></g>`;
    return svg;
  })());
  const ink = goo.querySelector("g");
  scope.attr(ink, "filter", ensureGooFilter("dl-switch-filter", SWITCH_GOO));
  const knob = ink.querySelector(".dl-switch-knob");
  const tail = ink.querySelector(".dl-switch-tail");
  const line = ink.querySelector(".dl-switch-neck");

  let on = root.getAttribute("aria-checked") === "true";
  const x = spring(knobX(on), TRAVEL);
  const tailR = spring(0, LET_GO);
  const squash = spring(0, SQUASH);
  let tailX = x.x;

  function paint() {
    const r = SWITCH.KNOB_R, s = squash.x, tr = r * letGoShare(tailR.x / r); // the old side, gone as the knob lands
    paintAttr(knob, "cx", x.x.toFixed(2));
    paintAttr(knob, "cy", String(CY));
    paintAttr(knob, "rx", (r * (1 + s)).toFixed(2));
    paintAttr(knob, "ry", (r * (1 - s * .6)).toFixed(2));
    paintAttr(tail, "cx", tailX.toFixed(2));
    paintAttr(tail, "cy", String(CY));
    paintAttr(tail, "r", tr.toFixed(2));
    neck(line, { x: tailX, y: CY }, { x: x.x, y: CY }, tr > .5 ? NECK_PX * Math.min(1, tr / r) : 0);
  }
  scope.frame(paint);
  scope.attr(root, "data-mounted", "");
  paint();

  return {
    /** Move to on or off. Leaves from wherever the knob is now, so a quick double flip turns back mid-way. */
    set(next) {
      next = !!next;
      if (next === on) return;
      on = next;
      tailX = x.x;
      tailR.jump(SWITCH.KNOB_R);
      tailR.set(0);
      squash.kick(SQUASH_KICK);
      x.set(knobX(on));
    },
    get checked() { return on; },
  };
}
