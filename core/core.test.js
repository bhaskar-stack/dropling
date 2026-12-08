/* The core's promises, checked without a browser: springs land and the loop
   sleeps; reduced motion jumps; mount leaves nothing behind, even mounted twice
   the way Strict Mode does it. */

import { test } from "node:test";
import assert from "node:assert/strict";

/* a frame clock we step by hand */
const queue = [];
let clock = 0;
globalThis.performance = { now: () => clock };
globalThis.requestAnimationFrame = (cb) => queue.push(cb);
function frames(n = 1, ms = 1000 / 60) {
  for (let i = 0; i < n && queue.length; i++) {
    clock += ms;
    const due = queue.splice(0);
    due.forEach((cb) => cb(clock));
  }
}
const settle = () => frames(600);

const { spring, onFrame, animate, forceReducedMotion, SPRINGS } = await import("./spring.js");
const { mount } = await import("./mount.js");
const { swallowScale } = await import("./lifecycle.js");

test("a spring lands on its target and the loop goes to sleep", () => {
  const s = spring(0, SPRINGS.bubble);
  s.set(100);
  frames(3);
  assert.ok(s.x > 0 && s.x < 100, "moving after a few frames");
  settle();
  assert.equal(s.x, 100);
  assert.equal(s.settled, true);
  assert.equal(queue.length, 0, "no frame scheduled once everything rests");
});

test("an underdamped spring overshoots, a squash springs back to rest", () => {
  const s = spring(0, SPRINGS.squash);
  let peak = 0;
  const stop = onFrame(() => { peak = Math.max(peak, s.x); });
  s.kick(9);
  settle();
  stop();
  assert.ok(peak > 0.05, "it moved");
  assert.equal(s.x, 0, "and came back");
});

test("reduced motion: set jumps, kick does nothing", () => {
  forceReducedMotion(true);
  const s = spring(0);
  s.set(42);
  assert.equal(s.x, 42);
  s.kick(50);
  assert.equal(s.v, 0);
  forceReducedMotion(null);
  settle();
});

test("a ticker keeps the loop awake until it says stop", () => {
  let n = 0;
  animate(() => ++n < 5);
  settle();
  assert.equal(n, 5);
  assert.equal(queue.length, 0);
});

test("swallow swells to 1.1, then shrinks to nothing", () => {
  assert.equal(swallowScale(0), 1);
  assert.ok(Math.abs(swallowScale(0.25) - 1.1) < 1e-9);
  assert.ok(Math.abs(swallowScale(1)) < 1e-9);
});

/* ---- mount ---- */

class CountingTarget extends EventTarget {
  listeners = 0;
  addEventListener(...a) { this.listeners++; super.addEventListener(...a); }
  removeEventListener(...a) { this.listeners--; super.removeEventListener(...a); }
}
function fakeElement() {
  const attrs = new Map(), kids = [];
  const el = new CountingTarget();
  Object.assign(el, {
    kids,
    hasAttribute: (k) => attrs.has(k),
    getAttribute: (k) => (attrs.has(k) ? attrs.get(k) : null),
    setAttribute: (k, v) => attrs.set(k, String(v)),
    removeAttribute: (k) => attrs.delete(k),
    insertBefore: (node) => { kids.push(node); node.parentNode = el; return node; },
    removeChild: (node) => { kids.splice(kids.indexOf(node), 1); node.parentNode = null; return node; },
  });
  return el;
}

function engine(root, scope) {
  let fired = 0;
  scope.on(root, "pointerdown", () => fired++);
  scope.on(root, "keydown", () => fired++);
  scope.attr(root, "role", "slider");
  scope.append(root, { parentNode: null });
  scope.timeout(() => { fired += 100; }, 50);
  scope.frame(() => {});
  return { fired: () => fired };
}

test("mount, unmount, mount again (Strict Mode): no listeners or nodes left over", () => {
  const root = fakeElement();
  root.setAttribute("role", "group");

  const first = mount(root, engine);
  assert.equal(root.listeners, 2);
  assert.equal(root.getAttribute("role"), "slider");
  first.unmount();
  assert.equal(root.listeners, 0);
  assert.equal(root.kids.length, 0);
  assert.equal(root.getAttribute("role"), "group", "attributes put back as they were");

  const second = mount(root, engine);
  assert.equal(root.listeners, 2, "a second mount doesn't double up");
  assert.equal(root.kids.length, 1);
  root.dispatchEvent(new Event("pointerdown"));
  assert.equal(second.api.fired(), 1);
  second.unmount();
  second.unmount();                                   // unmounting twice is harmless
  assert.equal(root.listeners, 0);
  settle();
});

const { rovingIndex } = await import("./roving.js");

test("arrows move between the options that are on, wrapping at the ends", () => {
  const off = [false, true, false, false];               // the second one is off
  assert.equal(rovingIndex(0, "ArrowRight", off), 2);    // skips it
  assert.equal(rovingIndex(3, "ArrowRight", off), 0);    // wraps
  assert.equal(rovingIndex(0, "ArrowLeft", off), 3);
  assert.equal(rovingIndex(0, "ArrowDown", off), -1);    // not a key for a row
  assert.equal(rovingIndex(0, "ArrowDown", off, { orientation: "both" }), 2);
  assert.equal(rovingIndex(0, "ArrowRight", off, { rtl: true }), 3);
  assert.equal(rovingIndex(2, "Home", [true, false, false]), 1);
  assert.equal(rovingIndex(0, "End", [false, false, true]), 1);
  assert.equal(rovingIndex(0, "ArrowRight", [true, true]), -1);  // nothing to choose
  assert.equal(rovingIndex(0, "a", off), -1);
});

const { letGoShare, LET_GO_CUT } = await import("./lifecycle.js");

test("what lets go is gone at a fifth of itself, and whole at the start", () => {
  assert.equal(letGoShare(1), 1);
  assert.equal(letGoShare(LET_GO_CUT), 0);
  assert.equal(letGoShare(0.1), 0);
  assert.equal(letGoShare(-0.05), 0);            // a spring's undershoot stays gone
  assert.ok(Math.abs(letGoShare(0.6) - 0.5) < 1e-9);
});
