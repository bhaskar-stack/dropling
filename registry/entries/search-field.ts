import type { DocsEntry } from "./types";

export const searchFieldEntry: DocsEntry = {
  slug: "search-field",
  title: "Search Field",
  category: "Inputs",
  relationships: ["Removal", "Origin"],
  summary: "A clear button buds out as you type, and swallows the text when pressed.",
  description:
    "Start typing and the field's right end gives up a drop of itself: the pill pulls in as a round drop swells out of its end, stretches away on a neck, lets go and sits beside the field as the clear button. " +
    "Press it, or Escape, and the text is swallowed: the words slide across into the button, squeezing up as they go, their letters running together into one blob that the button gulps down with a swell. " +
    "Then the button rolls back into the field's end and the field grows back to its full width. Delete the text by hand and the button just goes back in.",
  props: [
    { name: "value", type: "string", description: "Controlled value. Pair it with onValueChange." },
    { name: "defaultValue", type: "string", default: "\"\"", description: "Starting value when uncontrolled." },
    { name: "onValueChange", type: "(value: string) => void", description: "Every change: each keystroke, and \"\" when it's cleared." },
    { name: "onSubmit", type: "(value: string) => void", description: "Enter pressed, with the current text." },
    { name: "placeholder", type: "string", default: "\"Search\"", description: "Shown while it's empty." },
    { name: "clearLabel", type: "string", default: "\"Clear search\"", description: "The clear button's accessible name." },
    { name: "disabled", type: "boolean", default: "false", description: "Can't be typed in or focused." },
    { name: "name", type: "string", description: "Submits the text with a form." },
    { name: "id", type: "string", description: "On the input, for a <label htmlFor> elsewhere." },
    { name: "aria-label / aria-labelledby", type: "string", description: "Names the field. A visible label is best; aria-label when the placeholder says it all." },
    { name: "aria-controls", type: "string", description: "Points at the results it filters." },
  ],
  keyboard: [
    { keys: "Type", action: "Search. The clear button comes out with the first character." },
    { keys: "Escape", action: "Clear the text (it's swallowed into the button). Empty, Escape does nothing here." },
    { keys: "Enter", action: "Calls onSubmit with the text." },
  ],
  accessibility: [
    "It's a native <input type=\"search\">, so its role is searchbox and it works with autofill, IME and spellcheck settings as usual.",
    "The clear button is a real <button> named \"Clear search\" (or clearLabel). It's out of the tab order, as Escape clears from the keyboard, and it's disabled while the field is empty.",
    "Clearing keeps focus in the field. The browser's own clear button is hidden, so there's one way to clear and it always swallows.",
    "Put it in a <search> element or a form with role=\"search\", and point aria-controls at the results it filters; announce the result count with a live region.",
    "The surfaces and the swallowed text are drawn in aria-hidden layers; the input holds the real text.",
  ],
  reducedMotion:
    "The clear button appears and goes at once, with no bud, neck or gulp, and cleared text simply goes.",
  clip:
    "6 s loop in a team directory: type \"de\" (the button buds out of the field, the list narrows), type \"sign\", " +
    "then press the button (the text slides into it and is gulped down, the button rolls back into the field, the list fills again).",
  files: [
    "components/search-field/search-field.tsx",
    "components/search-field/search-field.css",
    "engines/search-field.js",
    "core/spring.js",
    "core/filter.js",
    "core/neck.js",
    "core/lifecycle.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
