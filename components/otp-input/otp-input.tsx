"use client";

/*
  OTP Input, the React shell. A row of cells over one real text input, so
  typing, pasting, SMS autofill and screen readers all deal with a single
  field. Behind the cells, the ink the engine grows a digit at a time and
  closes into one pill once the code is accepted (engines/otp-input.js). The
  digits sit on top, out of the ink's goo, so they never melt with it.

  The code is typed and deleted from its end, which is how a code is entered:
  the caret (the engine's bead) waits after the last digit, so each new one
  grows out of the code. To change one digit, point at it or step back with
  ←: the bead hangs under it, the next key replaces it, and the caret goes
  back to the end.

  While the code is checked (checking) the cells reach for each other without
  joining. A wrong one (invalid) drips into a line under the row, the error is
  written under the line, and the field clears itself for another try. With
  mask, each character melts into a dot a moment after it's typed.

  Once the code is accepted and the pill has closed, the characters melt into
  the message (a tick and a few words) through a goo of their own, so the code
  becomes the answer rather than being covered by it.
*/

import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { mount } from "../../core/mount.js";
import { ensureGooFilter } from "../../core/filter.js";
import { reduced } from "../../core/spring.js";
import { otpInput, CELL, cellX, rowWidth, FLOOR_PX, DRIP_LANDED_MS } from "../../engines/otp-input.js";
import "./otp-input.css";

export interface OtpInputProps {
  /** How many characters the code has. */
  length?: number;
  /** Controlled value. Pair with onValueChange. */
  value?: string;
  /** Starting value when uncontrolled. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Called once the last character is in, with the whole code. */
  onComplete?: (code: string) => void;
  /** Digits only (the default), or letters and digits, shown in capitals. */
  mode?: "numeric" | "alphanumeric";
  /** The code was accepted: it zips into one pill. A whole code stays as separate cells until then, since
      joining is what says "it worked". Set it once you've checked the code (in onComplete, or after a request). */
  valid?: boolean;
  /** What the pill says once the code is accepted, beside a tick. */
  validLabel?: ReactNode;
  /** The code is being checked: the cells reach for each other, never touching, and it can't be typed in. */
  checking?: boolean;
  /** The code was wrong: the ink turns to the danger colour and drips into a line under the row, and the field
      clears itself (onValueChange("")) for another try. It never joins. */
  invalid?: boolean;
  /** What's written under the line when the code is wrong. Giving one keeps room for it under the row. */
  invalidLabel?: ReactNode;
  /** A PIN: each character melts into a dot a moment after it's typed, and the field is a password field. */
  mask?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  /** Submits the code with a form. */
  name?: string;
  id?: string;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
}

const PREFIX = "dl-otp-input";
const pitch = CELL.WIDTH_PX + CELL.GAP_PX;
const KEEP = { numeric: /\D/g, alphanumeric: /[^a-z0-9]/gi };

/* the code melting into the message: the same goo the kit's text uses, a touch
   softer for these bigger characters, so for a moment the digits run together
   into one blob and pull apart into the tick and the words */
const SAY_MS = 560;
const SAY_GOO = { blur: 1, alpha: 22, bias: -9, crisp: false, region: [10, 60] as [number, number] };
const MAX_BLUR_PX = 10;
const BLUR_AT_HALF_PX = 2.6;
/* how far in a side is (f, 0 to 1): visible early and sharp only at the end, so
   the two meet as one blob in the middle rather than both fading to nothing */
const look = (f: number) => ({
  opacity: f ** 0.4,
  filter: `blur(${Math.min(MAX_BLUR_PX, BLUR_AT_HALF_PX / Math.max(f, 1e-3) - BLUR_AT_HALF_PX).toFixed(2)}px)`,
});
const STEPS = [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 1];
/* a PIN: the newest character shows this long, then melts into a dot through the same goo, a little quicker */
const MASK_AFTER_MS = 700;
const MASK_MS = 360;

