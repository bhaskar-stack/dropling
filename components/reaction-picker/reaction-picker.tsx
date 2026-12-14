"use client";

/*
  Reaction Picker, the React shell. A button that opens a row of reactions,
  the WAI-ARIA way: the button keeps focus while the row is open and points at
  the reaction you're on with aria-activedescendant; the row is a horizontal
  listbox. The row rising out of the button, the reactions budding along it
  and the pick falling back in are drawn by the engine
  (engines/reaction-picker.js); until it starts, CSS paints the button, so the
  first paint is right.

  Press the button, or rest the mouse on it, and the row opens. Pick a
  reaction and it's yours; pick yours again and it's taken back.
*/

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { mount } from "../../core/mount.js";
import { reactionPicker } from "../../engines/reaction-picker.js";
import "./reaction-picker.css";

export interface Reaction {
  value: string;
  /** Its name, read out and shown over it while it's the one you're on. */
  label: string;
  emoji: ReactNode;
}

export const DEFAULT_REACTIONS: Reaction[] = [
  { value: "like", label: "Like", emoji: "👍" },
  { value: "love", label: "Love", emoji: "❤️" },
  { value: "haha", label: "Haha", emoji: "😂" },
  { value: "wow", label: "Wow", emoji: "😮" },
  { value: "sad", label: "Sad", emoji: "😢" },
  { value: "thanks", label: "Thanks", emoji: "🙏" },
];

export interface ReactionPickerProps {
  reactions?: Reaction[];
  /** Your reaction, controlled: a reaction's value, or null for none. Pair it with onValueChange. */
  value?: string | null;
  /** Your reaction to start with, when uncontrolled. */
  defaultValue?: string | null;
  /** Every change to your reaction: a value, or null when it's taken back. */
  onValueChange?: (value: string | null) => void;
  /** Everyone else's reactions. Yours is added to it in the button. */
  count?: number;
  disabled?: boolean;
  id?: string;
  className?: string;
  style?: CSSProperties;
  /** Names the button: what's being reacted to ("React to Maya's photo"). Defaults to "React". */
  "aria-label"?: string;
}

const PREFIX = "gk-reaction-picker";
const HOVER_OPEN_MS = 380;      // rest the mouse on the button this long and the row opens
const HOVER_CLOSE_MS = 320;     // and leave it all this long and it closes
const CLICK_AFTER_HOVER_MS = 500;   // a click this soon after the row opened by hover is the same intent, not a second one

const AddIcon = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <path d="M15.2 8.2A6.6 6.6 0 1 1 9.8 2.45" />
    <path d="M6.3 10.6a3.2 3.2 0 0 0 5.4 0" />
    <path d="M6.6 6.9h.01M11.4 6.9h.01" strokeWidth="2" />
    <path d="M14.2 1.6v4M12.2 3.6h4" />
  </svg>
);

