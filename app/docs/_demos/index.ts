/* Which live demos belong to which docs entry. The hero is the one the
   overview shows; Demos is the full set on the component's own page. */

import type { ComponentType } from "react";
import * as gooSlider from "./goo-slider";
import * as switchDemos from "./switch";

export const DEMOS: Record<string, { Hero: ComponentType; Demos: ComponentType }> = {
  "goo-slider": gooSlider,
  switch: switchDemos,
};
