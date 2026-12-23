"use client";

/* The overview's cards: each component on its own, with nothing round it. The
   prices, headings and captions that make a scene of it are on its page; here
   they'd only be things to read before anything had been touched. */

import { useEffect, useRef, useState, type ComponentType, type CSSProperties } from "react";
import { Camera01Icon, Location01Icon, Mic01Icon, Note01Icon } from "@hugeicons/core-free-icons";
import { ActionButton } from "../../../components/action-button/action-button";
import { AvatarGroup } from "../../../components/avatar-group/avatar-group";
import { ColourSwatches } from "../../../components/colour-swatches/colour-swatches";
import { GroupSelect } from "../../../components/group-select/group-select";
import { Mascot, type MascotState } from "../../../components/mascot/mascot";
import { Orb, type OrbMaterial, type OrbState } from "../../../components/orb/orb";
import { Persona, type PersonaState } from "../../../components/persona/persona";
import { Slider } from "../../../components/slider/slider";
import { Stepper } from "../../../components/stepper/stepper";
import { SwipeToConfirm } from "../../../components/swipe-to-confirm/swipe-to-confirm";
import { reduced } from "../../../core/index.js";
import { Mixer } from "../_demos/dial";
import { SEATS, SEAT_ROWS } from "../_demos/group-select";
import { Photos } from "../_demos/delete-items";
import { Workout } from "../_demos/pagination-dots";
import { Files } from "../_demos/popover";
import { SharedDoc } from "../_demos/toast-stack";
import { PERSON } from "../_demos/stepper";
import { TEE } from "../_demos/colour-swatches";
import { useTee3D } from "../_demos/tee-3d";

/* one state after another while it's on screen, so what it does is seen without a picker. It holds still while
   it's pointed at, and for anyone who has asked for less motion */
function useTurns<S extends string>(states: readonly S[], ms: number, start = 0) {
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(start);
  useEffect(() => {
    const el = box.current!;
    let seen = false;
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
    io.observe(el);
    const t = setInterval(() => {
      if (seen && !reduced() && !el.matches(":hover")) setAt((n) => (n + 1) % states.length);
    }, ms);
    return () => { io.disconnect(); clearInterval(t); };
  }, [states, ms]);
  return { box, state: states[at] };
}

const MOODS: MascotState[] = ["idle", "listening", "thinking", "speaking", "done", "sleeping"];
function Character() {
  const { box, state } = useTurns(MOODS, 4200);
  return <div ref={box} className="max-sm:[zoom:.78]"><Mascot state={state} size={320} /></div>;
}

const FACES: PersonaState[] = ["idle", "listening", "thinking", "speaking", "done"];
function Bust() {
  const { box, state } = useTurns(FACES, 5200, 1);
  return <div ref={box}><Persona state={state} size={320} /></div>;
}

const ORB_STATES: OrbState[] = ["listening", "thinking", "searching", "speaking", "done"];
const hum = () => { const t = performance.now() / 1000; return Math.max(0, Math.sin(t * 9.3)) ** 0.6 * (0.55 + 0.45 * Math.sin(t * 1.7)); };
const orb = (material: OrbMaterial, start: number) => function Shown() {
  const { box, state } = useTurns(ORB_STATES, 4600, start);
  return <div ref={box}><Orb material={material} state={state} level={state === "listening" || state === "speaking" ? hum : 0} size={168} /></div>;
};

function Volume() {
  return <div className="w-full max-w-md" style={{ "--gk-slider-width": "100%" } as CSSProperties}>
    <Slider aria-label="Volume" defaultValue={40} formatValue={(v) => `${v}%`} />
  </div>;
}

/* a scene in its own frame, as wide as the card lets it be and no wider than on its page */
const framed = (Scene: ComponentType) => function Shown() {
  return <div className="flex w-full justify-center [&>*]:w-full [&>*]:max-w-96"><Scene /></div>;
};

function Shirt() {
  const [pick, setPick] = useState("sage");
  const { target, art } = useTee3D("#8fa784", `T-shirt in ${pick}`);
  return (
    <div className="flex flex-col items-center gap-8">
      {art}
      <ColourSwatches aria-label="Colour" options={TEE} value={pick} onValueChange={setPick} pourInto={target} pourAt={[0.5, 0.42]} />
    </div>
  );
}

const TEAM = ["Ada", "Pip", "Max", "Quin", "Jo"].map((name) => ({ name }));
const ENTRIES = [["Photo", Camera01Icon], ["Note", Note01Icon], ["Voice", Mic01Icon], ["Check in", Location01Icon]] as const;

function Table() {
  const [guests, setGuests] = useState(3);
  return <Stepper aria-label="Guests" min={1} max={8} value={guests} onValueChange={setGuests} unitLayout="ring" unitIcon={PERSON} showSlots
    getAriaValueText={(n) => `${n} ${n === 1 ? "guest" : "guests"}`} />;
}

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

const SHOWN: Record<string, ComponentType> = {
  mascot: Character,
  swarm: orb("swarm", 0),
  spike: orb("spike", 1),
  slider: Volume,
  "delete-items": () => <Photos bare />,
  "pagination-dots": framed(Workout),
  popover: framed(Files),
  "toast-stack": framed(SharedDoc),
  "colour-swatches": Shirt,
  "avatar-group": () => <AvatarGroup people={TEAM} size={48} />,
  taffy: orb("taffy", 2),
  dial: Mixer,
  "swipe-to-confirm": Swipe,
  stepper: Table,
  persona: Bust,
  glaze: orb("glaze", 3),
  "group-select": () => <GroupSelect aria-label="Seats" rows={SEATS} rowLabels={SEAT_ROWS} size={3} defaultValue="E4"
    className="max-sm:[--gk-group-select-seat:24px]! max-sm:[&_.gk-group-select-row]:gap-[3px]!" />,
  "action-button": () => <ActionButton label="New entry" spread={180} className="mt-20"
    actions={ENTRIES.map(([label, icon]) => ({ label, icon }))} />,
};

export function Highlight({ slug }: { slug: string }) {
  const Shown = SHOWN[slug];
  return <Shown />;
}
