/* The landing page. Everything on it is in app/landing. */

import { READY } from "../../registry/entries";
import { Home } from "../landing/home";

export const metadata = { title: { absolute: "Dropling · Make it obvious what goes with what" } };

export default function Page() {
  return <Home count={READY.length} />;
}
