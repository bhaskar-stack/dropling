import type { MetadataRoute } from "next";
import { SITE } from "../registry/address.js";

/* Anyone may read all of it, search engines and AI alike. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE}/sitemap.xml` };
}
