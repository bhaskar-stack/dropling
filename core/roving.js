/*
  Roving focus: where an arrow key goes in a row of options.

  A radio group or a tab list is one stop for Tab; inside it the arrows move
  between the options, skipping the ones that are off, and wrap at the ends.
  Home and End jump to the first and last that can be chosen. Every component
  with a row like that asks this, so they all move the same way.
*/

const KEYS = {
  horizontal: { next: ["ArrowRight"], prev: ["ArrowLeft"] },
  vertical: { next: ["ArrowDown"], prev: ["ArrowUp"] },
  both: { next: ["ArrowRight", "ArrowDown"], prev: ["ArrowLeft", "ArrowUp"] },
};

/**
 * @param {number} from  the focused option's index
 * @param {string} key  KeyboardEvent.key
 * @param {boolean[]} disabled  one per option
 * @param {{ orientation?: "horizontal" | "vertical" | "both", rtl?: boolean }} [options]
 * @returns {number} the option to move to, or -1 if the key isn't one of these or nothing can be chosen
 */
export function rovingIndex(from, key, disabled, { orientation = "horizontal", rtl = false } = {}) {
  const n = disabled.length;
  const open = (i) => i >= 0 && i < n && !disabled[i];
  if (!disabled.some((d) => !d)) return -1;
  if (key === "Home") return disabled.findIndex((d) => !d);
  if (key === "End") return n - 1 - [...disabled].reverse().findIndex((d) => !d);
  const keys = KEYS[orientation];
  let step = keys.next.includes(key) ? 1 : keys.prev.includes(key) ? -1 : 0;
  if (!step) return -1;
  if (rtl && (key === "ArrowLeft" || key === "ArrowRight")) step = -step;
  let i = from;
  for (let k = 0; k < n; k++) {
    i = (i + step + n) % n;
    if (open(i)) return i;
  }
  return -1;
}
