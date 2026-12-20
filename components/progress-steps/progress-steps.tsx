"use client";

/*
  Progress Steps, the React shell. An ordered list of steps: the finished ones,
  the one you're on (aria-current="step") and the ones still to come. The goo
  layer behind the nodes (engines/progress-steps.js) fuses the finished steps
  into one bar and hangs the current one off its end; until it starts, CSS
  fills the finished and current nodes, so the first paint is already right.
  With onStepSelect, finished steps become buttons that take you back to them.
*/

import { useEffect, useRef, type CSSProperties } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import { mount } from "../../core/mount.js";
import { progressSteps } from "../../engines/progress-steps.js";
import "./progress-steps.css";

export interface ProgressStep {
  label: string;
  /** A line under the label: what the step asks for, or when it happened. */
  description?: string;
}

export interface ProgressStepsProps {
  steps: ProgressStep[];
  /** The step you're on, from 0. steps.length means every step is done. */
  value: number;
  /** How far into the current step, 0 to 1: the bar's end creeps towards it. Shows from the second step on. */
  progress?: number;
  /** A row with the labels under the nodes, or a column with them beside. */
  orientation?: "horizontal" | "vertical";
  /** Makes the finished steps buttons that go back to them. */
  onStepSelect?: (index: number) => void;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

const PREFIX = "gk-progress-steps";

export function ProgressSteps({
  steps, value, progress = 0, orientation = "horizontal", onStepSelect, className = "", style, ...aria
}: ProgressStepsProps) {
  const current = Math.max(0, Math.min(steps.length, Math.round(value)));
  const part = Math.max(0, Math.min(1, progress));
  const root = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof progressSteps> | null>(null);

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, progressSteps);
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, []);
  useEffect(() => { api.current?.update(); }, [current, part]);
  useEffect(() => { api.current?.place(); }, [steps.length, orientation]);

  return (
    <div ref={root} data-value={current} data-progress={part} data-orientation={orientation} className={`${PREFIX} ${className}`.trim()} style={style}>
      <ol className={`${PREFIX}-list`} {...aria}>
        {steps.map((s, i) => {
          const state = i < current ? "done" : i === current ? "current" : "upcoming";
          const body = (
            <>
              <span className={`${PREFIX}-node`} aria-hidden="true">
                <span className={`${PREFIX}-number`}>{i + 1}</span>
                <HugeiconsIcon icon={Tick02Icon} size={14} strokeWidth={2.5} className={`${PREFIX}-tick`} />
              </span>
              <span className={`${PREFIX}-text`}>
                <span className={`${PREFIX}-label`}>
                  {s.label}
                  {state === "done" && <span className={`${PREFIX}-said`}>, done</span>}
                </span>
                {s.description && <span className={`${PREFIX}-description`}>{s.description}</span>}
              </span>
            </>
          );
          return (
            <li key={i} className={`${PREFIX}-step`} data-state={state} aria-current={state === "current" ? "step" : undefined}>
              {onStepSelect && state === "done"
                ? <button type="button" className={`${PREFIX}-hit`} onClick={() => onStepSelect(i)}
                    aria-label={`Back to ${s.label}, done`}>{body}</button>
                : <span className={`${PREFIX}-hit`}>{body}</span>}
            </li>
          );
        })}
      </ol>
      <svg className={`${PREFIX}-goo`} aria-hidden="true">
        <g>
          <line className={`${PREFIX}-bar`} />
          <line className={`${PREFIX}-neck`} />
        </g>
      </svg>
    </div>
  );
}
