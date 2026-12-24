"use client";

/* Expandable Card: open a card in a list into its detail, over the list, and close it back into its place.

   The card swells and its surface lifts out of the list as an ink blob on a neck, which snaps half way and
   leaves a drop in the empty slot; the blob floods out into the detail panel and pales back to a surface as
   the detail comes up in it. Closing, it gathers back into a blob, drips home along the neck and fills its slot
   back out as the card. It opens over the component's own box: place the cards anywhere inside with children
   and it opens over all of it, or with placement="side", into a panel down its right side.

     <ExpandableCard items={orders} aria-label="Orders" />
     <ExpandableCard items={team} columns={2}>{(cards) => <Section>{cards}</Section>}</ExpandableCard>
*/

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { mount } from "../../core/mount.js";
import { expandableCard } from "../../engines/expandable-card.js";
import "./expandable-card.css";

const PREFIX = "dl-expandable-card";

export interface ExpandableItem {
  /** Names the open detail, for a screen reader: "Order 2841", "Inês Moreira". */
  label: string;
  /** What the card shows in the list. Its text names the card's button, so keep it to text and pictures, nothing to press. */
  card: ReactNode;
  /** The panel's heading; label if left out. */
  title?: ReactNode;
  /** What it opens into. */
  detail: ReactNode;
  /** Its place in the list's grid, to lay cards out by something of their own, such as their time on a week:
      { gridColumn: 2, gridRow: "3 / span 4" }. */
  style?: CSSProperties;
}

export interface ExpandableCardProps {
  items: ExpandableItem[];
  /** The card open, or null; with onOpenChange, controlled. */
  open?: number | null;
  defaultOpen?: number | null;
  onOpenChange?: (open: number | null) => void;
  /** Place the cards yourself: you get them as one list, to put anywhere inside. The detail opens over all of it. */
  children?: (cards: ReactNode) => ReactNode;
  /** How many cards to a row: 1 is a list. */
  columns?: number;
  /** Where the detail opens: over the whole box, or in a panel down the right side, with the cards still in reach
      (pick another and the open one drips home as it pours out). */
  placement?: "over" | "side";
  /** Names the cards' list. */
  "aria-label"?: string;
  className?: string;
  style?: CSSProperties;
}

export function ExpandableCard({
  items, open: given, defaultOpen = null, onOpenChange, children, columns = 1, placement = "over",
  "aria-label": label = "Cards", className = "", style,
}: ExpandableCardProps) {
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState<number | null>(defaultOpen);
  const at = given !== undefined ? given : own;
  const open = at != null && at >= 0 && at < items.length ? at : null;
  const set = (i: number | null) => { if (given === undefined) setOwn(i); onOpenChange?.(i); };
  const api = useRef<ReturnType<typeof expandableCard> | null>(null);
  const live = useRef(open);
  useEffect(() => { live.current = open; });

  /* the detail stays in the panel as it sinks and the card drips home, so it never blanks on the way out */
  const [shown, setShown] = useState<number | null>(open);
  if (open != null && open !== shown) setShown(open);

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, expandableCard, { index: () => live.current });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, []);

  /* focus: into the panel as it opens, and back to the card as it closes */
  const last = useRef<number | null>(null);
  useEffect(() => {
    api.current?.update();
    const was = last.current;
    last.current = open;
    if (open != null && was == null) panel.current?.focus({ preventScroll: true });
    if (open == null && was != null) root.current?.querySelector<HTMLElement>(`[data-dl-card="${was}"]`)?.focus({ preventScroll: true });
  }, [open]);

  const keys = (e: KeyboardEvent) => {
    if (e.key !== "Escape") return;
    set(null);
    e.preventDefault();
    e.stopPropagation();
  };
  const item = shown != null ? items[shown] : null;

  const cards = (
    <ul className={`${PREFIX}-list`} aria-label={label} style={{ "--dl-expandable-card-columns": columns } as CSSProperties}>
      {items.map((it, i) => (
        <li key={it.label + i} style={it.style}>
          <button type="button" className={`${PREFIX}-card`} data-dl-card={i} aria-haspopup="dialog" onClick={() => set(i)}>
            <span className={`${PREFIX}-face`}>{it.card}</span>
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div ref={root} className={`${PREFIX} ${className}`} style={style} data-placement={placement}>
      {/* over, the detail covers the cards, so they're out of reach; to the side, they stay in reach */}
      <div className={`${PREFIX}-content`} inert={placement === "over" && open != null}>{children ? children(cards) : cards}</div>
      <div className={`${PREFIX}-stage`} data-open={open != null ? "" : undefined} inert={open == null}>
        <div className={`${PREFIX}-scrim`} onClick={placement === "over" ? () => set(null) : undefined} />
        <div ref={panel} className={`${PREFIX}-panel`} role="dialog" tabIndex={-1} onKeyDown={keys} aria-label={item?.label}>
          <header className={`${PREFIX}-head`}>
            <div className={`${PREFIX}-title`}>{item ? item.title ?? item.label : null}</div>
            <button type="button" className={`${PREFIX}-close`} aria-label="Close" onClick={() => set(null)}>
              <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={1.8} />
            </button>
          </header>
          <div className={`${PREFIX}-body`}>{item?.detail}</div>
        </div>
      </div>
    </div>
  );
}
