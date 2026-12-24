/*
  Pagination Dots: the current page as letting go, along a row of dots.

  Turn the page and the current dot stretches towards the next one: a share
  of it stays behind and melts back while a neck holds the two together, then
  the neck pinches off and the dot lands with a small squash along the row.
  A page away the two dots are close, so it reads as one dot stretching over;
  a jump across the row leaves on a longer neck.

  This is the Radio Group engine (engines/radio-group.js) with a smaller dot,
  reading the current page from aria-selected:

    const { api } = mount(list, paginationDots);
    api.update();
*/

import { radioGroup } from "./radio-group.js";

const DOT_R = 4;   // the same size as the quiet dots, so the ink covers one exactly

/** @param {HTMLElement} root  @param {import("../core/mount.js").Scope} scope */
export function paginationDots(root, scope) {
  return radioGroup(root, scope, {
    ring: ".dl-pagination-dots-dot",
    item: '[role="tab"]',
    prefix: "dl-pagination-dots",
    dotR: DOT_R,
    chosen: () => [...root.querySelectorAll('[role="tab"]')].findIndex((el) => el.getAttribute("aria-selected") === "true"),
  });
}
