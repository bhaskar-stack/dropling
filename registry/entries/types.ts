/* A component's docs entry: one file per component drives its docs page, its
   registry item and its page in the agent guide (registry/build.mjs). Its files
   aren't listed here: they're found by following the component's imports. */

export type Relationship = "Belonging" | "Attraction" | "Commitment" | "Growth" | "Removal" | "Origin" | "Letting go";

/** What kind of thing it is: how someone looking for a component would look for it. */
export type Category = "Inputs" | "Selection" | "Drag and drop" | "Navigation" | "Feedback and overlays" | "Dot orbs" | "Goo orbs" | "Characters";

/** In the order the sidebar and the README list them. */
export const CATEGORIES: Category[] = ["Inputs", "Selection", "Drag and drop", "Navigation", "Feedback and overlays", "Dot orbs", "Goo orbs", "Characters"];

export interface DocsEntry {
  slug: string;
  title: string;
  category: Category;
  /** Added since the launch: it has a tag beside its name in the sidebar. */
  isNew?: boolean;
  /** The relationships the goo shows, the main one first (for planning; not shown on the site). */
  relationships: Relationship[];
  /** One line: what the goo means here. */
  summary: string;
  /** Where it fits: two or three short points (the demo shows the feel, so these say when to reach for it). */
  whenToUse: string[];
  /** Where it doesn't, and what to use instead. */
  notFor?: string;
  /** For the characters and orbs: each state, its dot colour, and what it does in a few words. */
  states?: { name: string; color: string; does: string }[];
  props: { name: string; type: string; default?: string; description: string }[];
  keyboard: { keys: string; action: string }[];
  accessibility: string[];
  reducedMotion: string;
  /** The launch clip: what a 6–10 s loop shows. */
  clip: string;
  /** What it installs as, when that isn't its slug: the orbs have a page each and install as one. */
  item?: string;
}
