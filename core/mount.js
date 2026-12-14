/*
  Mount: run an engine, and be able to undo everything it did.

  An engine is plain JS: it adds listeners, observers, timers, frame painters
  and a few DOM nodes. React's Strict Mode mounts, unmounts and mounts again in
  development, and a real app unmounts on every route change, so whatever an
  engine attaches has to come off cleanly. Rather than trust every engine to
  write its own teardown, it attaches things through a scope that records
  them, and unmount() walks the record backwards.

  const { api, unmount } = mount(el, gooSliderEngine, { value: 15 });
  // in React: useEffect(() => mount(ref.current, engine, opts).unmount, []);

  The scope also says whether the engine is still alive, for anything that
  resolves later (fonts loading, an image decoding). While any component is
  mounted, the focus bead (core/focus-bead.js) shows where keyboard focus is.
*/

import { onFrame, animate } from "./spring.js";
import { holdFocusBead } from "./focus-bead.js";

/**
 * @typedef {object} Scope
 * @property {(target: EventTarget, type: string, fn: EventListenerOrEventListenerObject, options?: AddEventListenerOptions | boolean) => void} on
 * @property {(fn: () => void, ms?: number) => number} timeout  cleared on unmount
 * @property {(fn: (now: number) => void) => void} frame  paint while anything moves
 * @property {(fn: (dt: number, now: number) => boolean | void) => void} animate  a ticker, stopped on unmount
 * @property {(el: Element, fn: ResizeObserverCallback) => void} resize
 * @property {<T extends { disconnect(): void }>(observer: T) => T} observe  any observer, disconnected on unmount
 * @property {<T extends Node>(parent: Node, node: T, before?: Node | null) => T} append  removed on unmount
 * @property {(el: Element, name: string, value: string) => void} attr  put back as it was on unmount
 * @property {(fn: () => void) => void} defer  any other undo
 * @property {() => boolean} alive
 */

/**
 * @template {Element} R
 * @template O, A
 * @param {R} root
 * @param {(root: R, scope: Scope, options: O) => A} engine
 * @param {O} [options]
 * @returns {{ api: A, unmount: () => void }}
 */
export function mount(root, engine, options) {
  /** @type {(() => void)[]} */
  const undo = [];
  let alive = true;
  const defer = (fn) => { if (alive) undo.push(fn); else fn(); };

  /** @type {Scope} */
  const scope = {
    on(target, type, fn, opts) {
      target.addEventListener(type, fn, opts);
      defer(() => target.removeEventListener(type, fn, opts));
    },
    timeout(fn, ms = 0) {
      const id = setTimeout(() => { if (alive) fn(); }, ms);
      defer(() => clearTimeout(id));
      return id;
    },
    frame(fn) {
      defer(onFrame(fn));
    },
    animate(fn) {
      defer(animate(fn));
    },
    resize(el, fn) {
      if (typeof ResizeObserver === "undefined") return;
      const ro = new ResizeObserver(fn);
      ro.observe(el);
      defer(() => ro.disconnect());
    },
    observe(observer) {
      defer(() => observer.disconnect());
      return observer;
    },
    append(parent, node, before = null) {
      parent.insertBefore(node, before);
      defer(() => node.parentNode?.removeChild(node));
      return node;
    },
    attr(el, name, value) {
      const had = el.hasAttribute(name), was = el.getAttribute(name);
      el.setAttribute(name, value);
      defer(() => { if (had) el.setAttribute(name, /** @type {string} */ (was)); else el.removeAttribute(name); });
    },
    defer,
    alive: () => alive,
  };

  // every component shows keyboard focus as a drop of ink, never a ring (core/focus-bead.js)
  defer(holdFocusBead());
  const api = engine(root, scope, /** @type {O} */ (options));

  return {
    api,
    unmount() {
      if (!alive) return;
      alive = false;
      while (undo.length) undo.pop()();
    },
  };
}
