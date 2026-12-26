/*
  Theme reveal: the new theme comes out of the thing you picked it with.

  Every colour on a page changing in one frame says nothing about why. Here
  the new page spreads out from the control over the old one, so the change is
  seen to come from it. Two ways:

    ripple  it spreads as soft light, and the page bends as the wave passes
            through it, like something seen through water, then lies flat
    drop    it grows as a drop of goo with a clean edge, reaching for the
            middle of the page first and wobbling as it swells

  Both are view transitions: the browser holds a picture of the old page while
  the real one, already changed, is uncovered on top. The bend is a filter on
  the page itself, not on its picture, because browsers don't agree on filters
  there. A ring drawn once says which way each point is pushed, and the filter
  only moves and scales that ring, so it costs the same on any page.

    revealTheme(() => root.setAttribute("data-dl-theme", "dark"), button, "ripple");

  With reduced motion, or in a browser without view transitions, the theme
  just changes.
*/

import { reduced } from "../core/spring.js";

const NS = "http://www.w3.org/2000/svg";
const FILTER = "dl-theme-ripple";
const MARK = "data-dl-theme-switching";
/* Safari, and every browser on an iPhone: this font is only there. It draws a bent page lower than it should, by half of what
   the wave pushes, or less where the page has less than that above the window. So there it always has enough above it (something
   unseen, over the top of the page), and is lifted back by that half */
const sags = () => CSS.supports("font: -apple-system-body");

const FRAMES = 32;            // keyframes along a reveal; the browser fills in between
/* the ripple */
const RIPPLE_MS = 1150;       // from the first light to the page lying flat
const REACH = 2.3;            // how far the light goes, in page lengths: well past the far corner, since only its middle is fully clear
const CLEAR = 0.58;           // how much of the light, from its middle, is fully clear; the rest fades out to its edge
const BEND_PX = [13, 20];     // how far the page is pushed at the top of the wave: on a phone, on a big window
const FULL_AT_PX = 520;        // how wide the ring is before it pushes with all of that: a small one bent as far would only pinch
const MAP_PX = 384;           // the ring's drawing. It's all slow curves, so it can be small and still stretch smoothly
const SLOW_MS = 90;           // a frame longer than this is one the page couldn't keep up with. Bending all of a phone's screen takes 30 to 50
/* the drop */
const DROP_MS = 720;
const EDGE_POINTS = 36;

const swell = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t);   // a gentle start, so it's seen budding out, and a gentle end
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => { const t = clamp01(v); return t * t * (3 - 2 * t); };
/* the light's edge isn't a circle: slow lobes, so it runs out unevenly, as liquid does */
const lobes = (a) => 1 + 0.05 * Math.sin(3 * a + 0.6) + 0.035 * Math.sin(5 * a - 1.1);

/** The way from a point to the farthest corner of the window. */
const farthest = (x, y) => Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

/* ---- the ripple ---- */

/** Draws, point by point, over a square whose middle is the control. */
function draw(size, colour) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d");
  if (!c) return "";
  const image = c.createImageData(size, size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const u = ((i + 0.5) / size) * 2 - 1, v = ((j + 0.5) / size) * 2 - 1, r = Math.hypot(u, v) || 1e-6;
    image.data.set(colour(u / r, v / r, r / (0.915 * lobes(Math.atan2(v, u)))), (j * size + i) * 4);
  }
  c.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

/** @type {null | { filter: SVGFilterElement, ground: Element, ring: Element, push: Element, lift: Element | null, light: string }} */
let kit = null;

