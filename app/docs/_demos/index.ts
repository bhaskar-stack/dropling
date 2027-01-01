/* Which live demos belong to which docs entry: the full set on the component's
   own page. The overview's cards are in _shell/highlights.tsx. */

import type { ComponentType } from "react";
import * as slider from "./slider";
import * as switchDemos from "./switch";
import * as segmentedControl from "./segmented-control";
import * as tabs from "./tabs";
import * as sideNav from "./side-nav";
import * as rangeSlider from "./range-slider";
import * as radioGroup from "./radio-group";
import * as paginationDots from "./pagination-dots";
import * as progressSteps from "./progress-steps";
import * as pullToRefresh from "./pull-to-refresh";
import * as toastStack from "./toast-stack";
import * as badge from "./badge";
import * as deleteItems from "./delete-items";
import * as photoViewer from "./photo-viewer";
import * as expandableCard from "./expandable-card";
import * as orb from "./orb";
import * as popover from "./popover";
import * as actionButton from "./action-button";
import * as composer from "./composer";
import * as stepper from "./stepper";
import * as otpInput from "./otp-input";
import * as checkboxList from "./checkbox-list";
import * as passwordField from "./password-field";
import * as tagInput from "./tag-input";
import * as dial from "./dial";
import * as colourSwatches from "./colour-swatches";
import * as reactionPicker from "./reaction-picker";
import * as likeButton from "./like-button";
import * as datePicker from "./date-picker";
import * as toggleGroup from "./toggle-group";
import * as rangeCalendar from "./range-calendar";
import * as chipGroup from "./chip-group";
import * as dropTarget from "./drop-target";
import * as sortableList from "./sortable-list";
import * as groupSelect from "./group-select";
import * as addToCart from "./add-to-cart";
import * as rating from "./rating";
import * as swipeToConfirm from "./swipe-to-confirm";
import * as selectDemos from "./select";
import * as searchFieldDemos from "./search-field";
import * as fileUploadDemos from "./file-upload";
import * as blobDemos from "./blob";
import * as mascotDemos from "./mascot";
import * as personaDemos from "./persona";
import * as themeSwitcher from "./theme-switcher";
import * as avatarGroupDemos from "./avatar-group";

export const DEMOS: Record<string, { Demos: ComponentType }> = {
  "slider": slider,
  switch: switchDemos,
  "range-slider": rangeSlider,
  stepper,
  "otp-input": otpInput,
  "checkbox-list": checkboxList,
  "password-field": passwordField,
  "tag-input": tagInput,
  dial,
  "colour-swatches": colourSwatches,
  "theme-switcher": themeSwitcher,
  "like-button": likeButton,
  "reaction-picker": reactionPicker,
  "date-picker": datePicker,
  "toggle-group": toggleGroup,
  "range-calendar": rangeCalendar,
  "chip-group": chipGroup,
  "drop-target": dropTarget,
  "sortable-list": sortableList,
  "group-select": groupSelect,
  "add-to-cart": addToCart,
  "avatar-group": avatarGroupDemos,
  rating,
  "swipe-to-confirm": swipeToConfirm,
  select: selectDemos,
  "search-field": searchFieldDemos,
  "file-upload": fileUploadDemos,
  "segmented-control": segmentedControl,
  tabs,
  "radio-group": radioGroup,
  "side-nav": sideNav,
  "pagination-dots": paginationDots,
  "progress-steps": progressSteps,
  "pull-to-refresh": pullToRefresh,
  "toast-stack": toastStack,
  badge,
  "delete-items": deleteItems,
  "photo-viewer": photoViewer,
  "expandable-card": expandableCard,
  swarm: { Demos: orb.SwarmDemos },
  taffy: { Demos: orb.TaffyDemos },
  urchin: { Demos: orb.UrchinDemos },
  shell: { Demos: orb.ShellDemos },
  bead: { Demos: orb.BeadDemos },
  lava: { Demos: orb.LavaDemos },
  spike: { Demos: orb.SpikeDemos },
  huddle: { Demos: orb.HuddleDemos },
  glaze: { Demos: orb.GlazeDemos },
  knot: { Demos: orb.KnotDemos },
  popover,
  "action-button": actionButton,
  composer,
  blob: blobDemos,
  mascot: mascotDemos,
  persona: personaDemos,
};
