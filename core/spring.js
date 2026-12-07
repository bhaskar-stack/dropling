/*
  Springs, and the one frame loop they all share.

  A spring is a value pulled toward a target by a stiffness and slowed by a
  damping, like Motion's. Every spring on the page steps in the same
  requestAnimationFrame loop, in slices of at most 1/240 s so a stiff spring
  can't overshoot itself on a slow frame, and the loop goes to sleep the moment
  the last one settles. Nothing ticks while nothing moves.

  The loop reads only requestAnimationFrame and performance.now(), so a
  recorder that steps the page clock (Playwright's page.clock) gets frame-exact
  video.

  The tuned numbers from the original screens live in SPRINGS, so a component
  asks for the feel by name ("the bubble trails the thumb") rather than
  repeating 210 / 17 everywhere.
*/

/** @typedef {{ stiffness?: number, damping?: number, mass?: number }} SpringOptions */

const SLICE_S = 1 / 240;          // the longest step a spring takes at once
const MAX_FRAME_S = 0.05;         // a dropped frame or a background tab can't fling things
const REST = 1e-3;                // close enough, and slow enough, to call it settled

/* the tuned feels, by role: stiffness / damping, from the six gooey screens */
export const SPRINGS = Object.freeze({
  thumb: { stiffness: 700, damping: 46 },     // the slider thumb: snappy, right under the finger
  bubble: { stiffness: 210, damping: 17 },    // the value bubble: trails the thumb, which is the whole feel
  rise: { stiffness: 300, damping: 19 },      // the bubble growing up out of the thumb
  width: { stiffness: 420, damping: 34 },     // a bubble easing to fit new text
  squash: { stiffness: 520, damping: 11 },    // the squash on landing on a stop: very underdamped
  away: { stiffness: 90, damping: 18 },       // a let-go bubble floating off, slowly
  seat: { stiffness: 420, damping: 26 },      // a grouped item moving, and trailing the one before it
  pop: { stiffness: 520, damping: 14 },       // an item's size: underdamped so a split ripples
  grow: { stiffness: 380, damping: 24 },      // a group swelling into one blob
  unit: { stiffness: 230, damping: 23 },      // a fused unit sliding out of the last one
  unitScale: { stiffness: 300, damping: 22 }, // and its size as it arrives or melts
});

/* ---- reduced motion ---- */

const query = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
let forced = /** @type {boolean | null} */ (null);

/** True when motion should be cut: springs jump, kicks do nothing. */
export const reduced = () => (forced ?? !!query?.matches);

/** Override the system setting (a playground switch, a test); null hands it back. */
export function forceReducedMotion(on) { forced = on; }

/* ---- the loop ---- */

const live = new Set();           // springs still moving
const painters = new Set();       // run once per frame while anything moves
const tickers = new Set();        // run per frame with (dt, now) until they return false
let running = false;
let last = 0;

const hasFrames = () => typeof requestAnimationFrame === "function";

function wake() {
  if (running || !hasFrames()) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(tick);
}

function tick(now) {
  let dt = Math.min(MAX_FRAME_S, Math.max(0, now - last) / 1000);
  const frameDt = dt;
  last = now;
  while (dt > 1e-6) {
    const h = Math.min(dt, SLICE_S);
    for (const s of [...live]) s.step(h);
    dt -= h;
  }
  for (const fn of [...tickers]) if (fn(frameDt, now) === false) tickers.delete(fn);
  for (const fn of [...painters]) fn(now);
  if (live.size || tickers.size) requestAnimationFrame(tick);
  else running = false;         // this frame has already painted the resting values
}

/**
 * Paint each frame while anything moves. Returns a function that stops it.
 * @param {(now: number) => void} fn
 */
export function onFrame(fn) {
  painters.add(fn);
  wake();
  return () => painters.delete(fn);
}

/**
 * Keep the loop awake for something that isn't a spring (a wobble, a timed
 * swallow): fn(dt, now) runs every frame until it returns false.
 * Returns a function that stops it early.
 * @param {(dt: number, now: number) => boolean | void} fn
 */
export function animate(fn) {
  tickers.add(fn);
  wake();
  return () => tickers.delete(fn);
}

/** Paint once on the next frame, even if nothing is moving (after a resize, say). */
export function requestPaint() {
  wake();
}

/* ---- a spring ---- */

/**
 * @param {number} init
 * @param {SpringOptions} [options]
 */
export function spring(init, { stiffness = 200, damping = 28, mass = 1 } = {}) {
  const s = {
    x: init,
    v: 0,
    target: init,
    /** Spring to t (or jump there, under reduced motion). */
    set(t) {
      if (reduced()) return s.jump(t);
      s.target = t;
      live.add(s);
      wake();
    },
    /** Be at x now, at rest. */
    jump(x) {
      s.x = s.target = x;
      s.v = 0;
      live.add(s);
      wake();
    },
    /** A push that springs back: a pop, a squash. Skipped under reduced motion. */
    kick(v) {
      if (reduced()) return;
      s.v += v;
      live.add(s);
      wake();
    },
    get settled() {
      return !live.has(s);
    },
    step(dt) {
      const a = (-stiffness * (s.x - s.target) - damping * s.v) / mass;
      s.v += a * dt;
      s.x += s.v * dt;
      if (Math.abs(s.x - s.target) < REST && Math.abs(s.v) < REST) {
        s.x = s.target;
        s.v = 0;
        live.delete(s);
      }
    },
  };
  return s;
}

/** @typedef {ReturnType<typeof spring>} Spring */
