"use client";

/*
  Tag Input, the React shell. A field of tags with a text input at the end:
  type, press Enter (or a comma) and the words become a tag; Backspace in an
  empty field takes the last tag back into the text to be edited; each tag's
  × removes it. A pasted list becomes several tags at once. The ink under the
  tags and the gliding are the engine's (engines/tag-input.js).
*/

import { useEffect, useId, useLayoutEffect, useRef, useState, type ClipboardEvent, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { mount } from "../../core/mount.js";
import { tagInput } from "../../engines/tag-input.js";
import "./tag-input.css";

export interface TagInputProps {
  /** Controlled value: the tags, in order. Pair with onValueChange. */
  value?: string[];
  /** Starting tags when uncontrolled. */
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  placeholder?: string;
  /** The most tags it takes; past it, the field stops taking new ones. */
  max?: number;
  /** Tidy or refuse a tag before it's added: return the tag to add, or null to refuse it. */
  normalize?: (tag: string) => string | null;
  disabled?: boolean;
  /** Submits each tag under this name with a form. */
  name?: string;
  id?: string;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
}

const PREFIX = "dl-tag-input";
const SPLIT = /[,\n]+/;

const Cross = () => (
  <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
    <path d="M2.5 2.5l5 5M7.5 2.5l-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/* the centre of the text in an input, in its parent's px: where a new tag buds from, or a melted one goes into */
let ruler: CanvasRenderingContext2D | null = null;
function textCentre(input: HTMLInputElement, text: string) {
  const cs = getComputedStyle(input);
  ruler ??= document.createElement("canvas").getContext("2d");
  if (ruler) ruler.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const w = Math.min(input.clientWidth, ruler?.measureText(text).width ?? 0);
  return { x: input.offsetLeft + parseFloat(cs.paddingLeft) + w / 2, y: input.offsetTop + input.offsetHeight / 2 };
}

export function TagInput({
  value, defaultValue = [], onValueChange, placeholder, max = Infinity, normalize = (t) => t, disabled = false, name, id,
  className = "", style, ...aria
}: TagInputProps) {
  const [inner, setInner] = useState(defaultValue);
  const tags = value ?? inner;
  const [text, setText] = useState("");
  const [said, setSaid] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const api = useRef<ReturnType<typeof tagInput> | null>(null);
  const hint = useRef<{ budFrom?: { x: number; y: number }; melt?: boolean }>({});
  const hintId = useId();

  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, tagInput, { tag: `.${PREFIX}-tag`, field: `.${PREFIX}-input`, prefix: PREFIX });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, []);
  /* after the tags change, before the paint: the engine measures the new layout and glides everything there */
  const key = tags.join("\u0000");
  useLayoutEffect(() => {
    const { budFrom, melt } = hint.current;
    hint.current = {};
    const meltInto = melt && field.current ? textCentre(field.current, field.current.value) : undefined;
    api.current?.sync({ budFrom, meltInto });
  }, [key]);

  const commit = (next: string[]) => {
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  };
  const find = (t: string) => tags.findIndex((x) => x.toLowerCase() === t.toLowerCase());
  const pop = (i: number) => api.current?.pop(root.current?.querySelectorAll<HTMLElement>(`.${PREFIX}-tag`)[i] ?? null);

  /* turn typed or pasted words into tags; one that's there already pops instead of doubling */
  const add = (raw: string) => {
    const next = [...tags], added: string[] = [];
    for (const part of raw.split(SPLIT)) {
      const t = normalize(part.trim());
      if (!t) continue;
      const at = next.findIndex((x) => x.toLowerCase() === t.toLowerCase());
      if (at >= 0) { if (at < tags.length) pop(at); continue; }
      if (next.length >= max) break;
      next.push(t);
      added.push(t);
    }
    if (!added.length) return false;
    if (field.current) hint.current.budFrom = textCentre(field.current, text);
    commit(next);
    setSaid(`Added ${added.join(", ")}`);
    return true;
  };
  const remove = (i: number, melt = false) => {
    hint.current.melt = melt;
    const gone = tags[i];
    commit(tags.filter((_, j) => j !== i));
    setSaid(`Removed ${gone}`);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === "Enter" || e.key === ",") && text.trim()) {
      e.preventDefault();
      if (add(text) || find(text.trim()) >= 0) setText("");
    } else if (e.key === "Enter") {
      e.preventDefault();
    } else if (e.key === "Backspace" && !text && tags.length && e.currentTarget.selectionStart === 0) {
      // the last tag goes back into the text, to be edited
      e.preventDefault();
      setText(tags[tags.length - 1]);
      remove(tags.length - 1, true);
    }
  };
  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text");
    if (!SPLIT.test(pasted)) return;
    e.preventDefault();
    add(text + pasted);
    setText("");
  };
  /* a press on the field's empty space puts the caret in the text */
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget && !disabled) { e.preventDefault(); field.current?.focus(); }
  };

  const full = tags.length >= max;
  return (
    <div ref={root} className={`${PREFIX} ${className}`.trim()} style={style} data-disabled={disabled ? "" : undefined} onPointerDown={onPointerDown}>
      <svg className={`${PREFIX}-goo`} aria-hidden="true"><g /></svg>
      <ul className={`${PREFIX}-tags`} aria-label="Tags">
        {tags.map((t, i) => (
          <li key={t} className={`${PREFIX}-tag`} data-key={t}>
            <span className={`${PREFIX}-label`}>{t}</span>
            <button type="button" className={`${PREFIX}-remove`} aria-label={`Remove ${t}`} disabled={disabled}
              onClick={() => { remove(i); field.current?.focus(); }}>
              <Cross />
            </button>
          </li>
        ))}
      </ul>
      <input ref={field} id={id} className={`${PREFIX}-input`} value={text} placeholder={tags.length ? undefined : placeholder}
        disabled={disabled || full} enterKeyHint="enter" autoComplete="off"
        onChange={(e) => {
          const v = e.target.value;
          // a comma typed in the middle of a phone keyboard's word still makes a tag
          if (v.includes(",")) { add(v); setText(""); } else setText(v);
        }}
        onKeyDown={onKeyDown} onPaste={onPaste} {...aria}
        aria-describedby={[aria["aria-describedby"], hintId].filter(Boolean).join(" ")} />
      <span id={hintId} className={`${PREFIX}-sr`}>Press Enter or comma to add a tag, Backspace to edit the last one.</span>
      <span className={`${PREFIX}-sr`} aria-live="polite">{said}</span>
      {name && tags.map((t) => <input key={t} type="hidden" name={name} value={t} />)}
    </div>
  );
}
