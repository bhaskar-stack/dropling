import type { DocsEntry } from "./types";

export const ratingEntry: DocsEntry = {
  slug: "rating",
  title: "Rating",
  category: "Inputs",
  relationships: ["Growth"],
  summary: "One star travels to the score, filling the stars it passes.",
  description:
    "The score is one star that travels, the way the Pagination Dots' dot does. " +
    "Pick a higher score and the top star springs off towards it, stretched along the row, and each star it passes fills behind it with a small pop. " +
    "A neck of ink holds it to the last filled star and snaps as it passes the next, so a long jump reads as a run of stretch-and-snaps. " +
    "Pick a lower score and it travels back, and the stars it leaves melt away behind it. It lands with a squash. " +
    "With no score yet it buds on the first star and sets off from there. " +
    "The stars stay sharp: only the cores inside them and the neck go soft.",
  props: [
    { name: "value", type: "number", description: "Controlled score, 0 for none. Pair it with onValueChange." },
    { name: "defaultValue", type: "number", default: "0", description: "Starting score when uncontrolled." },
    { name: "max", type: "number", default: "5", description: "How many stars." },
    { name: "onValueChange", type: "(value: number) => void", description: "Every new score, by pointer or key." },
    { name: "clearable", type: "boolean", default: "false", description: "Pressing the chosen star again clears the score to 0." },
    { name: "getLabel", type: "(value: number, max: number) => string", default: "\"3 stars\"", description: "Each star's accessible name." },
    { name: "name", type: "string", description: "Submits the score with a form." },
    { name: "disabled", type: "boolean", default: "false", description: "Turns every star off." },
    { name: "aria-label", type: "string", description: "Names the rating, unless aria-labelledby points at a visible label." },
  ],
  keyboard: [
    { keys: "Tab", action: "Move focus to the chosen star (or the first, with no score yet), or past the stars. The row is one stop." },
    { keys: "← → ↑ ↓", action: "Choose a star lower or higher. Wraps at the ends; with no score yet, the first arrow picks one star." },
    { keys: "Home / End", action: "Choose the lowest or highest score." },
    { keys: "Space / Enter", action: "Choose the focused star, or clear it if it's chosen and the rating is clearable." },
  ],
  accessibility: [
    "It's a radio group: role=\"radiogroup\" with a <button role=\"radio\"> per star, named \"1 star\", \"2 stars\" and so on (getLabel to change it).",
    "Name the group with aria-label or aria-labelledby (\"Rate this recipe\").",
    "Only one star is in the tab order (a roving tabindex); the arrows choose as they move, the way native radios do.",
    "Hovering previews a score by tinting the outlines, for mouse pointers only; touch and keys never show a preview that isn't the score.",
    "The fill is aria-hidden; the score is announced through the stars themselves.",
  ],
  reducedMotion: "The star moves straight to the new score and the stars fill or empty at once, with no stretch, neck or pops.",
  clip:
    "6 s loop on a recipe card: a tap on the fourth star (the star buds, then travels, filling the stars it passes), " +
    "then down to two (the stars it leaves melt), then up to five.",
  files: [
    "components/rating/rating.tsx",
    "components/rating/rating.css",
    "engines/rating.js",
    "core/spring.js",
    "core/filter.js",
    "core/neck.js",
    "core/mount.js",
    "core/roving.js",
    "theme/tokens.css",
  ],
};
