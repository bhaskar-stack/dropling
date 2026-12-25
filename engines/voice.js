/*
  The voice of a creature: small wet sounds, made from sums the way its body is, so there's no recording to fetch.

  A bubble in water rings like a tiny bell whose note slides up as it shrinks. Nearly everything here is that one sound: short and
  low for something landing, sliding up for something let go, sagging for something melting. Two of them make a poke, a run of
  three makes a cheer.

  Who it is sets the note. A big one is deep and a small one squeaks, and its seed moves it a step or two either way, always
  onto the same five-note scale, so however many share a page they're in tune. It has one mouth: whatever it says next cuts off
  what it was saying.

  Nothing sounds unless it was asked to, and nothing can before the first click, tap or key on the page: browsers see to that. A
  sound that couldn't play when it was due is dropped rather than saved up, since a pop half a second late is just a noise.
*/

import { POP } from "./alive.js";
import { dice } from "./creature.js";

/**
 * One bubble: when it starts, the note it slides from and to, how long it rings and how long the slide takes (all of it, unless
 * it says), in seconds and hertz.
 * @typedef {{ at: number, from: number, to: number, for: number, bend?: number, loud: number }} Bubble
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

/* goo meeting something: a note that drops away as fast as it came */
const thud = (at, loud, k = 1) => ({ at, from: 215 * k, to: 92 * k, for: 0.13, bend: 0.08, loud });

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

/**
 * Play some bubbles into something. Gives back the tap they all run through, to turn them off by.
 * @param {BaseAudioContext} ctx @param {AudioNode} to @param {Bubble[]} bubbles @param {number} k its note @param {number} loud
 */
export function play(ctx, to, bubbles, k = 1, loud = 1) {
  const tap = ctx.createGain(), now = ctx.currentTime + 0.004;
  tap.gain.value = loud;
  tap.connect(to);
  for (const b of bubbles) {
    /* the bubble, and a faint octave over it that's gone first, which is what makes it round rather than a beep */
    for (const [times, share, last] of [[1, 1, 1], [2, 0.16, 0.5]]) {
      const osc = ctx.createOscillator(), swell = ctx.createGain(), at = now + b.at, end = at + b.for * last;
      osc.frequency.setValueAtTime(b.from * k * times, at);
      osc.frequency.exponentialRampToValueAtTime(b.to * k * times, at + (b.bend ?? b.for));
      swell.gain.setValueAtTime(0, at);
      swell.gain.linearRampToValueAtTime(b.loud * share, at + Math.min(0.008, b.for / 6));
      swell.gain.exponentialRampToValueAtTime(0.0002, end);
      osc.connect(swell).connect(tap);
      osc.start(at);
      osc.stop(end + 0.01);
    }
  }
  return tap;
}

/* ---- the page's one way out for sound ---- */

let ctx = /** @type {AudioContext | null} */ (null), out = /** @type {AudioNode | null} */ (null), nap = /** @type {ReturnType<typeof setTimeout> | undefined} */ (undefined);
let due = /** @type {{ go: () => void, by: number } | null} */ (null);
const LATE = 250, NAP = 12000;                          // ms: how late a sound may still be, and how long after the last one the sound card is let go

/** Open it, once somebody has touched the page. Before that a browser only complains. */
function open() {
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  if (!ctx) {
    if (typeof AudioContext === "undefined") return;
    ctx = new AudioContext();
    out = ctx.createDynamicsCompressor();               // a crowd all poked at once is a crowd, not a crackle
    out.connect(ctx.destination);
    ctx.onstatechange = () => {
      if (ctx?.state !== "running") return;
      const now = due;
      due = null;
      if (now && performance.now() < now.by) now.go();
    };
  }
  if (ctx.state !== "running") ctx.resume().catch(() => {});
}

/** @param {() => void} go */
function when(go) {
  open();
  clearTimeout(nap);
  nap = setTimeout(() => ctx?.suspend().catch(() => {}), NAP);
  if (ctx?.state === "running") go();
  else due = { go, by: performance.now() + LATE };
}

/* a tap only counts as touching the page once the finger lifts, so the lift opens it, in time for the poke that finger made */
const TOUCH = ["pointerdown", "pointerup", "keydown"], listening = new Set();
const touched = () => { open(); if (ctx) TOUCH.forEach((e) => removeEventListener(e, touched, true)); };

/**
 * A voice of its own.
 * @param {{ sound?: boolean | number, k: () => number }} is  sound: whether it has one, or how loud, 0 to 1; k: its note (pitch), asked for each time
 */
export function voice({ sound = false, k }) {
  let loud = Math.min(1, Number(sound)), said = /** @type {GainNode | null} */ (null);
  const me = {};
  const listen = () => {
    if (loud > 0) listening.add(me); else listening.delete(me);
    for (const e of TOUCH) if (listening.size && !ctx) addEventListener(e, touched, true); else removeEventListener(e, touched, true);
  };
  const hush = () => {
    if (!said || !ctx) return;
    said.gain.setTargetAtTime(0, ctx.currentTime, 0.008);
    said = null;
  };
  /** One of the things it says, or some bubbles of your own. @param {Says | Bubble[]} what @param {number} [up] */
  const say = (what, up = 0) => {
    if (!(loud > 0) || document.hidden) return;
    when(() => { hush(); if (ctx && out) said = play(ctx, out, typeof what === "string" ? SAYS[what](up) : what, k(), loud * 0.6); });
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
