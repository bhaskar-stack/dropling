"use client";

/* Live demos for Rating: scores people give, where the fill growing star by
   star makes a five feel like more than a two. */

import { useId, useState } from "react";
import { Rating } from "../../../components/rating/rating";
import { DemoStage } from "../_shell/demo-stage";

const WORDS = ["Not rated yet", "Didn't like it", "It was okay", "Good", "Really good", "Loved it"];

/* a recipe review: the words follow the score */
function Recipe() {
  const heading = useId();
  const [score, setScore] = useState(0);
  return (
    <div className="flex flex-col items-center gap-2.5">
      <span id={heading} className="font-semibold">How was the lemon tart?</span>
      <Rating aria-labelledby={heading} value={score} onValueChange={setScore} clearable name="tart" />
      <span className="h-5 text-sm text-muted">{WORDS[score]}</span>
    </div>
  );
}

/* the hero: a recipe review */
export function Hero() {
  return <Recipe />;
}

/* ten points: a long jump is a long run, filling star after star on the way */
function Ten() {
  const heading = useId();
  const [score, setScore] = useState(3);
  return (
    <div className="flex flex-col items-center gap-2.5">
      <span id={heading} className="font-semibold">How likely are you to recommend us?</span>
      <Rating aria-labelledby={heading} max={10} value={score} onValueChange={setScore}
        getLabel={(v, n) => `${v} out of ${n}`} />
      <span className="text-sm text-muted tabular-nums">{score} / 10</span>
    </div>
  );
}

/* several in a form: each its own group, each its own tab stop */
function Review() {
  const ids = [useId(), useId(), useId()];
  return (
    <div className="grid w-72 grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1.5">
      {["Food", "Service", "Value"].map((label, i) => (
        <div key={label} className="contents">
          <span id={ids[i]} className="text-sm font-medium">{label}</span>
          <Rating aria-labelledby={ids[i]} defaultValue={[4, 5, 3][i]} />
        </div>
      ))}
    </div>
  );
}

export function Demos() {
  return (
    <DemoStage scenes={[
      { name: "Recipe", note: "Tap a star and the top star travels to it, filling the ones it passes. Tap the same star again to clear it.", demo: <Recipe /> },
      { name: "Ten", note: "Out of ten: a long jump stretches and snaps past each star on the way.", demo: <Ten /> },
      { name: "Review", note: "Several ratings in a form, each one its own Tab stop.", demo: <Review /> },
      { name: "Disabled", note: "Shows the score; can't be changed or focused.", demo: <Rating aria-label="Average rating" defaultValue={4} disabled /> },
    ]} />
  );
}
