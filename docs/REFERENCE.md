# Reference: the goo primitives, as they work in our screens

The code and tuned numbers behind the six gooey screens, pulled out of `interactions/*.html` in AI-masti. Phase 1 of `PLAN.md` turns these into `core/`.

- Sections 1–2 are ready to drop in.
- Sections 3–8 are the primitives, each generalised from one of our screens, with the original numbers.
- When in doubt, open the source file named in each section and watch the real thing at `http://localhost:8779/interactions/<file>.html`.

---

## 1. The filter

Blur the shapes, then cut the alpha hard. Shapes that come within about two blur radii of each other melt into one, and pull apart through a neck that thins and snaps. The optional `feComposite atop` draws the original shapes crisp over the goo, so only the joins are soft.

```js
/* filter.js: the goo filter, injected once per id; returns the url() to put on a <g filter=…> */
export function ensureGooFilter(id = "goo", { blur = 4.4, alpha = 20, bias = -8.6, crisp = true, pad = [30, 40] } = {}) {
  if (typeof document !== "undefined" && !document.getElementById(id)) {
    const [px, py] = pad;                     // the region past the shapes' box, so the blur isn't clipped
    document.body.insertAdjacentHTML("afterbegin",
      `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
        <filter id="${id}" x="-${px}%" y="-${py}%" width="${100 + 2 * px}%" height="${100 + 2 * py}%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="b"/>
          <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${alpha} ${bias}" result="g"/>
          ${crisp ? `<feComposite in="SourceGraphic" in2="g" operator="atop"/>` : ""}
        </filter></svg>`);
  }
  return `url(#${id})`;
}
```

| Use | blur | alpha, bias | region | crisp | Source |
|---|---|---|---|---|---|
| Slider blob (thumb, neck, bubble) | 3.2 | 20, −8 | −50% / 200% | no | `tip-slider.html`, `scrub-slider.html`, `tip-the-rider.html` |
| Seats, tables (bigger shapes) | 4.4 | 20, −8.6 | −30% −40% / 160% 180% | yes | `window-seat.html`, `table-for-n.html` |
| Seat map, zoomed out (smaller seats) | 3.4 | 20, −8.6 | −30% −40% / 160% 180% | yes | `best-seat.html` |

What the numbers do:
- **blur** sets how far apart shapes can be and still join, and how round the joins are.
- **alpha** sets how sharp the edge is.
- **bias** sets where the edge sits: more negative is thinner and joins less.
- Keep all three in step. A larger blur needs a stronger bias, or everything bloats.

Markup pattern (one ink per layer; text never inside):

```html
<svg class="goo" aria-hidden="true">              <!-- position:absolute; inset:0; overflow:visible; pointer-events:none -->
  <g class="ink" filter="url(#goo)">...rects, circles, necks (lines)...</g>
</svg>
<span class="label">...</span>                     <!-- labels in a normal layer on top, moved with transforms -->
```

---

## 2. Springs: one loop that sleeps

This is the same spring in all six screens. It mimics Motion's: stiffness and damping, stepped in slices of at most 1/240 s, all sharing one `requestAnimationFrame` loop that stops once every spring has settled.

```js
/* spring.js */
const mq = typeof matchMedia !== "undefined" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
export const reduced = () => !!mq?.matches;
const live = new Set(), frames = new Set();
let running = false, last = 0;

