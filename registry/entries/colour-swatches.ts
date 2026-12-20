import type { DocsEntry } from "./types";

export const colourSwatchesEntry: DocsEntry = {
  slug: "colour-swatches",
  title: "Colour Swatches",
  category: "Inputs",
  relationships: ["Origin"],
  summary: "Pick a colour and see it land on the thing it colours, not just a ring on the swatch.",
  whenToUse: [
    "Picking a colour for something on screen: a product, a cover, a note, a theme.",
    "When the thing being coloured is in view, so the pour has somewhere to land.",
  ],
  notFor: "Choices that aren't colours: use Radio Group or Segmented Control. Any colour at all: use a colour picker.",
  props: [
    { name: "options", type: "{ value: string; label: string; color: string; disabled?: boolean }[]", description: "The colours, in order. label names each one for screen readers and the tooltip; disabled strikes it through (sold out)." },
    { name: "value", type: "string | null", description: "Controlled value; null for no pick yet. Pair it with onValueChange." },
    { name: "defaultValue", type: "string", description: "Starting value when uncontrolled." },
    { name: "onValueChange", type: "(value: string, swatch) => void", description: "Every new pick, by pointer or key, with the swatch itself." },
    { name: "pourInto", type: "RefObject<HTMLElement>", description: "What each pick pours into. Give it the class gk-colour-swatches-target and the flood is painted for you; or paint it yourself from the gk-colour-swatches-land event (the colour, and where it landed) and gk-colour-swatches-fill, as the 3D T-shirt does." },
    { name: "pourAt", type: "[number, number]", default: "[0.5, 0.5]", description: "Where the pour lands on the target, as fractions of its width and height." },
    { name: "size", type: '"md" | "sm"', default: '"md"', description: "28px swatches, or 20px for tight rows." },
    { name: "name", type: "string", description: "Submits the value with a form." },
    { name: "disabled", type: "boolean", default: "false", description: "Turns every swatch off." },
    { name: "aria-label", type: "string", description: "Names the group, unless aria-labelledby points at a visible label." },
  ],
  keyboard: [
    { keys: "Tab", action: "Move to the picked swatch (or the first). The row is one stop." },
    { keys: "← → ↑ ↓", action: "Pick the next or previous swatch, pouring it; struck-through ones are passed over." },
    { keys: "Home / End", action: "Pick the first or last swatch." },
  ],
  accessibility: [
    "It's a role=\"radiogroup\" of <button role=\"radio\"> swatches, each named by its colour, so a pick is read as \"Cobalt, radio button, checked\".",
    "Name every colour, and say the picked one in text nearby, as the demos do: a swatch alone tells nothing to someone who can't see it, or can't tell two greens apart.",
    "A soft tile sits behind the picked swatch, and pale swatches keep a hairline edge, so the pick shows on any colour; the tile travels to a new pick on goo, like the Segmented Control's.",
    "The pour is drawn on a layer over the page that's aria-hidden and takes no clicks; the target's colour changes whether or not anyone sees it.",
  ],
  reducedMotion: "No pour: the target takes the new colour at once.",
  clip:
    "6 s loop on a product card: the tile travels to Cobalt on goo as its paint pours up into the T-shirt, splashes on the chest and floods the shirt, which turns once; then Clay pours in on a curve and splashes over it.",
  files: [
    "components/colour-swatches/colour-swatches.tsx",
    "components/colour-swatches/colour-swatches.css",
    "engines/colour-swatches.js",
    "engines/segmented-control.js",
    "core/neck.js",
    "core/lifecycle.js",
    "core/spring.js",
    "core/filter.js",
    "core/roving.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
};
