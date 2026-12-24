"use client";

/*
  Switch, the React shell. A real <button role="switch">, so Space, Enter,
  focus and labels all work the way a browser already does them. The knob is
  rendered on the server in place, so the first paint is right; the engine
  then adopts it and plays every flip (engines/switch.js).
*/

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { mount } from "../../core/mount.js";
import { gooSwitch, knobX, SWITCH } from "../../engines/switch.js";
import "./switch.css";

export interface SwitchProps {
  /** Controlled state. Pair with onCheckedChange. */
  checked?: boolean;
  /** Starting state when uncontrolled. */
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  /** md (52 × 30) sits beside a label with a hint under it; sm (about 35 × 20) beside a single line of text. */
  size?: "sm" | "md";
  /** Submits value with a form while it's on, like a checkbox. */
  name?: string;
  value?: string;
  id?: string;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
}

export function Switch({
  checked, defaultChecked = false, onCheckedChange, disabled = false, size = "md", name, value = "on",
  id, className = "", style, ...aria
}: SwitchProps) {
  const [inner, setInner] = useState(defaultChecked);
  const on = checked ?? inner;
  // where the server draws the knob; never changed by React after, so it can't fight the engine mid-move
  const [startOn] = useState(on);
  const root = useRef<HTMLButtonElement>(null);
  const api = useRef<ReturnType<typeof gooSwitch> | null>(null);

  useEffect(() => {
    const { api: knob, unmount } = mount(root.current!, gooSwitch);
    api.current = knob;
    return () => { unmount(); api.current = null; };
  }, []);
  useEffect(() => { api.current?.set(on); }, [on]);

  const toggle = () => {
    const next = !on;
    if (checked === undefined) setInner(next);
    onCheckedChange?.(next);
  };

  return (
    <>
      <button ref={root} type="button" role="switch" aria-checked={on} id={id} disabled={disabled} data-size={size} onClick={toggle}
        className={`dl-switch ${className}`.trim()} style={style} {...aria}>
        <svg className="dl-switch-goo" aria-hidden viewBox={`0 0 ${SWITCH.WIDTH_PX} ${SWITCH.HEIGHT_PX}`}>
          <g>
            <line className="dl-switch-neck" />
            <circle className="dl-switch-tail" r="0" />
            <ellipse className="dl-switch-knob" cx={knobX(startOn)} cy={SWITCH.HEIGHT_PX / 2} rx={SWITCH.KNOB_R} ry={SWITCH.KNOB_R} />
          </g>
        </svg>
      </button>
      {name && on && <input type="hidden" name={name} value={value} />}
    </>
  );
}
