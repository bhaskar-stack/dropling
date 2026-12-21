"use client";

/* Live demos for Expandable Card, each a different job for it: a week, where small blocks placed by their hour
   open into the event over the whole week; settings, where a row opens into the kit's own controls, which work
   right there, and the row's summary follows them; and a board, where a task opens over only its own column into
   a checklist you tick off. */

import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  BellIcon, Calendar03Icon, Database01Icon, Location01Icon, Message01Icon, PlayCircleIcon, Video01Icon,
} from "@hugeicons/core-free-icons";
import { ExpandableCard, type ExpandableItem } from "../../../components/expandable-card/expandable-card";
import { Switch } from "../../../components/switch/switch";
import { SegmentedControl } from "../../../components/segmented-control/segmented-control";
import { GooSlider } from "../../../components/goo-slider/goo-slider";
import { CheckboxList } from "../../../components/checkbox-list/checkbox-list";
import { DemoStage } from "../_shell/demo-stage";
import { DemoFrame } from "../_shell/demo-frame";

const muted = "text-[13px] text-muted";
const accent = { background: "var(--gk-color-accent)", color: "var(--gk-color-accent-contrast)" };
function Row({ icon, children }: { icon: typeof BellIcon; children: ReactNode }) {
  return <li className="flex items-center gap-2.5"><HugeiconsIcon icon={icon} size={16} strokeWidth={1.8} className="flex-none text-muted" />{children}</li>;
}

/* ---- a week: blocks placed by their hour, each opening into the event over the whole week ---- */

const DAYS = ["Mon 15", "Tue 16", "Wed 17", "Thu 18", "Fri 19"];
const HALF = 18;                       // px to half an hour: 9 to 5 is 16 of them
const at = (t: string) => { const [h, m] = t.split(":").map(Number); return (h - 9) * 2 + m / 30 + 1; };
const event = (day: number, from: string, to: string, what: string, where: string, who: string, note: string, call = false): ExpandableItem => ({
  label: `${what}, ${DAYS[day]}, ${from} to ${to}`,
  title: what,
  style: { gridColumn: day + 1, gridRow: `${at(from)} / ${at(to)}` },
  card: (
    <span className="flex h-full gap-1.5 overflow-hidden text-[11px] leading-[14px]">
      <span className="w-[2px] flex-none rounded-full" style={{ background: "var(--gk-color-accent)" }} />
      <span className="min-w-0">
        <span className="block truncate font-medium">{what}</span>
        {at(to) - at(from) > 1 && <span className="block truncate text-muted">{from}</span>}
      </span>
    </span>
  ),
  detail: (
    <>
      <ul className="mt-1 flex flex-col gap-2 text-[13px]">
        <Row icon={Calendar03Icon}>{DAYS[day]} Dec · {from}–{to}</Row>
        <Row icon={call ? Video01Icon : Location01Icon}>{where}</Row>
        <Row icon={Message01Icon}>{who}</Row>
      </ul>
      <p className="mt-3">{note}</p>
      {call && (
        <button type="button" className="mt-4 inline-flex h-9 items-center gap-2 rounded-[10px] px-3.5 text-[13px] font-medium" style={accent}>
          <HugeiconsIcon icon={Video01Icon} size={16} strokeWidth={1.8} />Join call
        </button>
      )}
    </>
  ),
});
const WEEK = [
  event(0, "09:30", "10:00", "Stand-up", "Video call", "The whole team", "Blockers first, then what shipped.", true),
  event(0, "13:00", "14:30", "Onboarding workshop", "Room 2, second floor", "Ama and the new starters", "Walk them through the design system and where things live."),
  event(1, "11:00", "12:00", "Design review", "Room 2, second floor", "Inês, Tomás and you", "Two versions of the checkout's address step to pick between."),
  event(2, "09:30", "10:00", "Stand-up", "Video call", "The whole team", "Blockers first, then what shipped.", true),
  event(2, "14:00", "16:00", "Focus: launch notes", "No meetings", "Just you", "Draft the release notes and the post for Thursday."),
  event(3, "10:00", "11:00", "1:1 with Leo", "Café on the corner", "Leo Park", "Roadmap for the new year, and the hiring plan."),
  event(4, "12:30", "13:30", "Team lunch", "Tasca do Chico", "Everyone", "Table for eight booked under the studio."),
  event(4, "15:00", "16:00", "Demo day", "Video call", "Studio and guests", "Five minutes each. Show the thing, not the slides.", true),
];
function Week() {
  return (
    <ExpandableCard items={WEEK} columns={5} aria-label="This week's events" className="w-full max-w-[520px] rounded-2xl"
      style={{
        "--gk-expandable-card-row": `${HALF}px`, "--gk-expandable-card-gap": "0 4px",
        "--gk-expandable-card-padding": "2px 5px", "--gk-expandable-card-radius": "6px",
      } as CSSProperties}>
      {(cards) => (
        <DemoFrame heading="Week 51" status="8 events">
          <div className="grid grid-cols-[30px_1fr] gap-x-1.5">
            <span />
            <div className="grid grid-cols-5 gap-x-1 pb-1.5">
              {DAYS.map((d) => <span key={d} className="truncate text-[11px] font-medium text-muted">{d}</span>)}
            </div>
            <div className="relative" style={{ height: HALF * 16 }}>
              {[9, 11, 13, 15].map((h) => (
                <span key={h} className="absolute -translate-y-1/2 font-mono text-[10px] text-muted tabular-nums" style={{ top: (h - 9) * HALF * 2 }}>{h}:00</span>
              ))}
            </div>
            {/* an hour's line every two rows, under the cards */}
            <div style={{ height: HALF * 16, backgroundImage: `repeating-linear-gradient(to bottom, var(--gk-color-line) 0 1px, transparent 1px ${HALF * 2}px)` }}>
              {cards}
            </div>
          </div>
        </DemoFrame>
      )}
    </ExpandableCard>
  );
}

