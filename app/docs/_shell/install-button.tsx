"use client";

/* Install, on a card. Press it and the pill pulls apart into three drops: the
   command, a prompt for a coding agent, and the code. Pick one and it's
   copied: the other two run back into it, it says so, and it settles into
   Install again. The command stays under the pointer, so pressing twice
   without looking still copies it.

   At rest it's an ordinary button. The goo is only drawn while it's moving or
   open, so a page full of these costs nothing until one is pressed. */

import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { ensureGooFilter, neck, onFrame, spring, SPRINGS } from "../../../core/index.js";
import "./install-button.css";

const H = 28;
const GAP = 8;           // wide enough that the drops stay apart once they've parted
const NECK_PX = 13;      // what still joins two drops as they pull apart
const GOO = { blur: 2.8, alpha: 20, bias: -8.6, crisp: true, region: [20, 50] as [number, number] };
/* the furthest drop is the laziest, so they leave one after another instead of as a fan */
const LEAVE = [SPRINGS.seat, { stiffness: 330, damping: 25 }, { stiffness: 260, damping: 23 }];
const LET_GO = { stiffness: 150, damping: 21 };

/* from the right: the command is where the press landed */
const KINDS = [["command", "Command"], ["prompt", "Prompt"], ["code", "Code"]] as const;
type Kind = (typeof KINDS)[number][0];
type Phase = { is: "closed" } | { is: "open" } | { is: "done"; pick: number; ok: boolean };
const CLOSED: Phase = { is: "closed" };

