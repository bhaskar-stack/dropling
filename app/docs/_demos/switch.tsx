"use client";

/* Live demos for Switch: settings people actually flip, labelled the way a
   real form labels them. */

import { useId, useState } from "react";
import { Switch } from "../../../components/switch/switch";
import { DemoFrame } from "../_shell/demo-frame";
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

/* a page of settings, with one that's out of reach */
const SETTINGS = [
  { id: "replies", label: "Notifications", hint: "When someone replies to you" },
  { id: "save", label: "Auto-save", hint: "Every few seconds while you type" },
  { id: "digest", label: "Weekly digest", hint: "A summary every Monday" },
  { id: "library", label: "Shared library", hint: "Comes with the Team plan", locked: true },
];
export function Preferences({ size }: { size?: "sm" | "md" }) {
  const [on, setOn] = useState(["replies", "digest"]);
  const name = useId();
  return (
    <DemoFrame heading="Preferences" className="w-96 max-w-full" status={`${on.length} on`}>
      <div className="-my-1 flex flex-col">
        {SETTINGS.map(({ id, label, hint, locked }) => (
          <label key={id} htmlFor={name + id} className={`flex items-center justify-between gap-6 border-t-[0.5px] border-fg/[0.16] py-3 first:border-t-0 first:pt-0 last:pb-0 ${locked ? "" : "cursor-pointer"}`}>
            <span className={`flex min-w-0 flex-col ${locked ? "opacity-45" : ""}`}>
              <span className="text-sm font-medium">{label}</span>
              <span className="text-xs text-muted">{hint}</span>
            </span>
            <Switch id={name + id} size={size} checked={on.includes(id)} disabled={locked} onCheckedChange={(v) => setOn((was) => (v ? [...was, id] : was.filter((x) => x !== id)))} />
          </label>
        ))}
      </div>
    </DemoFrame>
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
    <DemoStage phone={355} scenes={[
      { name: "Settings", demo: <Preferences /> },
      { name: "Controlled", demo: <Controlled /> },
      { name: "Sizes", demo: (
        <div className="flex w-full max-w-sm flex-col divide-y divide-line">
          <Row label="Notifications" hint="When someone replies to you" defaultChecked />
          <SmallRow label="Show previews" />
          <SmallRow label="Play a sound" defaultChecked />
        </div>
      ) },
      { name: "Disabled", demo: (
        <div className="flex gap-4">
          <Switch aria-label="Locked off" disabled />
          <Switch aria-label="Locked on" defaultChecked disabled />
        </div>
      ) },
    ]} />
  );
}
