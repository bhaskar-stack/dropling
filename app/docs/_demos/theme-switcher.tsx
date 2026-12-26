"use client";

/* Live demos for Theme Switcher, all of them switching this page for real: the
   appearance setting of an app, the first question of one that's just been
   installed, and an account menu with the icons alone. */

import { UserIcon, Notification01Icon, Logout01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { ThemeSwitcher, useTheme } from "../../../components/theme-switcher/theme-switcher";
import { DemoFrame } from "../_shell/demo-frame";
import { DemoStage } from "../_shell/demo-stage";

const SAYS = { light: "Always light", dark: "Always dark", system: "Like your device" };

/* an app's settings: all three, and the page bends as the new one passes */
function Settings() {
  const [theme] = useTheme();
  return (
    <DemoFrame heading="Appearance" status={theme && SAYS[theme]} className="w-full max-w-152 sm:mt-4">
      <ThemeSwitcher aria-label="Appearance" className="py-1 sm:px-2 sm:py-3" />
    </DemoFrame>
  );
}

/* the first thing an app asks: two, bigger, and a drop with a clean edge */
function Welcome() {
  return (
    <div className="flex w-full max-w-122 flex-col items-center gap-6 sm:mt-2">
      <p className="text-lg font-medium text-balance">How do you like to read?</p>
      <ThemeSwitcher aria-label="Theme" reveal="drop" themes={["light", "dark"]} labels={{ light: "Daylight", dark: "Lamplight" }}
        className="w-full [--dl-theme-switcher-width:224px]" />
    </div>
  );
}

const ROWS = [{ icon: UserIcon, label: "Profile" }, { icon: Notification01Icon, label: "Notifications" }, { icon: Logout01Icon, label: "Sign out" }];
/* an account menu: the icons alone, in its header */
function Account() {
  return (
    <DemoFrame heading="Theme" control={<ThemeSwitcher look="icons" />} className="w-full max-w-76 sm:mt-4">
      <ul className="-my-1.5 flex flex-col text-sm">
        {ROWS.map(({ icon, label }) => (
          <li key={label} className="flex h-11 items-center gap-3 border-t border-black/7 text-muted first:border-0 dark:border-white/7"><HugeiconsIcon icon={icon} size={17} strokeWidth={1.7} />{label}</li>
        ))}
      </ul>
    </DemoFrame>
  );
}

export function Demos() {
  return (
    <DemoStage phone={265} scenes={[
      { name: "Ripple", demo: <Settings /> },
      { name: "Drop", demo: <Welcome /> },
      { name: "Icons", demo: <Account /> },
    ]} />
  );
}