export function ReactionPicker({
  reactions = DEFAULT_REACTIONS, value, defaultValue = null, onValueChange, count = 0, disabled = false,
  id, className = "", style, "aria-label": ariaLabel = "React",
}: ReactionPickerProps) {
  const [inner, setInner] = useState<string | null>(defaultValue);
  const current = value === undefined ? inner : value;
  const chosen = reactions.findIndex((r) => r.value === current);
  const total = count + (chosen >= 0 ? 1 : 0);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const root = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof reactionPicker> | null>(null);
  const picked = useRef(-1);              // the last close was a pick: the engine drops it into the button
  const openedAt = useRef(0);
  const hover = useRef(0);
  const trayId = useId(), triggerId = useId();
  const optionId = (i: number) => `${trayId}-${i}`;

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, reactionPicker, { prefix: PREFIX });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, [reactions.length]);
  // the engine follows: open and close first, then the active reaction
  const activeNow = useRef(active);
  useLayoutEffect(() => { activeNow.current = active; });
  useEffect(() => {
    if (open) api.current?.open(activeNow.current);
    else { api.current?.close(picked.current); }
  }, [open]);
  useEffect(() => { api.current?.highlight(active); }, [active]);
  // the count pops whenever it changes, except for a pick, whose pop waits for it to land in the button
  const totalWas = useRef(total);
  useEffect(() => {
    if (total === totalWas.current) return;
    totalWas.current = total;
    if (picked.current >= 0) { picked.current = -1; return; }
    api.current?.bump();
  }, [total]);
  useLayoutEffect(() => { api.current?.measure(); }, [chosen, total]);

  // a press anywhere else closes it
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    // opened by hover, it closes on Escape wherever focus is, without moving the pointer (WCAG 1.4.13)
    const esc = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape" && !root.current?.contains(document.activeElement)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  useEffect(() => () => clearTimeout(hover.current), []);

  const show = (i: number) => {
    if (disabled) return;
    picked.current = -1;
    openedAt.current = Date.now();
    setActive(i);
    setOpen(true);
  };
  const pick = (i: number) => {
    const r = reactions[i];
    if (!r) return;
    const next = r.value === current ? null : r.value;
    // a new reaction falls into the button; taking yours back just closes the row
    picked.current = next === null ? -1 : i;
    setOpen(false);
    setActive(-1);
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  };

  /* the mouse resting on it opens the row; leaving it all closes it. Touch has no hover: a tap opens it */
  const onPointerEnter = (e: ReactPointerEvent) => {
    if (e.pointerType !== "mouse" || disabled) return;
    clearTimeout(hover.current);
    if (!open) hover.current = window.setTimeout(() => show(chosen), HOVER_OPEN_MS);
  };
  const onPointerLeave = (e: ReactPointerEvent) => {
    if (e.pointerType !== "mouse") return;
    clearTimeout(hover.current);
    if (open) hover.current = window.setTimeout(() => setOpen(false), HOVER_CLOSE_MS);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const k = e.key, last = reactions.length - 1;
    if (!open) {
      if (k === "ArrowUp" || k === "ArrowDown") { e.preventDefault(); show(chosen >= 0 ? chosen : 0); }
      return;
    }
    const keys: Record<string, () => void> = {
      ArrowRight: () => setActive(active < 0 ? 0 : Math.min(last, active + 1)),
      ArrowLeft: () => setActive(active < 0 ? last : Math.max(0, active - 1)),
      Home: () => setActive(0),
      End: () => setActive(last),
      Enter: () => (active >= 0 ? pick(active) : setOpen(false)),
      " ": () => (active >= 0 ? pick(active) : setOpen(false)),
      Escape: () => setOpen(false),
    };
    if (keys[k]) { e.preventDefault(); keys[k](); return; }
    if (k === "Tab") setOpen(false);
  };

  const you = chosen >= 0 ? `, your reaction: ${reactions[chosen].label}` : "";
  return (
    <div ref={root} className={`${PREFIX} ${className}`.trim()} style={style}
      data-open={open ? "" : undefined} data-reacted={chosen >= 0 ? "" : undefined} data-disabled={disabled ? "" : undefined}
      onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave}>
      <button type="button" id={id ?? triggerId} className={`${PREFIX}-trigger`} disabled={disabled}
        aria-label={`${ariaLabel}${you}, ${total} ${total === 1 ? "reaction" : "reactions"}`}
        aria-haspopup="listbox" aria-expanded={open} aria-controls={trayId}
        aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
        onClick={(e) => {
          if (open && Date.now() - openedAt.current < CLICK_AFTER_HOVER_MS) return;
          // from the keys (a click with no detail), one reaction is active at once; from a pointer, only yours, until it moves
          if (open) setOpen(false); else show(e.detail === 0 ? (chosen >= 0 ? chosen : 0) : chosen);
        }}
        onKeyDown={onKeyDown}>
        <span className={`${PREFIX}-current`} aria-hidden="true">{chosen >= 0 ? reactions[chosen].emoji : <AddIcon />}</span>
        {total > 0 && <span className={`${PREFIX}-count`} aria-hidden="true">{total}</span>}
      </button>
      {/* hidden until opened; the engine shows it and hides it again once the row is back in the button */}
      <div id={trayId} role="listbox" aria-label="Reactions" aria-orientation="horizontal" className={`${PREFIX}-tray`} hidden tabIndex={-1}
        onPointerDown={(e) => e.preventDefault()}>
        {reactions.map((r, i) => (
          <div key={r.value} id={optionId(i)} role="option" aria-selected={i === chosen} aria-label={r.label}
            className={`${PREFIX}-option`} data-active={i === active ? "" : undefined}
            onPointerMove={() => { if (i !== active) setActive(i); }}
            onClick={() => pick(i)}>
            <span className={`${PREFIX}-emoji`} aria-hidden="true">{r.emoji}</span>
          </div>
        ))}
        {/* the name of the one you're on, over it */}
        <span className={`${PREFIX}-tip`} aria-hidden="true" data-shown={open && active >= 0 ? "" : undefined}
          style={{ ["--at" as string]: Math.max(0, active) }}>{active >= 0 ? reactions[active].label : ""}</span>
      </div>
    </div>
  );
}
