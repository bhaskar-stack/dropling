"use client";

/* Badge: a count that comes out of the thing it counts. It buds out of its
   child (an icon, a button, an avatar) on a neck of goo, pops when the number
   changes, stretches into a pill past nine, and goes back in when it's down to
   nothing. The badge is drawn only: say the count in the name of the control
   it sits on ("Inbox, 3 unread"), where a screen reader will hear it.

     <button aria-label={`Inbox, ${n} unread`}>
       <Badge count={n}><HugeiconsIcon icon={InboxIcon} /></Badge>
     </button>
*/

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { mount } from "../../core/mount.js";
import { badge, badgeText } from "../../engines/badge.js";
import "./badge.css";

export type BadgeProps = {
  /** how many; 0 or less shows nothing */
  count?: number;
  /** a dot instead of a number: there's something new, not how much (false, with no count, for none) */
  dot?: boolean;
  /** past this it reads "max+" */
  max?: number;
  placement?: "top-end" | "top-start" | "bottom-end" | "bottom-start";
  /** how far in from the child's corner the badge's middle sits, in px */
  inset?: number;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
};

export function Badge({ count = 0, dot = false, max = 99, placement = "top-end", inset = 3, children, className = "", style }: BadgeProps) {
  const root = useRef<HTMLSpanElement>(null);
  const api = useRef<ReturnType<typeof badge> | null>(null);
  const text = dot ? "" : badgeText(count, max);
  const shown = dot ? "dot" : text;

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, badge, { inset, placement });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, [inset, placement]);
  useEffect(() => { api.current?.sync(); }, [shown]);

  return (
    <span ref={root} className={`gk-badge ${className}`.trim()} style={style} data-count={shown} data-placement={placement}>
      {children}
      <span className="gk-badge-mark" aria-hidden="true">{text}</span>
    </span>
  );
}
