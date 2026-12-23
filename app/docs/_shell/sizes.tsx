/* How small a character goes: a row of them under its demo, from an avatar's size down to a line of text's. */

import type { ReactNode } from "react";

export function Sizes({ of }: { of: [size: number, face: ReactNode][] }) {
  return (
    <ul aria-label="Sizes" className="mt-3 flex flex-wrap items-end justify-center gap-x-5 gap-y-4 rounded-2xl border border-line bg-surface px-4 py-7 select-none sm:gap-x-9">
      {of.map(([size, face]) => (
        <li key={size} className="flex flex-col items-center gap-3">
          {face}
          <span className="text-xs text-muted tabular-nums">{size}px</span>
        </li>
      ))}
    </ul>
  );
}
