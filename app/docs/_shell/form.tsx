import type { ReactNode } from "react";
import { useId } from "react";

/* A field's words over the field, the same in every demo: what it asks for, and across from it anything worth a glance
   (a count, a way out). The field takes the id, so pressing the words goes to it. Plain fields and buttons are
   .text-field and .cta (controls.css). */
export function Field({ label, aside, className = "", children }: { label: string; aside?: ReactNode; className?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <div className="flex items-baseline justify-between gap-3">
        <label id={`${id}-label`} htmlFor={id} className="text-sm font-medium">{label}</label>
        {aside && <span className="text-xs text-muted tabular-nums">{aside}</span>}
      </div>
      {children(id)}
    </div>
  );
}
