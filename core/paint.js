/*
  Write only what changed.

  While anything moves, every component on the page paints, and most of them
  are at rest: they'd set each circle and line to exactly where it already is.
  Chrome shrugs that off. Safari takes any write as a change and runs the goo
  filter again, so one quiet card could make the whole page stutter. Asking
  first costs almost nothing, and a shape at rest stays at rest.
*/

/**
 * Set an attribute, unless it already says that. For anything an engine writes each frame.
 * @param {Element} el
 * @param {string} name
 * @param {string} value
 */
export function paintAttr(el, name, value) {
  if (el.getAttribute(name) !== value) el.setAttribute(name, value);
}
