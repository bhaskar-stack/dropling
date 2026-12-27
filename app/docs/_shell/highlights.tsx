"use client";

/* The overview's cards: each component on its own, with nothing round it. The
   prices, headings and captions that make a scene of it are on its page; here
   they'd only be things to read before anything had been touched. */

import { useEffect, useRef, useState, type ComponentType, type CSSProperties } from "react";
import { AvatarGroup } from "../../../components/avatar-group/avatar-group";
import { ColourSwatches } from "../../../components/colour-swatches/colour-swatches";
import { Mascot, type MascotState } from "../../../components/mascot/mascot";
import { Orb, type OrbState } from "../../../components/orb/orb";
import { Persona, type PersonaState } from "../../../components/persona/persona";
import { Slider } from "../../../components/slider/slider";
import { SwipeToConfirm } from "../../../components/swipe-to-confirm/swipe-to-confirm";
import { reduced } from "../../../core/index.js";
import { Mixer } from "../_demos/dial";
import { Attachments } from "../_demos/file-upload";
import { Workout } from "../_demos/pagination-dots";
import { Files } from "../_demos/popover";
import { Shipping } from "../_demos/select";
import { Preferences } from "../_demos/switch";
import { Framed as Project } from "../_demos/tabs";
import { TEE } from "../_demos/colour-swatches";
import { useTee3D } from "../_demos/tee-3d";

/* one state after another while it's on screen, so what it does is seen without a picker. It holds still while
   it's pointed at, and for anyone who has asked for less motion. The landing and the overview both have these, so where
   one has got to is where the other carries on */
const last = new Map<readonly string[], number>();
function useTurns<S extends string>(states: readonly S[], ms: number, start = 0) {
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(() => last.get(states) ?? start);
  useEffect(() => {
    const el = box.current!;
    let seen = false;
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) setAt((n) => last.get(states) ?? n); });
    io.observe(el);
    const t = setInterval(() => {
      if (seen && !reduced() && !el.matches(":hover")) setAt((n) => { const next = (n + 1) % states.length; last.set(states, next); return next; });
    }, ms);
    return () => { io.disconnect(); clearInterval(t); };
  }, [states, ms]);
  return { box, state: states[at] };
}

const MOODS: MascotState[] = ["idle", "listening", "thinking", "speaking", "done", "sleeping"];
function Character() {
  const { box, state } = useTurns(MOODS, 4200);
  return <div ref={box} className="max-sm:[zoom:.7]"><Mascot state={state} size={360} /></div>;
}

const FACES: PersonaState[] = ["idle", "listening", "thinking", "speaking", "done"];
function Bust() {
  const { box, state } = useTurns(FACES, 5200, 1);
  return <div ref={box} className="max-sm:[zoom:.75]"><Persona state={state} size={360} /></div>;
}

const ORB_STATES: OrbState[] = ["listening", "thinking", "searching", "speaking", "done"];
const hum = () => { const t = performance.now() / 1000; return Math.max(0, Math.sin(t * 9.3)) ** 0.6 * (0.55 + 0.45 * Math.sin(t * 1.7)); };
function Flock() {
  const { box, state } = useTurns(ORB_STATES, 4600);
  return <div ref={box}><Orb material="swarm" state={state} level={state === "listening" || state === "speaking" ? hum : 0} size={136} /></div>;
}

function Volume() {
  return <div className="w-full max-w-72" style={{ "--dl-slider-width": "100%" } as CSSProperties}>
    <Slider aria-label="Volume" defaultValue={40} formatValue={(v) => `${v}%`} />
  </div>;
}

/* a scene in its own frame, as wide as the card lets it be and no wider than on its page. held: the height it starts at, for
   one that can get shorter: the room stays, so the page below doesn't move up as it does */
const framed = (Scene: ComponentType, held?: number) => function Shown() {
  return <div className="flex w-full items-start justify-center [&>*]:w-full [&>*]:max-w-96" style={{ minHeight: held }}><Scene /></div>;
};

/* swiped, it rests as done for a moment, then it's ready to be tried again */
function Swipe() {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(false), 2600);
    return () => clearTimeout(t);
  }, [done]);
  return <div className="w-full max-w-72"><SwipeToConfirm label="Swipe to pay" confirmedLabel="Paid" confirmed={done} onConfirm={() => setDone(true)} /></div>;
}

function Shirt() {
  const [pick, setPick] = useState("sage");
  const { target, art } = useTee3D("#8fa784", `T-shirt in ${pick}`);
  return (
    <div className="flex flex-col items-center gap-10">
      <div className="sm:[zoom:1.2]">{art}</div>
      <ColourSwatches aria-label="Colour" options={TEE} value={pick} onValueChange={setPick} pourInto={target} pourAt={[0.5, 0.42]} />
    </div>
  );
}

const TEAM = ["Ada", "Pip", "Max", "Quin", "Jo"].map((name) => ({ name }));

const SHOWN: Record<string, ComponentType> = {
  mascot: Character,
  swarm: Flock,
  slider: Volume,
  "file-upload": () => <Attachments bare />,
  "colour-swatches": Shirt,
  dial: Mixer,
  select: framed(Shipping),
  tabs: framed(Project),
  persona: Bust,
  popover: framed(Files, 392),
  "pagination-dots": framed(Workout),
  "swipe-to-confirm": Swipe,
  "avatar-group": () => <AvatarGroup people={TEAM} size={48} />,
  switch: framed(() => <Preferences size="sm" />),   // small, so in a card this size the words lead and not the switches
};

export function Highlight({ slug }: { slug: string }) {
  const Shown = SHOWN[slug];
  return <Shown />;
}