/** Draws what the ripple needs, once. Called early, so the first pick doesn't wait for it. */
export function prepareRipple() {
  if (kit || typeof document === "undefined") return kit;
  /* the wave: a crest and the hollow behind it, strongest a little inside the edge, gone by the middle */
  const ring = draw(MAP_PX, (x, y, r) => {
    const back = 1 - r, w = r >= 1 ? 0 : Math.sin(back * Math.PI * 3) * smooth(back / 0.14) * smooth((r - 0.12) / 0.4);
    return [128 + 127 * w * x, 128 + 127 * w * y, 128, 255];
  });
  /* the light: clear in the middle, fading to nothing at the edge */
  const light = draw(MAP_PX, (_x, _y, r) => [0, 0, 0, 255 * smooth((1 - r) / (1 - CLEAR))]);
  if (!ring || !light) return null;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("data-dl-filters", "");
  svg.style.position = "absolute";
  /* under the bent page is its own background, for where an edge of it is pushed inwards */
  svg.innerHTML = `<filter id="${FILTER}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">`
    + `<feImage preserveAspectRatio="none" result="ring"/>`
    + `<feDisplacementMap in="SourceGraphic" in2="ring" xChannelSelector="R" yChannelSelector="G" scale="0" result="bent"/>`
    + (sags() ? `<feOffset in="bent" dx="0" dy="0" result="bent"/>` : "")
    + `<feFlood class="ground" result="ground"/><feMerge><feMergeNode in="ground"/><feMergeNode in="bent"/></feMerge></filter>`;
  svg.querySelector("feImage").setAttribute("href", ring);
  document.body.append(svg);
  if (sags()) {
    const above = document.createElement("i");
    above.setAttribute("aria-hidden", "true");
    above.style.cssText = `position:absolute;top:-${8 * BEND_PX[1]}px;left:0;width:1px;height:1px;pointer-events:none`;
    document.body.append(above);
  }
  /* read ahead of time, or the first ripple would start without them */
  for (const src of [ring, light]) { const i = new Image(); i.src = src; i.decode?.().catch(() => {}); }
  kit = { filter: svg.querySelector("filter"), ground: svg.querySelector(".ground"), ring: svg.querySelector("feImage"), push: svg.querySelector("feDisplacementMap"), lift: svg.querySelector("feOffset"), light };
  return kit;
}

/** How far the light has got, in px from the control, t of the way through. */
const lightAt = (t, far) => 8 + far * REACH * swell(t);

let bending = 0;   // the frame that's due, while a wave is under way

function flat() {
  cancelAnimationFrame(bending);
  bending = 0;
  document.documentElement.style.removeProperty("filter");
}

/** Sends the wave through the page. */
function bend(x, y) {
  if (!kit) return;
  flat();
  const html = document.documentElement, far = farthest(x, y), { filter, ground, ring, push, lift } = kit;
  ground.setAttribute("flood-color", paper() ?? "Canvas");
  const most = BEND_PX[0] + (BEND_PX[1] - BEND_PX[0]) * clamp01((innerWidth - 390) / 900);
  let start = 0, last = 0, slow = 0, give = 1;
  const step = (now) => {
    start ||= now;
    const t = clamp01((now - start) / RIPPLE_MS), dt = last ? now - last : 0;
    last = now;
    if (dt > SLOW_MS) slow++;
    if (slow > 3) give *= 0.6;   // more than this page can keep up with: the wave dies down, and the light goes on alone
    if (t >= 1 || give < 0.05) { flat(); return; }
    /* the page may be scrolled, and the filter is placed on the whole of it. It covers exactly the window: what a phone's
       browser spends on this goes by the area, and given only a part of the window, Safari shows the page out of place.
       Outside the ring there's nothing to say "stay where you are", but the light hasn't got there, so it isn't seen */
    const R = lightAt(t, far), left = scrollX, top = scrollY;
    const set = (el, box) => { for (const k in box) el.setAttribute(k, box[k].toFixed(1)); };
    set(filter, { x: left, y: top, width: innerWidth, height: innerHeight });
    set(ring, { x: left + x - R, y: top + y - R, width: 2 * R, height: 2 * R });
    const strength = 2 * most * give * smooth(R / FULL_AT_PX) * (1 - smooth((t - 0.35) / 0.65));
    push.setAttribute("scale", strength.toFixed(2));
    lift?.setAttribute("dy", (-strength / 2).toFixed(2));
    bending = requestAnimationFrame(step);
  };
  push.setAttribute("scale", "0");
  html.style.filter = `url(#${FILTER})`;
  bending = requestAnimationFrame(step);
}

function lightFrames(x, y) {
  const far = farthest(x, y);
  return Array.from({ length: FRAMES + 1 }, (_, i) => {
    const R = lightAt(i / FRAMES, far), f = (n) => n.toFixed(1);
    return { maskImage: `url(${kit.light})`, maskRepeat: "no-repeat", maskSize: `${f(2 * R)}px ${f(2 * R)}px`, maskPosition: `${f(x - R)}px ${f(y - R)}px` };
  });
}

