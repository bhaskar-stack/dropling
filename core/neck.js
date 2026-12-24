/*
  The neck: what makes things one group.

  A plain round-capped line from one shape's centre to the next, inside the goo
  layer. The filter softens the bar into a waist, so two seats read as joined
  without looking welded. Scale the width with the smaller end's size, so a
  shape that's budding or melting has a neck that grows or fades with it.

  CSS for the line: stroke: <the layer's ink>; stroke-linecap: round; fill: none.
*/

import { paintAttr } from "./paint.js";

/** Window Seat's neck: reads as 2–4px once the filter has softened it, at rest and on the move. */
export const NECK_WIDTH = 3;

/**
 * @param {SVGLineElement} line
 * @param {{x: number, y: number}} a  one centre
 * @param {{x: number, y: number}} b  the other
 * @param {number} width  px; 0 hides it
 */
export function neck(line, a, b, width) {
  paintAttr(line, "x1", a.x.toFixed(2));
  paintAttr(line, "y1", a.y.toFixed(2));
  paintAttr(line, "x2", b.x.toFixed(2));
  paintAttr(line, "y2", b.y.toFixed(2));
  paintAttr(line, "stroke-width", Math.max(0, width).toFixed(2));
}

/**
 * Keep a pool of neck lines the right length: one between each pair of
 * neighbours. New ones go into the layer; spare ones are removed.
 * @param {SVGLineElement[]} pool
 * @param {number} count
 * @param {SVGElement} layer
 * @param {string} [className]
 */
export function fitNecks(pool, count, layer, className = "neck") {
  while (pool.length < count) {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("class", className);
    layer.appendChild(line);
    pool.push(line);
  }
  while (pool.length > count) pool.pop().remove();
  return pool;
}
