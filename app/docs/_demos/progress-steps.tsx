"use client";

/* Live demos for Progress Steps, each moved by something different: a checkout
   you step through and back by hand, a deploy that runs on its own with the
   work creeping the bar between steps, and a recipe whose steps follow your
   reading as you scroll it. */

import { useEffect, useRef, useState } from "react";
import { ProgressSteps } from "../../../components/progress-steps/progress-steps";
import { DemoStage } from "../_shell/demo-stage";
import { DemoFrame } from "../_shell/demo-frame";

const PRIMARY = "h-8 rounded-lg bg-fg px-3 text-sm font-medium text-bg hover:opacity-90 disabled:opacity-40";
const QUIET = "h-8 rounded-lg border border-[color:var(--gk-color-edge)] px-3 text-sm hover:bg-fg/5 disabled:opacity-40 disabled:hover:bg-transparent";

/* by hand: Continue pours the bar on, Back draws it in, and a finished step takes you back to it */
const CHECKOUT = [{ label: "Cart" }, { label: "Shipping" }, { label: "Payment" }, { label: "Review" }];
const ASKS = ["Two items, €86", "Where should it go?", "How would you like to pay?", "Check it over and place the order"];

function Checkout({ framed = true }: { framed?: boolean }) {
  const [step, setStep] = useState(1);
  const done = step === CHECKOUT.length;
  const body = (
    <>
      <ProgressSteps aria-label="Checkout" steps={CHECKOUT} value={step} onStepSelect={setStep} />
      <p className="min-h-5 text-center text-sm text-muted" aria-live="polite">{done ? "Order placed. A receipt is on its way." : ASKS[step]}</p>
      <div className="flex justify-between gap-2">
        <button type="button" className={QUIET} disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>Back</button>
        <button type="button" className={PRIMARY} onClick={() => setStep((s) => (s >= CHECKOUT.length ? 0 : s + 1))}>
          {done ? "New order" : step === CHECKOUT.length - 1 ? "Place order" : "Continue"}
        </button>
      </div>
    </>
  );
  if (!framed) return <div className="flex w-80 flex-col gap-5">{body}</div>;
  return <DemoFrame heading="Checkout" status={done ? "Order placed" : `Step ${step + 1} of ${CHECKOUT.length}`} className="w-[22rem]">{body}</DemoFrame>;
}

/* on its own: the work in each step creeps the bar towards it, and it gulps the node as the step finishes */
const DEPLOY = [{ label: "Queued" }, { label: "Build" }, { label: "Test" }, { label: "Deploy" }];
const DEPLOY_STEP_MS = 2400;
const DEPLOY_TICK_MS = 80;

function Deploy() {
  const [t, setT] = useState(1);              // how much is done, in steps: 1.4 is two-fifths into Build
  const [paused, setPaused] = useState(false);
  const end = DEPLOY.length;
  const live = t >= end;
  useEffect(() => {
    if (paused || live) return;
    const timer = setInterval(() => setT((v) => Math.min(end, +(v + DEPLOY_TICK_MS / DEPLOY_STEP_MS).toFixed(4))), DEPLOY_TICK_MS);
    return () => clearInterval(timer);
  }, [paused, live, end]);
  const step = Math.floor(t), part = t - step;
  return (
    <DemoFrame heading="main · 4f2a91c" status={live ? "Live" : `${DEPLOY[step].label} ${Math.round(part * 100)}%`} className="w-[22rem]">
      <ProgressSteps aria-label="Deploy" steps={DEPLOY} value={step} progress={part} />
      <p className="sr-only" aria-live="polite">{live ? "Deployed" : `${DEPLOY[step].label} running`}</p>
      <div className="flex justify-between gap-2">
        <button type="button" className={QUIET} disabled={live} onClick={() => setPaused((p) => !p)}>{paused ? "Resume" : "Pause"}</button>
        <button type="button" className={PRIMARY} disabled={!live} onClick={() => { setT(1); setPaused(false); }}>Run again</button>
      </div>
    </DemoFrame>
  );
}

/* by reading: scroll the method and the steps follow, the bar creeping down as you read each part */
const RECIPE = [
  { label: "Gather", text: "Two lemons, 200g spaghetti, 60g butter, a handful of parmesan, black pepper and a pinch of salt for the water." },
  { label: "Zest", text: "Zest both lemons finely, then squeeze one. Grate the parmesan and keep a little back for the top." },
  { label: "Boil", text: "Salt the water well and cook the pasta a minute short of the packet. Save a cup of the water before you drain it." },
  { label: "Toss", text: "Melt the butter with the zest, add the pasta and a splash of the water, then the cheese and juice. Toss until glossy." },
  { label: "Serve", text: "Pepper, the last of the cheese, and eat it straight away while it's loose and shiny." },
];

function Recipe() {
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState({ step: 0, part: 0 });
  /* the reading line travels from the top of the box to its bottom as you scroll, so the first part starts at the
     top and the last one finishes exactly at the end; the part it's in is the step you're on, and how far down that
     part it is, the progress */
  const read = () => {
    const b = box.current;
    if (!b) return;
    const room = b.scrollHeight - b.clientHeight;
    const line = room > 0 ? b.scrollTop + b.clientHeight * (b.scrollTop / room) : 0;
    const parts = [...b.querySelectorAll<HTMLElement>("[data-part]")];
    let step = 0;
    parts.forEach((p, i) => { if (p.offsetTop <= line) step = i; });
    const p = parts[step];
    const part = Math.max(0, Math.min(1, (line - p.offsetTop) / p.offsetHeight));
    setAt(step === parts.length - 1 && part > 0.98 ? { step: parts.length, part: 0 } : { step, part });
  };
  return (
    <DemoFrame heading="Lemon spaghetti" status={at.step === RECIPE.length ? "Done" : `${at.step + 1} of ${RECIPE.length}`} className="w-[24rem]">
      <div className="flex gap-4">
        <ProgressSteps aria-label="Method" orientation="vertical" steps={RECIPE.map((r) => ({ label: r.label }))} value={at.step} progress={at.part} className="w-24 shrink-0" />
        <div ref={box} onScroll={read} tabIndex={0} role="region" aria-label="Method" className="relative h-60 flex-1 overflow-y-auto overscroll-contain pr-1 text-sm leading-relaxed outline-none">
          {RECIPE.map((r, i) => (
            <section key={r.label} data-part className="pb-5 last:pb-0">
              <h3 className="mb-1 font-medium">{i + 1}. {r.label}</h3>
              <p className="text-muted">{r.text}</p>
            </section>
          ))}
        </div>
      </div>
    </DemoFrame>
  );
}

export function Hero() {
  return <Checkout framed={false} />;
}

export function Demos() {
  return (
    <DemoStage
      scenes={[
        { name: "Checkout", note: "By hand: Continue pours the bar on and it swallows the step you finished. Back draws it in, and a finished step takes you back to it.", demo: <Checkout /> },
        { name: "Deploy", note: "On its own: the work creeps the bar towards each step (progress), and it gulps the node as the step finishes. Pause holds it.", demo: <Deploy /> },
        { name: "Recipe", note: "By reading: scroll the method and the steps follow down the column, the bar creeping as you read each part.", demo: <Recipe /> },
      ]}
    />
  );
}
