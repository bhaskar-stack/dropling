"use client";

/* Live demos for Switch: settings people actually flip, labelled the way a
   real form labels them. */

import { useId, useState } from "react";
import { Switch } from "../../../components/switch/switch";
import { DemoStage } from "../_shell/demo-stage";

function Row({ label, hint, defaultChecked = false, disabled = false }: { label: string; hint?: string; defaultChecked?: boolean; disabled?: boolean }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-6 py-3">
      <label htmlFor={id} className={`flex flex-col ${disabled ? "text-muted" : "cursor-pointer"}`}>
        <span className="text-sm font-medium">{label}</span>
        {hint && <span className="text-xs text-muted">{hint}</span>}
      </label>
      <Switch id={id} defaultChecked={defaultChecked} disabled={disabled} />
    </div>
  );
}

function SmallRow({ label, defaultChecked = false }: { label: string; defaultChecked?: boolean }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-6 py-3">
      <label htmlFor={id} className="cursor-pointer text-sm">{label}</label>
      <Switch id={id} size="sm" defaultChecked={defaultChecked} />
    </div>
  );
}

/* the hero: a short settings list */
export function Hero() {
  return (
    <div className="flex w-72 flex-col divide-y divide-line">
      <Row label="Notifications" hint="When someone replies to you" />
      <Row label="Auto-save" hint="Every few seconds while you type" defaultChecked />
    </div>
  );
}

function Controlled() {
  const [on, setOn] = useState(false);
  const id = useId();
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-3">
        <Switch id={id} checked={on} onCheckedChange={setOn} />
        <label htmlFor={id} className="cursor-pointer text-sm">Dark preview</label>
      </div>
      <p className="font-mono text-xs text-muted">checked: {String(on)}</p>
    </div>
  );
}

export function Demos() {
  return (
    <DemoStage scenes={[
      { name: "Settings", note: "Flip one, then flip it back before it lands: it turns around mid-way.", demo: (
        <div className="flex w-full max-w-sm flex-col divide-y divide-line">
          <Row label="Notifications" hint="When someone replies to you" />
          <Row label="Auto-save" hint="Every few seconds while you type" defaultChecked />
          <Row label="Weekly digest" hint="A summary every Monday" />
        </div>
      ) },
      { name: "Controlled", note: "The state lives outside, in the page.", demo: <Controlled /> },
      { name: "Sizes", note: "md beside a label with a hint under it, sm beside a single line.", demo: (
        <div className="flex w-full max-w-sm flex-col divide-y divide-line">
          <Row label="Notifications" hint="When someone replies to you" defaultChecked />
          <SmallRow label="Show previews" />
          <SmallRow label="Play a sound" defaultChecked />
        </div>
      ) },
      { name: "Disabled", note: "Not focusable, can't be flipped.", demo: (
        <div className="flex gap-4">
          <Switch aria-label="Locked off" disabled />
          <Switch aria-label="Locked on" defaultChecked disabled />
        </div>
      ) },
    ]} />
  );
}
