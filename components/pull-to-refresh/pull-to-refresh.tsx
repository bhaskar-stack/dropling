"use client";

/*
  Pull to Refresh, the React shell. A scrolling region with a goo layer over
  its top edge (engines/pull-to-refresh.js). New things come out of that edge:
  when `waiting` is above zero a pill ("3 new") hangs from it, and a tap or a
  pull pours it into the list, one bud per new row. With nothing waiting, a
  pull fetches, and the drop it stretches out pours into whatever came back.
  At rest a bump of goo peeks out of the edge: a button, for a refresh
  without a drag. A word beside the drop says what letting go will do; the same words go to
  the live region.

  Mark each row with data-pull-item (or use <PullToRefreshItem>): rows that
  appear while a refresh runs are the ones grown out of the goo.
*/

import { useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode, type Ref } from "react";
import { mount } from "../../core/mount.js";
import { pullToRefresh } from "../../engines/pull-to-refresh.js";
import "./pull-to-refresh.css";

export interface PullToRefreshHandle {
  /** Refresh as if pulled (or the pill tapped): for a visible Refresh button, which a pull can't replace. */
  refresh(): void;
}

export interface PullToRefreshProps {
  children: ReactNode;
  /** Runs on a refresh: add the new rows here. Return a promise and the goo waits for it; a rejection shows as a failure. */
  onRefresh: () => unknown;
  /** Names the scrolling region. */
  label: string;
  /** How many new items are ready. Above zero, a pill hangs from the top edge saying so. */
  waiting?: number;
  /** The pill's text for a count. */
  pillLabel?: (n: number) => string;
  /** The words beside the drop at each step, also said in the live region. done gets how many rows came in. */
  labels?: PullToRefreshLabels;
  /** Pull this far (px) and letting go refreshes. */
  threshold?: number;
  /** A tick as the drop arms, on devices that can. */
  haptics?: boolean;
  ref?: Ref<PullToRefreshHandle>;
  className?: string;
  style?: CSSProperties;
}

export interface PullToRefreshLabels {
  /** The name of the bump at the edge, a button that refreshes. */
  refresh?: string;
  pull?: string;
  release?: string;
  refreshing?: string;
  done?: (added: number) => string;
  failed?: string;
}

const PREFIX = "dl-pull-to-refresh";
const SAY = {
  refresh: "Refresh",
  pull: "Pull to refresh",
  release: "Let go to refresh",
  refreshing: "Refreshing",
  done: (n: number) => (n ? `${n} new item${n === 1 ? "" : "s"}` : "Up to date"),
  failed: "Couldn’t refresh",
};
const PILL = (n: number) => `${n} new`;

/** A row the goo can pour in: an <li> with data-pull-item. */
export function PullToRefreshItem(props: HTMLAttributes<HTMLLIElement>) {
  return <li data-pull-item="" {...props} />;
}

export function PullToRefresh({ children, onRefresh, label, waiting = 0, pillLabel = PILL, labels, threshold, haptics = true, ref, className = "", style }: PullToRefreshProps) {
  const root = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof pullToRefresh> | null>(null);
  const run = useRef(onRefresh);
  const say = useRef({ ...SAY, ...labels });
  const [said, setSaid] = useState("");
  const [hint, setHint] = useState(SAY.pull);
  // the pill keeps its last count while the edge takes it back
  const [shown, setShown] = useState(waiting);
  if (waiting > 0 && waiting !== shown) setShown(waiting);
  useEffect(() => { run.current = onRefresh; say.current = { ...SAY, ...labels }; });
  const opts = useRef({ threshold, haptics });

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, pullToRefresh, {
      ...opts.current,
      onRefresh: () => run.current(),
      onState: (s: string, added = 0) => {
        const w = say.current;
        // the word beside the drop changes as you pull; only the outcome is announced
        if (s === "pulling") setHint(w.pull);
        else if (s === "armed") setHint(w.release);
        else if (s === "refreshing") { setHint(w.refreshing); setSaid(w.refreshing); }
        else if (s === "done") { setHint(w.done(added)); setSaid(w.done(added)); }
        else if (s === "failed") { setHint(w.failed); setSaid(w.failed); }
      },
    });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, []);
  useEffect(() => { api.current?.sync(); }, [waiting]);
  useImperativeHandle(ref, () => ({ refresh: () => api.current?.refresh() }), []);

  const on = waiting > 0;
  return (
    <div ref={root} className={`${PREFIX} ${className}`.trim()} style={style} data-waiting={waiting}>
      <button type="button" className={`${PREFIX}-tap`} aria-label={{ ...SAY, ...labels }.refresh}
        onClick={() => api.current?.refresh()} tabIndex={on ? -1 : 0} aria-hidden={on} inert={on} />
      <div className={`${PREFIX}-scroll`} role="region" aria-label={label} tabIndex={0}>{children}</div>
      <svg className={`${PREFIX}-goo`} aria-hidden="true">
        <g>
          <circle className={`${PREFIX}-source`} />
          <line className={`${PREFIX}-neck`} />
          <ellipse className={`${PREFIX}-drop`} />
          <rect className={`${PREFIX}-pill-ink`} />
        </g>
      </svg>
      <span className={`${PREFIX}-hint`} aria-hidden="true">{hint}</span>
      <button type="button" className={`${PREFIX}-pill`} onClick={() => api.current?.refresh()}
        tabIndex={on ? 0 : -1} aria-hidden={!on} inert={!on}>
        {pillLabel(shown)}
      </button>
      <span className={`${PREFIX}-said`} role="status">{said}</span>
    </div>
  );
}
