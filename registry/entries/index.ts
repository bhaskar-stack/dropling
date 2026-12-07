/* Every component, built or on its way. The sidebar files them by kind, which
   is how people look for a component; each one's card and page name the
   relationship its goo shows, which is the idea behind the kit. Adding a
   component means writing its entry and moving it from PLANNED to READY. */

import type { Category, DocsEntry, Relationship } from "./types";
import { gooSlider } from "./goo-slider";

export const CATEGORIES: Category[] = ["Inputs", "Selection", "Drag and drop", "Navigation", "Feedback and overlays"];

/** In the order the story is told: being together, coming together, growing, and parting. */
export const RELATIONSHIPS: { name: Relationship; meaning: string }[] = [
  { name: "Belonging", meaning: "These items are one group." },
  { name: "Attraction", meaning: "This is where it will land." },
  { name: "Commitment", meaning: "It's done, it's in." },
  { name: "Growth", meaning: "More of the same." },
  { name: "Removal", meaning: "Less of it." },
  { name: "Origin", meaning: "Where a value comes from." },
  { name: "Letting go", meaning: "No longer together." },
];

export const READY: DocsEntry[] = [gooSlider];

export type PlannedEntry = Pick<DocsEntry, "slug" | "title" | "category" | "relationships" | "summary">;

/* in build order within each kind; the sidebar keeps this order */
export const PLANNED: PlannedEntry[] = [
  { slug: "switch", title: "Switch", category: "Inputs", relationships: ["Letting go"], summary: "The knob stretches across, pinches off one side and lands on the other." },
  { slug: "range-slider", title: "Range Slider", category: "Inputs", relationships: ["Belonging", "Letting go"], summary: "Two thumbs join on a neck when they're close, and snap apart when pulled." },
  { slug: "stepper", title: "Stepper", category: "Inputs", relationships: ["Growth", "Removal"], summary: "Each unit buds out of the last and fuses in; taking one away melts it back." },
  { slug: "otp-input", title: "OTP Input", category: "Inputs", relationships: ["Growth"], summary: "Each digit buds from the last, and a complete code fuses into one." },
  { slug: "rating", title: "Rating", category: "Inputs", relationships: ["Growth"], summary: "The fill buds from one star to the next." },
  { slug: "swipe-to-confirm", title: "Swipe to Confirm", category: "Inputs", relationships: ["Commitment"], summary: "Carry the thumb to the end and the end swallows it." },

  { slug: "segmented-control", title: "Segmented Control", category: "Selection", relationships: ["Letting go"], summary: "The indicator stretches to the new option, snaps off the old and lands with a squash." },
  { slug: "tabs", title: "Tabs", category: "Selection", relationships: ["Letting go"], summary: "The underline stretches to the new tab and snaps off the old one." },
  { slug: "radio-group", title: "Radio Group", category: "Selection", relationships: ["Letting go"], summary: "The dot travels on a neck from the old choice to the new." },
  { slug: "toggle-group", title: "Toggle Group", category: "Selection", relationships: ["Belonging"], summary: "Neighbouring picks fuse into one band, like Monday to Wednesday in a week." },
  { slug: "chip-group", title: "Chip Group", category: "Selection", relationships: ["Belonging"], summary: "Chips of a kind join. Pull one out and its neck snaps." },
  { slug: "group-select", title: "Group Select", category: "Selection", relationships: ["Belonging", "Growth"], summary: "Seats or slots side by side join on a neck and move as one." },
  { slug: "range-calendar", title: "Range Calendar", category: "Selection", relationships: ["Belonging"], summary: "The days in a range fuse into one band as you drag." },

  { slug: "drop-target", title: "Drop Target", category: "Drag and drop", relationships: ["Attraction", "Commitment"], summary: "Targets reach for what you carry, and swallow it on drop." },
  { slug: "sortable-list", title: "Sortable List", category: "Drag and drop", relationships: ["Attraction"], summary: "Neighbours lean in as you lift an item, and the gap closes behind it." },
  { slug: "add-to-cart", title: "Add to Cart", category: "Drag and drop", relationships: ["Commitment"], summary: "The item flies into the cart, which swallows it, and the count pops." },

  { slug: "pagination-dots", title: "Pagination Dots", category: "Navigation", relationships: ["Letting go"], summary: "The current dot stretches to the next one and snaps over." },
  { slug: "progress-steps", title: "Progress Steps", category: "Navigation", relationships: ["Growth"], summary: "Finished steps fuse into one bar." },
  { slug: "pull-to-refresh", title: "Pull to Refresh", category: "Navigation", relationships: ["Origin"], summary: "A drop stretches out of the top edge, then snaps back." },

  { slug: "toast-stack", title: "Toast Stack", category: "Feedback and overlays", relationships: ["Growth", "Belonging"], summary: "Toasts of a kind merge into one, and pull apart to be read." },
  { slug: "badge", title: "Badge", category: "Feedback and overlays", relationships: ["Origin"], summary: "The badge buds out of its icon, and the count pops when it changes." },
  { slug: "popover", title: "Popover", category: "Feedback and overlays", relationships: ["Origin"], summary: "The menu grows out of its button on a neck, and its items bud in." },
  { slug: "action-button", title: "Action Button", category: "Feedback and overlays", relationships: ["Growth"], summary: "Actions bud out of a floating button." },
  { slug: "avatar-group", title: "Avatar Group", category: "Feedback and overlays", relationships: ["Belonging"], summary: "Stacked faces are joined, and spread apart on necks when you hover." },
];

export const entryBySlug = (slug: string) => READY.find((e) => e.slug === slug);

export interface NavItem { slug: string; title: string; ready: boolean }
export interface NavGroup { name: Category; items: NavItem[] }

/** The sidebar: one group per kind, ready components first, then the rest in build order. */
export function navGroups(): NavGroup[] {
  const all = [...READY.map((e) => ({ ...e, ready: true })), ...PLANNED.map((e) => ({ ...e, ready: false }))];
  return CATEGORIES.map((name) => ({
    name,
    items: all.filter((e) => e.category === name).map(({ slug, title, ready }) => ({ slug, title, ready })),
  })).filter((g) => g.items.length > 0);
}
