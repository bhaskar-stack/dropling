/*
  Short text that changes through goo: the old words blur out as the new ones
  blur in, and a threshold on the pair cuts the blur back into hard edges, so
  for a moment the letters run together like the rest of the kit and then pull
  apart into the new word. At rest the threshold comes off, so the text is
  crisp and antialiased again.

  For a few words only (a title, a count): longer text melting can't be read.
  Small, light text (a grey 14px line) is too thin for the cut, which breaks it
  into specks, so blurSwap trades it over through a soft blur on the same beat
  instead.
  The element is an inline grid with the text in a child; the old text goes in
  an aria-hidden twin on the same grid cell for the length of the change, so
  screen readers only ever hear the new words.
*/

import { ensureGooFilter } from "../../../core/filter.js";

const MS = 560;
/* a light blur of its own, then the cut: tuned for 13–16px text */
const TEXT_GOO = { blur: 0.8, alpha: 22, bias: -9, crisp: false, region: [30, 80] as [number, number] };
const MAX_BLUR_PX = 10;
const BLUR_AT_HALF_PX = 2.4;

/* how far in the new text is (f, 0 to 1): it sharpens fast at the end and is
   visible early, so the two meet as one blob in the middle rather than both
   fading to nothing */
const look = (f: number) => ({
  opacity: f ** 0.4,
  filter: `blur(${Math.min(MAX_BLUR_PX, BLUR_AT_HALF_PX / Math.max(f, 1e-3) - BLUR_AT_HALF_PX).toFixed(2)}px)`,
});
const STEPS = [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 1];

const running = new WeakMap<HTMLElement, () => void>();

/** Morph el's text in from `from`. A change mid-morph finishes the last one first. */
export function gooSwap(el: HTMLElement, from: string) {
  running.get(el)?.();
  const now = el.firstElementChild as HTMLElement | null;
  if (!now) return;
  const ghost = now.cloneNode(false) as HTMLElement;
  ghost.textContent = from;
  ghost.setAttribute("aria-hidden", "true");
  el.append(ghost);
  el.style.filter = ensureGooFilter("demo-goo-text", TEXT_GOO);
  const incoming = now.animate(STEPS.map((f) => ({ ...look(f), offset: f })), { duration: MS });
  const outgoing = ghost.animate(STEPS.map((f) => ({ ...look(1 - f), offset: f })), { duration: MS, fill: "forwards" });
  const end = () => {
    incoming.cancel();
    outgoing.cancel();
    ghost.remove();
    el.style.filter = "";
    running.delete(el);
  };
  running.set(el, end);
  incoming.onfinish = end;
}

/** Cross-fade el's text in from `from` through a soft blur, for words too thin to take the goo. */
export function blurSwap(el: HTMLElement, from: string) {
  running.get(el)?.();
  const now = el.firstElementChild as HTMLElement | null;
  if (!now) return;
  const ghost = now.cloneNode(false) as HTMLElement;
  ghost.textContent = from;
  ghost.setAttribute("aria-hidden", "true");
  el.append(ghost);
  const timing = { duration: MS * 0.75, easing: "cubic-bezier(.2, .7, .2, 1)" };
  const incoming = now.animate([{ opacity: 0, filter: "blur(4px)" }, { opacity: 1, filter: "blur(0)" }], timing);
  const outgoing = ghost.animate([{ opacity: 1, filter: "blur(0)" }, { opacity: 0, filter: "blur(4px)" }], { ...timing, fill: "forwards" });
  const end = () => {
    incoming.cancel();
    outgoing.cancel();
    ghost.remove();
    running.delete(el);
  };
  running.set(el, end);
  incoming.onfinish = end;
}
