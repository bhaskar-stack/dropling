"use client";

/*
  The two things a reviewer wants to flip while looking at goo: the theme, and
  whether motion is reduced. The theme sticks (localStorage); a first visit
  starts in dark. A script in the root layout applies it before
  the first paint, so a dark page never flashes light. Reduced motion is for this visit only: it's a preview of the
  fallback, not a setting anyone should forget they turned on.
*/

import { useEffect, useLayoutEffect, useId, useRef, useSyncExternalStore, type CSSProperties } from "react";
import { SegmentedControl } from "../../../components/segmented-control/segmented-control";
import { Switch } from "../../../components/switch/switch";
import { forceReducedMotion } from "../../../core/spring.js";
import { mount } from "../../../core/mount.js";
import { segmentedControl } from "../../../engines/segmented-control.js";
import { revealTheme } from "../../../engines/theme-reveal.js";
import { setTheme, watchTheme } from "../../../engines/theme-switcher.js";

/* the head script has always set it by the time React runs */
const isDark = () => document.documentElement.getAttribute("data-dl-theme") === "dark";

/* One switch, two sides, and the thumb lets go of one to land on the other:
   the same goo as the kit's Switch and Segmented Control (the Segmented
   Control engine, as a pill under the lit icon). Before the engine starts,
   a plain thumb placed by CSS keyed on data-dl-theme shows the right side
   from the first paint. The engine reads the side from that attribute too,
   so it starts on the right one rather than sliding there as the page
   hydrates. React only keeps aria-checked honest. Styles are in
   app/globals.css. The theme itself is kept by the Theme Switcher's engine,
   so a switcher in a demo and this one always agree, and the new theme grows
   out of the switch as that component's drop. */
export function ThemeSwitch() {
  const dark = useSyncExternalStore(watchTheme, isDark, () => false);
  const root = useRef<HTMLButtonElement>(null);
  const api = useRef<ReturnType<typeof segmentedControl> | null>(null);
  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, segmentedControl, {
      variant: "pill", item: ".theme-toggle-icon", prefix: "theme-toggle", chosen: () => (isDark() ? 1 : 0),
    });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, []);
  useEffect(() => { api.current?.update(); }, [dark]);
  return (
    <button ref={root} type="button" role="switch" aria-checked={dark} aria-label="Dark theme" className="theme-toggle" data-dl-theme-keep=""
      onClick={(e) => revealTheme(() => setTheme(isDark() ? "light" : "dark"), e.currentTarget, "drop")}>
      <svg className="theme-toggle-goo" aria-hidden>
        <g>
          <line className="theme-toggle-neck" />
          <rect className="theme-toggle-tail" />
          <rect className="theme-toggle-indicator" />
        </g>
      </svg>
      <span className="theme-toggle-thumb" aria-hidden />
      <span className="theme-toggle-icon" data-mode="light" aria-hidden>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17 12a5 5 0 1 1-10 0a5 5 0 0 1 10 0Z" /><path d="M12 2c-.377.333-.905 1.2 0 2m0 16c.377.333.906 1.2 0 2m7.5-17.497c-.532-.033-1.575.22-1.496 1.495M5.496 17.5c.033.532-.22 1.575-1.496 1.496M5.003 4.5c-.033.532.22 1.576 1.497 1.497M18 17.503c.532-.032 1.575.208 1.496 1.414M22 12c-.333-.377-1.2-.905-2 0m-16-.5c-.333.377-1.2.906-2 0" /></svg>
      </span>
      <span className="theme-toggle-icon" data-mode="dark" aria-hidden>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19.548 18A7.960 7.960 0 0 0 22 14.176c-2.453.299-4.963-.833-6.277-3.065a6.13 6.13 0 0 1 .434-6.865a8.26 8.26 0 0 0-6.08.827c-2.77 1.570-4.246 4.493-4.061 7.427" /><path d="M2 15.374a3.15 3.15 0 0 0 3.727 0a1.910 1.910 0 0 1 2.273 0c1.136.812 2.607.83 3.727.018M17 19.635a3.15 3.150 0 0 0-3.727 0a1.940 1.940 0 0 1-2.290-.018c-1.136-.813-2.590-.813-3.710 0c-.702.498-1.588.498-2.273 0" /></svg>
      </span>
    </button>
  );
}

