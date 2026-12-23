/* The kit's card for a demo scene: a frame with a heading and a short status
   across from it (mono caps, in the accent), holding one inner panel. It's
   the layout Drop Target's list uses, so scenes across the docs read as one
   family. Flat: a hairline edge and two fills, no shadow; 16px corners, the
   panel's 15px, set 1px inside the frame's edge so the two run parallel. */

import type { CSSProperties, ReactNode } from "react";

const FRAME = "light-dark(#f6f6f7, #1b1b1b)";
const PANEL = "light-dark(#ececef, #252525)";
const RULE = "light-dark(rgba(0, 0, 0, .07), rgba(255, 255, 255, .07))";

export function DemoFrame({ heading, status, children, className = "" }: { heading: ReactNode; status?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`flex flex-col rounded-2xl ${className}`.trim()} style={{ background: FRAME, border: `1px solid ${RULE}`, "--gk-color-ground": FRAME } as CSSProperties}>
      <header className="flex items-baseline justify-between gap-3 px-4 pt-[11px] pb-2.5">
        <span className="text-[13px] font-medium text-muted">{heading}</span>
        {status && <span className="font-mono text-[11px] tracking-[.06em] uppercase" style={{ color: "var(--gk-color-accent-text)" }}>{status}</span>}
      </header>
      <div className="mx-px mb-px flex flex-col gap-4 rounded-[15px] p-4" style={{ background: PANEL, "--gk-color-ground": PANEL } as CSSProperties}>{children}</div>
    </section>
  );
}
