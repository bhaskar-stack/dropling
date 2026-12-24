/*
  Search Field: the clear button comes out of the field, and takes the text back in.

  Start typing and the field's right end gives up a drop of itself: the pill
  pulls in as a round drop swells out of its end, stretches away on a neck,
  lets go and sits beside the field as the clear button. It's the same stuff
  as the field, so it reads as the field making the button, not a button
  appearing.

  Press it (or Escape) and the text is swallowed into it: the words slide
  across, squeezing up as they go, their letters running together into one
  blob that the button gulps down with a swell. Then the button rolls back
  into the field's end, the neck forming again as it nears, and the field
  grows back to its full width. Delete the text by hand and the button just
  goes back in, with nothing to swallow.

  The field's surface and the button's are one goo layer under the real
  input, drawn sharp with only the join going soft.

  The engine is only the motion. React keeps the value, the keys and the
  ARIA; it calls fill(on) as the field fills or empties, and swallow(text)
  with the text it has just cleared.

    const { api } = mount(root, searchField);
    api.fill(true); api.swallow("linen shirt"); api.fill(false);
*/

import { spring, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { neck } from "../core/neck.js";
import { LIFE } from "../core/lifecycle.js";
import { paintAttr } from "../core/paint.js";

const FIELD_R = 12;           // the field's corner radius, and the button's, shared with search-field.css
const EDGE_PX = 2;            // how far inside its box the shape is drawn: the goo swells a pixel past it, and the edge line takes the other
const NS = "http://www.w3.org/2000/svg";

const BUTTON_PX = 44;                // the clear button: as tall as the field it comes out of
const GAP_PX = 8;                    // between the field and the button once it's let go
const NECK_PX = 16;                  // the neck at its thickest, as the button leaves
const LET_GO_PX = 7;                 // the neck has gone by this much gap
const GULP_KICK = 5;                 // the button swelling as the text goes down, by about a seventh, then a wobble
const GULP_AT = 0.8;                 // how far through the swallow the button takes it
const OUT = { stiffness: 260, damping: 19 };       // the button budding out, with a little give
const BACK = { stiffness: 230, damping: 26 };      // and rolling back in, no bounce
const SWALLOW = { stiffness: 150, damping: 22 };   // the text sliding across, about 0.4 s
const GULP = { stiffness: 420, damping: 12 };      // the swell, and its wobble
const SQUEEZE_BLUR_PX = 2.5;         // how soft the letters go as they run together
/* the surfaces: kept sharp, soft only at the join; a small blur so they part at GAP_PX */
const PANEL_GOO = { blur: 3, alpha: 22, bias: -9, crisp: true, region: [10, 40] };
/* the text going down: no blur of its own (each letter blurs itself), only the hard cut that joins them */
const TEXT_GOO = { blur: 0, alpha: 24, bias: -5, crisp: false, region: [10, 60] };

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeIn = (t) => t * t;

/** @param {HTMLElement} root  @param {import("../core/mount.js").Scope} scope */
export function searchField(root, scope, { prefix = "gk-search-field" } = {}) {
  const input = /** @type {HTMLInputElement} */ (root.querySelector(`.${prefix}-input`));

  // under everything: the field's surface, the neck and the button's
  const panel = document.createElementNS(NS, "svg");
  panel.setAttribute("class", `${prefix}-panel`);
  panel.setAttribute("aria-hidden", "true");
  panel.innerHTML = "<g><rect/><line/><rect/></g>";
  const g = /** @type {SVGGElement} */ (panel.firstElementChild);
  g.setAttribute("filter", ensureGooFilter(`${prefix}-filter`, PANEL_GOO));
  const [fieldRect, buttonNeck, buttonDot] = /** @type {SVGElement[]} */ ([...g.children]);
  buttonNeck.setAttribute("stroke-linecap", "round");
  scope.append(root, panel, root.firstChild);

  // the text on its way into the button: a copy of it, over the emptied input
  const gulpLayer = document.createElement("span");
  gulpLayer.className = `${prefix}-gulp`;
  gulpLayer.setAttribute("aria-hidden", "true");
  const words = document.createElement("span");
  gulpLayer.append(words);
  scope.append(root, gulpLayer);

  let W = 0, H = 0;
  const measure = () => { W = root.offsetWidth; H = root.offsetHeight; };
  measure();

  const out = spring(0, OUT), back = spring(0, BACK);
  let o = back;                                  // whichever is moving the button now
  const drive = (next, to) => {
    if (next !== o) { next.jump(o.x); next.v = o.v; o.jump(o.x); o = next; }
    o.set(to);
  };
  const gulp = spring(0, GULP);
  const sw = spring(1, SWALLOW);
  let wantOut = false, swallowing = false, gulped = false, shownWas = -1;
  let from = { x: 0, w: 0 };                     // where the swallowed text started, and how wide it was

  const rect = (el, x, y, w, h, r) => {
    w = Math.max(0, w); h = Math.max(0, h);
    paintAttr(el, "x", x.toFixed(2)); paintAttr(el, "y", y.toFixed(2));
    paintAttr(el, "width", w.toFixed(2)); paintAttr(el, "height", h.toFixed(2));
    paintAttr(el, "rx", Math.min(r, w / 2, h / 2).toFixed(2));
  };
  // the button: a drop while it buds (its corners can't be rounder than it), a rounded square once it's out
  const dot = (cx, cy, r) => { r = Math.max(0, r); rect(buttonDot, cx - r, cy - r, r * 2, r * 2, FIELD_R - EDGE_PX); };

  function paint() {
    const R = BUTTON_PX / 2, give = BUTTON_PX + GAP_PX;
    const u = Math.max(0, o.x), k = Math.min(1, u);
    // the field pulls in as the button comes out of it, and grows back as it goes in
    const fieldW = W - give * k;
    rect(fieldRect, EDGE_PX, EDGE_PX, fieldW - EDGE_PX * 2, H - EDGE_PX * 2, FIELD_R - EDGE_PX);
    if (u > 0.003) {
      // from inside the field's round end to its own seat; the spring's give carries it a touch past
      const cx = lerp(W - H / 2, W - R, u);
      const r = (R - EDGE_PX) * lerp(LIFE.BUD_FROM, 1, k) * (1 + Math.max(-0.3, gulp.x));
      dot(cx, H / 2, r);
      const gap = cx - r - fieldW;
      neck(buttonNeck, { x: fieldW - H / 4, y: H / 2 }, { x: cx, y: H / 2 }, NECK_PX * clamp01(1 - gap / LET_GO_PX) * k);
    } else {
      dot(0, 0, 0);
      neck(buttonNeck, { x: 0, y: 0 }, { x: 0, y: 0 }, 0);
    }
    // the clear icon shows with the button
    const shown = Math.round(k * 100) / 100;
    if (shown !== shownWas) { shownWas = shown; root.style.setProperty(`--${prefix}-out`, String(shown)); }

    if (swallowing) paintSwallow(W - R);
  }

  /* The text going down: it slides to the button's centre and squeezes up on the way, each
     letter softening while the text goo runs them together, so it reaches the button as a blob. */
  function paintSwallow(to) {
    const p = clamp01(sw.x), e = easeIn(p);
    const right = from.x + from.w;
    words.style.transform = `translateX(${((to - right) * e).toFixed(2)}px) scale(${lerp(1, 0.04, e).toFixed(3)}, ${lerp(1, 0.55, e).toFixed(3)})`;
    words.style.filter = `blur(${(SQUEEZE_BLUR_PX * Math.min(1, p * 1.6)).toFixed(2)}px)`;
    // solid all the way in: it only goes once it's inside the button, shrunk to a drop
    words.style.opacity = (1 - clamp01((p - 0.9) / 0.1)).toFixed(3);
    if (!gulped && p >= GULP_AT) { gulped = true; gulp.kick(GULP_KICK); }
    if (p >= 0.98) endSwallow();
  }
  function endSwallow() {
    swallowing = false;
    root.removeAttribute("data-swallowing");
    gulpLayer.style.visibility = "";
    gulpLayer.style.filter = "";
    words.textContent = "";
    words.style.transform = words.style.filter = words.style.opacity = "";
    if (!wantOut) drive(back, 0);
  }

  scope.frame(paint);
  scope.resize(root, () => { measure(); paint(); });
  scope.defer(() => root.style.removeProperty(`--${prefix}-out`));
  scope.defer(() => root.removeAttribute("data-swallowing"));
  scope.attr(root, "data-mounted", "");
  paint();

  return {
    /** The field has text (true) or is empty (false): the button buds out, or goes back in. */
    fill(on, { now = false } = {}) {
      wantOut = on;
      if (on && swallowing) endSwallow();     // typing again while the last text goes down: let it go
      if (now) { o.jump(on ? 1 : 0); paint(); return; }
      if (on) drive(out, 1);
      else if (!swallowing) drive(back, 0);   // after a swallow, it goes back in once it's gulped the text
    },
    /** The field was just cleared of text: it's carried into the button and gulped down. */
    swallow(text) {
      if (!text || reduced() || o.x < 0.5) return;
      const cs = getComputedStyle(input);
      words.textContent = text;
      words.style.font = cs.font;
      words.style.letterSpacing = cs.letterSpacing;
      const left = input.offsetLeft + parseFloat(cs.paddingLeft);
      from = { x: left - input.scrollLeft, w: words.offsetWidth };
      gulpLayer.style.left = `${left}px`;
      words.style.marginLeft = `${-input.scrollLeft}px`;
      gulpLayer.style.visibility = "visible";
      gulpLayer.style.filter = ensureGooFilter(`${prefix}-text-filter`, TEXT_GOO);
      swallowing = true; gulped = false;
      root.setAttribute("data-swallowing", "");     // the placeholder waits until the text has gone
      sw.jump(0);
      sw.set(1);
      paint();
    },
  };
}