/*
  The demo colour: try every component in one of a few colours. It points the
  library's accent and ink tokens at the colour on <html>, so every demo on
  every component's page follows (the overview stays black and white: see
  PlainColours), and it sticks (localStorage, applied before the first
  paint by the head script, which also marks the choice in data-site-accent
  so the picker is drawn right from the start). The first choice, black and
  white, clears it: app/globals.css then points the accent at the text colour,
  so nothing on the site is rose unless rose is picked. Every colour here keeps white text at
  4.5:1 or better on it, and has a lighter version for text in dark mode.
*/
export const ACCENT_KEY = "dl-accent";
const ACCENT_VARS = ["--dl-color-accent", "--dl-color-accent-text", "--dl-color-accent-contrast", "--dl-color-ink", "--dl-color-ink-contrast"] as const;
const tone = (c: string, darkText: string) => ({
  "--dl-color-accent": c, "--dl-color-accent-text": `light-dark(${c}, ${darkText})`, "--dl-color-accent-contrast": "#ffffff", "--dl-color-ink": c, "--dl-color-ink-contrast": "#ffffff",
});
const ACCENTS: { name: string; label: string; swatch?: string; vars?: Record<(typeof ACCENT_VARS)[number], string> }[] = [
  { name: "default", label: "Black and white" },
  { name: "rose", label: "Rose", swatch: "#cc385a", vars: tone("#cc385a", "#e8607e") },
  { name: "blue", label: "Blue", swatch: "#2563eb", vars: tone("#2563eb", "#6b9bff") },
  { name: "violet", label: "Violet", swatch: "#7c3aed", vars: tone("#7c3aed", "#a98bff") },
  { name: "orange", label: "Orange", swatch: "#c2410c", vars: tone("#c2410c", "#f08a4b") },
  { name: "green", label: "Green", swatch: "#15803d", vars: tone("#15803d", "#3fbf74") },
];

const accentListeners = new Set<() => void>();
const readAccent = () => document.documentElement.getAttribute("data-site-accent") ?? "default";
const subscribeAccent = (fn: () => void) => { accentListeners.add(fn); return () => { accentListeners.delete(fn); }; };

function setAccent(name: string) {
  const root = document.documentElement, pick = ACCENTS.find((a) => a.name === name);
  ACCENT_VARS.forEach((k) => root.style.removeProperty(k));
  if (pick?.vars) {
    Object.entries(pick.vars).forEach(([k, v]) => root.style.setProperty(k, v));
    root.setAttribute("data-site-accent", name);
    try { localStorage.setItem(ACCENT_KEY, JSON.stringify({ name, vars: pick.vars })); } catch {}
  } else {
    root.removeAttribute("data-site-accent");
    try { localStorage.removeItem(ACCENT_KEY); } catch {}
  }
  accentListeners.forEach((fn) => fn());
}

/* Keeps the page black and white while it's showing, whatever colour was picked. The page you leave stays in the document,
   hidden, so looking for something on it would keep the next one plain too; an effect is undone as it's hidden. */
export function PlainColours() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-site-plain", "");
    return () => root.removeAttribute("data-site-plain");
  }, []);
  return null;
}

const bead = (a: (typeof ACCENTS)[number]) => (
  <span className="accent-picker-bead" data-accent-option={a.name} style={a.swatch ? ({ "--swatch": a.swatch } as CSSProperties) : undefined} />
);

/* false while the page hydrates, true after: what's saved in localStorage can't be known before */
const noSubscribe = () => () => {};
const useHydrated = () => useSyncExternalStore(noSubscribe, () => true, () => false);

/* The kit's own Segmented Control, with beads for labels (styles in
   app/globals.css, .accent-picker). Until the page hydrates, a static copy
   shows the saved colour from the head script's attribute; the live control
   then starts with its tile already there, rather than sliding over to it. */
export function AccentPicker() {
  const current = useSyncExternalStore(subscribeAccent, readAccent, () => "default");
  const hydrated = useHydrated();
  if (!hydrated) {
    return (
      <div aria-hidden className="dl-segmented-control accent-picker" data-static="">
        {ACCENTS.map((a) => <span key={a.name} className="dl-segmented-control-item" data-accent-option={a.name}>{bead(a)}</span>)}
      </div>
    );
  }
  return (
    <SegmentedControl aria-label="Demo colour" className="accent-picker" value={current} onValueChange={setAccent}
      options={ACCENTS.map((a) => ({ value: a.name, label: bead(a), "aria-label": a.label }))} />
  );
}

/* reduced motion: one switch for the whole docs, shared by every copy of it */
let still = false;
const motionListeners = new Set<() => void>();
const subscribeMotion = (fn: () => void) => { motionListeners.add(fn); return () => { motionListeners.delete(fn); }; };
const QUERY = "(prefers-reduced-motion: reduce)";
const subscribeSystem = (fn: () => void) => { const mq = matchMedia(QUERY); mq.addEventListener("change", fn); return () => mq.removeEventListener("change", fn); };

/* The kit's own Switch, small, in the site's black and white. It flips with
   its full goo both ways, so turning it on doesn't snap the knob across while
   the track is still fading. Motion is cut only once the flip has started:
   the switch's own effect runs before this one (React runs a child's effects
   first), and a spring already under way finishes its move. Turning it off
   hands motion back first, so that flip stretches too. */
export function MotionSwitch() {
  const on = useSyncExternalStore(subscribeMotion, () => still, () => false);
  const system = useSyncExternalStore(subscribeSystem, () => matchMedia(QUERY).matches, () => false);
  const id = useId();
  useEffect(() => { if (on) forceReducedMotion(true); }, [on]);
  const set = (next: boolean) => {
    still = next;
    if (!next) forceReducedMotion(null);
    motionListeners.forEach((fn) => fn());
  };
  return (
    <div className="motion-switch" title={system ? "Your system already asks for reduced motion" : "Preview the reduced-motion fallback"}>
      <Switch id={id} size="sm" checked={on || system} disabled={system} onCheckedChange={set} />
      <label htmlFor={id}>Reduce motion</label>
    </div>
  );
}
