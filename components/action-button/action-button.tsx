"use client";

/* Action Button: a floating button for a few actions. They bud out of it, one
   out of the next, each growing its label on a short neck, so you see they
   come from (and belong to) the button; picked, the action is drawn back into it.
   With a spread they fan out round it instead: the button bursts into them.
   The goo is engines/action-button.js; this keeps the state, keys and ARIA.

     <ActionButton label="New" actions={[
       { label: "Note", icon: Note01Icon, onSelect: newNote },
       { label: "Checklist", icon: CheckListIcon, onSelect: newList },
     ]} />
*/

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import type { IconSvgElement } from "@hugeicons/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, Cancel01Icon } from "@hugeicons/core-free-icons";
import { mount } from "../../core/mount.js";
import { actionButton } from "../../engines/action-button.js";
import { popoverHints } from "../../engines/popover-hints.js";
import "./action-button.css";
import "../popover/hints.css";

const PREFIX = "dl-action-button";
/* in a row, the first hint comes out once the actions are nearly out */
const HINT_AFTER_MS = 280;

export interface ActionButtonAction {
  label: string;
  icon: IconSvgElement;
  onSelect?: () => void;
  disabled?: boolean;
}

export interface ActionButtonProps {
  /** The actions, nearest the button first. Two to five read best. */
  actions: ActionButtonAction[];
  /** The button's name ("New", "Attach"); it shows only its icon. */
  label?: string;
  /** Its icon. The default plus turns into a cross when open; another icon gives way to a cross. */
  icon?: IconSvgElement;
  /** Which way the actions come out. In a line up or down, every action shows its label; otherwise only the one you're on. */
  direction?: Direction;
  /** Fan them out round the button on an arc this many degrees wide, centred on direction: 180 for a button in the middle
      of a bar, 90 for one in a corner. 0 keeps them in a line. */
  spread?: number;
  /** In a line up or down: turn after the first action and run the rest this way, in a row over the button (for a
      button beside a text field, so they never cover it). */
  then?: "left" | "right";
  /** Up or down: which side the labels grow to. start is the left (a button in the right-hand corner). */
  labelSide?: "start" | "end";
  /** Every open and close, as it happens. */
  onOpenChange?: (open: boolean) => void;
  className?: string;
  style?: CSSProperties;
}

type Direction = "up" | "down" | "left" | "right" | "up-left" | "up-right" | "down-left" | "down-right";
/* each way as an angle (anticlockwise from the right, as on a dial), and the arrow keys that point along it */
const WAY: Record<Direction, { deg: number; keys: string[] }> = {
  right: { deg: 0, keys: ["ArrowRight"] }, "up-right": { deg: 45, keys: ["ArrowUp", "ArrowRight"] },
  up: { deg: 90, keys: ["ArrowUp"] }, "up-left": { deg: 135, keys: ["ArrowUp", "ArrowLeft"] },
  left: { deg: 180, keys: ["ArrowLeft"] }, "down-left": { deg: 225, keys: ["ArrowDown", "ArrowLeft"] },
  down: { deg: 270, keys: ["ArrowDown"] }, "down-right": { deg: 315, keys: ["ArrowDown", "ArrowRight"] },
};
const BACK: Record<string, string> = { ArrowUp: "ArrowDown", ArrowDown: "ArrowUp", ArrowLeft: "ArrowRight", ArrowRight: "ArrowLeft" };
const ARROW: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

