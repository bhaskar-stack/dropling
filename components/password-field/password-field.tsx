"use client";

/*
  Password Field, the React shell. A real password input with a button to show
  what's typed, and under it a strength meter whose segments bud and fuse into
  one bar as the password gets stronger (engines/password-field.js), with a
  word for the strength beside it. The score is a small built-in guess by
  default; pass getStrength to use a proper estimator.
*/

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { mount } from "../../core/mount.js";
import { passwordField, METER } from "../../engines/password-field.js";
import "./password-field.css";

export interface PasswordFieldProps {
  /** Controlled value. Pair with onValueChange. */
  value?: string;
  /** Starting value when uncontrolled. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** How strong a password is, from 0 (empty) to 4. Defaults to a small built-in guess. */
  getStrength?: (password: string) => number;
  /** The word for each strength, 0 to 4. */
  strengthLabels?: [string, string, string, string, string];
  /** Show the strength meter: on for a new password, off for signing in. */
  meter?: boolean;
  placeholder?: string;
  /** "new-password" (the default) lets password managers offer one; "current-password" for signing in. */
  autoComplete?: "new-password" | "current-password";
  disabled?: boolean;
  /** Submits the password with a form. */
  name?: string;
  id?: string;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
}

const PREFIX = "dl-password-field";
const SEGMENTS = 4;
const LABELS: [string, string, string, string, string] = ["", "Weak", "Fair", "Good", "Strong"];
const COMMON = /^(password|passw0rd|qwerty|letmein|welcome|admin|iloveyou|abc123|monkey|dragon|111111|123123|(?:0?1)?23456(?:7(?:89?)?)?)\d*!?$/i;

/** A small guess at strength, 0 to 4: length counts most, then mixing kinds of character; well-known passwords
    and one character over and over stay weak. Use a real estimator (zxcvbn and the like) where it matters. */
export function guessStrength(password: string): number {
  const n = password.length;
  if (!n) return 0;
  if (COMMON.test(password) || /^(.)\1*$/.test(password) || n < 6) return 1;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(password)).length;
  if (n >= 20 || (n >= 14 && kinds >= 3)) return 4;
  if (n >= 10 && kinds >= 3) return 3;
  if (n >= 8 && kinds >= 2) return 2;
  return 1;
}

const Eye = ({ open }: { open: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M1.8 9s2.6-5 7.2-5 7.2 5 7.2 5-2.6 5-7.2 5-7.2-5-7.2-5z" />
    <circle cx="9" cy="9" r="2.3" />
    {!open && <path d="M3 15L15 3" />}
  </svg>
);

export function PasswordField({
  value, defaultValue = "", onValueChange, getStrength = guessStrength, strengthLabels = LABELS, meter = true,
  placeholder, autoComplete = "new-password", disabled = false, name, id, className = "", style, ...aria
}: PasswordFieldProps) {
  const [inner, setInner] = useState(defaultValue);
  const text = value ?? inner;
  const [shown, setShown] = useState(false);
  const level = Math.max(0, Math.min(SEGMENTS, Math.round(getStrength(text))));
  const bar = useRef<SVGSVGElement>(null);
  const api = useRef<ReturnType<typeof passwordField> | null>(null);
  const start = useRef(level);   // what the engine starts from, if it's remounted
  const words = useId();

  useEffect(() => {
    if (!meter || !bar.current) return;
    const { api: engine, unmount } = mount(bar.current, passwordField, { segments: SEGMENTS, value: start.current, prefix: PREFIX });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, [meter]);
  useEffect(() => { start.current = level; api.current?.set(level); }, [level]);

  const change = (v: string) => {
    if (value === undefined) setInner(v);
    onValueChange?.(v);
  };
  const describedBy = [aria["aria-describedby"], meter ? words : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`${PREFIX} ${className}`.trim()} style={style} data-level={meter ? level : undefined} data-disabled={disabled ? "" : undefined}>
      <div className={`${PREFIX}-control`}>
        <input id={id} name={name} type={shown ? "text" : "password"} className={`${PREFIX}-input`} value={text} placeholder={placeholder}
          autoComplete={autoComplete} autoCapitalize="off" autoCorrect="off" spellCheck={false} disabled={disabled}
          onChange={(e) => change(e.target.value)} {...aria} aria-describedby={describedBy} />
        {/* keeps the focus in the field, so the caret stays where it was */}
        <button type="button" className={`${PREFIX}-reveal`} aria-label="Show password" aria-pressed={shown} disabled={disabled}
          onPointerDown={(e) => e.preventDefault()} onClick={() => setShown((s) => !s)}>
          <Eye open={!shown} />
        </button>
      </div>
      {meter && (
        <div className={`${PREFIX}-meter`}>
          <svg ref={bar} className={`${PREFIX}-bar`} height={METER.HEIGHT_PX} aria-hidden="true">
            {Array.from({ length: SEGMENTS }, (_, i) => <rect key={i} className={`${PREFIX}-track`} />)}
            <g className={`${PREFIX}-goo`}>
              {Array.from({ length: SEGMENTS }, (_, i) => <rect key={i} className={`${PREFIX}-lit`} />)}
            </g>
          </svg>
          {/* the word shares one cell with every other word, hidden, so the slot and the bar keep one width whatever it says */}
          <span className={`${PREFIX}-strength`}>
            <span id={words} aria-live="polite">{level > 0 && <span className={`${PREFIX}-sr`}>Password strength: </span>}{strengthLabels[level]}</span>
            {strengthLabels.map((w, i) => <span key={i} className={`${PREFIX}-sizer`} aria-hidden="true">{w}</span>)}
          </span>
        </div>
      )}
    </div>
  );
}
