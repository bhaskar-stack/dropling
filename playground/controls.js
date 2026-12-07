/* The playground's panel: slider rows, preset buttons and the theme and
   reduced-motion switches, built from a short spec so each page is mostly
   about its stage. */

import { forceReducedMotion } from "../core/spring.js";

/**
 * Slider rows. spec: { key: [label, min, max, step] }; values is updated in
 * place and change(key) runs on every move. Returns set(values) to move the
 * sliders from code (a preset).
 */
export function sliders(panel, spec, values, change) {
  const inputs = {};
  for (const [key, [label, min, max, step]] of Object.entries(spec)) {
    const row = document.createElement("label");
    row.className = "pg-row";
    row.innerHTML = `<span>${label}</span><output></output><input type="range" min="${min}" max="${max}" step="${step}">`;
    const input = row.querySelector("input"), out = row.querySelector("output");
    const show = () => { out.textContent = String(values[key]); };
    input.value = values[key];
    show();
    input.addEventListener("input", () => { values[key] = +input.value; show(); change(key); });
    inputs[key] = { input, show };
    panel.appendChild(row);
  }
  return (next) => {
    for (const [key, v] of Object.entries(next)) {
      if (!(key in inputs)) continue;
      values[key] = v; inputs[key].input.value = v; inputs[key].show();
    }
    change(null);
  };
}

/** A row of buttons: items is [[label, onClick], …]. */
export function buttons(panel, items) {
  const row = document.createElement("div");
  row.className = "pg-buttons";
  for (const [label, fn] of items) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.addEventListener("click", () => fn(b));
    row.appendChild(b);
  }
  panel.appendChild(row);
  return row;
}

export function heading(panel, text) {
  const h = document.createElement("h2");
  h.textContent = text;
  panel.appendChild(h);
}

/** The bar's switches: dark theme, and reduced motion (so its fallback can be tuned too). */
export function switches(bar) {
  const box = document.createElement("div");
  box.className = "pg-switches";
  box.innerHTML = `<label><input type="checkbox" data-k="dark"> Dark</label><label><input type="checkbox" data-k="reduced"> Reduced motion</label>`;
  const root = document.documentElement;
  const dark = box.querySelector('[data-k="dark"]'), still = box.querySelector('[data-k="reduced"]');
  dark.checked = matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = () => root.setAttribute("data-gk-theme", dark.checked ? "dark" : "light");
  theme();
  dark.addEventListener("change", theme);
  still.checked = matchMedia("(prefers-reduced-motion: reduce)").matches;
  still.addEventListener("change", () => forceReducedMotion(still.checked));
  bar.appendChild(box);
}

/** A point in an element's own coordinates. */
export const local = (el, e) => {
  const r = el.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};

export const svg = (tag, attrs = {}) => {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
};
