"use client";

/* Live demos for Pagination Dots: carousels, where the dot stretching to the
   next page says which way you went and how far. */

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { PaginationDots } from "../../../components/pagination-dots/pagination-dots";
import { DemoStage } from "../_shell/demo-stage";
import { GooWipe } from "./goo-wipe";
import { reduced } from "../../../core/spring.js";

const Chevron = ({ back }: { back?: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d={back ? "M10 3.5 5.5 8l4.5 4.5" : "m6 3.5 4.5 4.5L6 12.5"} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const ARROW = "grid size-8 place-items-center rounded-full text-muted transition-colors hover:bg-fg/5 hover:text-fg disabled:opacity-30 disabled:hover:bg-transparent";

/* a card of slides with the dots and arrows under it; the dots and slides are linked as tabs and panels */
function Carousel({ label, slides, page, setPage, extra }: {
  label: string; slides: { title: string; body: string; sets?: number; each?: string; foot?: string }[]; page: number; setPage: (p: number) => void; extra?: ReactNode;
}) {
  const id = useId();
  /* the new card drifts in from the side you're heading, so the change reads as paging on or back. The text stays out
     of the goo (it would melt): the goo is the dot's */
  const was = useRef(page);
  useEffect(() => {
    const from = was.current;
    was.current = page;
    if (from === page || reduced()) return;
    document.getElementById(`${id}-${page}`)?.animate(
      [{ opacity: 0, translate: `${page > from ? 16 : -16}px 0` }, { opacity: 1, translate: "0 0" }],
      { duration: 260, easing: "cubic-bezier(.2, .7, .2, 1)" });
  }, [page, id]);
  return (
    <div className="flex w-80 flex-col gap-4" role="group" aria-roledescription="carousel" aria-label={label}>
      {slides.map((s, i) => (
        <div key={i} id={`${id}-${i}`} role="tabpanel" aria-label={`${i + 1} of ${slides.length}`} hidden={i !== page}
          className={`flex flex-col justify-center gap-1.5 rounded-2xl border border-line bg-surface px-5 ${s.sets ? "h-36" : "h-28"}`}>
          <span className="flex items-center justify-between gap-4">
            <span className="font-semibold">{s.title}</span>
            {s.sets && (
              /* the sets as a tally, one mark each, so the size of the exercise reads at a glance */
              <span className="flex items-center gap-2 text-sm">
                <span className="sr-only">{s.sets} sets of</span>
                <span className="flex gap-1" aria-hidden="true">
                  {Array.from({ length: s.sets }, (_, k) => <span key={k} className="h-3.5 w-1 rounded-full bg-fg/60" />)}
                </span>
                <span className="font-semibold tabular-nums">{s.each}</span>
              </span>
            )}
          </span>
          <span className="text-sm text-muted">{s.body}</span>
          {s.foot && <span className="mt-1.5 text-xs text-muted">{s.foot}</span>}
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

/* a workout, an exercise a page: you page on when you've done one, so the dots say how far through you are */
const WORKOUT = [
  { title: "Goblet squat", sets: 3, each: "12 reps", body: "Hold the weight at your chest and sit back until your thighs are level.", foot: "Rest 60 s" },
  { title: "Reverse lunge", sets: 3, each: "10 reps", body: "Step back and lower the back knee, then push up through the front heel.", foot: "Each leg · Rest 45 s" },
  { title: "Glute bridge", sets: 3, each: "15 reps", body: "Drive through your heels and squeeze at the top for a second.", foot: "Rest 45 s" },
  { title: "Plank", sets: 3, each: "40 s", body: "Keep a straight line from shoulders to heels, hips level.", foot: "Last one · Rest 30 s" },
];
function Workout() {
  const [page, setPage] = useState(0);
  return <Carousel label="Leg day" slides={WORKOUT} page={page} setPage={setPage} />;
}

/* the hero: a workout, an exercise a page */
export function Hero() {
  return <Workout />;
}

/* a photo gallery: the next photo pours in from the side the dot is heading,
   its front edge a row of goo drops (see goo-wipe.tsx). The photo frame is
   aria-hidden; each caption is the tab panel its dot points at, and carries
   the photo's description. */
const PHOTOS = [
  { file: "tram", place: "Tram 28", area: "Graça", by: "Aayush Gupta", id: "ljhCEaHYWJ8", alt: "A yellow tram on a narrow street of old buildings" },
  { file: "harbour", place: "Harbour at dawn", area: "Cais do Sodré", by: "Carlos Santos", id: "PEtSBWGEAfw", alt: "Small boats moored at a pier under a pink sunrise" },
  { file: "bookstall", place: "Flea market", area: "Santa Clara", by: "Bob van Aubel", id: "bNyjfOOonlM", alt: "A woman browsing an old bookstall at the market" },
  { file: "bridge", place: "The red bridge", area: "Alcântara", by: "Damian Kamp", id: "DSwxazIAayk", alt: "The 25 de Abril suspension bridge over the river" },
  { file: "castle", place: "Castle view", area: "Baixa", by: "Hongbin", id: "6I0wZxgAc3c", alt: "Terracotta rooftops with the castle on the hill behind" },
  { file: "viewpoint", place: "Viewpoint", area: "Santa Luzia", by: "Lisha Riabinina", id: "xmVC-K5U268", alt: "Rooftops down to the river, with a cruise ship moored" },
  { file: "belem", place: "Belém Tower", area: "Belém", by: "Lukas Bato", id: "djtkAFkVcjw", alt: "The stone Belém Tower standing in the water" },
  { file: "alfama", place: "Hillside houses", area: "Alfama", by: "Veronika Martinelli", id: "mR_AxcbVivg", alt: "White and ochre houses climbing the hill" },
];
function Gallery() {
  const id = useId();
  const [page, setPage] = useState(1);
  return (
    <div className="flex w-80 flex-col gap-3" role="group" aria-roledescription="carousel" aria-label="Lisbon photos">
      <div className="relative h-60 overflow-hidden rounded-2xl bg-surface">
        <GooWipe srcs={PHOTOS.map((p) => `/demos/lisbon/${p.file}.webp`)} page={page} className="absolute inset-0 size-full" />
        {/* under the caption: a frosted band that fades in from the bottom, then a light shade, so the text reads on any photo */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 backdrop-blur-md [mask-image:linear-gradient(to_top,black_40%,transparent)]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-black/55 via-black/20 to-transparent" />
        {PHOTOS.map((p, i) => (
          <div key={p.file} id={`${id}-${i}`} role="tabpanel" aria-label={`${p.place}, ${i + 1} of ${PHOTOS.length}`} hidden={i !== page}
            className="demo-caption-in absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 px-4 pb-3.5 text-white">
            <span role="img" aria-label={p.alt} className="sr-only" />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate text-[15px] font-semibold leading-5">{p.place}</span>
              <span className="truncate text-xs leading-4 text-white/80">{p.area}, Lisbon</span>
            </span>
            <a href={`https://unsplash.com/photos/${p.id}`} target="_blank" rel="noopener noreferrer"
              aria-label={`Photo by ${p.by} on Unsplash`}
              className="shrink-0 whitespace-nowrap text-[10px] leading-4 text-white/65 underline-offset-2 hover:text-white hover:underline">Photo: {p.by}</a>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <button type="button" className={ARROW} aria-label="Previous photo" disabled={page === 0} onClick={() => setPage(page - 1)}><Chevron back /></button>
        <PaginationDots aria-label="Photos" count={PHOTOS.length} value={page} onValueChange={setPage}
          getLabel={(p, n) => `${PHOTOS[p].place}, photo ${p + 1} of ${n}`} getControlsId={(p) => `${id}-${p}`} />
        <button type="button" className={ARROW} aria-label="Next photo" disabled={page === PHOTOS.length - 1} onClick={() => setPage(page + 1)}><Chevron /></button>
      </div>
    </div>
  );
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
      { name: "Workout", note: "An exercise a page: the dot stretches over and snaps. Try the arrows, or the arrow keys on the dots.", demo: <Workout /> },
      { name: "Gallery", note: "Eight photos: click a dot across the row and the dot leaves on a long neck while the next photo pours in.", demo: <Gallery /> },
      { name: "Autoplay", note: "Turns every few seconds; it waits while you hover or focus it, and Pause stops it.", demo: <Autoplay /> },
    ]} />
  );
}
