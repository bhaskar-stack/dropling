/* Any address that isn't a page. */

import type { Metadata } from "next";
import { READY } from "../registry/entries";
import { Lost } from "./docs/_shell/lost";
import { Shell } from "./landing/shell";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return <Shell><main><Lost pages={READY.map(({ slug, title }) => ({ slug, title }))} /></main></Shell>;
}
