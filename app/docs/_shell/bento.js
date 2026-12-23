/*
  What the overview shows: fourteen cards, six of them big, so there's always
  one thing to look at first and one or two quiet ones beside it. Where each
  goes is drawn as a map in bento.css; here are the letters it's drawn with.

  Mascot, the orb and Persona move without being touched, so no two of them
  share a band. Everything else waits until it's used. The sidebar has the rest of the kit.
*/

/** @typedef {"big" | "tall" | "small"} Size */

/** In the order they're read, each with a handful of words: what to do, or what to watch for.
    @type {[spot: string, size: Size, slug: string, line: string][]} */
export const CARDS = [
  ["a", "big", "mascot", "A drop of goo with moods"],
  ["b", "small", "slider", "The number grows out of the thumb"],
  ["c", "small", "avatar-group", "Point at them and they part"],
  ["d", "big", "dial", "Every stop holds until you turn past it"],
  ["e", "tall", "switch", "The knob stretches as it crosses"],
  ["f", "small", "swarm", "Grains that flock to a voice"],
  ["g", "small", "swipe-to-confirm", "All the way across, or it slips back"],
  ["h", "big", "file-upload", "Drag a file in and the goo reaches for it"],
  ["i", "tall", "select", "The list pours out of the field"],
  ["j", "big", "popover", "Menus pour out of their button"],
  ["k", "big", "persona", "A face for your agent"],
  ["l", "tall", "pagination-dots", "The dot stretches to the next page"],
  ["m", "big", "colour-swatches", "Pick one and it pours in"],
  ["n", "tall", "tabs", "The marker pulls across to the next one"],
];