/* ---- settings: a row opens into the kit's own controls, and its summary follows what you set ---- */

function Line({ id, children, control }: { id: string; children: ReactNode; control: ReactNode }) {
  return <div className="flex items-center justify-between gap-4 py-1.5"><span id={id}>{children}</span>{control}</div>;
}
function Settings() {
  const id = useId();
  const [notify, setNotify] = useState(true);
  const [quiet, setQuiet] = useState(true);
  const [sound, setSound] = useState("chime");
  const [quality, setQuality] = useState("auto");
  const [volume, setVolume] = useState(60);
  const [cache, setCache] = useState(4);
  const [clear, setClear] = useState(false);
  const face = (icon: typeof BellIcon, name: string, summary: string) => (
    <span className="flex items-center gap-3">
      <span className="grid size-8 flex-none place-items-center rounded-[10px]" style={{ background: "color-mix(in srgb, var(--gk-color-fg) 6%, transparent)" }}>
        <HugeiconsIcon icon={icon} size={17} strokeWidth={1.8} />
      </span>
      <span className="min-w-0"><span className="block text-sm font-medium">{name}</span><span className={`block truncate ${muted}`}>{summary}</span></span>
    </span>
  );
  const ITEMS: ExpandableItem[] = [
    {
      label: "Notifications",
      card: face(BellIcon, "Notifications", !notify ? "Off" : `On${quiet ? " · quiet 22:00–07:00" : ""} · ${sound === "none" ? "silent" : sound}`),
      detail: (
        <div className="flex flex-col gap-1">
          <Line id={`${id}-n`} control={<Switch checked={notify} onCheckedChange={setNotify} aria-labelledby={`${id}-n`} />}>Allow notifications</Line>
          <Line id={`${id}-q`} control={<Switch checked={quiet} onCheckedChange={setQuiet} disabled={!notify} aria-labelledby={`${id}-q`} />}>Quiet 22:00–07:00</Line>
          <p id={`${id}-s`} className={`${muted} mt-3 mb-1.5`}>Sound</p>
          <SegmentedControl aria-labelledby={`${id}-s`} value={sound} onValueChange={setSound} disabled={!notify}
            options={[{ value: "chime", label: "Chime" }, { value: "pop", label: "Pop" }, { value: "none", label: "None" }]} />
        </div>
      ),
    },
    {
      label: "Playback",
      card: face(PlayCircleIcon, "Playback", `${{ auto: "Auto", high: "High", saver: "Data saver" }[quality]} · volume ${volume}%`),
      detail: (
        <div className="flex flex-col">
          <p id={`${id}-v`} className={`${muted} mb-1`}>Video quality</p>
          <SegmentedControl aria-labelledby={`${id}-v`} value={quality} onValueChange={setQuality}
            options={[{ value: "auto", label: "Auto" }, { value: "high", label: "High" }, { value: "saver", label: "Data saver" }]} />
          <p id={`${id}-vol`} className={`${muted} mt-2`}>Volume</p>
          <GooSlider aria-labelledby={`${id}-vol`} value={volume} onValueChange={setVolume} min={0} max={100} step={5} formatValue={(v) => `${v}%`} />
        </div>
      ),
    },
    {
      label: "Storage",
      card: face(Database01Icon, "Storage", `Cache up to ${cache} GB${clear ? " · cleared on exit" : ""}`),
      detail: (
        <div className="flex flex-col">
          <p id={`${id}-c`} className={muted}>Offline cache</p>
          <GooSlider aria-labelledby={`${id}-c`} value={cache} onValueChange={setCache} min={1} max={10} step={1} formatValue={(v) => `${v} GB`} />
          <div className="mt-3"><Line id={`${id}-x`} control={<Switch checked={clear} onCheckedChange={setClear} aria-labelledby={`${id}-x`} />}>Clear it when I close the app</Line></div>
        </div>
      ),
    },
  ];
  return (
    <ExpandableCard items={ITEMS} aria-label="Settings" className="w-full max-w-[420px] rounded-2xl">
      {(cards) => <DemoFrame heading="Settings" status="Saved">{cards}</DemoFrame>}
    </ExpandableCard>
  );
}

