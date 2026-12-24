"use client";

/*
  Avatar Group, the React shell. The faces are laid out overlapping by the
  CSS, so the first paint is already the stack; the engine
  (engines/avatar-group.js) then adds the goo body under them and fans them
  out on hover or focus, pulling the one you're on away from the row.

  A face is a photo, or a Blob made from the person's name when there's no
  photo. Past `max` faces the rest fold into a "+N" face, whose name pill lists
  who they are; press it and they pour out of it one after another, and press
  again to drain them back. Someone joining buds out of the end of the stack;
  someone leaving stays drawn, out of reach, while they melt into the face
  before them. Someone away turns their back until they return (a photo fades
  instead), and their name says so.

  Two ways to use it. Without onSelect it's a picture of who's there: a named
  group of images, nothing to focus. With onSelect each face is a button, one
  tab stop for the group, and the arrow keys walk the faces: focus fans the
  group out and pulls the focused face away, which is how focus shows (no
  ring). The name pill shows over the face you're on and can be pointed at
  without it closing; Escape hides it.
*/

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { mount } from "../../core/mount.js";
import { avatarGroup, LEAVE_MS } from "../../engines/avatar-group.js";
import { Blob } from "../blob/blob";
import "./avatar-group.css";

export interface AvatarPerson {
  /** Who it is: the face's accessible name and its name pill. Without a photo it's also the Blob's seed. */
  name: string;
  /** A photo. Without one the face is the Blob for their name. */
  src?: string;
  /** They've stepped away: their Blob turns its back, or their photo fades, and their name reads "Ada, away". */
  away?: boolean;
}

export interface AvatarGroupProps {
  people: AvatarPerson[];
  /** Face size in px, including its rim. At the default 36, each face's visible slice is at least 24px wide. */
  size?: number;
  /** Most faces to show; the rest fold into a "+N" face. Shows everyone when left out. */
  max?: number;
  /** Names the group. Defaults to a count with the first names ("5 people: Ada, Bea and 3 more"). */
  label?: string;
  /** Faces per row; past it they wrap onto the next row, which fuses with the one above. Defaults to one row, or with `max` to max + 1 (the "+N" face ends the first row, and the faces it pours out start the next). */
  rowSize?: number;
  /** Whether "+N" opens to pour out everyone it holds. Turn it off when "+N" is just a count (a waitlist of thousands). */
  expandable?: boolean;
  /** Which edge stays put as the faces fan out. "auto" grows toward whichever side has room in the parent, so the group never spills out of its frame. */
  anchor?: "auto" | "start" | "end" | "center";
  /** Makes each face a button. Called with the person's index in people. */
  onSelect?: (index: number) => void;
  className?: string;
  style?: CSSProperties;
}

const PILL_GAP = 8;
const RIM = 3;        // the goo's rim round a face, which the pill keeps off too (RIM_PX in the engine)   // between the pill and its face, and the pill and the frame's edge

/* a count that stays short in a small circle: 9, 99, 999, 1.2k, 12k */
const compact = (n: number) => (n < 1000 ? String(n) : n < 10000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : `${Math.round(n / 1000)}k`);
/* the names "+N" holds, said briefly however many there are: three, then how many more */
const some = (names: string[]) => (names.length <= 4 ? list(names) : `${names.slice(0, 3).join(", ")} and ${names.length - 3} more`);

const list = (names: string[]) => names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

const called = (p: AvatarPerson) => (p.away ? `${p.name}, away` : p.name);

