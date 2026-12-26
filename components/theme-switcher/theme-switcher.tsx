"use client";

/*
  Theme Switcher. Pick a theme by its picture: each card is a small page drawn
  in that theme, with your ink.
  The new theme comes out of the card you picked and spreads over the page
  (engines/theme-reveal.js), and the ink under the names travels to the new
  one on goo, as the Segmented Control's does. In the little page a slider's
  value rises out of its thumb on the card that's picked, or that you're on.

  It's a radio group: one Tab stop, and the arrows pick as they go. The pick
  is saved, and shared by every switcher on the page (engines/theme-switcher.js);
  give it value and onValueChange to keep it yourself.
*/

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { mount } from "../../core/mount.js";
import { rovingIndex } from "../../core/roving.js";
import { segmentedControl } from "../../engines/segmented-control.js";
import { prepareRipple, revealTheme } from "../../engines/theme-reveal.js";
import { themeSound } from "../../engines/theme-sound.js";
import { THEME_KEY, pickedTheme, setTheme, shownAs, watchTheme } from "../../engines/theme-switcher.js";
import "./theme-switcher.css";

export type Theme = "light" | "dark" | "system";

export interface ThemeSwitcherProps {
  /** Cards with a small page in each theme, or icons alone for a header. */
  look?: "cards" | "icons";
  /** How the new theme arrives: soft light that bends the page as it passes, a drop of goo with a clean edge, or no show at all. */
  reveal?: "ripple" | "drop" | "none";
  /** Let it be heard: true, or how loud from 0 to 1. The ripple is a warm chord that swells and fades, and the drop is one wet plop. Both rise into a light theme and sink into a dark one. */
  sound?: boolean | number;
  /** Which to offer, in order. */
  themes?: Theme[];
  /** What each is called, for another language. */
  labels?: Partial<Record<Theme, string>>;
  /** Keep the pick yourself: change the page's theme in onValueChange, there and then, so the reveal has it to show. */
  value?: Theme;
  /** Every new pick, by pointer or key. */
  onValueChange?: (theme: Theme) => void;
  /** Where the pick is saved in localStorage. */
  storageKey?: string;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

const PREFIX = "dl-theme-switcher";
export { themeScript } from "../../engines/theme-switcher.js";

/**
 * The theme, for a control of your own: what's picked (null until the page is running), and a way to pick.
 * Pass the element it was picked with, and the new theme comes out of it.
 */
export function useTheme({ reveal = "ripple", sound = false, storageKey = THEME_KEY }: Pick<ThemeSwitcherProps, "reveal" | "sound" | "storageKey"> = {}) {
  const subscribe = useCallback((fn: () => void) => watchTheme(fn, storageKey), [storageKey]);
  /* the server can't know the pick, so nothing is marked until the page is running */
  const theme = useSyncExternalStore(subscribe, () => pickedTheme(storageKey), () => null);
  /* drawn while nothing's happening, so the first pick doesn't wait for it */
  useEffect(() => {
    if (reveal !== "ripple") return;
    const t = setTimeout(prepareRipple, 400);
    return () => clearTimeout(t);
  }, [reveal]);
  /* all of it drawn before the browser looks, or the reveal would show the old theme arriving */
  const pick = (next: Theme, from?: Element | null) => revealTheme(() => flushSync(() => setTheme(next, storageKey)), from, reveal, themeSound(shownAs(next), sound));
  return [theme, pick] as const;
}

const NAMES: Record<Theme, string> = { light: "Light", dark: "Dark", system: "System" };

export function ThemeSwitcher({
  look = "cards", reveal = "ripple", sound = false, themes = ["light", "dark", "system"], labels, value, onValueChange, storageKey = THEME_KEY,
  className = "", style, "aria-label": label, "aria-labelledby": labelledby,
}: ThemeSwitcherProps) {
  const [saved] = useTheme({ reveal, storageKey });
  const current = value ?? saved;
  const root = useRef<HTMLDivElement>(null);
  const ink = useRef<ReturnType<typeof segmentedControl> | null>(null);

  useEffect(() => {
    const el = root.current!;
    const { api, unmount } = mount(el, segmentedControl, {
      variant: "pill", item: `.${PREFIX}-name`, prefix: PREFIX,
      chosen: () => [...el.querySelectorAll('[role="radio"]')].findIndex((r) => r.getAttribute("aria-checked") === "true"),
    });
    ink.current = api;
    return () => { unmount(); ink.current = null; };
  }, [look]);
  useLayoutEffect(() => { ink.current?.update(); }, [current]);

  const buttons = () => [...root.current!.querySelectorAll<HTMLButtonElement>('[role="radio"]')];
  const pick = (i: number) => {
    const next = themes[i];
    if (next === current) return;
    revealTheme(() => flushSync(() => {
      if (value === undefined) setTheme(next, storageKey);
      onValueChange?.(next);
    }), buttons()[i]?.firstElementChild, reveal, themeSound(shownAs(next), sound));
  };
  const at = current ? themes.indexOf(current) : -1;
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const to = rovingIndex(Math.max(0, at), e.key, themes.map(() => false), { orientation: "both", rtl: getComputedStyle(e.currentTarget).direction === "rtl" });
    if (to < 0) return;
    e.preventDefault();
    buttons()[to]?.focus();
    pick(to);
  };

