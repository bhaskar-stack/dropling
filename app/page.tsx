/* The landing page. Everything on it is in app/landing. */

import { READY } from "../registry/entries";
import { Follow } from "./landing/follow";

export const metadata = { title: { absolute: "Things that belong together stick together" } };

export default function Home() {
  return <Follow count={READY.length} />;
}
