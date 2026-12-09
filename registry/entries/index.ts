/* Every component, built or on its way. The sidebar files them by kind, which
   is how people look for a component; each one's card and page name the
   relationship its goo shows, which is the idea behind the kit. Adding a
   component means writing its entry and moving it from PLANNED to READY. */

import type { Category, DocsEntry, Relationship } from "./types";
import { gooSlider } from "./goo-slider";
import { switchEntry } from "./switch";
import { segmentedControl } from "./segmented-control";
import { tabs } from "./tabs";
import { rangeSlider } from "./range-slider";
import { radioGroup } from "./radio-group";
import { paginationDots } from "./pagination-dots";
import { stepperEntry } from "./stepper";
import { ratingEntry } from "./rating";
import { swipeToConfirm } from "./swipe-to-confirm";
import { selectEntry } from "./select";
import { searchFieldEntry } from "./search-field";
import { fileUploadEntry } from "./file-upload";

export const CATEGORIES: Category[] = ["Inputs", "Selection", "Drag and drop", "Navigation", "Feedback and overlays", "Characters"];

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

export const READY: DocsEntry[] = [gooSlider, switchEntry, rangeSlider, stepperEntry, ratingEntry, swipeToConfirm, selectEntry, searchFieldEntry, fileUploadEntry, segmentedControl, tabs, radioGroup, paginationDots];

export type PlannedEntry = Pick<DocsEntry, "slug" | "title" | "category" | "relationships" | "summary">;

/* in build order within each kind; the sidebar keeps this order */
export const PLANNED: PlannedEntry[] = [
  { slug: "otp-input", title: "OTP Input", category: "Inputs", relationships: ["Growth"], summary: "Each digit buds from the last, and a complete code fuses into one." },
  { slug: "checkbox-list", title: "Checkbox List", category: "Inputs", relationships: ["Belonging"], summary: "Ticked neighbours fuse into one ribbon. Untick one and it pinches in two." },
  { slug: "password-field", title: "Password Field", category: "Inputs", relationships: ["Growth", "Removal"], summary: "Strength segments bud and fuse into one bar as the password gets stronger." },
  { slug: "tag-input", title: "Tag Input", category: "Inputs", relationships: ["Growth", "Removal"], summary: "Each tag buds out of the text, and Backspace melts the last one back." },
  { slug: "colour-swatches", title: "Colour Swatches", category: "Inputs", relationships: ["Letting go"], summary: "The ring travels to the picked swatch on a neck." },
  { slug: "dial", title: "Dial", category: "Inputs", relationships: ["Letting go"], summary: "The marker travels round the ring and lands on a stop with a squash." },
  { slug: "reaction-picker", title: "Reaction Picker", category: "Inputs", relationships: ["Origin", "Commitment"], summary: "Reactions bud out of the button, and the pick is swallowed back with a pop." },
  { slug: "date-picker", title: "Date Picker", category: "Inputs", relationships: ["Origin", "Letting go", "Commitment"], summary: "The calendar buds out of its trigger; the pick stretches across the days and is drawn back into it." },

  { slug: "toggle-group", title: "Toggle Group", category: "Selection", relationships: ["Belonging"], summary: "Neighbouring picks fuse into one band, like Monday to Wednesday in a week." },
  { slug: "chip-group", title: "Chip Group", category: "Selection", relationships: ["Belonging"], summary: "Chips of a kind join. Pull one out and its neck snaps." },
  { slug: "group-select", title: "Group Select", category: "Selection", relationships: ["Belonging", "Growth"], summary: "Seats or slots side by side join on a neck and move as one." },
  { slug: "range-calendar", title: "Range Calendar", category: "Selection", relationships: ["Belonging"], summary: "The days in a range fuse into one band as you drag." },

  { slug: "drop-target", title: "Drop Target", category: "Drag and drop", relationships: ["Attraction", "Commitment"], summary: "Targets reach for what you carry, and swallow it on drop." },
  { slug: "sortable-list", title: "Sortable List", category: "Drag and drop", relationships: ["Attraction"], summary: "Neighbours lean in as you lift an item, and the gap closes behind it." },
  { slug: "add-to-cart", title: "Add to Cart", category: "Drag and drop", relationships: ["Commitment"], summary: "The item flies into the cart, which swallows it, and the count pops." },

  { slug: "progress-steps", title: "Progress Steps", category: "Navigation", relationships: ["Growth"], summary: "Finished steps fuse into one bar." },
  { slug: "pull-to-refresh", title: "Pull to Refresh", category: "Navigation", relationships: ["Origin"], summary: "A drop stretches out of the top edge, then snaps back." },

  { slug: "toast-stack", title: "Toast Stack", category: "Feedback and overlays", relationships: ["Growth", "Belonging"], summary: "Toasts of a kind merge into one, and pull apart to be read." },
  { slug: "badge", title: "Badge", category: "Feedback and overlays", relationships: ["Origin"], summary: "The badge buds out of its icon, and the count pops when it changes." },
  { slug: "popover", title: "Popover", category: "Feedback and overlays", relationships: ["Origin"], summary: "The menu grows out of its button on a neck, and its items bud in." },
  { slug: "action-button", title: "Action Button", category: "Feedback and overlays", relationships: ["Growth"], summary: "Actions bud out of a floating button." },
  { slug: "photo-viewer", title: "Photo Viewer", category: "Feedback and overlays", relationships: ["Origin", "Letting go", "Commitment"], summary: "A photo opens out of its thumbnail on a neck, and is swallowed back into its slot." },
  { slug: "expandable-card", title: "Expandable Card", category: "Feedback and overlays", relationships: ["Origin", "Letting go", "Commitment"], summary: "A card opens into its detail on a neck, and is drawn back into the list." },
  { slug: "avatar-group", title: "Avatar Group", category: "Feedback and overlays", relationships: ["Belonging"], summary: "Stacked faces are joined, and spread apart on necks when you hover." },
  { slug: "blob", title: "Blob", category: "Characters", relationships: ["Origin", "Belonging"], summary: "A little character made of goo that breathes, blinks and watches the pointer." },
  { slug: "mascot", title: "Mascot", category: "Characters", relationships: ["Attraction", "Commitment", "Origin", "Removal"], summary: "A Blob that shows what an agent is doing by how its goo behaves." },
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
