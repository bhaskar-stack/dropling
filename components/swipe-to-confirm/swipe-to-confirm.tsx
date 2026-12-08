"use client";

/*
  Swipe to Confirm, the React shell. The track is a real <button> whose name
  is the visible label, so it's focusable and labelled the way a browser
  already does it. The thumb, the end and the arm between them are a layer
  the engine draws (engines/swipe-to-confirm.js); until it starts, CSS draws
  the thumb in place, so the first paint is right.

  Three ways in: drag the thumb to the end, press and hold anywhere on the
  track (it carries itself across), or press Enter or Space (assistive tech's
  click counts too). A plain tap only nudges it, so a stray tap can't commit.
*/

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { mount } from "../../core/mount.js";
import { swipeToConfirm } from "../../engines/swipe-to-confirm.js";
import "./swipe-to-confirm.css";

export interface SwipeToConfirmProps {
  /** What the track says before: the action ("Swipe to pay"). */
  label?: string;
  /** What it says after ("Paid"). It's also announced. */
  confirmedLabel?: string;
  /** Controlled state. Pair it with onConfirm; set it back to false to undo. */
  confirmed?: boolean;
  /** Starting state when uncontrolled. */
  defaultConfirmed?: boolean;
  /** Called once, the moment it's confirmed. */
  onConfirm?: () => void;
  disabled?: boolean;
  id?: string;
  className?: string;
  style?: CSSProperties;
  "aria-describedby"?: string;
}

const PREFIX = "gk-swipe";
const HINT = "Drag to the end, press and hold, or press Enter.";

export function SwipeToConfirm({
  label = "Swipe to confirm", confirmedLabel = "Confirmed", confirmed, defaultConfirmed = false, onConfirm,
  disabled = false, id, className = "", style, "aria-describedby": describedBy,
}: SwipeToConfirmProps) {
  const [inner, setInner] = useState(defaultConfirmed);
  const on = confirmed ?? inner;
  const [announce, setAnnounce] = useState(false);   // only a confirmation made here is announced, not the starting state
  const track = useRef<HTMLButtonElement>(null);
  const api = useRef<ReturnType<typeof swipeToConfirm> | null>(null);
  const hintId = useId();

  const first = useRef(on);           // what the server drew; the engine starts from it
  const fired = useRef(on);           // confirmed already, so a second key press or a drag mid-carry can't fire twice
  const confirm = () => {
    if (disabled || on || fired.current) return;
    fired.current = true;
    if (confirmed === undefined) setInner(true);
    setAnnounce(true);
    onConfirm?.();
  };
  // the engine calls back into the latest confirm, with this render's props
  const confirmRef = useRef(confirm);
  useLayoutEffect(() => { confirmRef.current = confirm; });

  useEffect(() => {
    const { api: engine, unmount } = mount(track.current!, swipeToConfirm, {
      confirmed: first.current, prefix: PREFIX, onCommit: () => confirmRef.current(),
    });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, []);
  // after every render the engine follows React: a change from outside plays, and a confirm the parent
  // didn't take (it kept confirmed false) sends the thumb back out of the end
  useEffect(() => {
    if (api.current && api.current.confirmed !== on) api.current.set(on);
    if (!on) fired.current = false;
  });

  // a click with no pointer behind it is a key or assistive tech: that confirms. A pointer's taps and drags are the engine's
  const onClick = (e: MouseEvent<HTMLButtonElement>) => { if (e.detail === 0) confirm(); };

  return (
    <div className={`${PREFIX} ${className}`.trim()} style={style} data-state={on ? "confirmed" : "idle"} data-disabled={disabled ? "" : undefined}>
      <button ref={track} type="button" id={id} className={`${PREFIX}-track`} disabled={disabled}
        aria-disabled={on || undefined} aria-describedby={[on ? null : hintId, describedBy].filter(Boolean).join(" ") || undefined}
        onClick={onClick}>
        <span className={`${PREFIX}-label`} aria-hidden={on || undefined}>{label}</span>
        <span className={`${PREFIX}-done`} aria-hidden={!on || undefined}>{confirmedLabel}</span>
      </button>
      <span id={hintId} className={`${PREFIX}-sr`}>{HINT}</span>
      <span role="status" className={`${PREFIX}-sr`}>{on && announce ? confirmedLabel : ""}</span>
    </div>
  );
}
