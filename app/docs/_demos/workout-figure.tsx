"use client";

/*
  The workout card's figure: a little body of goo doing the exercise on the
  page. It's built on the kit's goo body (core/body.js): circles at the joints
  and beads along the bones, through the goo filter, so the limbs are soft and
  the joins melt, and it reads as the kit's own character rather than a drawn
  icon. The moves themselves are data, in workout-moves.ts.

  It's drawn in flat tints of the accent, nearer is stronger: the far arm and
  leg palest, behind; the trunk, head and near leg a step up; the near arm
  stronger again, so it reads where it crosses the trunk. The muscles the move
  works sit inside their limbs in solid accent and swell as the rep gets hard,
  so the figure shows where the exercise hits by what its goo does; a legend in
  the corner names them.

  Each exercise loops its rep between two key poses. Paging, the figure flows
  out of the rep it's in into the next exercise: the further the parts have to
  travel, the more it melts on the way, so a squat melts into a lunge and then
  slumps down into one blob that unfolds onto its back for the bridge. The
  worked muscles melt away as it goes and well up again in their new place.

  It only moves while it's on screen. Under reduced motion it holds the pose
  that tells each move best and cuts between them. aria-hidden: the card's text
  names the exercise and the muscles; this only shows them.
*/

import { useEffect, useRef, useState } from "react";
import { body, skeleton, rhythm, morph, poseDistance, BODY } from "../../../core/body.js";
import { onFrame, spring, reduced } from "../../../core/spring.js";
import { ensureGooFilter, GOO } from "../../../core/filter.js";
import { BONES, RADII, LOOSE, JOINS, LAYERS, MOVES } from "./workout-moves";
import { gooSwap } from "./goo-text";

export type MoveName = keyof typeof MOVES;

const MORPH_MS = 780;
const FULL_MELT_PX = 30;    // parts moving this far on average melt all the way into one blob
const LEAST_MELT = 0.35;    // and even a small change melts a little, so it reads as goo changing shape
/* a worked muscle's size inside its limb: at ease, and at the hard point of the rep */
const MUSCLE_EASY = 0.58, MUSCLE_HARD = 0.86, MUSCLE_STILL = 0.74;
const MUSCLE_FEEL = { stiffness: 260, damping: 16 };   // swells with a little give, like a squeeze

/* the tints, nearer is stronger, all mixed into the colour of the card it's on so they stay flat */
const tint = (share: number) => `color-mix(in srgb, var(--dl-color-accent) ${share}%, var(--dl-color-ground, var(--site-color-surface)))`;
const INKS = {
  far: tint(18), trunk: tint(34), arm: tint(52), muscle: "var(--dl-color-accent)",
  weight: "color-mix(in srgb, var(--dl-color-fg) 72%, var(--dl-color-ground, var(--site-color-surface)))",   // a prop, so a neutral ink, not the body's
};

export function WorkoutFigure({ move, className = "" }: { move: MoveName; className?: string }) {
  const far = useRef<SVGGElement>(null), trunk = useRef<SVGGElement>(null), head = useRef<SVGGElement>(null), weight = useRef<SVGGElement>(null);
  const arm = useRef<SVGGElement>(null), muscle = useRef<SVGGElement>(null);
  const legend = useRef<HTMLSpanElement>(null);
  const api = useRef<((m: MoveName) => void) | null>(null);
  const [first] = useState(move);

  useEffect(() => {
    const layers = [far.current, trunk.current, head.current, weight.current, arm.current, muscle.current];
    if (layers.some((g) => !g)) return;
    const [farG, trunkG, headG, weightG, armG, muscleG] = layers as SVGGElement[];
    const filter = ensureGooFilter("demo-goo-body", GOO.body);
    layers.forEach((g) => g?.setAttribute("filter", filter));
    const bones = skeleton(BONES);
    const pose = (m: MoveName, key: 0 | 1) => bones.solve(MOVES[m].keys[key], { pin: MOVES[m].pin });

    const start = pose(first, 0);
    const fig = body(Object.fromEntries(Object.keys(BONES).map((n) => [n, {
      x: start[n][0], y: start[n][1], r: RADII[n], move: LOOSE.includes(n) ? BODY.loose : BODY.move,
    }])), { joins: JOINS });
    fig.set(start, { jump: true });

    const loop = (m: MoveName) => {
      const { keys, beats, still, pin } = MOVES[m];
      return rhythm(fig, { keys, beats, still, resolve: (p) => bones.solve(p, { pin }) });
    };
    let current = first, rep = loop(first), cancel = () => {}, moving = false, seen = true;
    /* the muscles' size follows the rep: easy at the first key, hardest at the second */
    const effort = spring(reduced() ? MUSCLE_STILL : MUSCLE_EASY, MUSCLE_FEEL);
    rep.play();
    const stopPaint = onFrame(() => {
      const hard = reduced() ? MUSCLE_STILL : MUSCLE_EASY + (MUSCLE_HARD - MUSCLE_EASY) * rep.share();
      if (!moving && Math.abs(effort.target - hard) > 1e-4) effort.set(hard);   // only on a change, so the loop can sleep
      fig.draw(farG, { pick: LAYERS.far });
      fig.draw(trunkG, { pick: LAYERS.trunk });
      fig.draw(headG, { pick: LAYERS.head });
      fig.draw(weightG, { pick: LAYERS.weight });
      fig.draw(armG, { pick: LAYERS.arm });
      fig.draw(muscleG, { pick: { ...MOVES[current].muscles, size: effort.x } });
    });

    /* off screen it holds still, so the page's frame loop can sleep */
    const watch = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (!seen) rep.pause();
      else if (!moving) rep.play();
    });
    if (farG.ownerSVGElement) watch.observe(farG.ownerSVGElement);

    api.current = (m) => {
      if (m === current) return;
      const was = current;
      current = m;
      rep.pause();
      cancel();
      if (legend.current && !reduced()) gooSwap(legend.current, MOVES[was].muscles.label);
      const to = pose(m, 0);
      const melt = Math.min(1, Math.max(LEAST_MELT, poseDistance(fig.targets(), to) / FULL_MELT_PX));
      moving = true;
      effort.jump(0);     // the old muscles melt with the body; the new ones well up once it lands
      cancel = morph(fig, to, {
        ms: MORPH_MS, melt,
        done: () => { moving = false; rep = loop(m); if (seen) rep.play(); },
      });
    };
    return () => { stopPaint(); cancel(); rep.pause(); watch.disconnect(); fig.detach(); api.current = null; };
    // made once; moves arrive through api.current
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { api.current?.(move); }, [move]);

  return (
    <div className={`relative ${className}`} aria-hidden="true">
      {/* the legend: the solid dot is the muscles' colour on the figure */}
      <span className="absolute left-0 top-0 flex items-center gap-1.5 text-xs text-muted">
        <span className="size-2 rounded-full" style={{ background: INKS.muscle }} />
        <span ref={legend} className="inline-grid [&>*]:[grid-area:1/1]"><span>{MOVES[move].muscles.label}</span></span>
      </span>
      <svg className="block size-full" viewBox="0 -15 320 121">
        <line x1={0} x2={320} y1={100} y2={100} className="stroke-fg/[0.16]" strokeWidth={1} />
        <g ref={far} style={{ color: INKS.far }} />
        <g ref={trunk} style={{ color: INKS.trunk }} />
        <g ref={head} style={{ color: INKS.trunk }} />
        <g ref={weight} style={{ color: INKS.weight }} />
        <g ref={arm} style={{ color: INKS.arm }} />
        <g ref={muscle} style={{ color: INKS.muscle }} />
      </svg>
    </div>
  );
}
