"use client";

/*
  Chip Group, the React shell. Groups of chips, each group joined into one
  piece of goo (engines/chip-group.js); drag a chip to another group and its
  necks stretch and snap, and the group you drop it on swallows it.

  By keyboard: each group is one Tab stop and the arrows walk its chips. Space
  or Enter picks a chip up; then ← → move it along its group and ↑ ↓ to the
  group before or after; Space or Enter puts it down, and Escape puts it back
  where it was. Every move is announced.
*/

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { mount } from "../../core/mount.js";
import { chipGroup } from "../../engines/chip-group.js";
import { rovingIndex } from "../../core/roving.js";
import "./chip-group.css";

export interface Chip { id: string; label: string }
export interface ChipSet {
  id: string;
  label: string;
  chips: Chip[];
  /** This group's ink, so kinds can have their own colour. */
  color?: string;
}

export interface ChipGroupProps {
  /** Controlled: the groups and their chips. Pair it with onValueChange. */
  value?: ChipSet[];
  /** Starting groups when uncontrolled. */
  defaultValue?: ChipSet[];
  /** Every move: the groups as they now are. */
  onValueChange?: (value: ChipSet[]) => void;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
}

const PREFIX = "gk-chip-group";

/** The groups with chip `key` taken out and put at `index` in group `to`. */
function moved(sets: ChipSet[], key: string, to: number, index: number) {
  const chip = sets.flatMap((s) => s.chips).find((c) => c.id === key)!;
  const out = sets.map((s) => ({ ...s, chips: s.chips.filter((c) => c.id !== key) }));
  out[to].chips.splice(Math.max(0, Math.min(index, out[to].chips.length)), 0, chip);
  return out;
}

export function ChipGroup({ value, defaultValue = [], onValueChange, disabled = false, className = "", style, ...aria }: ChipGroupProps) {
  const [inner, setInner] = useState(defaultValue);
  const sets = value ?? inner;
  const [focus, setFocus] = useState<string[]>([]);              // per group, the chip that's its Tab stop
  const [lifted, setLifted] = useState<{ key: string; was: ChipSet[] } | null>(null);
  const [said, setSaid] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof chipGroup> | null>(null);
  const set = (next: ChipSet[]) => { if (value === undefined) setInner(next); onValueChange?.(next); };
  const setRef = useRef(set);
  useLayoutEffect(() => { setRef.current = set; });
  const setsRef = useRef(sets);
  useLayoutEffect(() => { setsRef.current = sets; });

  const where = (s: ChipSet[], key: string) => {
    const g = s.findIndex((x) => x.chips.some((c) => c.id === key));
    return { g, i: s[g]?.chips.findIndex((c) => c.id === key) ?? -1 };
  };
  const tell = (s: ChipSet[], key: string, verb: string) => {
    const { g, i } = where(s, key);
    const chip = s[g].chips[i];
    setSaid(`${chip.label} ${verb}. ${s[g].label}, ${i + 1} of ${s[g].chips.length}.`);
  };

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, chipGroup, {
      prefix: PREFIX,
      onDrop: (key: string, to: number, index: number) => {
        const next = moved(setsRef.current, key, to, index);
        setRef.current(next);
        tell(next, key, "moved");
      },
    });
    api.current = engine;
    return () => { unmount(); api.current = null; };
    // tell only formats text
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useLayoutEffect(() => { api.current?.sync(); }, [sets, lifted]);

  const focusChip = (key: string) => root.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`)?.focus();
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, key: string) => {
    if (disabled) return;
    const { g, i } = where(sets, key);
    if (lifted) {
      const step: Record<string, () => [number, number]> = {
        ArrowLeft: () => [g, i - 1], ArrowRight: () => [g, i + 1],
        ArrowUp: () => [g - 1, sets[g - 1]?.chips.length ?? 0], ArrowDown: () => [g + 1, sets[g + 1]?.chips.length ?? 0],
      };
      if (step[e.key]) {
        e.preventDefault();
        const [tg, ti] = step[e.key]();
        if (tg < 0 || tg >= sets.length || ti < 0 || (tg === g && ti >= sets[g].chips.length)) return;
        const next = moved(sets, key, tg, ti);
        set(next);
        tell(next, key, "moved");
        requestAnimationFrame(() => focusChip(key));
      } else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setLifted(null);
        tell(sets, key, "put down");
      } else if (e.key === "Escape") {
        e.preventDefault();
        set(lifted.was);
        setLifted(null);
        tell(lifted.was, key, "put back");
        requestAnimationFrame(() => focusChip(key));
      }
      return;
    }
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      setLifted({ key, was: sets });
      tell(sets, key, "picked up");
      return;
    }
    const chips = sets[g].chips;
    const to = rovingIndex(i, e.key, chips.map(() => false));
    if (to < 0) return;
    e.preventDefault();
    focusChip(chips[to].id);
  };

  return (
    <div ref={root} className={`${PREFIX} ${className}`.trim()} style={style} role="group" {...aria}
      data-disabled={disabled ? "" : undefined} aria-disabled={disabled || undefined}>
      {sets.map((s, g) => {
        const stop = s.chips.find((c) => c.id === focus[g])?.id ?? s.chips[0]?.id;
        return (
          <div key={s.id} className={`${PREFIX}-set`} data-group={g} role="group" aria-label={s.label}
            style={s.color ? { [`--${PREFIX}-ink` as string]: s.color } : undefined}>
            <span className={`${PREFIX}-label`} aria-hidden="true">{s.label}</span>
            <div className={`${PREFIX}-chips`}>
              {s.chips.map((c) => (
                <button key={c.id} type="button" data-key={c.id} className={`${PREFIX}-chip`} disabled={disabled}
                  data-lifted={lifted?.key === c.id ? "" : undefined} aria-pressed={lifted?.key === c.id}
                  aria-roledescription="movable chip" aria-describedby={`${PREFIX}-how`}
                  tabIndex={c.id === stop ? 0 : -1}
                  onFocus={() => setFocus((f) => { const n = [...f]; n[g] = c.id; return n; })}
                  onBlur={() => { if (lifted?.key === c.id) { setLifted(null); } }}
                  onKeyDown={(e) => onKeyDown(e, c.id)}>
                  {c.label}
                </button>
              ))}
              {!s.chips.length && <span className={`${PREFIX}-empty`}>Drop here</span>}
            </div>
          </div>
        );
      })}
      <span id={`${PREFIX}-how`} hidden>Space to pick up; arrows to move; Space to put down; Escape to put back.</span>
      <span className={`${PREFIX}-said`} aria-live="assertive">{said}</span>
    </div>
  );
}