/* in a fan, an arrow goes to the nearest action that way */
function toward(items: HTMLElement[], from: number, key: string, usable: number[]) {
  const [dx, dy] = ARROW[key];
  const at = (i: number) => { const b = items[i].getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
  const [x0, y0] = at(from);
  let best = -1, score = Infinity;
  for (const i of usable) {
    if (i === from) continue;
    const [x, y] = at(i), along = (x - x0) * dx + (y - y0) * dy, across = Math.abs((x - x0) * dy - (y - y0) * dx);
    if (along <= 1) continue;
    const s = along + across * 2;
    if (s < score) { score = s; best = i; }
  }
  return best;
}

export function ActionButton({
  actions, label = "Actions", icon, direction = "up", spread = 0, then, labelSide = "start", onOpenChange, className = "", style,
}: ActionButtonProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const root = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof actionButton> | null>(null);
  const picked = useRef(-1);
  const menuId = useId();
  const itemId = (i: number) => `${menuId}-${i}`;
  const usable = actions.map((a, i) => (a.disabled ? -1 : i)).filter((i) => i >= 0);

  // in a row (left, right, or rising then running) there's no room for labels: the one you're on is named by
  // a hint that drips out of it and slides along to the next, as in a toolbar
  const fan = spread > 0;
  const hints = !fan && (!!then || direction === "left" || direction === "right");
  const hintsApi = useRef<ReturnType<typeof popoverHints> | null>(null);
  const [hintReady, setHintReady] = useState(false);
  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, actionButton, { prefix: PREFIX });
    api.current = engine;
    const tip = hints ? mount(root.current!, popoverHints, { side: direction === "down" ? "bottom" : "top", buttons: `.${PREFIX}-item` }) : null;
    hintsApi.current = tip?.api ?? null;
    return () => { tip?.unmount(); unmount(); api.current = null; hintsApi.current = null; };
  }, [actions.length, direction, spread, then, labelSide, hints]);
  // the first hint waits for the actions to be out; after that it follows the one you're on
  useEffect(() => {
    if (!open || !hints) return;
    const t = window.setTimeout(() => setHintReady(true), HINT_AFTER_MS);
    return () => clearTimeout(t);
  }, [open, hints]);
  const hintAt = hints && open && hintReady ? active : -1;
  useLayoutEffect(() => { if (hintAt >= 0) hintsApi.current?.show(hintAt); else hintsApi.current?.hide(); }, [hintAt]);
  useEffect(() => { api.current?.measure(); }, [actions]);
  // the engine follows: open and close first, then the one you're on
  const activeNow = useRef(active);
  useEffect(() => { activeNow.current = active; });
  useEffect(() => {
    if (open) { api.current?.highlight(activeNow.current); api.current?.open(); }
    else { api.current?.close(picked.current); picked.current = -1; }
  }, [open]);
  useEffect(() => { api.current?.highlight(active); }, [active]);

  const change = (next: boolean) => { setOpen(next); if (!next) setHintReady(false); onOpenChange?.(next); };
  const show = (first: number) => {
    picked.current = -1;
    setActive(first);
    change(true);
    requestAnimationFrame(() => menuRef.current?.focus({ preventScroll: true }));
  };
  const shut = (back: boolean) => {
    change(false);
    setActive(-1);
    if (back) triggerRef.current?.focus({ preventScroll: true });
  };
  const pick = (i: number) => {
    const a = actions[i];
    if (!a || a.disabled) return;
    picked.current = i;
    shut(true);
    a.onSelect?.();
  };

  // a press anywhere else closes it
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) shut(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  });

  const way = WAY[direction];
  const onTriggerKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!open && way.keys.includes(e.key) && usable.length) { e.preventDefault(); show(usable[0]); }
  };
  const onMenuKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = usable.indexOf(active), last = usable.length - 1;
    const next = () => setActive(usable[at < 0 || at === last ? 0 : at + 1]);
    const prev = () => setActive(usable[at <= 0 ? last : at - 1]);
    const go: Record<string, () => void> = {
      Home: () => setActive(usable[0]),
      End: () => setActive(usable[last]),
      Enter: () => (active >= 0 ? pick(active) : shut(true)),
      " ": () => (active >= 0 ? pick(active) : shut(true)),
      Escape: () => shut(true),
    };
    if (ARROW[e.key]) {
      e.preventDefault();
      if (fan) {
        // a fan has no line to walk: the arrow goes to whichever action lies that way
        const items = [...(menuRef.current?.children ?? [])] as HTMLElement[];
        if (active < 0) { setActive(usable[0]); return; }
        const to = toward(items, active, e.key, usable);
        if (to >= 0) setActive(to);
      } else {
        // along the line: the way they came out goes on; a row that turned walks along its turn
        const along = then ? WAY[then].keys : way.keys;
        if (along.includes(e.key)) next();
        else if (along.some((k) => BACK[k] === e.key)) prev();
      }
      return;
    }
    if (go[e.key]) { e.preventDefault(); go[e.key](); return; }
    if (e.key === "Tab") shut(false);
  };

  const plus = !icon;
  // a fan: each action's angle, from one end of the arc to the other (anticlockwise first), and the step between them
  const step = actions.length > 1 ? spread / (actions.length - 1) : 0;
  const place = (i: number): CSSProperties => fan
    ? { ["--a" as string]: `${way.deg + spread / 2 - step * i}deg` }
    : { ["--i" as string]: i };
  return (
    <div ref={root} className={`${PREFIX} ${className}`.trim()} style={fan ? { ["--step" as string]: `${step || 180}deg`, ...style } : style}
      data-open={open ? "" : undefined} data-direction={direction} data-label-side={labelSide} data-fan={fan ? "" : undefined} data-then={!fan && then ? then : undefined}
      data-hints={hints ? "" : undefined}>
      <button ref={triggerRef} type="button" className={`${PREFIX}-trigger`} aria-label={label}
        aria-haspopup="menu" aria-expanded={open} aria-controls={menuId}
        onClick={(e) => (open ? shut(e.detail === 0) : show(e.detail === 0 && usable.length ? usable[0] : -1))}
        onKeyDown={onTriggerKey}
        onFocus={(e) => api.current?.lift(e.currentTarget.matches(":focus-visible"))}
        onBlur={() => api.current?.lift(false)}>
        {plus
          ? <HugeiconsIcon icon={Add01Icon} size={22} strokeWidth={2} className={`${PREFIX}-plus`} aria-hidden="true" />
          : <>
              <HugeiconsIcon icon={icon} size={22} strokeWidth={1.8} className={`${PREFIX}-face`} data-face="closed" aria-hidden="true" />
              <HugeiconsIcon icon={Cancel01Icon} size={22} strokeWidth={2} className={`${PREFIX}-face`} data-face="open" aria-hidden="true" />
            </>}
      </button>
      {/* hidden until opened; the engine shows it, and hides it again once everything is back in the button */}
      <div ref={menuRef} id={menuId} role="menu" aria-label={label} tabIndex={-1} hidden
        aria-orientation={fan ? undefined : then || direction === "left" || direction === "right" ? "horizontal" : "vertical"}
        aria-activedescendant={open && active >= 0 ? itemId(active) : undefined}
        className={`${PREFIX}-menu`} onKeyDown={onMenuKey} onPointerDown={(e) => e.preventDefault()}>
        {actions.map((a, i) => (
          <div key={a.label} id={itemId(i)} style={place(i)} role="menuitem" aria-disabled={a.disabled || undefined}
            className={`${PREFIX}-item`} data-active={i === active ? "" : undefined}
            onPointerMove={() => { if (i !== active && !a.disabled) setActive(i); }}
            onClick={() => pick(i)}>
            <span className={`${PREFIX}-icon`} aria-hidden="true"><HugeiconsIcon icon={a.icon} size={20} strokeWidth={1.8} /></span>
            <span className={`${PREFIX}-label`}>{a.label}</span>
          </div>
        ))}
      </div>
      {/* the hint's words; the item's own label still names it to a screen reader */}
      {hints && <div className="dl-popover-hints-bubble" aria-hidden="true" hidden>{hintAt >= 0 ? actions[hintAt].label : null}</div>}
    </div>
  );
}
