"use client";

/* Live demos for Pagination Dots: carousels, where the dot stretching to the
   next page says which way you went and how far. */

import { useEffect, useId, useState, type ReactNode } from "react";
import { PaginationDots } from "../../../components/pagination-dots/pagination-dots";
import { DemoStage } from "../_shell/demo-stage";

const Chevron = ({ back }: { back?: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d={back ? "M10 3.5 5.5 8l4.5 4.5" : "m6 3.5 4.5 4.5L6 12.5"} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const ARROW = "grid size-8 place-items-center rounded-full text-muted transition-colors hover:bg-fg/5 hover:text-fg disabled:opacity-30 disabled:hover:bg-transparent";

/* a card of slides with the dots and arrows under it; the dots and slides are linked as tabs and panels */
function Carousel({ label, slides, page, setPage, extra }: {
  label: string; slides: { title: string; body: string }[]; page: number; setPage: (p: number) => void; extra?: ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex w-80 flex-col gap-4" role="group" aria-roledescription="carousel" aria-label={label}>
      {slides.map((s, i) => (
        <div key={i} id={`${id}-${i}`} role="tabpanel" aria-label={`${i + 1} of ${slides.length}`} hidden={i !== page}
          className="flex h-28 flex-col justify-center gap-1.5 rounded-2xl border border-line bg-surface px-5">
          <span className="font-semibold">{s.title}</span>
          <span className="text-sm text-muted">{s.body}</span>
        </div>
      ))}
      <div className="flex items-center justify-between">
        <button type="button" className={ARROW} aria-label="Previous" disabled={page === 0} onClick={() => setPage(page - 1)}><Chevron back /></button>
        <PaginationDots aria-label={`${label} pages`} count={slides.length} value={page} onValueChange={setPage}
          getLabel={(p, n) => `Slide ${p + 1} of ${n}`} getControlsId={(p) => `${id}-${p}`} />
        <button type="button" className={ARROW} aria-label="Next" disabled={page === slides.length - 1} onClick={() => setPage(page + 1)}><Chevron /></button>
      </div>
      {extra}
    </div>
  );
}

const ONBOARDING = [
  { title: "Make a space", body: "Start a space for each project and invite the people on it." },
  { title: "Drop things in", body: "Files, links and notes all live in the same place." },
  { title: "Keep it moving", body: "Turn any note into a task and give it a date." },
  { title: "You're set", body: "Everything you add is searchable from day one." },
];
function Onboarding() {
  const [page, setPage] = useState(0);
  return <Carousel label="Getting started" slides={ONBOARDING} page={page} setPage={setPage} />;
}

/* the hero: an onboarding card */
export function Hero() {
  return <Onboarding />;
}

const PHOTOS = ["Harbour at dawn", "Market street", "Old bridge", "Rooftops", "Tram depot", "Night ferry", "Hill garden", "Lighthouse"]
  .map((title, i) => ({ title, body: `Photo ${i + 1} of 8 · Lisbon` }));
function Gallery() {
  const [page, setPage] = useState(1);
  return <Carousel label="Photos" slides={PHOTOS} page={page} setPage={setPage} />;
}

/* turning on its own: pauses on hover or focus, and has its own pause button */
const TIPS = [
  { title: "Press / to search", body: "From anywhere in the app." },
  { title: "Drag to reorder", body: "Lists keep the order you give them." },
  { title: "Star what matters", body: "Starred items stay at the top." },
];
function Autoplay() {
  const [page, setPage] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (!playing || held) return;
    const t = setInterval(() => setPage((p) => (p + 1) % TIPS.length), 2400);
    return () => clearInterval(t);
  }, [playing, held]);
  return (
    <div onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <Carousel label="Tips" slides={TIPS} page={page} setPage={setPage} extra={
        <button type="button" onClick={() => setPlaying((p) => !p)} aria-pressed={!playing}
          className="self-center text-sm text-muted underline-offset-2 hover:underline">{playing ? "Pause" : "Play"}</button>
      } />
    </div>
  );
}

export function Demos() {
  return (
    <DemoStage scenes={[
      { name: "Onboarding", note: "A page at a time, the dot stretches over and snaps. Try the arrows, or the arrow keys on the dots.", demo: <Onboarding /> },
      { name: "Gallery", note: "Eight pages: click a dot across the row and the dot leaves on a long neck.", demo: <Gallery /> },
      { name: "Autoplay", note: "Turns every few seconds; it waits while you hover or focus it, and Pause stops it.", demo: <Autoplay /> },
    ]} />
  );
}
