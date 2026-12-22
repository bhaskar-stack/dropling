/* Which live demos belong to which docs entry. The hero is the one the
   overview shows; Demos is the full set on the component's own page. */

import type { ComponentType } from "react";
import * as slider from "./slider";
import * as switchDemos from "./switch";
import * as segmentedControl from "./segmented-control";
import * as tabs from "./tabs";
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
import * as avatarGroupDemos from "./avatar-group";

export const DEMOS: Record<string, { Hero: ComponentType; Demos: ComponentType }> = {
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
  "pagination-dots": paginationDots,
  "progress-steps": progressSteps,
  "pull-to-refresh": pullToRefresh,
  "toast-stack": toastStack,
  badge,
  "delete-items": deleteItems,
  "photo-viewer": photoViewer,
  "expandable-card": expandableCard,
  swarm: { Hero: orb.SwarmHero, Demos: orb.SwarmDemos },
  taffy: { Hero: orb.TaffyHero, Demos: orb.TaffyDemos },
  urchin: { Hero: orb.UrchinHero, Demos: orb.UrchinDemos },
  shell: { Hero: orb.ShellHero, Demos: orb.ShellDemos },
  bead: { Hero: orb.BeadHero, Demos: orb.BeadDemos },
  lava: { Hero: orb.LavaHero, Demos: orb.LavaDemos },
  spike: { Hero: orb.SpikeHero, Demos: orb.SpikeDemos },
  huddle: { Hero: orb.HuddleHero, Demos: orb.HuddleDemos },
  glaze: { Hero: orb.GlazeHero, Demos: orb.GlazeDemos },
  knot: { Hero: orb.KnotHero, Demos: orb.KnotDemos },
  popover,
  "action-button": actionButton,
  composer,
  blob: blobDemos,
  mascot: mascotDemos,
  persona: personaDemos,
};
