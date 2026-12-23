/* A component's address that isn't one. The sidebar stays, since what was meant is probably in it. */

import { READY } from "../../registry/entries";
import { Lost } from "../docs/_shell/lost";

export default function NotFound() {
  return <Lost pages={READY.map(({ slug, title }) => ({ slug, title }))} />;
}
