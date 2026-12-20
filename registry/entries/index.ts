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
import { progressStepsEntry } from "./progress-steps";
import { stepperEntry } from "./stepper";
import { otpInputEntry } from "./otp-input";
import { checkboxListEntry } from "./checkbox-list";
import { passwordFieldEntry } from "./password-field";
import { tagInputEntry } from "./tag-input";
import { dialEntry } from "./dial";
import { colourSwatchesEntry } from "./colour-swatches";
import { ratingEntry } from "./rating";
import { swipeToConfirm } from "./swipe-to-confirm";
import { selectEntry } from "./select";
import { reactionPickerEntry } from "./reaction-picker";
import { datePickerEntry } from "./date-picker";
import { toggleGroupEntry } from "./toggle-group";
import { rangeCalendarEntry } from "./range-calendar";
import { chipGroupEntry } from "./chip-group";
import { dropTargetEntry } from "./drop-target";
import { sortableListEntry } from "./sortable-list";
import { groupSelectEntry } from "./group-select";
import { addToCartEntry } from "./add-to-cart";
import { searchFieldEntry } from "./search-field";
import { fileUploadEntry } from "./file-upload";
import { blobEntry } from "./blob";
import { mascotEntry } from "./mascot";
import { personaEntry } from "./persona";
import { avatarGroupEntry } from "./avatar-group";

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

export const READY: DocsEntry[] = [gooSlider, switchEntry, rangeSlider, stepperEntry, otpInputEntry, ratingEntry, swipeToConfirm, selectEntry, searchFieldEntry, fileUploadEntry, checkboxListEntry, passwordFieldEntry, tagInputEntry, colourSwatchesEntry, dialEntry, reactionPickerEntry, datePickerEntry, toggleGroupEntry, rangeCalendarEntry, chipGroupEntry, dropTargetEntry, sortableListEntry, groupSelectEntry, addToCartEntry, avatarGroupEntry, segmentedControl, tabs, radioGroup, paginationDots, progressStepsEntry, blobEntry, mascotEntry, personaEntry];

export type PlannedEntry = Pick<DocsEntry, "slug" | "title" | "category" | "relationships" | "summary">;

/* in build order within each kind; the sidebar keeps this order */
export const PLANNED: PlannedEntry[] = [



  { slug: "pull-to-refresh", title: "Pull to Refresh", category: "Navigation", relationships: ["Origin"], summary: "A drop stretches out of the top edge, then snaps back." },

  { slug: "toast-stack", title: "Toast Stack", category: "Feedback and overlays", relationships: ["Growth", "Belonging"], summary: "Toasts of a kind merge into one, and pull apart to be read." },
  { slug: "badge", title: "Badge", category: "Feedback and overlays", relationships: ["Origin"], summary: "The badge buds out of its icon, and the count pops when it changes." },
  { slug: "popover", title: "Popover", category: "Feedback and overlays", relationships: ["Origin"], summary: "The menu grows out of its button on a neck, and its items bud in." },
  { slug: "action-button", title: "Action Button", category: "Feedback and overlays", relationships: ["Growth"], summary: "Actions bud out of a floating button." },
  { slug: "photo-viewer", title: "Photo Viewer", category: "Feedback and overlays", relationships: ["Origin", "Letting go", "Commitment"], summary: "A photo opens out of its thumbnail on a neck, and is swallowed back into its slot." },
  { slug: "expandable-card", title: "Expandable Card", category: "Feedback and overlays", relationships: ["Origin", "Letting go", "Commitment"], summary: "A card opens into its detail on a neck, and is drawn back into the list." },

  { slug: "orb", title: "Orb", category: "Characters", relationships: ["Origin", "Attraction", "Letting go"], summary: "A ball of goo for a voice agent: it thinks, searches, listens, speaks, finishes and fails by what its goo does." },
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
