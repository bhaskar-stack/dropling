/* The GitHub button turning into Reduce motion. They stand in the same place, beside the theme switch. The button's ink
   gathers at one end and runs across, its tail thinning and letting go behind it, until all of it is one drop: the knob.
   The new control's pill opens out under it as it goes. The whole of it is a place on a line from 0 to 1, so played
   backwards it's the way back. */

import { ensureGooFilter } from "../../core/filter.js";

const GOO = { blur: 2.6, alpha: 20, bias: -8, crisp: false, region: [30, 60] as [number, number] };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/* from 0 to 1 while t goes from one to the other, soft at both ends */
const over = (t: number, from: number, to: number) => { const k = Math.max(0, Math.min(1, (t - from) / (to - from))); return k * k * (3 - 2 * k); };

export function pour(cell: HTMLElement) {
  const button = cell.querySelector<HTMLElement>(".land-github")!, next = cell.querySelector<HTMLElement>(".land-swap-next")!, pane = cell.querySelector<HTMLElement>(".land-swap-pane")!;
  const svg = cell.querySelector<SVGSVGElement>("svg.land-swap-ink")!, g = svg.querySelector("g")!, [body, tail, head] = svg.querySelectorAll("rect");
  const control = next.firstElementChild as HTMLElement, knob = control.querySelector<SVGElement>(".dl-switch-knob")!;
  const o = cell.getBoundingClientRect(), c = control.getBoundingClientRect(), k = knob.getBoundingClientRect(), tall = button.offsetHeight, wide = button.offsetWidth;
  const here = wide > 0;                                       // a phone keeps GitHub in the footer, so there's nothing to pour
  const to = { x: c.left - o.left, w: c.width }, drop = { x: k.left - o.left, y: k.top - o.top + k.height / 2, d: k.width };
  const from = getComputedStyle(button).backgroundColor, ink = getComputedStyle(knob).fill;
  g.setAttribute("filter", ensureGooFilter("land-pour", GOO));
  const box = (r: Element, x: number, y: number, w: number, h: number, rx: number) => { for (const [n, v] of Object.entries({ x, y: y - h / 2, width: Math.max(0, w), height: Math.max(0, h), rx })) r.setAttribute(n, v.toFixed(2)); };
  return {
    put(t: number) {
      next.style.visibility = "visible"; next.style.opacity = String(here ? over(t, .7, .96) : t);
      if (!here) return;
      const on = t > 0;
      button.style.background = on ? "none" : ""; button.style.opacity = String(1 - over(t, 0, .2));
      pane.style.visibility = svg.style.visibility = on ? "visible" : "hidden";
      const open = over(t, .04, .62), left = mix(0, to.x, open);
      Object.assign(pane.style, { left: `${left}px`, width: `${mix(wide, to.x + to.w, open) - left}px`, borderRadius: `${mix(9, 15, over(t, 0, .4))}px`, opacity: String(over(t, .06, .3)) });
      const y = mix(tall / 2, drop.y, over(t, .2, .8));
      const size = mix(tall, drop.d, over(t, .12, .74)), start = mix(0, drop.x, over(t, .04, .72));
      const end = mix(wide, drop.x + drop.d, over(t, .2, .86)), last = tall * (1 - over(t, -.12, .74));
      box(head, start, y, size, size, mix(9, size / 2, over(t, 0, .3)));
      box(tail, end - last, y, last, last, mix(9, last / 2, over(t, 0, .3)));
      const a = start + size / 2, b = end - last / 2;
      box(body, a, y, b - a, Math.min(mix(tall, 2.5, over(t, -.04, .5)), last * .92), 0);
      g.style.fill = `color-mix(in srgb, ${ink} ${over(t, .5, .92) * 100}%, ${from})`;
      svg.style.opacity = String(1 - over(t, .94, 1));
    },
    clear() { for (const e of [button, next, pane, svg, g]) e.removeAttribute("style"); },
  };
}
