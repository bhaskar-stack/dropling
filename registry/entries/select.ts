import type { DocsEntry } from "./types";

export const selectEntry: DocsEntry = {
  slug: "select",
  title: "Select",
  category: "Inputs",
  relationships: ["Origin", "Commitment"],
  summary: "The menu drips out of the trigger, and your pick is drawn back into it.",
  description:
    "Open it and the menu drips out of the bottom of the trigger: a small drop that swells and widens as it falls into place, held by a neck that lets go just as it lands, and then wobbles like jelly for a moment before it settles. " +
    "The options come in one after another, and a tinted ink sits under the one you're on, travelling with the pointer or the arrow keys and leaving a share behind that melts back when it goes far. " +
    "Pick one and the ink lifts off, rounds into a drop and is drawn up into the trigger, which takes it with a small pop, and the old value melts into the new one as it lands, while the menu goes back up where it came from.",
  props: [
    { name: "options", type: "{ value: string; label: string; disabled?: boolean }[]", description: "The choices, in order. Disabled ones are shown but skipped." },
    { name: "value", type: "string | null", description: "Controlled value. Pair it with onValueChange; null for nothing chosen." },
    { name: "defaultValue", type: "string", description: "Starting value when uncontrolled." },
    { name: "onValueChange", type: "(value: string) => void", description: "Every new pick, by pointer or key." },
    { name: "placeholder", type: "string", default: "\"Choose…\"", description: "Shown while nothing is chosen." },
    { name: "disabled", type: "boolean", default: "false", description: "Can't be opened or focused." },
    { name: "name", type: "string", description: "Submits the value with a form." },
    { name: "id", type: "string", description: "On the trigger, for a <label htmlFor> elsewhere." },
    { name: "aria-label / aria-labelledby", type: "string", description: "Names the field, and its list." },
  ],
  keyboard: [
    { keys: "Enter / Space / ↓ / ↑", action: "Open, on the chosen option (or the first). Open: Enter or Space picks the one you're on." },
    { keys: "↓ ↑", action: "Move to the next or previous option, skipping disabled ones." },
    { keys: "Home / End", action: "The first or last option (and open, if closed)." },
    { keys: "Page Up / Page Down", action: "Ten options up or down." },
    { keys: "Letters", action: "Jump to the next option that starts with what you type." },
    { keys: "Alt + ↑", action: "Pick the one you're on and close." },
    { keys: "Escape", action: "Close without changing the value." },
    { keys: "Tab", action: "Pick the one you're on, close, and move on." },
  ],
  accessibility: [
    "It's a select-only combobox, as the WAI-ARIA pattern describes: a <button role=\"combobox\"> with aria-expanded, aria-controls and aria-haspopup=\"listbox\".",
    "Focus stays on the trigger while the list is open; aria-activedescendant points at the option you're on, and the list scrolls to keep it in view.",
    "The list is role=\"listbox\" with role=\"option\" children, aria-selected on the chosen one and aria-disabled on any that can't be picked. It's hidden while closed.",
    "Name it with aria-labelledby pointing at a visible label (the list is named the same way), or with aria-label.",
    "The surfaces and the ink are drawn in aria-hidden layers; all the text is real.",
  ],
  reducedMotion:
    "The menu appears and goes at once, with no drip, neck, wobble or stagger; the ink moves straight to the option you're on, a pick isn't carried up into the trigger, and the value changes without melting.",
  clip:
    "7 s loop in a checkout card: open Delivery (the menu drips out of the field), run the pointer down the options (the ink follows, leaving a share behind), " +
    "pick Express (the ink is drawn up into the field with a pop, the menu goes back up), then open it again and close it.",
  files: [
    "components/select/select.tsx",
    "components/select/select.css",
    "engines/select.js",
    "core/spring.js",
    "core/filter.js",
    "core/neck.js",
    "core/lifecycle.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
