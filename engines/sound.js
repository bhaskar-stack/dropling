/*
  How the kit makes a sound: small wet ones, from sums, so there's no recording to fetch.

  A bubble in water rings like a tiny bell whose note slides up as it shrinks. Nearly everything here is that one sound: short and
  low for something landing, sliding up for something let go, sagging for something melting.

  Nothing sounds unless it was asked to, and nothing can before the first click, tap or key on the page: browsers see to that. A
  sound that couldn't play when it was due is dropped rather than saved up, since a pop half a second late is just a noise.

  Who says what is elsewhere: voice.js for a creature, theme-sound.js for a new theme arriving.
*/

/**
 * One bubble: when it starts, the note it slides from and to, how long it rings and how long the slide takes (all of it, unless
 * it says), in seconds and hertz. Most are struck, loudest at once; one that swells takes up seconds to get there.
 * @typedef {{ at: number, from: number, to: number, for: number, bend?: number, up?: number, loud: number }} Bubble
 */

/** Goo meeting something: a note that drops away as fast as it came. @param {number} at @param {number} loud @returns {Bubble} */
export const thud = (at, loud, k = 1) => ({ at, from: 215 * k, to: 92 * k, for: 0.13, bend: 0.08, loud });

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
      swell.gain.linearRampToValueAtTime(b.loud * share, at + (b.up ? Math.min(b.up, (end - at) * 0.6) : Math.min(0.008, b.for / 6)));
      swell.gain.exponentialRampToValueAtTime(0.0002, end);
      osc.connect(swell).connect(tap);
      osc.start(at);
      osc.stop(end + 0.01);
    }
  }
  return tap;
}

/** Cut something short, without the click a sudden stop would make. @param {GainNode | null} tap */
export const hush = (tap) => { tap?.gain.setTargetAtTime(0, tap.context.currentTime, 0.008); };

/* ---- the page's one way out for sound ---- */

let ctx = /** @type {AudioContext | null} */ (null), out = /** @type {AudioNode | null} */ (null), nap = /** @type {ReturnType<typeof setTimeout> | undefined} */ (undefined);
let due = /** @type {{ go: () => void, by: number } | null} */ (null);
const LATE = 250, NAP = 12000;                          // ms: how late a sound may still be, and how long after the last one the sound card is let go

/** Open it, once somebody has touched the page. Before that a browser only complains. Says whether it's there. */
export function wake() {
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return false;
  if (!ctx) {
    if (typeof AudioContext === "undefined") return false;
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
  return true;
}

/** Whether it's been opened. */
export const awake = () => !!ctx;

/** Make a sound as soon as there's a way out for it, or not at all. @param {(ctx: AudioContext, out: AudioNode) => void} make */
export function sound(make) {
  if (document.hidden) return;
  wake();
  const go = () => { if (ctx && out) make(ctx, out); };
  clearTimeout(nap);
  nap = setTimeout(() => ctx?.suspend().catch(() => {}), NAP);
  if (ctx?.state === "running") go();
  else due = { go, by: performance.now() + LATE };
}
