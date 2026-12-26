/*
  Theme Switcher: which theme was picked, and which one that means now.

  The pick is light, dark or system, and it's kept in localStorage. What's on
  the page is always light or dark, on <html> as data-dl-theme, which is what
  the kit's tokens follow. With system picked, it keeps up as the computer
  changes. Every switcher on the page, and in the site's other tabs, hears
  about a pick made in any of them.

  Showing the change (the ripple, the drop) is theme-reveal.js.

    setTheme("dark");
    const stop = watchTheme(() => draw(pickedTheme()));

  A page drawn by a server doesn't know the pick, so it would show the wrong
  theme for a moment. themeScript() is the few lines to put in the <head> to
  set it before anything is drawn.
*/

export const THEME_KEY = "dl-theme";

/** @typedef {"light" | "dark" | "system"} Theme */

const CHANGED = "dl-theme-change";
const ATTR = "data-dl-theme";
const night = () => matchMedia("(prefers-color-scheme: dark)");

/** The theme picked: the saved one, or else whatever the page is set to, or else the system's. @returns {Theme} */
export function pickedTheme(key = THEME_KEY) {
  let saved = null;
  try { saved = localStorage.getItem(key); } catch { /* storage is off: the page still remembers for this visit */ }
  if (saved === "light" || saved === "dark" || saved === "system") return saved;
  const set = document.documentElement.getAttribute(ATTR);
  return set === "light" || set === "dark" ? set : "system";
}

/** The theme a pick means right now. @param {Theme} theme @returns {"light" | "dark"} */
export const shownAs = (theme) => (theme === "system" ? (night().matches ? "dark" : "light") : theme);

const show = (theme) => {
  const now = shownAs(theme), html = document.documentElement;
  if (html.getAttribute(ATTR) !== now) html.setAttribute(ATTR, now);
};

/** Pick a theme, there and then. @param {Theme} theme */
export function setTheme(theme, key = THEME_KEY) {
  try { localStorage.setItem(key, theme); } catch { /* as above */ }
  show(theme);
  dispatchEvent(new CustomEvent(CHANGED));
}

/** Hear about every change, wherever it's made, and keep the page in step. @param {() => void} fn */
export function watchTheme(fn, key = THEME_KEY) {
  const system = night();
  const onSystem = () => { if (pickedTheme(key) === "system") { show("system"); fn(); } };
  const onStorage = (e) => { if (e.key === key && e.newValue) { show(pickedTheme(key)); fn(); } };   // another tab
  addEventListener(CHANGED, fn);
  addEventListener("storage", onStorage);
  system.addEventListener("change", onSystem);
  return () => {
    removeEventListener(CHANGED, fn);
    removeEventListener("storage", onStorage);
    system.removeEventListener("change", onSystem);
  };
}

/** For the <head>: sets the theme before the first paint, so a dark page never flashes light. first: the theme with nothing picked. */
export function themeScript(key = THEME_KEY, first = "system") {
  return `try{var t=localStorage.getItem(${JSON.stringify(key)});if(t!=="light"&&t!=="dark"&&t!=="system")t=${JSON.stringify(first)};`
    + `if(t==="system")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.setAttribute("${ATTR}",t)}catch(e){}`;
}