  return (
    <div ref={root} role="radiogroup" aria-label={label ?? (labelledby ? undefined : "Theme")} aria-labelledby={labelledby} data-look={look}
      className={`${PREFIX} ${className}`.trim()} style={style} onKeyDown={onKeyDown}>
      <svg className={`${PREFIX}-goo`} aria-hidden="true">
        <g>
          <line className={`${PREFIX}-neck`} />
          <rect className={`${PREFIX}-tail`} />
          <rect className={`${PREFIX}-indicator`} />
        </g>
      </svg>
      {themes.map((t, i) => {
        const name = labels?.[t] ?? NAMES[t];
        return (
          <button key={t} type="button" role="radio" aria-checked={t === current} aria-label={look === "icons" ? name : undefined} title={look === "icons" ? name : undefined}
            tabIndex={i === Math.max(0, at) ? 0 : -1} className={`${PREFIX}-option`} onClick={() => pick(i)}>
            {look === "icons" ? <span className={`${PREFIX}-name`}>{ICONS[t]}</span> : <><Card theme={t} /><span className={`${PREFIX}-name`}>{name}</span></>}
          </button>
        );
      })}
    </div>
  );
}

/* one small page in its theme, or for the system's, both: the dark one laid over the light, its edge poured rather than cut */
function Card({ theme }: { theme: Theme }) {
  const id = useId();
  return (
    <span className={`${PREFIX}-card`} aria-hidden="true">
      <Page mode={theme === "dark" ? "dark" : "light"} goo={`${id}g`} />
      {theme === "system" && <Page mode="dark" goo={`${id}d`} cut={`${id}c`} />}
    </span>
  );
}

/* A page the size of a stamp: its mark and a switch of views, a card with a slider, and two more below that run off the edge.
   Its colours are in the css, a light set and a dark one. */
function Page({ mode, goo, cut }: { mode: "light" | "dark"; goo: string; cut?: string }) {
  return (
    <svg className={`${PREFIX}-page`} data-mode={mode} viewBox="0 0 184 132" preserveAspectRatio="xMidYMin slice">
      <defs>
        <filter id={goo} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.8" result="b" />
          <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 9 -3.6" result="g" />
          <feComposite in="SourceGraphic" in2="g" operator="over" />
        </filter>
        {cut && <clipPath id={cut}><path d="M108 -2 C96 18 122 34 108 56 C95 76 74 78 82 102 C87 116 78 124 74 134 H186 V-2 Z" /></clipPath>}
      </defs>
      <g clipPath={cut && `url(#${cut})`}>
        <rect className="bg" width="184" height="132" />
        <path className="fg" d="M20 13.5c2.6 3.3 5 5.6 5 8.4a5 5 0 0 1-10 0c0-2.8 2.4-5.1 5-8.4Z" />
        <rect className="soft" x="32" y="17.5" width="34" height="5" rx="2.5" />
        <rect className="tint" x="124" y="13" width="46" height="14" rx="6" />
        <rect className="lift" x="126" y="15" width="21" height="10" rx="4.5" />
        <rect className="tint" x="14" y="37" width="156" height="54" rx="10" />
        <rect className="soft" x="25" y="47" width="42" height="5" rx="2.5" />
        <rect className="soft" x="25" y="75" width="134" height="4" rx="2" />
        <g className="ink" filter={`url(#${goo})`}>
          <rect x="25" y="75" width="78" height="4" rx="2" />
          <ellipse cx="103" cy="77" rx="8" ry="6.5" />
          <rect className="value" x="92" y="69" width="22" height="14" rx="6" />
        </g>
        <rect className="tint" x="14" y="99" width="73" height="50" rx="10" />
        <rect className="soft" x="25" y="110" width="30" height="5" rx="2.5" />
        <rect className="faint" x="25" y="120" width="46" height="5" rx="2.5" />
        <rect className="tint" x="97" y="99" width="73" height="50" rx="10" />
        <circle className="soft" cx="115" cy="117" r="7" />
        <rect className="soft" x="128" y="110" width="30" height="5" rx="2.5" />
        <rect className="faint" x="128" y="120" width="20" height="5" rx="2.5" />
      </g>
    </svg>
  );
}

const icon = (paths: ReactNode) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths}</svg>;
const ICONS: Record<Theme, ReactNode> = {
  light: icon(<><path d="M17 12C17 14.7614 14.7614 17 12 17C9.23858 17 7 14.7614 7 12C7 9.23858 9.23858 7 12 7C14.7614 7 17 9.23858 17 12Z" /><path d="M12 2V3.5M12 20.5V22M19.0708 19.0713L18.0101 18.0106M5.98926 5.98926L4.9286 4.9286M22 12H20.5M3.5 12H2M19.0713 4.92871L18.0106 5.98937M5.98975 18.0107L4.92909 19.0714" /></>),
  dark: icon(<path d="M21.5 14.0784C20.3003 14.7189 18.9301 15.0821 17.4751 15.0821C12.7491 15.0821 8.91792 11.2509 8.91792 6.52485C8.91792 5.06986 9.28105 3.69968 9.92163 2.5C5.66765 3.49698 2.5 7.31513 2.5 11.8731C2.5 17.1899 6.8101 21.5 12.1269 21.5C16.6849 21.5 20.503 18.3324 21.5 14.0784Z" />),
  system: icon(<><path d="M20.4999 16.5V8.5C20.4999 6.14298 20.4999 4.96447 19.7676 4.23223C19.0354 3.5 17.8569 3.5 15.4999 3.5H8.49988C6.14286 3.5 4.96434 3.5 4.23211 4.23223C3.49988 4.96447 3.49988 6.14298 3.49988 8.5V16.5" /><path d="M21.9841 20.5H2.01567C1.63273 20.5 1.38367 20.1088 1.55493 19.7764L3.49988 16.5H20.4999L22.4448 19.7764C22.6161 20.1088 22.367 20.5 21.9841 20.5Z" /></>),
};
