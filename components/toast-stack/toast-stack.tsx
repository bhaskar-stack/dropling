"use client";

/*
  Toast Stack, the React shell. Keeps the toasts (a group per kind, oldest
  first, the kind with the newest toast last so it sits lowest), renders them,
  and says each one in a live region. The engine (engines/toast-stack.js)
  places them, draws the goo they're made of, merges a kind into one, pulls it
  apart on hover or focus, runs the timers and pauses them while anything is
  being read; it says when a toast's leaving is done, and the shell drops it.

    const toasts = useRef<ToastStackHandle>(null);
    toasts.current?.toast({ kind: "upload", title: "photo.jpg uploaded", summary: (n) => `${n} photos uploaded` });
    <ToastStack ref={toasts} />
*/

import { useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type Ref } from "react";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { mount } from "../../core/mount.js";
import { toastStack } from "../../engines/toast-stack.js";
import "./toast-stack.css";

export interface ToastOptions {
  /** Toasts of the same kind merge into one. Leave it out and the toast is a kind of its own. */
  kind?: string;
  title: string;
  body?: string;
  icon?: IconSvgElement;
  /** danger: a failure, said at once (role="alert") and its icon in the danger colour. */
  tone?: "default" | "danger";
  /** How long it stays, in ms, while nothing is being read; 0 keeps it until dismissed. */
  duration?: number;
  action?: { label: string; onClick: () => void };
  /** What a kind merged into one says, for its count: n => `${n} photos uploaded`. */
  summary?: (n: number) => string;
}

export interface ToastStackHandle {
  /** Show a toast; returns its id. */
  toast(t: ToastOptions): string;
  dismiss(id: string): void;
  /** Dismiss every toast of a kind. */
  dismissKind(kind: string): void;
}

export interface ToastStackProps {
  ref?: Ref<ToastStackHandle>;
  /** page: over the bottom of the window. panel: over the nearest positioned parent, such as a card. */
  placement?: "page" | "panel";
  /** Names the region the toasts are in. */
  label?: string;
  /** Default time a toast stays, in ms. */
  duration?: number;
  /** A key that moves focus to the newest toast, as modifier+KeyboardEvent.code; null for none. */
  hotkey?: string | null;
  /** Tells you when the timers stop and start again (the pointer or focus is on the stack). */
  onPause?: (paused: boolean) => void;
  className?: string;
  style?: CSSProperties;
}

type Toast = ToastOptions & { id: string };
type Group = { key: string; toasts: Toast[]; at: number };

const PREFIX = "gk-toast-stack";
let made = 0;

export function ToastStack({ ref, placement = "page", label = "Notifications", duration = 5000, hotkey = "alt+KeyT", onPause, className = "", style }: ToastStackProps) {
  const root = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof toastStack> | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [said, setSaid] = useState({ polite: "", alert: "" });
  const pause = useRef(onPause);
  useEffect(() => { pause.current = onPause; });

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, toastStack, {
      hotkey,
      onPause: (p: boolean) => pause.current?.(p),
      onRemove: (id: string) => setGroups((gs) => gs
        .map((g) => ({ ...g, toasts: g.toasts.filter((t) => t.id !== id) }))
        .filter((g) => g.toasts.length)),
    });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, [hotkey]);

  useImperativeHandle(ref, () => ({
    toast(opts) {
      const id = `t${++made}`;
      const t: Toast = { duration, ...opts, id };
      const key = opts.kind ?? id;
      setGroups((gs) => {
        const had = gs.find((g) => g.key === key);
        const toasts = had ? [...had.toasts, t] : [t];
        const n = toasts.length;
        // said once, as it arrives: a kind already showing says its new count
        const words = n > 1 && t.summary ? t.summary(n) : [t.title, t.body].filter(Boolean).join(". ");
        setSaid((s) => (t.tone === "danger" ? { ...s, alert: words } : { ...s, polite: words }));
        return [...gs.filter((g) => g.key !== key), { key, toasts, at: Date.now() }];
      });
      return id;
    },
    dismiss: (id) => api.current?.dismiss(id),
    dismissKind: (kind) => api.current?.dismissKind(kind),
  }), [duration]);

  return (
    <div ref={root} className={`${PREFIX} ${className}`.trim()} style={style} data-placement={placement}>
      <ol className={`${PREFIX}-list`} aria-label={label}>
        {groups.map((g) => {
          const newest = g.toasts[g.toasts.length - 1];
          return (
            <li key={g.key} data-group={g.key} data-duration={newest.duration || undefined} className={`${PREFIX}-group`}>
              {g.toasts.map((t) => {
                const front = t === newest, n = g.toasts.length;
                return (
                  <div key={t.id} data-toast={t.id} data-tone={t.tone === "danger" ? "danger" : undefined} className={`${PREFIX}-toast`}>
                    {t.icon && <HugeiconsIcon icon={t.icon} size={18} strokeWidth={1.8} className={`${PREFIX}-icon`} />}
                    <div className={`${PREFIX}-text`}>
                      <p className={`${PREFIX}-title`}>
                        <span className={`${PREFIX}-one`}>{t.title}</span>
                        {front && n > 1 && t.summary && <span className={`${PREFIX}-summary`}>{t.summary(n)}</span>}
                      </p>
                      {t.body && <p className={`${PREFIX}-body`}>{t.body}</p>}
                    </div>
                    {t.action && (
                      <div className={`${PREFIX}-actions`}>
                        <button type="button" className={`${PREFIX}-action`} onClick={() => { t.action!.onClick(); api.current?.dismiss(t.id); }}>
                          {t.action.label}
                        </button>
                      </div>
                    )}
                    {front && n > 1 && <span className={`${PREFIX}-count`} aria-hidden="true">{n}</span>}
                    <button type="button" className={`${PREFIX}-close`} aria-label={`Dismiss: ${t.title}`} onClick={() => api.current?.dismiss(t.id)}>
                      <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={1.8} />
                    </button>
                  </div>
                );
              })}
            </li>
          );
        })}
      </ol>
      <span className={`${PREFIX}-said`} role="status">{said.polite}</span>
      <span className={`${PREFIX}-said`} role="alert">{said.alert}</span>
    </div>
  );
}
