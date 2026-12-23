/* The public pages' frame: the bar and the footer. They share the one, so going between them the bar stays where it is
   and only the ink in it moves. */

import { Shell } from "../landing/shell";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return <Shell>{children}</Shell>;
}