/* ---- the drop ---- */

/** a closed, smooth blob round (cx, cy): its radius at angle a is r(a), drawn through the points with curves */
function blobPath(cx, cy, r) {
  const pts = Array.from({ length: EDGE_POINTS }, (_, i) => {
    const a = (i / EDGE_POINTS) * Math.PI * 2, d = r(a);
    return [cx + Math.cos(a) * d, cy + Math.sin(a) * d];
  });
  const at = (i) => pts[(i + EDGE_POINTS) % EDGE_POINTS], f = (n) => n.toFixed(1);
  let d = `M ${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < EDGE_POINTS; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += ` C ${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return `path("${d} Z")`;
}

function dropFrames(x, y) {
  const far = farthest(x, y), toward = Math.atan2(innerHeight / 2 - y, innerWidth / 2 - x);   // it reaches for the middle of the page first
  return Array.from({ length: FRAMES + 1 }, (_, i) => {
    const t = i / FRAMES, loose = (1 - t) ** 2, R = 6 + (far * 1.2 - 6) * swell(t);
    return {
      clipPath: blobPath(x, y, (a) => {
        const wobble = 0.09 * loose * (0.6 * Math.sin(3 * a + t * 5) + 0.4 * Math.sin(5 * a - t * 7));
        const reach = 0.4 * loose * Math.max(0, Math.cos(a - toward)) ** 3;
        return R * (1 + wobble + reach);
      }),
    };
  });
}

/** @type {Animation | null} */
let showing = null;
/** The page's own colour, which is on <html> or else on <body>. */
const paper = () => [document.documentElement, document.body].map((el) => getComputedStyle(el).backgroundColor).find((c) => c && !/^(transparent|rgba\(.*, 0\))$/.test(c));

let latest = 0;   // a quick second pick takes over from the first, which mustn't tidy up after it

/**
 * Change the theme, and show the new one coming out of an element.
 * @param {() => void} change  makes the change, there and then
 * @param {Element | null} [from]  what it comes out of; without one the theme just changes
 * @param {"ripple" | "drop" | "none"} [look]
 * @param {(look: "ripple" | "drop") => void} [begun]  told as it sets off, for a sound to go with it. Not when the theme just changes
 */
export function revealTheme(change, from, look = "ripple", begun = undefined) {
  if (!from || look === "none" || reduced() || typeof document.startViewTransition !== "function") { change(); return; }
  if (look === "ripple" && !prepareRipple()) look = "drop";
  const html = document.documentElement, mine = ++latest;
  const b = from.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
  flat();
  showing?.cancel();   // Safari would hold the last one's end over this one's first frame
  html.setAttribute(MARK, look);
  const seen = document.startViewTransition(change);
  /* While it spreads, what's on the screen is a picture of the page, and a press on it reaches nothing. So a press is the end of
     the show: the new theme is there at once, and the press lands on what was under it */
  const pressed = (/** @type {MouseEvent} */ e) => {
    if (e.target !== html) return;
    e.stopPropagation();
    const land = () => document.elementFromPoint(e.clientX, e.clientY)?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, composed: true, detail: 1, clientX: e.clientX, clientY: e.clientY, view: window }));
    seen.finished.then(land, land);
    seen.skipTransition();
  };
  addEventListener("click", pressed, true);
  seen.ready.then(() => {
    if (mine !== latest) return;
    const ripple = look === "ripple";
    showing = html.animate(ripple ? lightFrames(x, y) : dropFrames(x, y), {
      duration: ripple ? RIPPLE_MS : DROP_MS, easing: "linear", fill: "both", pseudoElement: "::view-transition-new(root)",
    });
    if (ripple) bend(x, y);
    begun?.(ripple ? "ripple" : "drop");
  }, () => {});
  seen.finished.finally(() => {
    removeEventListener("click", pressed, true);
    if (mine !== latest) return;
    html.removeAttribute(MARK);
    showing?.cancel();
    showing = null;
    flat();
  });
}
