/* A component's docs entry: one file per component drives its docs page now,
   and its registry item in Phase 3. */

export type Relationship = "Belonging" | "Attraction" | "Commitment" | "Growth" | "Removal" | "Origin" | "Letting go";

/** What kind of thing it is: how someone looking for a component would look for it. */
export type Category = "Inputs" | "Selection" | "Drag and drop" | "Navigation" | "Feedback and overlays" | "Characters";

export interface DocsEntry {
  slug: string;
  title: string;
  category: Category;
  /** The relationships the goo shows, the main one first: the labels on its card and page. */
  relationships: Relationship[];
  /** One line: what the goo means here. */
  summary: string;
  /** A short paragraph on the feel. */
  description: string;
  props: { name: string; type: string; default?: string; description: string }[];
  keyboard: { keys: string; action: string }[];
  accessibility: string[];
  reducedMotion: string;
  /** The launch clip: what a 6–10 s loop shows. */
  clip: string;
  /** Source files, for the registry item. */
  files: string[];
}
