"use client";

/*
  Date Picker, the React shell. A field that opens a calendar dialog, the
  WAI-ARIA date picker way: the field is a button; the calendar is a dialog
  with the month's days in a grid, and focus moves into it onto your day (or
  today) so the arrow keys walk the days. Picking one, or Escape, puts focus
  back on the field. The calendar's surface, the ink on your day, the months
  sliding and the gulp are drawn by the engine (engines/date-picker.js);
  so is a range's band, with mode="range": the first press is the start,
  the band follows the pointer or the keys, the second press is the end;
  until it starts, CSS paints the field, so the first paint is right.

  The days are only rendered once it's opened, so the server never has to
  guess what today is.
*/

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { mount } from "../../core/mount.js";
import { datePicker } from "../../engines/date-picker.js";
import "./date-picker.css";

/** A range of days, start and end included; one day is a range that starts and ends on it. */
export interface DateRange {
  start: Date;
  end: Date;
}

interface DatePickerBase {
  /** The earliest and latest days that can be picked. */
  min?: Date;
  max?: Date;
  /** Days that can't be picked even inside min and max: booked out, closed on Sundays. */
  isDateUnavailable?: (date: Date) => boolean;
  /** 1 starts the weeks on Monday, 0 on Sunday. */
  weekStartsOn?: 0 | 1;
  /** For the month, weekday and date names. */
  locale?: string;
  /** Shown while no date is chosen. */
  placeholder?: string;
  disabled?: boolean;
  /** No field: the calendar sits on the page, always open (Range Calendar is this). */
  inline?: boolean;
  /** Submits the date with a form, as YYYY-MM-DD (a range as YYYY-MM-DD/YYYY-MM-DD). */
  name?: string;
  id?: string;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}
export interface DatePickerSingleProps extends DatePickerBase {
  mode?: "single";
  /** Controlled value. Pair it with onValueChange; null for no date. */
  value?: Date | null;
  /** Starting value when uncontrolled. */
  defaultValue?: Date | null;
  onValueChange?: (value: Date) => void;
}
export interface DatePickerRangeProps extends DatePickerBase {
  /** Pick a start and an end. */
  mode: "range";
  value?: DateRange | null;
  defaultValue?: DateRange | null;
  /** Once both ends are picked. */
  onValueChange?: (value: DateRange) => void;
}
export type DatePickerProps = DatePickerSingleProps | DatePickerRangeProps;

const PREFIX = "dl-date-picker";
const PICK_CLOSE_MS = 170;           // after a pick: long enough to see the ink snap onto the day, then it's drawn back in

const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const addMonths = (d: Date, n: number) => {
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate();
  return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last));
};
const monthIndex = (d: Date) => d.getFullYear() * 12 + d.getMonth();

