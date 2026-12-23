/*
  Where each card on the overview sits. A small one takes one cell, a deep one
  two rows, a broad one two columns, so two small cards stack beside a tall one.

  It's worked out on the server, once per number of columns, and handed to the
  stylesheet as plain grid lines. So nothing is measured in the browser, and the
  page is in place from its first paint.
*/

/** @typedef {"small" | "tall" | "wide" | "big"} Size */
/** @typedef {{ slug: string, col: number, row: number, w: number, h: number }} Spot */

/** The components the overview shows, in order, and the room each is given. Not all of them: the ones where the goo
    does the most, set out so that no two neighbours do the same thing. The sidebar has the rest. With each, a handful
    of words: what to do, or what to watch for.
    @type {[slug: string, size: Size, line: string][]} */
export const CARDS = [
  ["mascot", "big", "A drop of goo with moods"],
  ["colour-swatches", "tall", "Pick one and it pours in"],
  ["stepper", "small", "Each guest takes a seat"],
  ["slider", "wide", "The number grows out of the thumb"],
  ["delete-items", "wide", "Each one pours into the bin"],
  ["swarm", "small", "Grains that flock to a voice"],
  ["avatar-group", "small", "Point at them and they part"],
  ["swipe-to-confirm", "small", "All the way across, or it slips back"],
  ["taffy", "small", "Folds like pulled sugar"],
  ["pagination-dots", "tall", "The dot stretches to the next page"],
  ["dial", "wide", "Every stop holds until you turn past it"],
  ["spike", "small", "Bristles to the sound of a voice"],
  ["action-button", "small", "Press it and the rest bud out"],
  ["group-select", "wide", "Seats that stay together"],
  ["persona", "tall", "A face for your agent"],
  ["popover", "tall", "Menus pour out of their button"],
  ["toast-stack", "tall", "A few in a row merge into one"],
  ["glaze", "small", "Icing that pours as it speaks"],
];
const SIZES = Object.fromEntries(CARDS.map(([slug, size]) => [slug, size]));

const CELLS = { small: [1, 1], tall: [1, 2], wide: [2, 1], big: [2, 2] };

/**
 * Fills the grid from the top left. Each empty cell takes the first card still
 * waiting that fits there, so cards stay close to the order they came in.
 * Where nothing fits, a neighbour grows into the gap; there are never holes.
 * The cards come back in reading order, which is the order to put them on the page.
 * @param {string[]} slugs
 * @param {number} cols
 * @param {Record<string, Size>} [sizes]
 * @returns {Spot[]}
 */
export function pack(slugs, cols, sizes = SIZES) {
  /** @type {(Spot | undefined)[][]} */
  const grid = [];
  /** @type {Spot[]} */
  const spots = [];
  const waiting = [...slugs];
  const at = (/** @type {number} */ r, /** @type {number} */ c) => (grid[r] ??= Array(cols).fill(undefined))[c];
  const free = (/** @type {number} */ row, /** @type {number} */ col, /** @type {number} */ w, /** @type {number} */ h) => {
    if (row < 0 || col < 0 || col + w > cols) return false;
    for (let r = row; r < row + h; r++) for (let c = col; c < col + w; c++) if (at(r, c)) return false;
    return true;
  };
  const claim = (/** @type {Spot} */ s) => {
    for (let r = s.row; r < s.row + s.h; r++) for (let c = s.col; c < s.col + s.w; c++) { at(r, c); grid[r][c] = s; }
  };
  const need = (/** @type {string} */ slug) => {
    const [w, h] = CELLS[sizes[slug] ?? "small"];
    return [Math.min(w, cols), h];
  };
  /* the card to the left widens, or the one above deepens, whichever covers the gap and stays a rectangle */
  const grow = (/** @type {number} */ r, /** @type {number} */ c) => {
    const left = c > 0 ? at(r, c - 1) : undefined, above = r > 0 ? at(r - 1, c) : undefined;
    if (left && free(left.row, c, 1, left.h)) { left.w++; claim(left); return true; }
    if (above && free(r, above.col, above.w, 1)) { above.h++; claim(above); return true; }
    return false;
  };

  for (let r = 0; waiting.length; r++) {
    for (let c = 0; c < cols && waiting.length; c++) {
      if (at(r, c)) continue;
      let i = waiting.findIndex((slug) => { const [w, h] = need(slug); return free(r, c, w, h); });
      if (i < 0 && grow(r, c)) continue;
      /* boxed in on every side: the next card comes in at one column, which every demo can live with on a phone */
      const [, h] = need(waiting[Math.max(i, 0)]);
      const w = i < 0 ? 1 : need(waiting[i])[0];
      i = Math.max(i, 0);
      const spot = { slug: waiting.splice(i, 1)[0], col: c, row: r, w, h };
      claim(spot);
      spots.push(spot);
    }
  }
  /* the last rows: whatever is still open goes to a neighbour, so the page ends on a straight edge */
  for (let r = 0; r < grid.length; r++) for (let c = 0; c < cols; c++) if (!at(r, c)) grow(r, c);
  return spots;
}
