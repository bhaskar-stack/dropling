/* Every component, built or on its way. The sidebar files them by kind, which
   is how people look for a component; each one's card and page name the
   relationship its goo shows, which is the idea behind the kit. Adding a
   component means writing its entry and moving it from PLANNED to READY. */

import { CATEGORIES } from "./types";
import type { Category, DocsEntry, Relationship } from "./types";
import { slider } from "./slider";
import { switchEntry } from "./switch";
import { segmentedControl } from "./segmented-control";
import { themeSwitcherEntry } from "./theme-switcher";
import { tabs } from "./tabs";
import { sideNavEntry } from "./side-nav";
import { rangeSlider } from "./range-slider";
import { radioGroup } from "./radio-group";
import { paginationDots } from "./pagination-dots";
import { progressStepsEntry } from "./progress-steps";
import { pullToRefreshEntry } from "./pull-to-refresh";
import { toastStackEntry } from "./toast-stack";
import { badgeEntry } from "./badge";
import { deleteItemsEntry } from "./delete-items";
import { actionButtonEntry } from "./action-button";
import { composerEntry } from "./composer";
import { popoverEntry } from "./popover";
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
import { likeButtonEntry } from "./like-button";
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
import { swarmEntry, taffyEntry, urchinEntry, shellEntry, beadEntry, lavaEntry, spikeEntry, huddleEntry, glazeEntry, knotEntry } from "./orb";
import { photoViewerEntry } from "./photo-viewer";
import { expandableCardEntry } from "./expandable-card";
import { avatarGroupEntry } from "./avatar-group";

export { CATEGORIES };

/** In the order the story is told: being together, coming together, growing, and parting. */
export const RELATIONSHIPS: { name: Relationship; meaning: string }[] = [
  { name: "Belonging", meaning: "These items are one group." },
  { name: "Attraction", meaning: "This is where it will land." },
  { name: "Commitment", meaning: "It’s done, it’s in." },
  { name: "Growth", meaning: "More of the same." },
  { name: "Removal", meaning: "Less of it." },
  { name: "Origin", meaning: "Where a value comes from." },
  { name: "Letting go", meaning: "No longer together." },
];

export const READY: DocsEntry[] = [slider, switchEntry, rangeSlider, stepperEntry, otpInputEntry, ratingEntry, swipeToConfirm, selectEntry, searchFieldEntry, fileUploadEntry, checkboxListEntry, passwordFieldEntry, tagInputEntry, colourSwatchesEntry, dialEntry, likeButtonEntry, reactionPickerEntry, datePickerEntry, composerEntry, toggleGroupEntry, rangeCalendarEntry, chipGroupEntry, dropTargetEntry, sortableListEntry, groupSelectEntry, addToCartEntry, avatarGroupEntry, segmentedControl, themeSwitcherEntry, tabs, radioGroup, sideNavEntry, paginationDots, progressStepsEntry, pullToRefreshEntry, toastStackEntry, badgeEntry, popoverEntry, deleteItemsEntry, actionButtonEntry, photoViewerEntry, expandableCardEntry, swarmEntry, taffyEntry, urchinEntry, shellEntry, beadEntry, lavaEntry, spikeEntry, huddleEntry, glazeEntry, knotEntry, blobEntry, mascotEntry, personaEntry];

export type PlannedEntry = Pick<DocsEntry, "slug" | "title" | "category" | "relationships" | "summary">;

/* in build order within each kind; the sidebar keeps this order */
export const PLANNED: PlannedEntry[] = [];

export const entryBySlug = (slug: string) => READY.find((e) => e.slug === slug);

export interface NavItem { slug: string; title: string; ready: boolean; isNew?: boolean }
export interface NavGroup { name: Category; items: NavItem[] }

/** The sidebar: one group per kind, ready components first, then the rest in build order. */
export function navGroups(): NavGroup[] {
  const all = [...READY.map((e) => ({ ...e, ready: true })), ...PLANNED.map((e) => ({ ...e, ready: false, isNew: false }))];
  return CATEGORIES.map((name) => ({
    name,
    items: all.filter((e) => e.category === name).map(({ slug, title, ready, isNew }) => ({ slug, title, ready, isNew })),
  })).filter((g) => g.items.length > 0);
}
