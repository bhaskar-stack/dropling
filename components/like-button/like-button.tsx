"use client";

/*
  Like Button, the React shell. A toggle button, with everyone's likes beside
  the heart if you give it a count. React has the like, the number and the
  ARIA; the heart waking up and throwing the drop is the engine's
  (engines/like-button.js).

  The like is yours the moment you press, and that's what's read out and
  reported. The number on screen waits for the drop to reach it.
*/

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { mount } from "../../core/mount.js";
import { WALL, heart, likeButton, sparklesFor } from "../../engines/like-button.js";
import "./like-button.css";

export interface LikeButtonProps {
  /** Whether you like it, controlled. Pair it with onLikedChange. */
  liked?: boolean;
  /** Whether you like it to start with, when uncontrolled. */
  defaultLiked?: boolean;
  onLikedChange?: (liked: boolean) => void;
  /** Everyone else's likes. Yours is added to it. Leave it out for a heart on its own. */
  count?: number;
  /** How the number is written. */
  format?: (total: number) => string;
  /** The heart's width, px. The number is written to match. */
  size?: number;
  /** How much it sparkles when you like. Left out, it goes by the size: none under 20px, a few, and many from 64px. */
  sparkles?: "none" | "few" | "many";
  disabled?: boolean;
  id?: string;
  className?: string;
  style?: CSSProperties;
  /** Names the button: what it is you're liking ("Like Jonas's photo"). */
  "aria-label"?: string;
}

const PREFIX = "dl-like-button";
const HEART = heart();
const plain = (n: number) => n.toLocaleString("en-US");

export function LikeButton({
  liked, defaultLiked = false, onLikedChange, count, format = plain, size = 22, sparkles = sparklesFor(size), disabled = false,
  id, className = "", style, "aria-label": ariaLabel = "Like",
}: LikeButtonProps) {
  const [inner, setInner] = useState(defaultLiked);
  const on = liked === undefined ? inner : liked;
  const [there, setThere] = useState(on);        // the drop has reached the number
  const root = useRef<HTMLButtonElement>(null);
  const api = useRef<ReturnType<typeof likeButton> | null>(null);
  const clip = useId();
  const total = count === undefined ? undefined : count + (on ? 1 : 0);
  const says = count === undefined ? "" : format(count + (on ? 1 : 0));

  const first = useRef(on);
  useEffect(() => {
    const { api: engine, unmount } = mount(root.current!, likeButton, { prefix: PREFIX, liked: first.current, onArrive: setThere });
    api.current = engine;
    return () => { unmount(); api.current = null; };
  }, []);
  useEffect(() => { first.current = on; api.current?.set(on, says); }, [on, says]);

  return (
    <button ref={root} type="button" id={id} className={`${PREFIX} ${className}`.trim()} disabled={disabled}
      style={{ ...style, ["--dl-like-button-size" as string]: `${size}px` }}
      aria-pressed={on} aria-label={total === undefined ? ariaLabel : `${ariaLabel}, ${total.toLocaleString("en-US")} ${total === 1 ? "like" : "likes"}`}
      data-liked={on ? "" : undefined} data-sparkles={sparkles}
      onClick={() => { if (liked === undefined) setInner(!on); onLikedChange?.(!on); }}>
      <svg className={`${PREFIX}-art`} viewBox="0 0 24 24" aria-hidden="true">
        <clipPath id={clip}><path className={`${PREFIX}-edge`} d={HEART} /></clipPath>
        <path className={`${PREFIX}-sparks`} />
        <g className={`${PREFIX}-goo`} display="none"><circle /><line strokeLinecap="round" /><circle /><rect /></g>
        <g className={`${PREFIX}-body`}>
          <path className={`${PREFIX}-wall`} d={HEART} clipPath={`url(#${clip})`} strokeWidth={WALL * 2} />
          <g className={`${PREFIX}-face`} display="none"><rect /><rect /><path fill="none" strokeWidth="1.15" strokeLinecap="round" /></g>
        </g>
      </svg>
      {count !== undefined && <span className={`${PREFIX}-count`} aria-hidden="true">{format(count + (there ? 1 : 0))}</span>}
    </button>
  );
}
