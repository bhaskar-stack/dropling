/* One pointer listener for every character on the page, however many there are. */

/** @type {Set<(p: { x: number, y: number } | null) => void>} */
const watchers = new Set();
const onMove = (e) => { for (const fn of watchers) fn({ x: e.clientX, y: e.clientY }); };
const onLeave = () => { for (const fn of watchers) fn(null); };
export function watchPointer(fn) {
  if (!watchers.size) {
    addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
  }
  watchers.add(fn);
  return () => {
    watchers.delete(fn);
    if (watchers.size) return;
    removeEventListener("pointermove", onMove);
    document.documentElement.removeEventListener("pointerleave", onLeave);
  };
}
