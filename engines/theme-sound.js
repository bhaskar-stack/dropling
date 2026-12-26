/*
  What a new theme sounds like as it arrives (theme-reveal.js), for a switcher that's been given a sound.

  Each sounds the way it looks:

    ripple  a warm chord that swells up as the light spreads, and has faded by the time the page lies flat
    drop    one wet drop, over almost as soon as it's heard

  And each says which theme it was. Into a light one the notes go up, as a room does when the curtains open; into a dark one they
  come down and settle.
*/

import { hush, play, sound as sounds, wake } from "./sound.js";

/** @typedef {import("./sound.js").Bubble} Bubble @typedef {"light" | "dark"} Shown */

/** The chord. Nothing in it is struck: every note swells. The top one is two, a hair apart, and the slow beat between them is
    what makes it shimmer. @type {Readonly<Record<Shown, Bubble[]>>} */
export const GLOW = Object.freeze({
  light: [{ at: 0, from: 256, to: 262, for: 1.1, bend: 0.5, up: 0.36, loud: 0.117 }, { at: 0.05, from: 386, to: 392, for: 1.05, bend: 0.5, up: 0.36, loud: 0.09 },
    { at: 0.12, from: 650, to: 659, for: 0.98, bend: 0.5, up: 0.36, loud: 0.063 }, { at: 0.12, from: 655, to: 663, for: 0.98, bend: 0.5, up: 0.36, loud: 0.032 }],
  dark: [{ at: 0, from: 225, to: 220, for: 1.1, bend: 0.5, up: 0.3, loud: 0.173 }, { at: 0.05, from: 268, to: 262, for: 1.05, bend: 0.5, up: 0.3, loud: 0.115 },
    { at: 0.1, from: 338, to: 330, for: 1, bend: 0.5, up: 0.3, loud: 0.08 }, { at: 0.1, from: 340, to: 332, for: 1, bend: 0.5, up: 0.3, loud: 0.04 }],
});

/** The drop: it touches, and the bubble it leaves slides up, or down. @type {Readonly<Record<Shown, Bubble[]>>} */
export const PLOP = Object.freeze({
  light: [{ at: 0, from: 230, to: 110, for: 0.12, bend: 0.07, loud: 0.33 }, { at: 0.06, from: 340, to: 980, for: 0.2, bend: 0.1, loud: 0.44 }],
  dark: [{ at: 0, from: 200, to: 80, for: 0.14, bend: 0.08, loud: 0.34 }, { at: 0.06, from: 420, to: 165, for: 0.26, bend: 0.14, loud: 0.42 }],
});

let last = /** @type {GainNode | null} */ (null);

/** For revealTheme: makes the sound as the reveal sets off, or undefined for none. @param {Shown} shown @param {boolean | number} loud */
export function themeSound(shown, loud) {
  const v = Math.min(1, Number(loud));
  if (!(v > 0)) return undefined;
  wake();   // while it's still the click that's asking: an iPhone won't open it any later
  return (/** @type {"ripple" | "drop"} */ look) => sounds((ctx, out) => {
    hush(last);   // a quick second pick takes over from the first
    last = play(ctx, out, (look === "ripple" ? GLOW : PLOP)[shown], 1, v * 0.6);
  });
}