export function InstallButton({ title, copies }: { title: string; copies: Record<Kind, string> }) {
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const drops = useRef<(HTMLButtonElement | null)[]>([]);
  const move = useRef<((to: Phase) => void) | null>(null);
  const [phase, setPhase] = useState<Phase>(CLOSED);
  const [said, setSaid] = useState("");
  const shut = phase.is === "closed";

  useEffect(() => {
    const el = root.current!, g = el.querySelector("g")!;
    const rects = [...g.querySelectorAll("rect")], necks = [...g.querySelectorAll("line")];
    g.setAttribute("filter", ensureGooFilter("site-install-goo", GOO));
    /* everything is measured from the pill's right edge, which never moves */
    const at = KINDS.map((_, i) => spring(0, LEAVE[i])), wide = KINDS.map(() => spring(0, SPRINGS.width));
    const share = KINDS.map(() => spring(0, LET_GO));
    let stop: (() => void) | null = null, closing = false;

    const paint = () => {
      KINDS.forEach((_, i) => {
        const w = Math.max(0, wide[i].x), x = -at[i].x - w;
        rects[i].setAttribute("x", x.toFixed(2));
        rects[i].setAttribute("width", w.toFixed(2));
        const d = drops.current[i]!;
        d.style.transform = `translateX(${x.toFixed(2)}px)`;
        d.style.width = `${w.toFixed(2)}px`;
        /* a drop's word comes up as it clears the one before it, so two words are never on top of each other */
        const clear = i ? -at[i - 1].x - wide[i - 1].x - (x + w) : wide[0].x - wide[0].target;
        d.style.setProperty("--clear", Math.min(1, Math.max(0, (clear + 10) / 10)).toFixed(3));
        if (i) neck(necks[i - 1], { x: -at[i - 1].x - wide[i - 1].x / 2, y: H / 2 }, { x: x + w / 2, y: H / 2 }, NECK_PX * Math.max(0, share[i].x));
      });
      if (closing && [...at, ...wide].every((s) => Math.abs(s.x - s.target) < 0.3 && Math.abs(s.v) < 4)) rest();
    };
    /* back to the plain button, which is the same shape in the same place */
    const rest = () => { closing = false; el.removeAttribute("data-goo"); stop?.(); stop = null; };

    move.current = (to) => {
      const home = toggle.current!.offsetWidth;
      if (!stop) {
        if (to.is === "closed") return;
        KINDS.forEach((_, i) => { at[i].jump(0); wide[i].jump(home); share[i].jump(0); });
        el.setAttribute("data-goo", "");
        stop = onFrame(paint);
      }
      closing = to.is === "closed";
      let right = 0;
      KINDS.forEach((_, i) => {
        const own = (drops.current[i]!.firstElementChild as HTMLElement).offsetWidth;
        if (to.is === "open") {
          share[i].jump(1); share[i].set(0);
          at[i].set(right); wide[i].set(own);
          right += own + GAP;
        } else {
          // the ones not picked shrink into the one that was, and it takes the corner
          const w = to.is === "done" ? (drops.current[to.pick]!.firstElementChild as HTMLElement).offsetWidth : home;
          at[i].set(0); wide[i].set(w);
        }
      });
      paint();
    };
    return () => { stop?.(); move.current = null; };
  }, []);

  useEffect(() => {
    move.current?.(phase);
    if (phase.is === "closed") return;
    if (phase.is === "open") {
      drops.current[0]?.focus({ preventScroll: true });
      const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setPhase(CLOSED); };
      document.addEventListener("pointerdown", away);
      return () => document.removeEventListener("pointerdown", away);
    }
    const id = setTimeout(() => close(), 1500);
    return () => clearTimeout(id);
  }, [phase]);

  /* focus goes back to Install, unless it has already gone somewhere else */
  function close() {
    if (root.current?.contains(document.activeElement)) toggle.current?.focus({ preventScroll: true });
    setPhase(CLOSED);
  }

  async function copy(i: number) {
    const [kind, name] = KINDS[i];
    let ok = true;
    try { await navigator.clipboard.writeText(copies[kind]); } catch { ok = false; }
    setPhase({ is: "done", pick: i, ok });
    setSaid(ok ? `${name} for ${title} copied` : `Couldn't copy the ${name.toLowerCase()}`);
  }

  function onKeyDown(e: KeyboardEvent) {
    if (shut) return;
    if (e.key === "Escape") { e.stopPropagation(); close(); return; }
    const step = { ArrowLeft: 1, ArrowRight: -1 }[e.key], from = drops.current.indexOf(document.activeElement as HTMLButtonElement);
    if (!step || from < 0) return;
    e.preventDefault();
    drops.current[(from + step + KINDS.length) % KINDS.length]?.focus();
  }
  function onBlur(e: FocusEvent) {
    if (phase.is === "open" && e.relatedTarget && !root.current?.contains(e.relatedTarget)) setPhase(CLOSED);
  }

  return (
    <div ref={root} className="install" data-phase={phase.is} onKeyDown={onKeyDown} onBlur={onBlur}>
      <svg className="install-goo" aria-hidden="true">
        <g>
          {KINDS.map(([kind], i) => <rect key={kind} height={H} rx="8" data-pick={phase.is === "done" && phase.pick === i ? "" : undefined} />)}
          <line /><line />
        </g>
      </svg>
      <div role="group" aria-label={`Copy for ${title}`} className="install-drops">
        {/* on the page from left to right, so Tab goes the way the eye does */}
        {KINDS.map(([kind, name], i) => {
          const done = phase.is === "done" && phase.pick === i;
          return (
            <button key={kind} type="button" ref={(b) => { drops.current[i] = b; }} disabled={shut} aria-disabled={phase.is === "done" || undefined}
              className="install-drop" data-pick={done ? "" : undefined}
              onClick={() => { if (phase.is === "open") void copy(i); }}>
              <span>
                {done ? (phase.ok ? "Copied" : "Couldn't copy") : name}
                {done && phase.ok && <HugeiconsIcon icon={Tick02Icon} size={13} strokeWidth={1.8} aria-hidden="true" />}
              </span>
            </button>
          );
        }).reverse()}
      </div>
      <button ref={toggle} type="button" className="install-toggle" tabIndex={shut ? undefined : -1} aria-expanded={!shut} aria-label={`Install ${title}`} onClick={() => { setSaid(""); setPhase({ is: "open" }); }}>
        Install
      </button>
      <span className="sr-only" aria-live="polite">{said}</span>
    </div>
  );
}
