"use client";

/* Live demos for Pagination Dots: carousels, where the dot stretching to the
   next page says which way you went and how far. */

import { useEffect, useId, useState, type ReactNode } from "react";
import { PaginationDots } from "../../../components/pagination-dots/pagination-dots";
import { DemoStage } from "../_shell/demo-stage";
import { GooWipe } from "./goo-wipe";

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
      { name: "Onboarding", note: "A page at a time, the dot stretches over and snaps. Try the arrows, or the arrow keys on the dots.", demo: <Onboarding /> },
      { name: "Gallery", note: "Eight photos: click a dot across the row and the dot leaves on a long neck while the next photo pours in.", demo: <Gallery /> },
      { name: "Autoplay", note: "Turns every few seconds; it waits while you hover or focus it, and Pause stops it.", demo: <Autoplay /> },
    ]} />
  );
}
