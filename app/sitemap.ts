import type { MetadataRoute } from "next";
import { SITE } from "../registry/address.js";
import { READY } from "../registry/entries";

/* Every page there is, for search engines. */
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/overview", "/docs/installation", ...READY.map(({ slug }) => `/docs/${slug}`), "/privacy", "/terms"].map((page) => ({ url: new URL(page, SITE).href }));
}
