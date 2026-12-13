/*
  The goo filter.

  Blur the shapes, then cut the alpha hard. Shapes that come within about two
  blur radii of each other melt into one, and pull apart through a neck that
  thins and snaps. With crisp on, the original shapes are drawn sharp over the
  goo, so only the joins go soft.

  The three numbers move together: blur sets how far apart shapes can be and
  still join (and how round the joins are), alpha how sharp the edge is, and
  bias where the edge sits (more negative is thinner and joins less). A bigger
  blur needs a stronger bias or everything bloats.
*/

/**
 * @typedef {object} GooOptions
 * @property {number} [blur]   stdDeviation of the blur, px
 * @property {number} [alpha]  how hard the alpha is cut
 * @property {number} [bias]   where the edge sits
 * @property {boolean} [crisp] draw the source shapes sharp over the goo
 * @property {[number, number]} [region] how far the filter reaches past the shapes' box, % of it [x, y]
 */

/* the tuned settings, by what's being drawn */
/** @type {Readonly<Record<"slider" | "seats" | "map" | "body", GooOptions>>} */
export const GOO = Object.freeze({
  /* a slider's thumb, neck and bubble: small shapes, soft all over */
  slider: { blur: 3.2, alpha: 20, bias: -8, crisp: false, region: [50, 50] },
  /* seats, tables: bigger shapes, kept crisp, soft only where they join */
  seats: { blur: 4.4, alpha: 20, bias: -8.6, crisp: true, region: [30, 40] },
  /* a zoomed-out seat map: smaller seats, a tighter join */
  map: { blur: 3.4, alpha: 20, bias: -8.6, crisp: true, region: [30, 40] },
  /* a goo body (core/body.js): soft all over, so beads read as limbs, but tight
     enough that a limb lying a few px from another keeps its own line */
  body: { blur: 2.4, alpha: 20, bias: -8.2, crisp: false, region: [20, 30] },
});

/**
 * The <filter> element as markup, for server rendering or a static page, so
 * the goo is right on the first paint.
 * @param {string} id
 * @param {GooOptions} [options]
 */
export function gooFilterMarkup(id, { blur = 4.4, alpha = 20, bias = -8.6, crisp = true, region = [30, 40] } = {}) {
  const [rx, ry] = region;
  return `<filter id="${id}" x="-${rx}%" y="-${ry}%" width="${100 + 2 * rx}%" height="${100 + 2 * ry}%">`
    + `<feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="b"/>`
    + `<feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${alpha} ${bias}" result="g"/>`
    + (crisp ? `<feComposite in="SourceGraphic" in2="g" operator="atop"/>` : "")
    + `</filter>`;
}

/**
 * Put the filter on the page once (the first call for an id wins) and return
 * the url() to set on a goo layer: <g filter={ensureGooFilter("gk-goo")}>.
 * Safe to call on the server: it only returns the url there.
 * @param {string} id
 * @param {GooOptions} [options]
 */
export function ensureGooFilter(id, options) {
  if (typeof document !== "undefined" && !document.getElementById(id)) {
    const sheet = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    sheet.setAttribute("width", "0");
    sheet.setAttribute("height", "0");
    sheet.setAttribute("aria-hidden", "true");
    sheet.setAttribute("data-gk-filters", "");
    sheet.style.position = "absolute";
    sheet.innerHTML = gooFilterMarkup(id, options);
    document.body.prepend(sheet);
  }
  return `url(#${id})`;
}
