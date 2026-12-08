"use client";

/* Live demos for Swipe to Confirm: actions worth a deliberate gesture, a
   payment, a door, a deletion, each with a way back so it can be tried again. */

import { useEffect, useState } from "react";
import { SwipeToConfirm } from "../../../components/swipe-to-confirm/swipe-to-confirm";
import { DemoStage } from "../_shell/demo-stage";

const LINK = "text-sm text-muted underline-offset-2 hover:text-fg hover:underline";

/* a train ticket at checkout */
function Pay() {
  const [paid, setPaid] = useState(false);
  return (
    <div className="flex w-80 flex-col gap-4">
      <div className="flex items-end justify-between gap-4">
        <span className="flex flex-col">
          <b className="font-semibold">Lisbon → Porto</b>
          <span className="text-xs text-muted">Tomorrow, 08:39 · 1 adult</span>
        </span>
        <b className="font-semibold tabular-nums">€24.90</b>
      </div>
      <SwipeToConfirm label="Swipe to pay €24.90" confirmedLabel="Paid" confirmed={paid} onConfirm={() => setPaid(true)} />
      <button type="button" className={`${LINK} self-center ${paid ? "" : "invisible"}`} onClick={() => setPaid(false)}>Book another</button>
    </div>
  );
}

/* the hero: the checkout */
export function Hero() {
  return <Pay />;
}

/* a door that locks itself again: the thumb buds back out of the end */
function Door() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => setOpen(false), 3000);
    return () => clearTimeout(t);
  }, [open]);
  return (
    <div className="flex w-80 flex-col gap-4">
      <div className="flex items-center justify-between">
        <b className="font-semibold">Front door</b>
        <span className="text-sm text-muted">{open ? "Unlocked · locks again in 3 s" : "Locked"}</span>
      </div>
      <SwipeToConfirm label="Swipe to unlock" confirmedLabel="Unlocked" confirmed={open} onConfirm={() => setOpen(true)} />
    </div>
  );
}

/* a deletion, in a warning colour, with undo */
function Delete() {
  const [gone, setGone] = useState(false);
  return (
    <div className="flex w-80 flex-col gap-4">
      <span className="text-sm text-muted">12 photos selected</span>
      <SwipeToConfirm label="Swipe to delete" confirmedLabel="Deleted" confirmed={gone} onConfirm={() => setGone(true)}
        style={{ ["--gk-swipe-ink" as string]: "#d4443b" }} />
      <button type="button" className={`${LINK} self-center ${gone ? "" : "invisible"}`} onClick={() => setGone(false)}>Undo</button>
    </div>
  );
}

export function Demos() {
  return (
    <DemoStage scenes={[
      { name: "Pay", note: "Drag the thumb to the end and the end reaches out and swallows it. Let go early and it springs home.", demo: <Pay /> },
      { name: "Door", note: "Press and hold anywhere on the track and it carries itself across. It locks again after 3 s.", demo: <Door /> },
      { name: "Delete", note: "Its own colour through --gk-swipe-ink. Undo buds the thumb back out of the end.", demo: <Delete /> },
      { name: "Disabled", note: "Can't be swiped or focused.", demo: <div className="w-80"><SwipeToConfirm label="Swipe to pay" disabled /></div> },
    ]} />
  );
}
