/*
  The voice of a creature: small wet sounds, made the way its body is, out of bubbles (sound.js). Two of them make a poke, a run
  of three makes a cheer.

  Who it is sets the note. A big one is deep and a small one squeaks, and its seed moves it a step or two either way, always
  onto the same five-note scale, so however many share a page they're in tune. It has one mouth: whatever it says next cuts off
  what it was saying.

  Nothing sounds unless it was asked to.
*/

import { POP } from "./alive.js";
import { dice } from "./creature.js";
import { awake, hush as cutOff, play, sound as sounds, thud, wake } from "./sound.js";

/**
 * @typedef {import("./sound.js").Bubble} Bubble
 * @typedef {"poke" | "hop" | "land" | "cheer" | "melt" | "hello"} Says
 */

/* five notes to the octave, as steps up from the middle one. any two of them sound well together */
const FIVE = [0, 2, 4, 7, 9];
/** The scale's nth note, up or down from the middle, as how many times higher it is. @param {number} n */
export const note = (n) => 2 ** (Math.floor(n / 5) + FIVE[((n % 5) + 5) % 5] / 12);

/** Its note: its seed's, up to two steps from the middle, then deeper the bigger it is. @param {string | number} seed @param {number} size in px */
export function pitch(seed, size) {
  const own = seed === "mascot" ? 0 : Math.floor(dice(`${seed}, aloud`)() * 5) - 2;
  const deep = Math.round(2 * Math.log2(Math.max(16, size) / 96));
  return note(own - Math.max(-4, Math.min(3, deep)));
}

/**
 * What it says, before its own note is put to it. up: how many times it has been said in a row, which takes a poke or a hop up a step each time.
 * @type {Readonly<Record<Says, (up: number) => Bubble[]>>}
 */
export const SAYS = Object.freeze({
  /* pressed in, let go, and the two drops it knocked off falling back in */
  poke: (up) => [thud(0, 0.5), { at: 0.045, from: 330 * note(up), to: 740 * note(up), for: 0.17, bend: 0.09, loud: 0.5 },
    { at: POP - 0.03, from: 880, to: 1500, for: 0.07, loud: 0.13 }, { at: POP + 0.035, from: 1080, to: 1900, for: 0.06, loud: 0.09 }],
  hop: (up) => [{ at: 0, from: 235 * note(up), to: 600 * note(up), for: 0.2, bend: 0.14, loud: 0.5 }],
  land: () => [thud(0, 0.5), { at: 0.05, from: 300, to: 420, for: 0.08, loud: 0.18 }],
  /* down for good, and pleased about it: three notes up, each let ring a little longer */
  cheer: () => [thud(0, 0.4), ...[1, 1.25, 1.5].map((k, i) => ({ at: 0.06 + i * 0.085, from: 470 * k, to: 523 * k, for: 0.2 + i * 0.09, bend: 0.04, loud: 0.3 }))],
  /* everything slides down, each bubble slower and lower than the last */
  melt: () => [{ at: 0, from: 430, to: 300, for: 0.2, loud: 0.3 }, { at: 0.17, from: 345, to: 220, for: 0.26, loud: 0.3 }, { at: 0.38, from: 270, to: 104, for: 0.55, loud: 0.34 }],
  /* its answer to being given a voice */
  hello: () => [{ at: 0, from: 390, to: 523, for: 0.13, bend: 0.06, loud: 0.3 }, { at: 0.11, from: 590, to: 784, for: 0.2, bend: 0.06, loud: 0.3 }],
});

/* a tap only counts as touching the page once the finger lifts, so the lift opens it, in time for the poke that finger made */
const TOUCH = ["pointerdown", "pointerup", "keydown"], listening = new Set();
const touched = () => { if (wake()) TOUCH.forEach((e) => removeEventListener(e, touched, true)); };

/**
 * A voice of its own.
 * @param {{ sound?: boolean | number, k: () => number }} is  sound: whether it has one, or how loud, 0 to 1; k: its note (pitch), asked for each time
 */
export function voice({ sound = false, k }) {
  let loud = Math.min(1, Number(sound)), said = /** @type {GainNode | null} */ (null);
  const me = {};
  const listen = () => {
    if (loud > 0) listening.add(me); else listening.delete(me);
    for (const e of TOUCH) if (listening.size && !awake()) addEventListener(e, touched, true); else removeEventListener(e, touched, true);
  };
  const hush = () => { cutOff(said); said = null; };
  /** One of the things it says, or some bubbles of your own. @param {Says | Bubble[]} what @param {number} [up] */
  const say = (what, up = 0) => {
    if (!(loud > 0)) return;
    sounds((ctx, out) => { hush(); said = play(ctx, out, typeof what === "string" ? SAYS[what](up) : what, k(), loud * 0.6); });
  };
  listen();
  return {
    say, hush,
    /** @param {boolean | number} v */
    setSound(v) {
      const was = loud;
      loud = Math.min(1, Number(v));
      listen();
      if (!(loud > 0)) hush();
      else if (!(was > 0)) say("hello");
    },
    quit() { loud = 0; listen(); hush(); },
  };
}
