"use client";

/* Delete Items: what you delete is drawn into it as goo, and Undo pours it back out.

   Put it where deleted things should go (a toolbar's end, a card's corner).
   It's nothing until you delete: then it buds in, its lid swings open, the
   things go in as goo, the lid shuts, and for a few seconds it says what went
   and offers Undo. Undo puts them back in your list; then release() pours
   them out of the bin into their places.

     const bin = useRef<DeleteItemsHandle>(null);
     await bin.current?.swallow(rows, "2 files deleted", () => setRows(without));
     <DeleteItems ref={bin} onUndo={() => { flip([list], restore); bin.current?.release(rows); }} />
*/

import { useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type Ref } from "react";
import { createPortal, flushSync } from "react-dom";
import { reduced } from "../../core/spring.js";
import { mount } from "../../core/mount.js";
import { deleteItems } from "../../engines/delete-items.js";
import "./delete-items.css";

export interface DeleteItemsHandle {
  /** Draw these elements into the bin, then take them out of your list with remove, and offer Undo with these words. */
  swallow(els: HTMLElement[], said: string, remove: () => void): Promise<void>;
  /** Pull one in by hand, as a swipe does: to(px) as the pointer moves, how far it's been pulled toward its left
      end; then keep() to let it go in (remove takes it out of your list, as for swallow) or back() to let it
      spring home. Null while the bin isn't mounted. */
  grab(el: HTMLElement): { to(px: number): void; keep(said: string, remove: () => void): Promise<void>; back(): Promise<void> } | null;
  /** Take back the offer of Undo now (the things came back some other way), and the bin goes. */
  dismiss(): void;
  /** Pour these elements (back in the page) out of the bin into their places. */
  release(els: HTMLElement[]): Promise<void>;
}

/** Change what's in these containers (with a React state update) so their children glide from where they were to
    where they're now, rather than jump: the rest closing up after a delete, or making room for an Undo. */
export function flip(containers: (Element | null | undefined)[], mutate: () => void) {
  const cs = [...new Set(containers.filter((c): c is Element => !!c))];
  const before = new Map<Element, DOMRect>();
  cs.forEach((c) => [...c.children].forEach((k) => before.set(k, k.getBoundingClientRect())));
  flushSync(mutate);
  if (reduced()) return;
  cs.forEach((c) => [...c.children].forEach((k) => {
    const b = before.get(k);
    if (!b) return;
    const a = k.getBoundingClientRect(), dx = b.left - a.left, dy = b.top - a.top;
    if (Math.abs(dx) + Math.abs(dy) < 0.5) return;
    (k as HTMLElement).animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], { duration: 320, easing: "cubic-bezier(.3,0,.2,1)" });
  }));
}

export interface DeleteItemsProps {
  ref?: Ref<DeleteItemsHandle>;
  /** Called by Undo: put the things back in the page, then call release() with them. */
  onUndo?: () => void;
  /** Where the words and Undo show: an element by the control that deleted (a list's footer, beside its Delete
      button), as a snackbar would. Left out, they sit beside the bin. */
  undoIn?: HTMLElement | null;
  /** How long Undo is offered, in ms. */
  undoFor?: number;
  className?: string;
  style?: CSSProperties;
}

/* HugeIcons' bin (Delete02Icon), its can and its lid apart, so the lid can hinge on its right end, opening on the left */
const CAN = "M18.8516 16.3743L19.5 6H4.5L5.14839 16.3743C5.315 19.0401 5.39831 20.373 6.26426 21.1865C7.13021 22 8.46571 22 11.1367 22H12.8633C15.5343 22 16.8698 22 17.7357 21.1865C18.6017 20.373 18.685 19.0401 18.8516 16.3743Z";
const RIBS = "M9.5 11V17M14.5 11V17";
const LID = "M16 6H21M16 6L15.3778 4.34082C15.0007 3.33524 14.8122 2.83245 14.4402 2.50292C14.3213 2.39765 14.1904 2.3069 14.0501 2.2326C13.6109 2 13.074 2 12 2C10.926 2 10.3891 2 9.9499 2.2326C9.8096 2.3069 9.67865 2.39765 9.55982 2.50292C9.18783 2.83245 8.99928 3.33524 8.62219 4.34082L8 6M16 6H8M3 6H8";

