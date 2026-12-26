"use client";

/* Turns the sound on and off, for the Mascot, Blob and Theme Switcher demos. A character starts out silent, since it can be
   heard at a poke; a theme only makes a sound when one is picked, so there it starts out on. For a character it sits in the
   stage's bottom corner, level with the scenes, and on a phone under the figure. As the stage's corner it's at the top left,
   across from the colours; on the narrowest phones there's only room there for its icon. */

import { HugeiconsIcon } from "@hugeicons/react";
import { VolumeHighIcon, VolumeOffIcon } from "@hugeicons/core-free-icons";

export function SoundButton({ on, onChange, corner = false }: { on: boolean; onChange: (on: boolean) => void; corner?: boolean }) {
  return (
    <button type="button" onClick={() => onChange(!on)} className={corner ? "cta" : "cta sm:absolute sm:right-3 sm:bottom-5"} data-small="" data-quiet="">
      <span className="flex items-center gap-1.5"><HugeiconsIcon icon={on ? VolumeHighIcon : VolumeOffIcon} size={16} strokeWidth={1.8} aria-hidden="true" /><span className={corner ? "max-[379px]:sr-only" : undefined}>Sound {on ? "on" : "off"}</span></span>
    </button>
  );
}
