"use client";

/* Popover: something that grows out of its button on a neck of goo, and goes
   back into it. Three kinds, on one engine (Select's):
   - a menu (items): actions; the one you pick is drawn back up into the button
   - a panel (children): anything, such as a share link with a Copy button
   - a hint (hint): a tooltip, out of the button on hover or focus

     <Popover label="Actions for Report.pdf" trigger={<HugeiconsIcon icon={MoreHorizontalIcon} />}
       items={[{ label: "Duplicate", onSelect: dup }, { label: "Delete", tone: "danger", onSelect: del }]} />
*/

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import type { IconSvgElement } from "@hugeicons/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, Tick01Icon } from "@hugeicons/core-free-icons";
import { mount } from "../../core/mount.js";
import { select } from "../../engines/select.js";
import { popoverHints } from "../../engines/popover-hints.js";
import "./popover.css";
import "./hints.css";

export interface PopoverItem {
  label: string;
  icon?: IconSvgElement;
  /** danger: a destructive action, in the danger colour */
  tone?: "default" | "danger";
  disabled?: boolean;
  /** One of a set, the one that's chosen now: a tick at its end (it's a menuitemradio then). */
  checked?: boolean;
  onSelect?: () => void;
  /** A submenu: it slides out beside this item (one level deep). */
  items?: PopoverItem[];
}

export interface PopoverProps {
  /** What's on the button: an icon, a word, or both. */
  trigger: ReactNode;
  /** The button's name, when it shows only an icon (a button with a label is drawn square, for the icon alone). */
  label?: string;
  /** A menu of actions. */
  items?: PopoverItem[];
  /** A tooltip: a few words out of the button on hover or focus. */
  hint?: ReactNode;
  /** A panel of anything, when it's neither a menu nor a hint. Name it with panelLabel. */
  children?: ReactNode;
  panelLabel?: string;
  /** Which edge of the button the popover lines up with. */
  align?: "start" | "center" | "end";
  /** The popover's width in px (a hint fits its words). */
  width?: number;
  onOpenChange?: (open: boolean) => void;
  /** A hint's button does its own thing when pressed (a toolbar's Bold), and pressed says if it's on. */
  onPress?: () => void;
  pressed?: boolean;
  className?: string;
  style?: CSSProperties;
}

const PREFIX = "dl-popover";
const HINT_DELAY_MS = 350;
const SUB_OPEN_MS = 90;         // a submenu comes out a beat after the pointer reaches its item
const SUB_MOVE_MS = 140;        // and with one out, waits a little longer before moving: a pointer cutting across
                                // a row on its diagonal way into the submenu shouldn't drag it along      // a hint waits a beat under the pointer, so passing over a toolbar doesn't set it off

