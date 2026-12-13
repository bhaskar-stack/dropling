import type { DocsEntry } from "./types";

export const checkboxListEntry: DocsEntry = {
  slug: "checkbox-list",
  title: "Checkbox List",
  category: "Inputs",
  relationships: ["Belonging"],
  summary: "Ticked neighbours fuse into one ribbon. Untick one and it pinches in two.",
  whenToUse: [
    "Picking several from a short list: notification types, filters, toppings.",
    "When the ticked options form a set you want people to see at a glance.",
  ],
  notFor: "One choice from many: use Radio Group. Long lists: add search or use a multi-select.",
  props: [
    { name: "options", type: "{ value: string; label: ReactNode; description?: ReactNode; disabled?: boolean }[]", description: "The options, in order. A description adds a quieter second line." },
    { name: "value", type: "string[]", description: "Controlled value: the ticked options. Pair it with onValueChange." },
    { name: "defaultValue", type: "string[]", default: "[]", description: "Starting value when uncontrolled." },
    { name: "onValueChange", type: "(value: string[]) => void", description: "Every change, in the options' own order." },
    { name: "selectAll", type: "boolean | ReactNode", description: "A row on top that ticks or clears every option at once, ticked, clear or mixed; true labels it \"Select all\". Options that are off keep what they had." },
    { name: "name", type: "string", description: "Submits each ticked value under this name with a form." },
    { name: "disabled", type: "boolean", default: "false", description: "Turns every option off." },
    { name: "aria-label", type: "string", description: "Names the list, unless aria-labelledby points at a visible label." },
  ],
  keyboard: [
    { keys: "Tab / Shift+Tab", action: "Move between the options; each is a stop, as checkboxes are." },
    { keys: "Space", action: "Tick or untick the focused option. On select all, tick the rest or clear them all." },
  ],
  accessibility: [
    "Each option is a <button role=\"checkbox\"> with aria-checked, labelled by its label and described by its description.",
    "Select all is aria-checked=\"mixed\" when some are ticked, and points at the options it controls with aria-controls.",
    "The list is a role=\"group\"; name it with aria-label or aria-labelledby.",
    "Enter does nothing on an option, as on a native checkbox, so it can't untick something by accident while submitting.",
    "The ink is aria-hidden; the state is each option's aria-checked.",
  ],
  reducedMotion:
    "Boxes fill and empty at once, the ribbon joins and parts at once, and select all fills every box together.",
  clip:
    "6 s loop on a notifications list: Comments and Mentions joined, Select all ripples the rest in and the ribbon runs to the bottom, " +
    "Mentions unticked pinches it in two, then ticked again it heals.",
  files: [
    "components/checkbox-list/checkbox-list.tsx",
    "components/checkbox-list/checkbox-list.css",
    "engines/checkbox-list.js",
    "core/spring.js",
    "core/filter.js",
    "core/neck.js",
    "core/lifecycle.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