const Tick = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
    <path d="M4 9.6l3.3 3.3L14.2 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export function OtpInput({
  length = 6, value, defaultValue = "", onValueChange, onComplete, mode = "numeric", valid = false, validLabel = "Verified", checking = false,
  invalid = false, invalidLabel, mask = false, disabled = false, autoFocus, name, id, className = "", style, ...aria
}: OtpInputProps) {
  const clean = (v: string) => {
    const kept = v.replace(KEEP[mode], "");
    return (mode === "alphanumeric" ? kept.toUpperCase() : kept).slice(0, length);
  };
  const [inner, setInner] = useState(() => clean(defaultValue));
  const code = clean(value ?? inner);
  const [focused, setFocused] = useState(false);
  const ink = useRef<SVGSVGElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const api = useRef<ReturnType<typeof otpInput> | null>(null);
  const latest = useRef(code.length);   // the count the engine starts from, if it's remounted
  const [first] = useState(code.length);   // what the server drew; the engine moves things after that
  const complete = code.length === length;
  const zipped = complete && valid && !invalid;
  const zippedNow = useRef(zipped);   // for a remount, like latest
  /* the message shows once the pill has closed round this very code */
  const [closedOn, setClosedOn] = useState<string | null>(null);
  const said = zipped && closedOn === code;
  const words = useRef<HTMLSpanElement>(null), chars = useRef<HTMLSpanElement>(null), message = useRef<HTMLSpanElement>(null);
  const [editAt, setEditAt] = useState(-1);   // the digit being changed, or -1: typing goes on the end
  const [reveal, setReveal] = useState(-1);   // with mask, the one character still showing
  const revealTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(revealTimer.current), []);

  useEffect(() => {
    if (!ink.current) return;
    const { api: engine, unmount } = mount(ink.current, otpInput, { length, value: latest.current, zipped: zippedNow.current, prefix: PREFIX });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, [length]);
  useEffect(() => {
    latest.current = code.length;
    zippedNow.current = zipped;
    api.current?.set(code.length);
    const ms = api.current?.zip(zipped);
    if (!zipped || ms == null) return;
    const t = setTimeout(() => setClosedOn(code), ms);
    return () => clearTimeout(t);
  }, [code, zipped]);
  /* the code turns into the message through goo; going back, the characters simply come back */
  useLayoutEffect(() => {
    const layer = words.current, out = chars.current, into = message.current;
    if (!said || !layer || !out || !into || reduced()) return;
    layer.style.filter = ensureGooFilter(`${PREFIX}-say`, SAY_GOO);
    const outgoing = out.animate(STEPS.map((f) => ({ ...look(1 - f), offset: f })), { duration: SAY_MS, fill: "forwards" });
    const incoming = into.animate(STEPS.map((f) => ({ ...look(f), offset: f })), { duration: SAY_MS });
    const end = () => { outgoing.cancel(); incoming.cancel(); layer.style.filter = ""; };
    incoming.onfinish = end;
    return end;
  }, [said]);
  /* checking: the cells reach for each other; only a whole code that's not yet answered */
  const isChecking = checking && complete && !zipped && !invalid;
  useEffect(() => { api.current?.check(isChecking); }, [isChecking]);
  /* the caret: shown while focused and typing is possible, after the last digit or under the one being changed */
  useEffect(() => { api.current?.caret(focused && !disabled && !isChecking, editAt); }, [focused, disabled, isChecking, editAt, code]);
  /* a wrong code drips into a line, then clears itself for another try; the line dries once it's no longer wrong */
  const clearRef = useRef(() => {});
  useEffect(() => { clearRef.current = () => { if (value === undefined) setInner(""); onValueChange?.(""); }; });
  useEffect(() => {
    if (!invalid) { api.current?.dry(); return; }
    const ms = api.current?.drip() ?? 0;
    const t = setTimeout(() => clearRef.current(), ms + 120);
    return () => clearTimeout(t);
  }, [invalid]);

  /* a PIN: the characters that turn into dots melt into them through goo */
  const masked = (i: number) => mask && i < code.length && i !== reveal;
  const wasMasked = useRef<boolean[]>([]);
  useLayoutEffect(() => {
    const now = Array.from({ length }, (_, i) => masked(i));
    const els = chars.current?.querySelectorAll<HTMLElement>(`.${PREFIX}-char`);
    if (els && !reduced()) now.forEach((m, i) => {
      if (!m || wasMasked.current[i]) return;
      const el = els[i], glyph = el.querySelector<HTMLElement>(`.${PREFIX}-glyph`), dot = el.querySelector<HTMLElement>(`.${PREFIX}-dot`);
      if (!glyph || !dot) return;
      el.style.filter = ensureGooFilter(`${PREFIX}-say`, SAY_GOO);
      glyph.animate(STEPS.map((f) => ({ ...look(1 - f), offset: f })), { duration: MASK_MS });
      const into = dot.animate(STEPS.map((f) => ({ ...look(f), offset: f })), { duration: MASK_MS });
      into.onfinish = () => { el.style.filter = ""; };
    });
    wasMasked.current = now;
  });

  /* the caret sits after the last character, so the code grows and shrinks from its end, unless one digit is
     picked to change: then that one character is selected, and the next key replaces it */
  const want = useRef(-1);   // the digit picked to change (-1: the end); the input's selection follows it
  const follow = () => {
    const el = field.current;
    if (!el) return;
    const i = want.current, len = el.value.length;
    const [a, b] = i >= 0 && i < len ? [i, i + 1] : [len, len];
    if (el.selectionStart !== a || el.selectionEnd !== b) el.setSelectionRange(a, b);
  };
  const pin = () => {
    want.current = -1;
    setEditAt(-1);
    follow();
    requestAnimationFrame(follow);   // and again once React has written a new value in
  };
  const pick = (i: number) => {
    if (i < 0 || i >= code.length || zipped) return pin();
    want.current = i;
    setEditAt(i);
    follow();
    requestAnimationFrame(follow);
  };
  /* whatever moves the selection (a drag, a double-click), it goes back to the picked digit or the end */
  const onSelect = follow;
  const onPointerUp = (e: { clientX: number; currentTarget: HTMLInputElement }) => {
    const left = e.currentTarget.getBoundingClientRect().left;
    pick(Math.floor((e.clientX - left + CELL.GAP_PX / 2) / pitch));
  };
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); pick(editAt >= 0 ? Math.max(0, editAt - 1) : code.length - 1); }
    else if (e.key === "ArrowRight" && editAt >= 0) { e.preventDefault(); if (editAt + 1 < code.length) pick(editAt + 1); else pin(); }
    else if (e.key === "Escape" && editAt >= 0) { e.preventDefault(); pin(); }
  };

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const next = clean(e.target.value);
    if (next === code) return;
    if (value === undefined) setInner(next);
    onValueChange?.(next);
    if (next.length === length) onComplete?.(next);
    if (mask && next.length === code.length + 1) {
      // the newest character shows for a moment, then melts into a dot
      setReveal(next.length - 1);
      clearTimeout(revealTimer.current);
      revealTimer.current = setTimeout(() => setReveal(-1), MASK_AFTER_MS);
    } else if (mask) setReveal(-1);
    pin();
  };

  const active = focused && !complete && editAt < 0 ? code.length : -1;
  return (
    <div className={`${PREFIX} ${className}`.trim()} style={style} data-complete={complete ? "" : undefined} data-valid={zipped ? "" : undefined}
      data-said={said ? "" : undefined} data-checking={isChecking ? "" : undefined}
      data-invalid={invalid ? "" : undefined} data-disabled={disabled ? "" : undefined} data-focused={focused ? "" : undefined}>
      <div className={`${PREFIX}-row`} style={{ width: rowWidth(length), height: CELL.HEIGHT_PX }}>
        {Array.from({ length }, (_, i) => (
          <span key={i} className={`${PREFIX}-cell`} style={{ left: i * pitch }} aria-hidden="true"
            data-filled={i < code.length ? "" : undefined} data-active={i === active ? "" : undefined} />
        ))}
        <svg ref={ink} className={`${PREFIX}-ink-layer`} width={rowWidth(length)} height={CELL.HEIGHT_PX} aria-hidden="true">
          <g className={`${PREFIX}-goo`}>
            {Array.from({ length }, (_, i) => {
              const on = i < first;
              return <rect key={i} className={`${PREFIX}-ink`} x={cellX(i) - (on ? CELL.WIDTH_PX / 2 : 0)} y={on ? 0 : CELL.HEIGHT_PX / 2}
                width={on ? CELL.WIDTH_PX : 0} height={on ? CELL.HEIGHT_PX : 0} rx={on ? CELL.RADIUS_PX : 0} />;
            })}
          </g>
        </svg>
        <span ref={words} className={`${PREFIX}-words`}>
          <span ref={chars} className={`${PREFIX}-chars`} aria-hidden="true">
            {Array.from({ length }, (_, i) => (
              <span key={i} className={`${PREFIX}-char`} style={{ left: i * pitch }} data-on={i < code.length ? "" : undefined}
                data-last={complete && !zipped && editAt < 0 && i === length - 1 ? "" : undefined}
                data-editing={i === editAt ? "" : undefined} data-masked={masked(i) ? "" : undefined}>
                <span className={`${PREFIX}-glyph`}>{code[i] ?? ""}</span>
                {mask && <span className={`${PREFIX}-dot`} />}
              </span>
            ))}
          </span>
          <span ref={message} className={`${PREFIX}-message`} role="status">{said && <><Tick />{validLabel}</>}</span>
        </span>
        <input ref={field} id={id} className={`${PREFIX}-field`} value={code} onChange={onChange}
          onFocus={() => { setFocused(true); pin(); }} onBlur={() => { setFocused(false); want.current = -1; setEditAt(-1); }} onSelect={onSelect}
          onPointerUp={onPointerUp} onKeyDown={onKeyDown} readOnly={isChecking}
          type={mask ? "password" : "text"} inputMode={mode === "numeric" ? "numeric" : "text"} autoComplete={mask ? "off" : "one-time-code"}
          title=""   /* no "Please match the requested format" tooltip while a code is half typed; a form still checks the pattern on submit */
          pattern={mode === "numeric" ? `\\d{${length}}` : `[A-Za-z0-9]{${length}}`} maxLength={length}
          autoCapitalize={mode === "alphanumeric" ? "characters" : "off"} autoCorrect="off" spellCheck={false}
          autoFocus={autoFocus} disabled={disabled} aria-invalid={invalid || undefined} {...aria} />
      </div>
      {invalidLabel != null && (
        <div className={`${PREFIX}-error`} role="alert"
          style={{ marginTop: FLOOR_PX - CELL.HEIGHT_PX + 6, "--dl-otp-input-drip": `${DRIP_LANDED_MS}ms` } as CSSProperties}>{invalid ? invalidLabel : null}</div>
      )}
      {name && <input type="hidden" name={name} value={code} />}
    </div>
  );
}
