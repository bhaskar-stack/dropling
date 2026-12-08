"use client";

/* Live demos for Tabs: a project's pages, the kind of tab bar people move
   along all day. */

import { Tabs } from "../../../components/tabs/tabs";
import { Switch } from "../../../components/switch/switch";
import { DemoStage } from "../_shell/demo-stage";

function Lines({ rows }: { rows: [string, string][] }) {
  return (
    <ul className="flex flex-col divide-y divide-line text-sm">
      {rows.map(([a, b]) => (
        <li key={a} className="flex items-baseline justify-between gap-4 py-2.5"><span>{a}</span><span className="text-muted">{b}</span></li>
      ))}
    </ul>
  );
}

function Project({ disabled = false }: { disabled?: boolean }) {
  return (
    <Tabs aria-label="Project" className="w-full max-w-md" items={[
      { value: "overview", label: "Overview", content: <Lines rows={[["Open tasks", "3"], ["Done this week", "12"], ["Next review", "Thursday"]]} /> },
      { value: "activity", label: "Activity", content: <Lines rows={[["Asha merged the pricing page", "2h"], ["Ravi opened 2 tasks", "5h"], ["You left a comment", "1d"]]} /> },
      { value: "members", label: "Members", disabled, content: <Lines rows={[["Asha", "Owner"], ["Ravi", "Editor"], ["You", "Editor"]]} /> },
      { value: "settings", label: "Settings", content: (
        <ul className="flex flex-col divide-y divide-line text-sm">
          {([["Email me about new tasks", true], ["Notify me when I'm mentioned", true], ["Weekly summary", false]] as const).map(([label, on]) => (
            <li key={label}>
              <label className="flex cursor-pointer items-center justify-between gap-4 py-2.5">
                <span>{label}</span>
                <Switch size="sm" defaultChecked={on} />
              </label>
            </li>
          ))}
        </ul>
      ) },
    ]} />
  );
}

/* the hero: a project's tabs */
export function Hero() {
  return <div className="flex w-80 justify-center"><Project /></div>;
}

export function Demos() {
  return (
    <DemoStage scenes={[
      { name: "Project", note: "Jump from Overview to Settings: the bar stretches across and snaps off the old tab.", demo: <Project /> },
      { name: "Unavailable", note: "Members is off: the arrow keys skip it.", demo: <Project disabled /> },
    ]} />
  );
}
