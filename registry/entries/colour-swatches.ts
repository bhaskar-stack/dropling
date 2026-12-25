import type { DocsEntry } from "./types";

export const colourSwatchesEntry: DocsEntry = {
  slug: "colour-swatches",
  title: "Colour Swatches",
  category: "Inputs",
  relationships: ["Origin"],
  summary: "Pick a colour and see it land on everything it colours, not just a ring on the swatch.",
  whenToUse: [
    "Picking a colour for something in view: a product, or one part of it.",
    "A colour that's on several things at once, such as every event in a calendar: the pour splits and lands on each, so it's clear what will change.",
  ],
  notFor: "Choices that aren't colours: use Radio Group or Segmented Control. Any colour at all: use a colour picker.",
  props: [
    { name: "options", type: "{ value: string; label: string; color: string; disabled?: boolean }[]", description: "The colours, in order. label names each one for screen readers and the tooltip; disabled strikes it through (sold out)." },
    { name: "value", type: "string | null", description: "Controlled value; null for no pick yet. Pair it with onValueChange." },
    { name: "defaultValue", type: "string", description: "Starting value when uncontrolled." },
    { name: "onValueChange", type: "(value: string, swatch) => void", description: "Every new pick, by pointer or key, with the swatch itself." },
    { name: "pourInto", type: "RefObject<HTMLElement> | (() => Iterable<HTMLElement>)", description: "What each pick pours into: a ref, or a function returning every element the colour is on, and the pour splits to reach them all. Give each the class dl-colour-swatches-target and the flood is painted for you; or paint it yourself from the dl-colour-swatches-land event (the colour, and where it landed) and dl-colour-swatches-fill, as the 3D T-shirt does." },
    { name: "pourAt", type: "[number, number]", default: "[0.5, 0.5]", description: "Where the pour lands on each target, as fractions of its width and height." },
    { name: "size", type: '"md" | "sm"', default: '"md"', description: "28px swatches, or 20px for tight rows." },
    { name: "name", type: "string", description: "Submits the value with a form." },
    { name: "disabled", type: "boolean", default: "false", description: "Turns every swatch off." },
    { name: "aria-label / aria-labelledby", type: "string", description: "Names the group." },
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
  reducedMotion: "No pour: everything it colours takes the new colour at once.",
  clip:
    "6 s loop on a product card: the tile travels to Cobalt on goo as its paint pours up into the T-shirt, splashes on the chest and floods the shirt, which turns once; then Clay pours in on a curve and splashes over it.",
};