export function Popover({ trigger, label, items, hint, children, panelLabel, align = "start", width, onOpenChange, onPress, pressed, className = "", style }: PopoverProps) {
  const kind: "menu" | "hint" | "panel" = items ? "menu" : hint !== undefined ? "hint" : "panel";
  const [open, setOpenState] = useState(false);
  const [active, setActive] = useState(-1);
  const [subAt, setSubAt] = useState(-1);           // which item's submenu is out (-1: none)
  const [subFrom, setSubFrom] = useState(-1);       // whose items the submenu shows (kept while it goes back in)
  const [subActive, setSubActive] = useState(-1);
  const sub = useRef<HTMLDivElement>(null);
  const subTimer = useRef(0);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof select> | null>(null);
  const picked = useRef(false);
  const hintTimer = useRef(0);
  const listId = useId();
  const itemId = (i: number) => `${listId}-${i}`;
  const change = useRef(onOpenChange);
  useEffect(() => { change.current = onOpenChange; });
  const setOpen = (o: boolean) => {
    setOpenState(o);
    if (!o) { clearTimeout(subTimer.current); setSubAt(-1); setSubActive(-1); }
    change.current?.(o);
  };

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, select, { prefix: PREFIX, item: '[role^="menuitem"]', bare: true });
    api.current = engine;
    return () => { unmount(); api.current = null; clearTimeout(hintTimer.current); };
  }, []);
  /* which way it opens: down if it fits in what holds it (the list it scrolls in, or its section of the page),
     else up. If neither fits, a list scrolls just enough for it to fit below, or failing that above; a section too
     short for it either way (a card with a row or two left) is let go of, and it goes by the window's room. */
  const makeRoom = () => {
    const r = root.current, l = list.current, b = button.current;
    if (!r || !l || !b) return;
    r.removeAttribute("data-up");
    l.hidden = false;
    const need = l.offsetHeight + 16;
    let sc: HTMLElement | null = r.parentElement;
    while (sc && !(/(auto|scroll)/.test(getComputedStyle(sc).overflowY) && sc.scrollHeight > sc.clientHeight)) sc = sc.parentElement;
    const holder = sc ?? r.closest("section");
    if (!holder) return;
    const room = () => {
      const h = holder.getBoundingClientRect(), t = b.getBoundingClientRect();
      return { below: h.bottom - t.bottom, above: t.top - h.top };
    };
    let { below, above } = room();
    if (below < need && above < need && sc) {
      sc.scrollBy({ top: Math.min(need - below, sc.scrollHeight - sc.clientHeight - sc.scrollTop), behavior: "instant" });
      ({ below, above } = room());
      if (below < need && above < need) { sc.scrollBy({ top: above - need, behavior: "instant" }); ({ below, above } = room()); }
    }
    if (below < need && above < need && !sc) { const t = b.getBoundingClientRect(); below = window.innerHeight - t.bottom; above = t.top; }
    if (below < need && above > below) r.setAttribute("data-up", "");
  };
  const activeNow = useRef(active);
  useLayoutEffect(() => { activeNow.current = active; });
  useEffect(() => {
    if (open) {
      // centred: lined up in px, as the engine measures where the popover sits (a CSS translate it wouldn't see)
      const l = list.current, b = button.current;
      if (align === "center" && l && b) { l.hidden = false; l.style.left = `${((b.offsetWidth - l.offsetWidth) / 2).toFixed(1)}px`; }
      if (kind !== "hint") makeRoom();
      api.current?.open(activeNow.current);
      // a menu takes the keys; a panel hands focus to the first thing in it; a hint leaves focus where it is
      if (kind === "menu") list.current?.focus({ preventScroll: true });
      if (kind === "panel") list.current?.querySelector<HTMLElement>("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])")?.focus({ preventScroll: true });
    } else { api.current?.close(picked.current); picked.current = false; }
  }, [open, kind, align]);
  useLayoutEffect(() => { api.current?.sub(subAt); }, [subAt, subFrom]);
  useEffect(() => { api.current?.highlight(active); }, [active]);
  // a press anywhere else closes it
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const n = items?.length ?? 0;
  const enabled = (i: number) => !!items && i >= 0 && i < n && !items[i].disabled;
  const step = (i: number, d: number) => { for (let j = i + d; j >= 0 && j < n; j += d) if (enabled(j)) return j; return i; };
  const first = () => step(-1, 1), last = () => step(n, -1);
  const back = () => { setOpen(false); button.current?.focus({ preventScroll: true }); };
  const subItems = items && subFrom >= 0 ? items[subFrom]?.items ?? [] : [];
  const subN = subItems.length;
  const subEnabled = (j: number) => j >= 0 && j < subN && !subItems[j].disabled;
  const subStep = (j: number, d: number) => { for (let k = j + d; k >= 0 && k < subN; k += d) if (subEnabled(k)) return k; return j; };
  /** Item i's submenu out (or put back, -1); focus: go into it, on its first item (from the keys). */
  const showSub = (i: number, focus = false) => {
    clearTimeout(subTimer.current);
    if (i >= 0) { setSubFrom(i); setSubAt(i); setActive(i); }   // the item a submenu comes out of is the one lit
    else setSubAt(-1);
    if (focus && i >= 0) {
      const kids = items![i].items ?? [];
      setSubActive(kids.findIndex((k) => !k.disabled));
      requestAnimationFrame(() => sub.current?.focus({ preventScroll: true }));
    } else if (i < 0) setSubActive(-1);
  };
  const later = (fn: () => void, ms: number) => { clearTimeout(subTimer.current); subTimer.current = window.setTimeout(fn, ms); };
  const chooseSub = (j: number) => {
    if (!subEnabled(j)) return;
    const it = subItems[j];
    picked.current = true;
    back();
    it.onSelect?.();
  };
  const choose = (i: number) => {
    if (!enabled(i)) return;
    if (items![i].items?.length) { showSub(i, true); return; }
    picked.current = true;
    setActive(i);
    back();
    items![i].onSelect?.();
  };

  const onButtonKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (kind === "hint") { if (e.key === "Escape" && open) { e.preventDefault(); setOpen(false); } return; }
    if (open) { if (e.key === "Escape") { e.preventDefault(); setOpen(false); } return; }
    if (kind === "menu" && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); setActive(e.key === "ArrowUp" ? last() : first()); setOpen(true); }
  };
  const onListKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") { e.preventDefault(); back(); return; }
    if (kind !== "menu") return;
    if (e.key === "Tab") { setOpen(false); return; }
    const keys: Record<string, () => void> = {
      ArrowDown: () => setActive(active < 0 ? first() : step(active, 1)),
      ArrowUp: () => setActive(active < 0 ? last() : step(active, -1)),
      Home: () => setActive(first()),
      End: () => setActive(last()),
      Enter: () => choose(active),
      " ": () => choose(active),
      ArrowRight: () => { if (enabled(active) && items![active].items?.length) showSub(active, true); },
    };
    if (keys[e.key]) { e.preventDefault(); keys[e.key](); }
  };
  const onSubKey = (e: KeyboardEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const home = () => { showSub(-1); list.current?.focus({ preventScroll: true }); };
    if (e.key === "Tab") { setOpen(false); return; }
    const keys: Record<string, () => void> = {
      ArrowDown: () => setSubActive(subActive < 0 ? subStep(-1, 1) : subStep(subActive, 1)),
      ArrowUp: () => setSubActive(subActive < 0 ? subStep(subN, -1) : subStep(subActive, -1)),
      Home: () => setSubActive(subStep(-1, 1)),
      End: () => setSubActive(subStep(subN, -1)),
      Enter: () => chooseSub(subActive),
      " ": () => chooseSub(subActive),
      ArrowLeft: home,
      Escape: home,
    };
    if (keys[e.key]) { e.preventDefault(); keys[e.key](); }
  };

  // a hint comes out on hover (after a beat) or focus, and stays while the pointer is on it (WCAG 1.4.13)
  const hintOn = (now: boolean) => {
    clearTimeout(hintTimer.current);
    if (now) setOpen(true);
    else hintTimer.current = window.setTimeout(() => setOpen(true), HINT_DELAY_MS);
  };
  const hintOff = () => { clearTimeout(hintTimer.current); if (open) setOpen(false); };

  const role = kind === "menu" ? "menu" : kind === "hint" ? "tooltip" : "dialog";
  return (
    <div ref={root} className={`${PREFIX} ${className}`.trim()} style={style} data-kind={kind} data-align={align}
      data-open={open ? "" : undefined}
      onPointerEnter={kind === "hint" ? (e) => { if (e.pointerType === "mouse") hintOn(false); } : undefined}
      onPointerLeave={kind === "hint" ? hintOff : undefined}
      onBlur={(e) => { if (open && !root.current?.contains(e.relatedTarget as Node)) setOpen(false); }}>
      <button ref={button} type="button" className={`${PREFIX}-trigger`} aria-label={label} data-icon-only={label ? "" : undefined}
        aria-haspopup={kind === "menu" ? "menu" : kind === "panel" ? "dialog" : undefined}
        aria-expanded={kind === "hint" ? undefined : open}
        aria-controls={kind === "hint" ? undefined : listId}
        aria-describedby={kind === "hint" && open ? listId : undefined}
        aria-pressed={kind === "hint" ? pressed : undefined}
        onClick={kind === "hint" ? onPress : () => { if (open) setOpen(false); else { setActive(-1); setOpen(true); } }}
        onFocus={kind === "hint" ? (e) => { if (e.currentTarget.matches(":focus-visible")) hintOn(true); } : undefined}
        onKeyDown={onButtonKey}>
        {trigger}
      </button>
      {/* hidden until opened; the engine shows it and hides it again once it's back in the button */}
      <div ref={list} id={listId} role={role} className={`${PREFIX}-list`} hidden
        tabIndex={kind === "menu" ? -1 : undefined}
        aria-label={kind === "menu" ? label : kind === "panel" ? panelLabel : undefined}
        aria-activedescendant={kind === "menu" && open && active >= 0 ? itemId(active) : undefined}
        style={width ? { width } : undefined}
        onKeyDown={onListKey}>
        {kind === "menu" && items!.map((it, i) => (
          <div key={it.label} id={itemId(i)} role={it.checked === undefined ? "menuitem" : "menuitemradio"} aria-checked={it.checked} aria-disabled={it.disabled || undefined}
            aria-haspopup={it.items ? "menu" : undefined} aria-expanded={it.items ? subAt === i : undefined}
            className={`${PREFIX}-item`} data-tone={it.tone === "danger" ? "danger" : undefined} style={{ ["--i" as string]: i }}
            onPointerDown={(e) => e.preventDefault()}
            onPointerMove={() => {
              if (enabled(i) && i !== active) setActive(i);
              if (it.items?.length) { if (subAt !== i) later(() => showSub(i), subAt >= 0 ? SUB_MOVE_MS : SUB_OPEN_MS); else clearTimeout(subTimer.current); }
              // a plain item: put a submenu that's out back, and call off one that was about to come out (a pointer
              // that only passed over its item on the way here)
              else if (subAt >= 0) later(() => showSub(-1), SUB_MOVE_MS);
              else clearTimeout(subTimer.current);
            }}
            onClick={() => (it.items?.length ? showSub(i) : choose(i))}>
            {it.icon && <HugeiconsIcon icon={it.icon} size={16} strokeWidth={1.7} />}
            <span>{it.label}</span>
            {it.items && <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={1.8} className={`${PREFIX}-more`} />}
            {it.checked && <HugeiconsIcon icon={Tick01Icon} size={16} strokeWidth={1.8} className={`${PREFIX}-tick`} />}
          </div>
        ))}
        {kind === "hint" && <div className={`${PREFIX}-hint`}>{hint}</div>}
        {kind === "panel" && <div className={`${PREFIX}-body`}>{children}</div>}
      </div>
      {/* a submenu, beside the item it belongs to; the engine slides it out from behind the menu's edge */}
      {kind === "menu" && items!.some((it) => it.items?.length) && (
        <div ref={sub} role="menu" className={`${PREFIX}-sub`} hidden tabIndex={-1}
          aria-label={subFrom >= 0 ? items![subFrom].label : undefined}
          aria-activedescendant={subAt >= 0 && subActive >= 0 ? `${listId}-s${subActive}` : undefined}
          onKeyDown={onSubKey} onPointerEnter={() => { clearTimeout(subTimer.current); if (subFrom >= 0) setActive(subFrom); }}>
          {subItems.map((it, j) => (
            <div key={it.label} id={`${listId}-s${j}`} role={it.checked === undefined ? "menuitem" : "menuitemradio"} aria-checked={it.checked} aria-disabled={it.disabled || undefined}
              className={`${PREFIX}-item`} data-active={j === subActive ? "" : undefined} data-tone={it.tone === "danger" ? "danger" : undefined}
              style={{ ["--i" as string]: j }}
              onPointerDown={(e) => e.preventDefault()}
              onPointerMove={() => { if (subEnabled(j) && j !== subActive) setSubActive(j); }}
              onClick={() => chooseSub(j)}>
              {it.icon && <HugeiconsIcon icon={it.icon} size={16} strokeWidth={1.7} />}
              <span>{it.label}</span>
              {it.checked && <HugeiconsIcon icon={Tick01Icon} size={16} strokeWidth={1.8} className={`${PREFIX}-tick`} />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export interface PopoverHintsProps {
  /** One hint for each button in the row, in order: a name, and a shortcut if it has one. */
  hints: ReactNode[];
  /** The buttons. */
  children: ReactNode;
  /** Which side of the row the hint comes out of. */
  side?: "top" | "bottom";
  role?: string;
  "aria-label"?: string;
  className?: string;
  style?: CSSProperties;
}

const HINTS_FIRST_MS = 150;     // the first hint waits a beat under the pointer, so passing over the row doesn't set it off
const HINTS_LEAVE_MS = 120;     // and stays a moment after the pointer leaves, so a gap between buttons doesn't put it away

/* One hint for a row of icon buttons (a toolbar): out of the button you're on, and across to the next as you
   move, rather than back in and out again. On hover or keyboard focus; the pointer can rest on it, and Escape
   puts it away (WCAG 1.4.13). The button it's on is described by it. */
export function PopoverHints({ hints, children, side = "bottom", role, className = "", style, ...aria }: PopoverHintsProps) {
  const root = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof popoverHints> | null>(null);
  const [at, setAt] = useState(-1);
  const timer = useRef(0);
  const shownAt = useRef(-1);
  const tipId = useId();
  const buttons = () => [...(root.current?.querySelectorAll<HTMLButtonElement>(":scope > button, :scope > * > button") ?? [])];

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, popoverHints, { side });
    api.current = engine;
    return () => { unmount(); api.current = null; clearTimeout(timer.current); };
  }, [side]);
  useLayoutEffect(() => {
    shownAt.current = at;
    buttons().forEach((b, i) => { if (i === at) b.setAttribute("aria-describedby", tipId); else if (b.getAttribute("aria-describedby") === tipId) b.removeAttribute("aria-describedby"); });
    if (at >= 0) api.current?.show(at); else api.current?.hide();
  }, [at, tipId]);

  const indexOf = (t: EventTarget | null) => {
    const b = (t as Element | null)?.closest?.("button");
    return b ? buttons().indexOf(b as HTMLButtonElement) : -1;
  };
  const go = (i: number, now: boolean) => {
    clearTimeout(timer.current);
    if (now || shownAt.current >= 0) setAt(i);
    else timer.current = window.setTimeout(() => setAt(i), HINTS_FIRST_MS);
  };
  const away = (wait: number) => {
    clearTimeout(timer.current);
    if (wait) timer.current = window.setTimeout(() => setAt(-1), wait); else setAt(-1);
  };

  return (
    <div ref={root} role={role} className={`dl-popover-hints ${className}`.trim()} style={style} data-side={side} {...aria}
      onPointerOver={(e) => { if (e.pointerType !== "mouse") return; const i = indexOf(e.target); if (i >= 0) go(i, false); else clearTimeout(timer.current); }}
      onPointerLeave={() => away(HINTS_LEAVE_MS)}
      onFocus={(e) => { const i = indexOf(e.target); if (i >= 0 && (e.target as Element).matches(":focus-visible")) go(i, true); }}
      onBlur={(e) => { if (!root.current?.contains(e.relatedTarget as Node)) away(0); }}
      onKeyDown={(e) => { if (e.key === "Escape" && at >= 0) { e.preventDefault(); away(0); } }}>
      {children}
      <div id={tipId} role="tooltip" className="dl-popover-hints-bubble" hidden>{at >= 0 ? hints[at] : null}</div>
    </div>
  );
}