const CalendarIcon = () => (
  <svg className={`${PREFIX}-icon`} width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <rect x="2.75" y="3.75" width="12.5" height="11.5" rx="3" />
    <path d="M2.75 7.5h12.5M6 2.25v3M12 2.25v3" />
  </svg>
);
const Arrow = ({ back }: { back?: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
    <path d={back ? "M10 3.5L5.5 8 10 12.5" : "M6 3.5L10.5 8 6 12.5"} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Either kind of value as a range: a single date is a range of one day. */
const asRange = (v: Date | DateRange | null | undefined): DateRange | null => {
  if (!v) return null;
  if (v instanceof Date) return { start: day(v), end: day(v) };
  const a = day(v.start), b = day(v.end);
  return a <= b ? { start: a, end: b } : { start: b, end: a };
};

export function DatePicker(props: DatePickerProps) {
  const {
    min, max, isDateUnavailable, weekStartsOn = 1, locale = "en-GB", disabled = false, inline = false, name, id, className = "", style,
    "aria-label": ariaLabel, "aria-labelledby": ariaLabelledby,
  } = props;
  const range = props.mode === "range";
  const placeholder = props.placeholder ?? (range ? "Pick dates" : "Pick a date");
  const [inner, setInner] = useState<DateRange | null>(() => asRange(props.defaultValue));
  const current = props.value === undefined ? inner : asRange(props.value);
  const emit = (r: DateRange) => {
    if (props.value === undefined) setInner(r);
    if (props.mode === "range") props.onValueChange?.(r); else props.onValueChange?.(r.start);
  };
  const [pending, setPending] = useState<Date | null>(null);     // a range's start, picked, waiting for its end
  const [hover, setHover] = useState<Date | null>(null);         // where the band reaches to while it waits
  const [open, setOpen] = useState(inline);
  const [view, setView] = useState<Date | null>(null);           // the month on show: its first day
  const [focus, setFocus] = useState<Date | null>(null);         // the day the keys are on
  const [today, setToday] = useState<Date | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const prevRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const api = useRef<ReturnType<typeof datePicker> | null>(null);
  const picked = useRef(false);            // the last close was a pick: the field gulps it down
  const markHow = useRef<"pick" | "jump" | "start" | "preview" | "end">("jump");
  const viewWas = useRef<string>("");
  const focusDay = useRef(false);          // the keys moved: focus follows to the day
  const closeTimer = useRef(0);
  const baseId = useId(), monthId = useId(), valueId = useId();
  const cellId = (d: Date) => `${baseId}-${key(d)}`;

  const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, opts);
  const same = (a: Date | null | undefined, b: Date | null | undefined) => !!a && !!b && key(a) === key(b);
  const label = !current ? placeholder
    : range ? fmt({ day: "numeric", month: "short", year: "numeric" }).formatRange(current.start, current.end)
    : fmt({ weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(current.start);

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, datePicker, { prefix: PREFIX });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, []);
  useEffect(() => () => clearTimeout(closeTimer.current), []);

  const lo = min ? day(min) : null, hi = max ? day(max) : null;
  const outOfRange = (d: Date) => (lo !== null && d < lo) || (hi !== null && d > hi);
  const unavailable = (d: Date) => outOfRange(d) || !!isDateUnavailable?.(d);
  const clamp = (d: Date) => (lo && d < lo ? lo : hi && d > hi ? hi : d);

  // the month's six weeks: a day for each cell, or null for the blanks either side
  // (as many weeks as the month needs, four to six: the engine eases the calendar's height when that changes)
  const days: (Date | null)[] = [];
  if (view) {
    const lead = (view.getDay() - weekStartsOn + 7) % 7;
    const count = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    for (let c = 0; c < Math.ceil((lead + count) / 7) * 7; c++) {
      const n = c - lead + 1;
      days.push(n >= 1 && n <= count ? new Date(view.getFullYear(), view.getMonth(), n) : null);
    }
  }
  const cellOf = (d: Date | null | undefined) => (d ? days.findIndex((x) => same(x, d)) : -1);
  const markedCell = current ? cellOf(current.start) : -1;
  // a range on show: the one picked, or, while it waits for its end, from its start to where the band reaches
  const span: DateRange | null = pending ? asRange({ start: pending, end: hover ?? pending }) : current;
  const firstCell = days.findIndex((d) => d), lastCell = days.length - 1 - [...days].reverse().findIndex((d) => d);
  const spanCells = (() => {
    if (!range || !span || !view || firstCell < 0) return { lo: null, hi: null };
    const first = days[firstCell]!, last = days[lastCell]!;
    if (span.end < first || span.start > last) return { lo: null, hi: null };
    return { lo: span.start < first ? firstCell : cellOf(span.start), hi: span.end > last ? lastCell : cellOf(span.end) };
  })();
  const startCell = range ? cellOf(pending ?? current?.start) : -1;
  const endCell = range && !pending && current ? cellOf(current.end) : -1;

  // the engine follows: the ink first (it's measured in the grid), then open and close
  useLayoutEffect(() => {
    const month = view ? key(view) : "";
    const how = month !== viewWas.current ? "jump" : markHow.current;   // a new month: it's simply there
    viewWas.current = month;
    markHow.current = "jump";
    if (range) api.current?.span({ start: startCell, end: endCell, ...spanCells }, how === "pick" ? "jump" : how);
    else api.current?.mark(markedCell, how === "pick" ? "pick" : "jump");
    // spanCells is derived from the cells listed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, markedCell, startCell, endCell, spanCells.lo, spanCells.hi, view]);
  useEffect(() => {
    if (inline) return;
    if (open) api.current?.open();
    else if (view) { api.current?.close(picked.current); picked.current = false; }
    // view is only read to skip the first render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  // focus follows the keys around the grid, and lands on your day when it opens
  useEffect(() => {
    if (!open || !focus || !focusDay.current) return;
    focusDay.current = false;
    document.getElementById(cellId(focus))?.focus({ preventScroll: true });
    // cellId is derived from a stable id
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus, open, view]);

  // a press anywhere else closes it
  useEffect(() => {
    if (!open || inline) return;
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open, inline]);

  /** The month and the day the keys start on: your dates, or today. */
  const setUp = () => {
    const now = day(new Date());
    const at = current?.start ?? clamp(now);
    setToday(now);
    setPending(null); setHover(null);
    setView(new Date(at.getFullYear(), at.getMonth(), 1));
    setFocus(at);
  };
  // inline, the calendar is on the page from the start, on your month
  useEffect(() => {
    if (!inline) return;
    // today comes from the clock, which only the browser knows, so the month is set up once it's here
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUp();
    api.current?.open(true);
    // only once, as it mounts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const show = () => {
    if (disabled) return;
    clearTimeout(closeTimer.current);
    setUp();
    focusDay.current = true;
    setOpen(true);
  };
  const hide = (back = true) => {
    clearTimeout(closeTimer.current);
    if (pending) { markHow.current = "start"; setPending(null); setHover(null); }   // a range left without its end goes back to what it was
    if (inline) return;                // on the page, Escape only lets go of a half-picked range
    setOpen(false);
    if (back) triggerRef.current?.focus({ preventScroll: true });
  };
  /** Show the month d is in, sliding the grid across if it's another one. */
  const goTo = (d: Date) => {
    if (!view) return;
    const dir = Math.sign(monthIndex(d) - monthIndex(view));
    if (dir) { api.current?.slide(dir); setView(new Date(d.getFullYear(), d.getMonth(), 1)); }
  };
  const reach = (d: Date) => { if (pending && !same(d, hover)) { markHow.current = "preview"; setHover(d); } };
  const move = (d: Date) => {
    const to = clamp(d);
    goTo(to);
    focusDay.current = true;
    setFocus(to);
    reach(to);
  };
  const pick = (d: Date) => {
    if (unavailable(d)) return;
    setFocus(d);
    if (range && !pending) {
      // the start: the band waits for the end
      markHow.current = "start";
      setPending(d); setHover(d);
      return;
    }
    picked.current = true;
    if (range) {
      markHow.current = "end";
      setPending(null); setHover(null);
      emit(asRange({ start: pending!, end: d })!);
    } else if (!current || !same(d, current.start)) {
      markHow.current = "pick";
      emit({ start: d, end: d });
    }
    if (inline) return;
    clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => hide(), PICK_CLOSE_MS);
  };
  /** The month buttons: the grid slides, focus stays on the button. */
  const turn = (n: number) => {
    if (!view || !focus) return;
    const d = clamp(addMonths(focus, n));
    goTo(addMonths(view, n));
    setFocus(monthIndex(d) === monthIndex(addMonths(view, n)) ? d : addMonths(view, n));
  };
  const canTurn = (n: number) => {
    if (!view) return false;
    const to = monthIndex(view) + n;
    return !((lo && to < monthIndex(lo)) || (hi && to > monthIndex(hi)));
  };

  const onGridKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!focus) return;
    const k = e.key;
    const weekday = (focus.getDay() - weekStartsOn + 7) % 7;
    const keys: Record<string, () => void> = {
      ArrowLeft: () => move(addDays(focus, -1)),
      ArrowRight: () => move(addDays(focus, 1)),
      ArrowUp: () => move(addDays(focus, -7)),
      ArrowDown: () => move(addDays(focus, 7)),
      Home: () => move(addDays(focus, -weekday)),
      End: () => move(addDays(focus, 6 - weekday)),
      PageUp: () => move(addMonths(focus, e.shiftKey ? -12 : -1)),
      PageDown: () => move(addMonths(focus, e.shiftKey ? 12 : 1)),
      Enter: () => pick(focus),
      " ": () => pick(focus),
    };
    if (keys[k]) { e.preventDefault(); keys[k](); }
  };
  const onDialogKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") { e.preventDefault(); hide(); return; }
    // Tab goes round the calendar: the month buttons, then the grid, and back
    if (e.key !== "Tab" || inline) return;   // inline, Tab moves on through the page
    const stops = [prevRef.current, nextRef.current, focus && document.getElementById(cellId(focus))].filter((el): el is HTMLElement => !!el && !(el as HTMLButtonElement).disabled);
    const at = stops.indexOf(document.activeElement as HTMLElement);
    e.preventDefault();
    stops[(at + (e.shiftKey ? -1 : 1) + stops.length) % stops.length]?.focus({ preventScroll: true });
  };

  const weekdays = Array.from({ length: 7 }, (_, i) => fmt({ weekday: "short" }).format(new Date(2024, 0, 7 + weekStartsOn + i)));
  const full = fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const spoken = !current ? `${placeholder}, ${range ? "no dates chosen" : "no date chosen"}`
    : range ? `${full.format(current.start)} to ${full.format(current.end)}` : full.format(current.start);
  const named = ariaLabel ? { "aria-label": `${ariaLabel}: ${spoken}` }
    : ariaLabelledby ? { "aria-labelledby": `${ariaLabelledby} ${valueId}` } : {};
  /** Where a day sits in the range on show: an end wears the ink, the days between the band. */
  const inSpan = (d: Date) => {
    if (!range || !span) return undefined;
    if (same(d, pending ?? null) || (!pending && (same(d, span.start) || same(d, span.end)))) return "edge";
    return d >= span.start && d <= span.end ? "middle" : undefined;
  };
  const selected = (d: Date) => (range ? (pending ? same(d, pending) : !!current && d >= current.start && d <= current.end) : same(d, current?.start));

  return (
    <div ref={root} className={`${PREFIX} ${className}`.trim()} style={style} data-open={open ? "" : undefined} data-inline={inline ? "" : undefined} data-disabled={disabled ? "" : undefined}>
      {!inline && <button ref={triggerRef} type="button" id={id} className={`${PREFIX}-trigger`} disabled={disabled}
        aria-haspopup="dialog" aria-expanded={open} {...named}
        onClick={() => (open ? hide(false) : show())}
        onKeyDown={(e) => { if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); show(); } }}>
        {/* the engine melts the old date into the new one in here */}
        <span className={`${PREFIX}-text`}>
          <span id={valueId} className={`${PREFIX}-value`} data-placeholder={current ? undefined : ""}>{label}</span>
        </span>
        <CalendarIcon />
      </button>}
      {/* hidden until opened; the engine shows it and hides it again once it's back in the field. While it folds away
          it's already out of reach, so a quick Tab goes on to the next field and not into what's leaving */}
      <div {...(inline ? { role: "group", "aria-label": ariaLabel, "aria-labelledby": ariaLabel ? undefined : ariaLabelledby ?? monthId, "aria-disabled": disabled || undefined, inert: disabled || undefined }
          : { role: "dialog", "aria-modal": false, "aria-labelledby": monthId, hidden: true, inert: !open })}
        className={`${PREFIX}-calendar`} onKeyDown={onDialogKey}>
        <div className={`${PREFIX}-head`} style={{ ["--r" as string]: 0 }}>
          <button ref={prevRef} type="button" className={`${PREFIX}-turn`} aria-label="Previous month" disabled={!canTurn(-1)} onClick={() => turn(-1)}><Arrow back /></button>
          <span id={monthId} className={`${PREFIX}-month`} aria-live="polite">{view ? fmt({ month: "long", year: "numeric" }).format(view) : ""}</span>
          <button ref={nextRef} type="button" className={`${PREFIX}-turn`} aria-label="Next month" disabled={!canTurn(1)} onClick={() => turn(1)}><Arrow /></button>
        </div>
        <div className={`${PREFIX}-weekdays`} aria-hidden="true" style={{ ["--r" as string]: 1 }}>
          {weekdays.map((w) => <span key={w}>{w}</span>)}
        </div>
        <div className={`${PREFIX}-view`}>
          <div role="grid" aria-labelledby={monthId} className={`${PREFIX}-grid`} onKeyDown={onGridKey}>
            {Array.from({ length: days.length / 7 }, (_, r) => (
              <div key={r} role="row" className={`${PREFIX}-week`} style={{ ["--r" as string]: r + 2 }}>
                {days.slice(r * 7, r * 7 + 7).map((d, c) => d ? (
                  <div key={c} role="gridcell" id={cellId(d)} className={`${PREFIX}-day`}
                    tabIndex={focus && key(d) === key(focus) ? 0 : -1}
                    aria-selected={selected(d)}
                    data-range={inSpan(d)}
                    aria-disabled={unavailable(d) || undefined}
                    aria-current={today && key(d) === key(today) ? "date" : undefined}
                    aria-label={full.format(d)}
                    onClick={() => pick(d)} onPointerEnter={() => reach(d)}>
                    {d.getDate()}
                  </div>
                ) : <div key={c} role="gridcell" className={`${PREFIX}-day ${PREFIX}-blank`} />)}
              </div>
            ))}
          </div>
        </div>
      </div>
      {name && <input type="hidden" name={name} value={!current ? "" : range ? `${key(current.start)}/${key(current.end)}` : key(current.start)} />}
    </div>
  );
}