export function spring(init, { stiffness = 200, damping = 28, mass = 1 } = {}) {
  const s = {
    x: init, v: 0, target: init,
    set(t) { if (reduced()) return s.jump(t); s.target = t; live.add(s); wake(); },   // spring to t
    jump(x) { s.x = s.target = x; s.v = 0; live.add(s); wake(); },                    // be at x now
    kick(v) { if (reduced()) return; s.v += v; live.add(s); wake(); },                // a pop or squash: a push, then back
    step(dt) {
      const a = (-stiffness * (s.x - s.target) - damping * s.v) / mass;
      s.v += a * dt; s.x += s.v * dt;
      if (Math.abs(s.x - s.target) < 1e-3 && Math.abs(s.v) < 1e-3) { s.x = s.target; s.v = 0; live.delete(s); }
    },
  };
  return s;
}
export function onFrame(fn) { frames.add(fn); wake(); return () => frames.delete(fn); }   // paint, each frame while anything moves
function wake() { if (running || typeof requestAnimationFrame === "undefined") return; running = true; last = performance.now(); requestAnimationFrame(tick); }
function tick(now) {
  let dt = Math.min(.05, (now - last) / 1000); last = now;
  while (dt > 1e-6) { const h = Math.min(dt, 1 / 240); for (const s of [...live]) s.step(h); dt -= h; }
  for (const f of frames) f();
  if (live.size) requestAnimationFrame(tick); else running = false;   // the last frame has already painted the rest
}
```

Keep the loop on `requestAnimationFrame` and `performance.now()`. Our recorders step both with Playwright's `page.clock`, which is what makes frame-exact videos possible.

---

## 3. Neck: what makes things one group

A plain round-capped `<line>` from one shape's centre to the next, inside the goo layer. The filter turns that bar into a soft waist. Scale its width with each end's size, so a seat that's budding or melting has a neck that grows or fades with it.

```js
/* neck.js */
export function neck(line, a, b, width) {           // a, b: {x, y} centres; width: px (0 hides it)
  line.setAttribute("x1", a.x.toFixed(2)); line.setAttribute("y1", a.y.toFixed(2));
  line.setAttribute("x2", b.x.toFixed(2)); line.setAttribute("y2", b.y.toFixed(2));
  line.setAttribute("stroke-width", Math.max(0, width).toFixed(2));
}
// CSS: .neck{ stroke: var(--ink); stroke-linecap: round; }
```

**In Window Seat** (`window-seat.html`, around line 595), `NECK = 3`, which reads as 2–4px after the filter, the same at rest and on the move:

```js
necks.forEach((l, i) => {
  const a = you[i], b = you[i + 1], k = Math.max(0, Math.min(a.pop.x, b.pop.x, 1));   // the smaller end's size
  neck(l, { x: a.x.x + SEAT / 2, y: a.y.x + CUSH / 2 }, { x: b.x.x + SEAT / 2, y: b.y.x + CUSH / 2 }, NECK * k);
});
```

**Caterpillar drag:** the item you hold jumps to the finger, and each one after it *springs* to the one before it. The necks stretch as they trail.

```js
you.forEach((sp, i) => {
  const tx = i === 0 ? fingerX : you[i - 1].x.x + STEP, ty = i === 0 ? fingerY : you[i - 1].y.x;
  if (i === 0) { sp.x.jump(tx); sp.y.jump(ty); } else { sp.x.set(tx); sp.y.set(ty); }   // seat springs: 420 / 26
});
```

**Swelling while held:** a `grow` spring (380/24) goes to about 0.55 on pick-up. Each shape draws `w = SEAT·k + grow·16` by `h = CUSH·k + grow·4`, so the group swells into one blob. Labels fade with `1 − grow·0.7`.

---

## 4. Reach: the target stretches toward what you carry

From Window Seat's landing seats (`sockFrame`, `window-seat.html` around line 675). The target is a shape plus a chain of `ARM` circles. The chain points at the carried item and gets longer and thicker as it nears, until the two melt together. Far away it wobbles a little, like a feeler.

```js
/* reach.js: circles are ARM <circle>s inside the goo layer, under the carried shapes */
export function reach(circles, from, to, { life = 1, rx = 21, radius = 11.5, range = 280, t = performance.now() / 1000, seed = 0, still = false } = {}) {
  const dx = to.x - from.x, dy = to.y - from.y, d = Math.hypot(dx, dy);
  const near = Math.pow(Math.max(0, Math.min(1, 1 - d / range)), 1.3);          // 0 far … 1 touching
  const ux = d > 1 ? dx / d : 0, uy = d > 1 ? dy / d : 0;
  const len = still ? 0 : Math.min(d, (rx + 6) + Math.max(0, d - rx) * Math.pow(near, 1.25)) * life;
  const thick = life * Math.min(1, near * 2.2), n = circles.length;
  circles.forEach((c, j) => {
    const f = (j + 1) / n, wob = still ? 0 : Math.sin(t * 3.2 + seed + j * .9) * 3 * (1 - near) * f;
    c.setAttribute("cx", (from.x + ux * len * f - uy * wob).toFixed(2));
    c.setAttribute("cy", (from.y + uy * len * f + ux * wob).toFixed(2));
    c.setAttribute("r", Math.max(0, radius * (1 - .5 * f) * thick).toFixed(2));   // tapers toward the tip
  });
  return near;                                                                    // scale the target with .8 + .2·near
}
```

- **Fading targets in and out:** `life += (want − life) · min(1, dt · (want ? 9 : 8))`. Remove a target once `life < 0.02`.
- **Colour:** the targets are the accent (orange `#f2421f` or `--led`). While carried, the carried shapes turn plain (`--app-fg`), so the reach visibly *meets* them. They return to the accent 260ms after the drop.

### Bridge or snap: the Best Seat variant (`best-seat.html` around line 790)

A single neck line instead of a chain. Within 40px it bridges all the way. Beyond that it's capped at 24px and becomes a teardrop, so pulling away *snaps* the bridge.

```js
const near = d < 40;
const len = (near ? d : Math.min(d * .55, 24)) * reachS * sc;                     // reachS: a spring 0→1 while carrying
const wid = (near ? 5.5 : 6 - Math.min(1.5, (d - 40) / 60)) * reachS * Math.min(1, sc);
neck(line, from, { x: from.x + dx / d * len, y: from.y + dy / d * len }, wid);
```

---

## 5. Lifecycle: bud, melt, pop, swallow

All from `window-seat.html` (around lines 520–550 and 745–815).

