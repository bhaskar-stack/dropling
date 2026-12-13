"use client";

/*
  OTP Input, the React shell. A row of cells over one real text input, so
  typing, pasting, SMS autofill and screen readers all deal with a single
  field. Behind the cells, the ink the engine grows a digit at a time and
  closes into one pill once the code is accepted (engines/otp-input.js). The
  digits sit on top, out of the ink's goo, so they never melt with it.

  The code is typed and deleted from its end, which is how a code is entered:
  the caret stays after the last digit, so each new one buds off the one before.

  Once the code is accepted and the pill has closed, the characters melt into
  the message (a tick and a few words) through a goo of their own, so the code
  becomes the answer rather than being covered by it.
*/

import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type CSSProperties, type ReactNode } from "react";
import { mount } from "../../core/mount.js";
import { ensureGooFilter } from "../../core/filter.js";
import { reduced } from "../../core/spring.js";
import { otpInput, CELL, cellX, rowWidth } from "../../engines/otp-input.js";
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
  /** The code was wrong: the ink turns to the danger colour and the row shakes once. It never joins. */
  invalid?: boolean;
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

const PREFIX = "gk-otp-input";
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

const Tick = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
    <path d="M4 9.6l3.3 3.3L14.2 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export function OtpInput({
  length = 6, value, defaultValue = "", onValueChange, onComplete, mode = "numeric", valid = false, validLabel = "Verified", invalid = false,
  disabled = false, autoFocus, name, id, className = "", style, ...aria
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
  // a wrong code shakes once, when it's first marked wrong
  useEffect(() => { if (invalid) api.current?.shake(); }, [invalid]);

  /* the caret always sits after the last character: the code grows and shrinks from its end */
  const pin = () => requestAnimationFrame(() => { const el = field.current; if (el) el.setSelectionRange(el.value.length, el.value.length); });

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const next = clean(e.target.value);
    if (next === code) return;
    if (value === undefined) setInner(next);
    onValueChange?.(next);
    if (next.length === length) onComplete?.(next);
    pin();
  };

  const active = focused && !complete ? code.length : -1;
  const pitch = CELL.WIDTH_PX + CELL.GAP_PX;
  return (
    <div className={`${PREFIX} ${className}`.trim()} style={style} data-complete={complete ? "" : undefined} data-valid={zipped ? "" : undefined}
      data-said={said ? "" : undefined}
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
                data-last={complete && !zipped && i === length - 1 ? "" : undefined}>
                {code[i] ?? ""}
                {i === active && <span className={`${PREFIX}-caret`} />}
              </span>
            ))}
          </span>
          <span ref={message} className={`${PREFIX}-message`} role="status">{said && <><Tick />{validLabel}</>}</span>
        </span>
        <input ref={field} id={id} className={`${PREFIX}-field`} value={code} onChange={onChange}
          onFocus={() => { setFocused(true); pin(); }} onBlur={() => setFocused(false)} onSelect={pin} onPointerUp={pin}
          type="text" inputMode={mode === "numeric" ? "numeric" : "text"} autoComplete="one-time-code"
          pattern={mode === "numeric" ? `\\d{${length}}` : `[A-Za-z0-9]{${length}}`} maxLength={length}
          autoCapitalize={mode === "alphanumeric" ? "characters" : "off"} autoCorrect="off" spellCheck={false}
          autoFocus={autoFocus} disabled={disabled} aria-invalid={invalid || undefined} {...aria} />
      </div>
      {name && <input type="hidden" name={name} value={code} />}
    </div>
  );
}
