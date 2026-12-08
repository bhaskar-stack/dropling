import type { DocsEntry } from "./types";

export const tabs: DocsEntry = {
  slug: "tabs",
  title: "Tabs",
  category: "Selection",
  relationships: ["Letting go"],
  summary: "The underline stretches to the new tab and snaps off the old one.",
  description:
    "Open another tab and the bar under the old one reaches across to it. For a moment it spans both; then the old end thins, " +
    "pinches off and melts back, and the bar settles under the new tab. It's the same letting go as Segmented Control, " +
    "drawn as a line, so a row of tabs feels like one piece rather than a highlight hopping along.",
  props: [
    { name: "items", type: "{ value: string; label: ReactNode; content: ReactNode; disabled?: boolean }[]", description: "The tabs and their panels, in order." },
    { name: "value", type: "string", description: "Controlled open tab. Pair it with onValueChange." },
    { name: "defaultValue", type: "string", default: "the first tab that's on", description: "The tab open at first when uncontrolled." },
    { name: "onValueChange", type: "(value: string) => void", description: "Every tab opened, by pointer or key." },
    { name: "aria-label", type: "string", description: "Names the tab list, unless aria-labelledby points at a visible heading." },
  ],
  keyboard: [
    { keys: "Tab", action: "Move focus to the open tab, then into its panel." },
    { keys: "← →", action: "Open the next or previous tab, skipping ones that are off. Wraps at the ends." },
    { keys: "Home / End", action: "Open the first or last tab that's on." },
  ],
  accessibility: [
    "role=\"tablist\" with a <button role=\"tab\"> per tab: aria-selected on the open one, aria-controls pointing at its panel, and each role=\"tabpanel\" labelled by its tab.",
    "Only the open tab is in the tab order; the arrows open tabs as they move.",
    "Every panel stays in the page, hidden when closed, so what's in it is still there when you come back. Panels take focus, so a panel with nothing focusable in it can still be reached and read.",
    "The bar is drawn in an aria-hidden layer; the open tab is announced through the tabs themselves.",
  ],
  reducedMotion: "The bar moves straight to the new tab, with no stretch or snap, and the labels change colour without fading.",
  clip:
    "6 s loop on a project's tabs: Overview to Activity, then a long jump to Settings (the bar spans the row, then snaps off), " +
    "then flip the Switch inside the Settings panel.",
  files: [
    "components/tabs/tabs.tsx",
    "components/tabs/tabs.css",
    "engines/segmented-control.js",
    "core/spring.js",
    "core/filter.js",
    "core/neck.js",
    "core/lifecycle.js",
    "core/mount.js",
    "core/roving.js",
    "theme/tokens.css",
  ],
};
