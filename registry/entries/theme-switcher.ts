import type { DocsEntry } from "./types";

export const themeSwitcherEntry: DocsEntry = {
  slug: "theme-switcher",
  title: "Theme Switcher",
  category: "Selection",
  relationships: ["Origin", "Letting go"],
  summary: "Light, dark or the system's, each shown as a small page: the new theme spreads out of the one you pick.",
  whenToUse: [
    "The appearance setting of an app or a site, where there's room to show each theme.",
    "A header or an account menu, with the icons alone.",
  ],
  notFor: "A setting that doesn't change the whole page: use Segmented Control.",
  props: [
    { name: "look", type: "\"cards\" | \"icons\"", default: "\"cards\"", description: "Cards with a small page in each theme, or a pill of icons for a header." },
    { name: "reveal", type: "\"ripple\" | \"drop\" | \"none\"", default: "\"ripple\"", description: "How the new theme arrives: soft light that bends the page as it passes, a drop of goo with a clean edge, or straight away." },
    { name: "sound", type: "boolean | number", default: "false", description: "Let it be heard, made from code: true, or how loud from 0 to 1. The ripple is a warm chord that swells and fades, and the drop is one wet plop. Both rise into a light theme and sink into a dark one." },
    { name: "themes", type: "(\"light\" | \"dark\" | \"system\")[]", default: "[\"light\", \"dark\", \"system\"]", description: "Which to offer, in order." },
    { name: "labels", type: "{ light?: string; dark?: string; system?: string }", description: "What each is called, for another language." },
    { name: "value", type: "\"light\" | \"dark\" | \"system\"", description: "Controlled value. Without it, the pick is saved and set as data-dl-theme on <html>, which the tokens follow." },
    { name: "onValueChange", type: "(theme: Theme) => void", description: "Every new pick. When you control it, change your page's theme in here, there and then, so the reveal has it to show." },
    { name: "storageKey", type: "string", default: "\"dl-theme\"", description: "Where the pick is saved in localStorage." },
    { name: "--dl-theme-switcher-light-bg, -light-fg, -dark-bg, -dark-fg", type: "CSS colours", default: "the kit's", description: "Your page's background and text in each theme, for the small pages, if you've changed them." },
    { name: "aria-label / aria-labelledby", type: "string", default: "\"Theme\"", description: "Names the group." },
    { name: "themeScript(storageKey?, first?)", type: "() => string", description: "Also exported from the engine: a line of script for your <head> that sets the saved theme before the first paint. first is the theme with nothing picked." },
    { name: "useTheme({ reveal, sound, storageKey })", type: "[theme, pick]", description: "For a control of your own, like a menu: pick(theme, element) spreads the new theme out of that element." },
  ],
  keyboard: [
    { keys: "Tab", action: "Move focus to the picked theme, or past the group. The group is one stop." },
    { keys: "← → ↑ ↓", action: "Pick the next or previous theme. Wraps at the ends." },
    { keys: "Home / End", action: "Pick the first or last theme." },
  ],
  accessibility: [
    "It's a radio group: role=\"radiogroup\" with a <button role=\"radio\"> per theme and aria-checked on the picked one. The icons have names of their own.",
    "The small pages are pictures, hidden from screen readers; the name under each says what it is.",
    "The page stays the live page while the new theme spreads, so focus stays where it was.",
    "Sound is off unless you turn it on, and only ever goes with a change you can see. Give people a way to turn it off.",
    "Keyboard focus (only :focus-visible) is the kit's focus bead, never a ring.",
  ],
  reducedMotion:
    "The theme changes at once: nothing spreads, the page doesn't bend, and there's no sound. The same happens in a browser without view transitions.",
  clip:
    "7 s loop on a settings page: Dark is picked and spreads from its card, the page bending as it passes; then System, then Light.",
};