export function AvatarGroup({ people, size = 36, max, label, rowSize, expandable = true, anchor = "auto", onSelect, className = "", style }: AvatarGroupProps) {
  const [expanded, setExpanded] = useState(false);
  const folds = max !== undefined && people.length > max;
  const shown = folds && !expanded ? people.slice(0, Math.max(1, max)) : people;
  const rest = folds ? people.slice(Math.max(1, max!)) : [];
  const count = shown.length + (folds ? 1 : 0);
  // the "+N" face ends the first row; who it pours out goes on the rows after it
  const morePlace = folds ? Math.min(Math.max(1, max!), shown.length) : -1;
  const order = folds ? [...shown.slice(0, morePlace).map((_, i) => i), shown.length, ...shown.slice(morePlace).map((_, i) => morePlace + i)] : shown.map((_, i) => i);
  const cols = Math.max(1, Math.min(rowSize ?? (folds ? morePlace + 1 : Infinity), order.length));
  const step = Math.round(size * 0.7);

  /* someone who's gone stays drawn, melting, until the engine is done with them: kept here with where they were */
  const shownKey = shown.map((p) => p.name).join("\n");
  const lastKey = shown.map((p) => `${p.name}\t${!!p.away}`).join("\n");     // and which way they were facing, so they leave as they were
  const [last, setLast] = useState({ key: lastKey, list: shown });
  const [leaving, setLeaving] = useState<{ person: AvatarPerson; at: number; since: number }[]>([]);
  if (last.key !== lastKey) {
    const now = new Set(shown.map((p) => p.name));
    const gone = last.list.flatMap((p, at) => (now.has(p.name) ? [] : [{ person: p, at, since: Date.now() }]));
    if (gone.length || leaving.some((g) => now.has(g.person.name))) {
      setLeaving((l) => [...l.filter((g) => !now.has(g.person.name) && !gone.some((n) => n.person.name === g.person.name)), ...gone]);
    }
    setLast({ key: lastKey, list: shown });
  }
  useEffect(() => {
    if (!leaving.length) return;
    const t = setTimeout(() => setLeaving((l) => l.filter((g) => Date.now() - g.since < LEAVE_MS)), LEAVE_MS);
    return () => clearTimeout(t);
  }, [leaving]);
  const name = label ?? `${people.length} ${people.length === 1 ? "person" : "people"}: ${list(people.length > 3 ? [...people.slice(0, 2).map((p) => p.name), `${people.length - 2} more`] : people.map((p) => p.name))}`;

  const root = useRef<HTMLDivElement>(null);
  const api = useRef<ReturnType<typeof avatarGroup> | null>(null);
  const [over, setOver] = useState(false);       // the pointer is on the group
  const [inside, setInside] = useState(false);   // focus is in the group
  const [active, setActive] = useState(-1);      // the face that's pulled away
  const [hidden, setHidden] = useState(false);   // Escape hid the name pill
  const [current, setCurrent] = useState(0);     // the face that takes Tab (interactive only)
  const faces = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const { api: a, unmount } = mount(root.current!, avatarGroup);
    api.current = a;
    return () => { unmount(); api.current = null; };
  }, []);
  const drawn = `${shownKey}|${leaving.map((g) => g.person.name).join("\n")}|${folds}|${size}`;
  useEffect(() => { api.current?.sync(); }, [drawn]);
  useEffect(() => { api.current?.setAnchor(anchor); }, [anchor]);
  useEffect(() => { api.current?.set({ open: over || inside, active }); }, [over, inside, active]);

  /* the name pill stays in the frame the group sits in (the nearest box with an edge, a fill or a clip) and off the
     controls around it: above the face if that works, else below, and slid sideways off an edge. Measured once the
     face has lifted. */
  const [pillAt, setPillAt] = useState<{ for: number; below: boolean; shift: number; side?: number; max?: number }>({ for: -1, below: false, shift: 0 });
  // placed once per face, for where the face is going (not where it is mid-move), and only shown once placed: it
  // never appears on one side and jumps to the other. Runs after the engine has been told where the faces go.
  useEffect(() => {
    if (active < 0) return;
    if (!root.current) return;
    {
      const el = faces.current[active], pill = el?.querySelector<HTMLElement>(".dl-avatar-group-name");
      if (!el || !pill || !root.current) return;
      let frame: HTMLElement | null = root.current.parentElement;
      for (let up = 0; frame && frame !== document.body && up < 8; up++, frame = frame.parentElement) {
        const cs = getComputedStyle(frame);
        if (parseFloat(cs.borderTopWidth) > 0 || cs.overflow !== "visible" || cs.backgroundColor !== "rgba(0, 0, 0, 0)") break;
      }
      const box = (frame && frame !== document.body ? frame : document.documentElement).getBoundingClientRect();
      const f = api.current?.targetOf(el) ?? el.getBoundingClientRect(), w = pill.offsetWidth, h = pill.offsetHeight + PILL_GAP;
      const mid = f.left + f.width / 2, lo = box.left + PILL_GAP + w / 2, hi = box.right - PILL_GAP - w / 2;
      const shift = Math.round(lo > hi ? 0 : Math.max(lo, Math.min(hi, mid)) - mid);
      // a side works if the pill fits in the frame there without covering a control (a field or button near the group)
      // what it mustn't cover: the controls around the group, and the group's other faces (where they're going)
      const controls = [...(frame ?? document.body).querySelectorAll("button, input, select, textarea, a[href]")]
        .filter((c) => !root.current!.contains(c)).map((c) => c.getBoundingClientRect() as { left: number; right: number; top: number; bottom: number });
      root.current.querySelectorAll<HTMLElement>("[data-face]:not([data-leaving])").forEach((o) => {
        if (o === el) return;
        const t = api.current?.targetOf(o);
        if (t) controls.push({ left: t.left - RIM, right: t.right + RIM, top: t.top - RIM, bottom: t.bottom + RIM });
      });
      const fits = (top: number) => {
        const r = { left: mid + shift - w / 2, right: mid + shift + w / 2, top, bottom: top + h - PILL_GAP };
        return top >= box.top + PILL_GAP && r.bottom <= box.bottom - PILL_GAP
          && !controls.some((c) => c.left < r.right && c.right > r.left && c.top < r.bottom && c.bottom > r.top);
      };
      const above = fits(f.top - h), below = !above && fits(f.bottom + PILL_GAP);
      if (above || below) { setPillAt({ for: active, below, shift }); return; }
      // no room above or below in a tight frame: beside the row instead, past its end (or before its start), level
      // with the face, so it stays in the frame and off the faces
      // (cut short with an ellipsis if the room there is narrower than the name; the full name is its accessible name)
      const row = api.current?.rowOf() ?? root.current.getBoundingClientRect();
      const cy = (f.top + f.bottom) / 2, band = { top: cy - 12, bottom: cy + 12 };
      const wall = (from: number, dir: 1 | -1) => {
        let edge = dir > 0 ? box.right - PILL_GAP : box.left + PILL_GAP;
        for (const c of controls) if (c.top < band.bottom && c.bottom > band.top && (dir > 0 ? c.left >= from && c.left < edge : c.right <= from && c.right > edge)) edge = dir > 0 ? c.left - PILL_GAP : c.right + PILL_GAP;
        return Math.max(0, dir > 0 ? edge - from : from - edge);
      };
      const endRoom = wall(row.right + PILL_GAP, 1), startRoom = wall(row.left - PILL_GAP, -1);
      const useEnd = endRoom >= w || endRoom >= startRoom, room = useEnd ? endRoom : startRoom, pw = Math.min(w, room);
      const at = useEnd ? row.right + PILL_GAP : row.left - PILL_GAP - pw;
      setPillAt({ for: active, below: false, shift: 0, side: Math.round(at - f.left), max: Math.floor(pw) });
    }
  }, [active, over, inside]);

  const interactive = !!onSelect;
  const pick = (i: number) => { setActive(i); setHidden(false); };

  /* the face under the pointer, found from where the faces are drawn. The one you're on keeps it while the pointer is
     still over it, and a gap between fanned faces changes nothing, so faces moving under the pointer as they fan out
     can't hand it back and forth */
  function hover(e: { clientX: number; clientY: number }) {
    const hits = [...root.current!.querySelectorAll<HTMLElement>("[data-face]:not([data-leaving])")].filter((el) => {
      const b = el.getBoundingClientRect();
      return Math.hypot(e.clientX - (b.left + b.width / 2), e.clientY - (b.top + b.height / 2)) <= b.width / 2;
    }).map((el) => Number(el.dataset.i));
    if (!hits.length || hits.includes(active)) return;
    pick(hits[hits.length - 1]);   // overlapping faces: the one drawn on top
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") { if (!hidden && active >= 0) { setHidden(true); e.stopPropagation(); } return; }
    if (!interactive) return;
    // the arrows walk the faces in reading order: the first row, its "+N", then the rows below
    const walk = expandable ? order : order.filter((i) => !(folds && i === shown.length));   // a "+N" that's only a count isn't a stop
    const at = walk.indexOf(current), last = walk.length - 1;
    const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const i = walk[Math.max(0, Math.min(last, to))];
    setCurrent(i);
    faces.current[i]?.focus();
  }

  const face = (i: number, person: AvatarPerson | null) => {
    const isMore = !person;
    // "+N" opens the group: the faces it holds pour out of it, and it turns into the way to fold them back
    const who = person ? called(person) : expanded ? "Show fewer" : `${rest.length} more: ${some(rest.map((p) => p.name))}`;
    const pill = person ? called(person) : expanded ? "Show fewer" : some(rest.map((p) => p.name));
    const button = isMore ? expandable : interactive;
    const body = person
      ? person.src
        // eslint-disable-next-line @next/next/no-img-element -- the kit is plain React; a photo is the app's own URL
        ? <img src={person.src} alt="" data-away={person.away ? "" : undefined} draggable={false} />
        : <Blob seed={person.name} size={Math.round(size * 0.78)} watch={over || inside} facing={person.away ? "away" : "front"} />
      : <span className="dl-avatar-group-count" aria-hidden="true">{expanded ? "−" : `+${compact(rest.length)}`}</span>;
    const common = {
      "data-face": "",
      "data-active": active === i && !hidden ? "" : undefined,
      "data-more": isMore ? "" : undefined,
      className: "dl-avatar-group-face",
      "data-i": i,
    };
    const placed = pillAt.for === i;
    const tag = <span className="dl-avatar-group-name" aria-hidden="true" data-below={placed && pillAt.below ? "" : undefined}
      data-placed={placed ? "" : undefined} data-side={placed && pillAt.side !== undefined ? "" : undefined}
      style={placed ? { "--dl-avatar-group-shift": `${pillAt.shift}px`, "--dl-avatar-group-side": `${pillAt.side ?? 0}px`, maxWidth: pillAt.max } as CSSProperties : undefined}>{pill}</span>;
    if (button) {
      return (
        <button key={person ? person.name : "+more"} type="button" {...common} ref={(el) => { faces.current[i] = el; }} aria-label={who}
          aria-expanded={isMore ? expanded : undefined}
          tabIndex={i === (interactive ? current : count - 1) ? 0 : -1}
          onFocus={() => { setCurrent(i); pick(i); }}
          onClick={() => (isMore ? setExpanded((x) => !x) : onSelect?.(i))}>
          <span className="dl-avatar-group-disc">{body}</span>{tag}
        </button>
      );
    }
    return (
      <span key={person ? person.name : "+more"} {...common} ref={(el) => { faces.current[i] = el; }} role="img" aria-label={who}>
        <span className="dl-avatar-group-disc">{body}</span>{tag}
      </span>
    );
  };

  /* the leavers go back in where they were, drawn but out of reach: no name, no focus, no pointer */
  function withLeavers(nodes: ReturnType<typeof face>[]) {
    const out = [...nodes];
    [...leaving].sort((a, b) => a.at - b.at).forEach((g) => {
      const disc = <span className="dl-avatar-group-disc">{g.person.src
        // eslint-disable-next-line @next/next/no-img-element -- as above
        ? <img src={g.person.src} alt="" data-away={g.person.away ? "" : undefined} draggable={false} />
        : <Blob seed={g.person.name} size={Math.round(size * 0.78)} watch={false} facing={g.person.away ? "away" : "front"} />}</span>;
      // the same kind of element it was, so it's the same element, still where the engine had it
      const props = { "data-face": "", "data-leaving": "", className: "dl-avatar-group-face", "aria-hidden": true };
      out.splice(Math.min(folds && g.at >= morePlace ? g.at + 1 : g.at, out.length), 0, interactive
        ? <button {...props} key={g.person.name} type="button" tabIndex={-1} disabled>{disc}</button>
        : <span {...props} key={g.person.name}>{disc}</span>);
    });
    return out;
  }

  return (
    <div ref={root} role="group" aria-label={name}
      className={`dl-avatar-group ${className}`.trim()}
      style={{ "--dl-avatar-group-size": `${size}px`, gridTemplateColumns: cols > 1 ? `repeat(${cols - 1}, ${step}px) ${size}px` : `${size}px`, ...style } as CSSProperties}
      data-open={over || inside ? "" : undefined}
      onPointerEnter={() => setOver(true)}
      onPointerMove={hover}
      onPointerDown={hover}
      onPointerLeave={() => { setOver(false); setActive(-1); setHidden(false); }}
      onFocus={() => setInside(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) { setInside(false); setActive(-1); setHidden(false); } }}
      onKeyDown={onKeyDown}>
      {withLeavers(order.map((i) => face(i, i === shown.length && folds ? null : shown[i])))}
    </div>
  );
}
