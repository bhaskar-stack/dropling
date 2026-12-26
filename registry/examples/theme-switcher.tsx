"use client";

import { ThemeSwitcher } from "@/dropling/components/theme-switcher/theme-switcher";

export function Appearance() {
  return (
    <section>
      <h2 id="appearance">Appearance</h2>
      <ThemeSwitcher aria-labelledby="appearance" />
    </section>
  );
}
