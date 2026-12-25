"use client";

/* Turns a character's voice on, for the Mascot and Blob playgrounds. A page shouldn't make a noise until it's asked, so it
   starts off. It sits in the stage's corner, level with the scenes; on a phone it's under the figure instead. */

import { HugeiconsIcon } from "@hugeicons/react";
import { VolumeHighIcon, VolumeOffIcon } from "@hugeicons/core-free-icons";

export function SoundButton({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" onClick={() => onChange(!on)} className="cta sm:absolute sm:right-3 sm:bottom-5" data-small="" data-quiet="">
      <span className="flex items-center gap-1.5"><HugeiconsIcon icon={on ? VolumeHighIcon : VolumeOffIcon} size={16} strokeWidth={1.8} aria-hidden="true" />Sound {on ? "on" : "off"}</span>
    </button>
  );
}