/* ---- a board: a task opens over only its own column, into a checklist you tick off ---- */

type Task = { title: string; who: string; due: string; steps: string[] };
const BOARD: { name: string; tasks: Task[]; done: (t: Task) => string[] }[] = [
  { name: "To do", done: () => [], tasks: [
    { title: "Pricing page copy", who: "IM", due: "Thu", steps: ["Plans table", "FAQ", "Legal review"] },
    { title: "Invite beta list", who: "LP", due: "Fri", steps: ["Export the list", "Write the email", "Send in batches"] },
  ] },
  { name: "Doing", done: (t) => t.steps.slice(0, 2), tasks: [
    { title: "Launch post", who: "AO", due: "Wed", steps: ["Outline", "First draft", "Screenshots", "Edit pass"] },
    { title: "Onboarding emails", who: "TF", due: "Thu", steps: ["Welcome", "Day 3 tips", "Day 7 check-in"] },
  ] },
  { name: "Done", done: (t) => t.steps, tasks: [
    { title: "Release notes", who: "IM", due: "Mon", steps: ["Changelog", "Highlights"] },
  ] },
];
function Column({ name, tasks, done }: (typeof BOARD)[number]) {
  const [ticked, setTicked] = useState(() => tasks.map(done));
  const items: ExpandableItem[] = tasks.map((t, i) => ({
    label: t.title,
    card: (
      <span className="flex flex-col gap-2">
        <span className="text-[13px] leading-snug font-medium">{t.title}</span>
        <span className="flex items-center justify-between gap-2 text-[11px] text-muted">
          <span className="font-mono tabular-nums">{ticked[i].length}/{t.steps.length}</span>
          <span className="grid size-5 place-items-center rounded-full text-[9px] font-semibold" style={{ background: "color-mix(in srgb, var(--gk-color-fg) 8%, transparent)", color: "var(--gk-color-fg)" }}>{t.who}</span>
        </span>
      </span>
    ),
    detail: (
      <div className="flex flex-col">
        <p className={`${muted} mb-2`}>{name} · due {t.due}</p>
        <CheckboxList aria-label={`${t.title} steps`} value={ticked[i]} onValueChange={(v) => setTicked((all) => all.map((x, k) => (k === i ? v : x)))}
          options={t.steps.map((s) => ({ value: s, label: s }))} />
      </div>
    ),
  }));
  return (
    <ExpandableCard items={items} aria-label={name} className="min-h-[268px] rounded-xl p-1.5"
      style={{ background: "color-mix(in srgb, var(--gk-color-fg) 4%, transparent)", "--gk-expandable-card-gap": "6px", "--gk-expandable-card-padding": "10px", "--gk-expandable-card-radius": "8px", "--gk-expandable-card-panel-radius": "10px", "--gk-expandable-card-inset": "4px" } as CSSProperties}>
      {(cards) => (
        <>
          <p className="px-1.5 pt-1 pb-2 text-[12px] font-medium text-muted">{name} · {tasks.length}</p>
          {cards}
        </>
      )}
    </ExpandableCard>
  );
}
function Board() {
  return (
    <DemoFrame heading="Launch" status="5 tasks" className="w-full max-w-[600px]">
      <div className="grid grid-cols-3 gap-2">{BOARD.map((c) => <Column key={c.name} {...c} />)}</div>
    </DemoFrame>
  );
}

export function Hero() {
  return <Settings />;
}

export function Demos() {
  return (
    <DemoStage tall roomy scenes={[
      { name: "Week", demo: <Week /> },
      { name: "Settings", demo: <Settings /> },
      { name: "Board", demo: <Board /> },
    ]} />
  );
}
