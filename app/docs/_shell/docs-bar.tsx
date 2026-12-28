/* The docs' top bar. The landing's window has it too (landing/window.tsx), without the menu, which would open over the
   whole landing, and without the motion switch, which belongs with the components it's for. */

import { SiteLink } from "./site-link";
import type { NavGroup } from "../../../registry/entries";
import { Mark } from "./mark";
import { MobileNav } from "./mobile-nav";
import { MotionSwitch, ThemeSwitch } from "./preferences";

export function DocsBar({ menu }: { menu?: NavGroup[] }) {
  return (
    <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
      {menu && <MobileNav groups={menu} />}
      <SiteLink href="/" className="flex items-center gap-2 whitespace-nowrap rounded-md font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-fg">
        <Mark /> Dropling
      </SiteLink>
      <span className="rounded-full border border-line px-2 text-xs leading-5 text-muted max-[359px]:hidden">Docs</span>
      <div className="ml-auto flex items-center gap-2">
        {menu && <MotionSwitch />}
        <ThemeSwitch />
      </div>
    </div>
  );
}
