import type { DocsEntry } from "./types";

export const tagInputEntry: DocsEntry = {
  slug: "tag-input",
  title: "Tag Input",
  category: "Inputs",
  relationships: ["Growth", "Removal"],
  summary: "Type and press Enter to turn text into tags; Backspace takes the last one back.",
  whenToUse: [
    "Free-form lists people type: recipients, skills, labels, keywords.",
    "When the items should read as separate things while staying in one field.",
  ],
  notFor: "Picking from a fixed set: use Checkbox List or a multi-select.",
  props: [
    { name: "value", type: "string[]", description: "Controlled value: the tags, in order. Pair it with onValueChange." },
    { name: "defaultValue", type: "string[]", default: "[]", description: "Starting tags when uncontrolled." },
    { name: "onValueChange", type: "(value: string[]) => void", description: "Every change: added, removed or taken back to edit." },
    { name: "normalize", type: "(tag: string) => string | null", description: "Tidy a tag before it's added (lower case, a # in front), or return null to refuse it." },
    { name: "max", type: "number", description: "The most tags it takes; past it the field stops taking new ones." },
    { name: "placeholder", type: "string", description: "A hint in the empty field, shown until the first tag." },
    { name: "disabled", type: "boolean", default: "false", description: "Turns the field and the tags' buttons off." },
    { name: "name", type: "string", description: "Submits each tag under this name with a form." },
    { name: "aria-label", type: "string", description: "Names the field, unless a <label> or aria-labelledby does." },
  ],
  keyboard: [
    { keys: "Enter / ,", action: "Turn the text into a tag. A comma-separated paste becomes several." },
    { keys: "Backspace", action: "In an empty field, take the last tag back into the text to edit it." },
    { keys: "Tab", action: "Move through each tag's remove button, then on past the field." },
  ],
  accessibility: [
    "The tags are a list, each with a labelled remove button (\"Remove Figma\").",
    "Adding and removing are announced (\"Added Figma\"), in a polite live region.",
    "The field says how it works in its description: Enter or comma to add, Backspace to edit the last tag.",
    "A tag that's there already isn't added twice; it pops so sighted people find it, and nothing changes for anyone else.",
    "The ink is aria-hidden; the tags are the list's text.",
  ],
  reducedMotion: "Tags appear and go at once, a pasted list all together, and nothing glides when the rows reflow.",
  clip:
    "6 s loop on an email field: two addresses typed and each buds out of the text, the field gliding along; a third wraps to a new row; " +
    "Backspace melts the last back into the text, and a tag's × melts it into its neighbour.",
  files: [
    "components/tag-input/tag-input.tsx",
    "components/tag-input/tag-input.css",
    "engines/tag-input.js",
    "core/spring.js",
    "core/filter.js",
    "core/lifecycle.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