| Moment | How | Numbers |
|---|---|---|
| **Bud** (one added) | Spawn it at the *current* position of the last item, then spring it to its place; `pop.jump(.2); pop.set(1)`; plus a `grow` pulse | position 420/26, pop 520/14; pulse `grow.set(.55)` then `set(0)` after 170ms |
| **Melt** (one removed) | Keep drawing it while it springs onto its neighbour's target with `pop.set(.15)`, then remove it | removed after 320ms |
| **Pop** (split back after a drop) | `pop.v += 6 + i·1.5` on each item, so the split ripples along the group | pop 520/14 (underdamped on purpose) |
| **Grow in from a tap** | `pop.jump(0)`, then `setTimeout(() => pop.set(1), i·70)` | a 70ms stagger |
| **Swallow** (the target takes the drop) | The target's scale over 460ms: swells to 1.1 in the first 25%, then shrinks out under the dropped item with `1 − easeOut` (cubic) | `lk < .25 ? 1 + lk·.4 : 1.1·(1 − easeOut((lk − .25)/.75))` |

```js
function meltInto(sp, into) {           // the reverse of budding: slide onto the neighbour, shrink, then go
  if (reduced()) return remove(sp);
  sp.x.set(into.x.target); sp.y.set(into.y.target); sp.pop.set(.15);
  setTimeout(() => remove(sp), 320);
}
```

---

## 6. Fuse: units become one whole (`table-for-n.html` around line 500)

Each unit is a rect in the goo layer. Inner units are widened by 6px on every joined side, so neighbours *overlap* and the filter welds the seam. A new unit starts at the last visible unit's position and springs out. Removed units spring their scale to 0 and melt away.

```js
for (let i = 0; i < k; i++) {
  const l = i > 0 ? 6 : 0, r = i < k - 1 ? 6 : 0;                  // overlap into each neighbour
  units.push({ x: x0 + U / 2 + i * U + (r - l) / 2, w: U + l + r, rx: RX });
}
// on set(): a unit that wasn't showing starts where the last one is, then springs to its place
if (u.s.target === 0) { u.x.jump(last ? last.x.x : 0); u.w.jump(t.w); u.rx.jump(t.rx); }
u.x.set(t.x); u.w.set(t.w); u.rx.set(t.rx); u.s.set(1);              // units 230/23, scale 300/22
```

Extras that sell it:
- Chairs are born at half their final offset and spring out (190/20, scale 380/18).
- Plates arrive 120ms after their chair.
- The view re-frames itself as the whole grows.

---

## 7. Value bubble: the reading grows out of the control (`tip-slider.html`, `gooSlider(el, opts)` at around line 175)

This is already one reusable function. Port it as is.

- **Options:** `min`, `max`, `value`, `fmt(v)` (the label HTML), `ticks`, `segments` (chapter breaks), `pull(v, pressed)` (magnetic stops), `stops` (values that squash on landing), `detach` and `onDetach` (pinch off and float away on release), `keyStep`, `text(v)` (`aria-valuetext`).
- **One blob in the goo layer:** `<line class="gs-neck"/><rect class="gs-bub"/><circle class="gs-thumb" r="8"/>`.

| Spring | stiffness / damping | Role |
|---|---|---|
| `tx` (thumb) | 700 / 46 | Snappy, follows the pointer |
| `bx` (bubble x) | 210 / 17 | **Trails** the thumb, which is the whole feel |
| `rise` | 300 / 19 | 0 inside the thumb, 1 above it |
| `bw` (bubble width) | 420 / 34 | Eases as the label text changes |
| `sq` (squash) | 520 / 11 | `v += 9` on landing on a stop; w × (1 + .08q), h × (1 − .12q) |
| `away` (detach) | 90 / 18 | Slow float-off. The neck pinches first: `width × max(0, 1 − 3a)` |

Geometry:
- **Bubble:** scale `k = (.35 + .65·min(1, rise))·(1 − .45·away)`, and `cy = TY − 36·rise − (BH − 26)/2·rise − 30·away`.
- **Neck:** 5.5px wide, `× min(1, rise·1.6)`.
- **Label:** opacity `max(0, (rise − .35)/.65)`, scale `.7 + .3·rise`.
- **Goo layer:** extends 60px past each end of the track, so the bubble isn't clipped at the extremes.
- **Keys:** arrows ±1, Page Up/Down ±10, Home/End. The bubble rises while keys are pressed and sinks 900ms after the last one.

---

## 8. Gotchas we already hit

- **A `<use>` of a `<symbol>` still draws at width 0.** Hide shapes outright (`display: none`) when their scale is below about 0.4, or dropped items leave ghosts behind (`best-seat.html`).
- **Colour changes inside the goo:** transition `fill` and `stroke` over .25s, or the whole blob flashes.
- **Labels and the reach:** put the label on the *far* side of the group from the target, so the reach never runs into it (`placeTag` in `window-seat.html`).
- **Hit areas:** test against the real item boxes plus 4px of slop, never against the goo (it's `pointer-events: none`).
- **Ending a drag:** listen to `pointerup`, `pointercancel` *and* `lostpointercapture`, and use `setPointerCapture` on press.
- **Reduced motion:** springs jump, there's no wobble or reach, and pops and squashes are skipped. But state still shows through colour and position.
- **Recording:** WAAPI animations don't follow `page.clock`, so our recorders step them by hand (`__anims` in `tools/video-cab.mjs`). Prefer springs over CSS animations for anything that will be filmed.