export function DeleteItems({ ref, onUndo, undoIn, undoFor = 5000, className = "", style }: DeleteItemsProps) {
  const root = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof deleteItems> | null>(null);
  const [said, setSaid] = useState("");
  const timer = useRef(0);
  const undoBtn = useRef<HTMLButtonElement>(null);
  const focusUndo = useRef(false);        // focus was on what went: it goes to Undo, so it isn't lost
  const undo = useRef(onUndo);
  useEffect(() => { undo.current = onUndo; });
  useEffect(() => { if (said && focusUndo.current) { focusUndo.current = false; undoBtn.current?.focus(); } }, [said]);

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, deleteItems);
    api.current = engine;
    return () => { unmount(); api.current = null; clearTimeout(timer.current); };
  }, []);

  const later = () => {
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSaid(""), undoFor);
  };
  // once they're in: out of the list, the rest gliding into their places, and what went said
  const after = (els: HTMLElement[], words: string, remove: () => void) => {
    flip(els.map((e) => e.parentElement), remove);
    api.current?.settle(els);
    setSaid(words);
    // the bin's done once its lid is shut, and goes; Undo stays on offer where the delete happened
    api.current?.hide();
    if (undo.current) later(); else setSaid("");
  };
  useImperativeHandle(ref, () => ({
    async swallow(els, words, remove) {
      clearTimeout(timer.current);
      focusUndo.current = els.some((e) => e.contains(document.activeElement));
      await api.current?.swallow(els);
      after(els, words, remove);
    },
    grab(el) {
      const g = api.current?.grab(el);
      if (!g) return null;
      return {
        to: (px) => g.to(px),
        async keep(words, remove) {
          clearTimeout(timer.current);
          focusUndo.current = el.contains(document.activeElement);
          await g.keep();
          after([el], words, remove);
        },
        async back() { await g.back(); api.current?.hide(); },
      };
    },
    dismiss() {
      clearTimeout(timer.current);
      setSaid("");
      api.current?.hide();
    },
    async release(els) {
      clearTimeout(timer.current);
      const lost = !root.current?.contains(document.activeElement) && document.activeElement === document.body;
      await api.current?.release(els);
      api.current?.hide();
      // Undo has gone with the words: focus comes back to the first thing that's back
      if (lost || document.activeElement === document.body) {
        const first = els[0];
        (first?.matches("button, [href], input, [tabindex]") ? first : first?.querySelector<HTMLElement>("button, [href], input, [tabindex]"))?.focus();
      }
    },
  }));

  // what went, and the way back, said once as it appears; it waits while you're on it, by pointer or keyboard,
  // so there's time to read it and reach it. It goes where you put it (undoIn): by what you deleted with.
  const bar = (
    <div className="gk-delete-items-said" role="status" data-said={said ? "" : undefined}
      onPointerEnter={() => clearTimeout(timer.current)} onPointerLeave={() => { if (said) later(); }}
      onFocus={() => clearTimeout(timer.current)} onBlur={(e) => { if (said && !e.currentTarget.contains(e.relatedTarget)) later(); }}>
      {said && <><span>{said}</span>{onUndo && <button ref={undoBtn} type="button" className="gk-delete-items-undo" onClick={() => { clearTimeout(timer.current); setSaid(""); undo.current?.(); }}>Undo</button>}</>}
    </div>
  );
  return (
    <>
    {onUndo && undoIn ? createPortal(bar, undoIn) : null}
    <div ref={root} className={`gk-delete-items ${className}`.trim()} style={style}>
      {onUndo && !undoIn && bar}
      <span className="gk-delete-items-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
          <path d={CAN} /><path d={RIBS} />
          <g className="gk-delete-items-lid"><path d={LID} /></g>
        </svg>
      </span>
    </div>
    </>
  );
}
