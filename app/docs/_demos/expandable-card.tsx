"use client";

/* Live demos for Expandable Card, each a different job for it: a week, where small blocks placed by their hour
   pour into a panel down the side, the week still in reach, so picking another event swaps it in; settings, where a row opens into the kit's own controls, which work
   right there, and the row's summary follows them; and a board, where a task opens over only its own column into
   a checklist you tick off. */

import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  BellIcon, Database01Icon, Location01Icon, PlayCircleIcon, Tick02Icon, UserGroupIcon, Video01Icon,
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

/* ---- a week: tinted blocks placed by their hour, each pouring into a panel down the side ---- */

const DAYS: [string, number][] = [["Mon", 14], ["Tue", 15], ["Wed", 16], ["Thu", 17], ["Fri", 18]];
const TODAY = 3, NOW = "14:30";
const HALF = 22;                       // px to half an hour, from 8:30 (so 9 AM's label has room above it) to 5 PM
const ROWS = 17;
const hours = (t: string) => { const [h, m] = t.split(":").map(Number); return h + m / 60; };
const at = (t: string) => (hours(t) - 8.5) * 2 + 1;
const clock = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`;
};
/* an event's tint: a pale fill, an edge a step darker, and its text darker still (AA on the fill), in either theme */
const tint = (hue: number, chroma = 0.05) => {
  const c = (k: number) => (chroma * k).toFixed(3);
  return {
    fill: `light-dark(oklch(0.97 ${c(0.5)} ${hue}), oklch(0.27 ${c(0.8)} ${hue}))`,
    edge: `light-dark(oklch(0.9 ${c(1)} ${hue}), oklch(0.38 ${c(1.2)} ${hue}))`,
    ink: `light-dark(oklch(0.45 ${c(2.6)} ${hue}), oklch(0.86 ${c(1.6)} ${hue}))`,
  };
};
/* the people on the invites */
const PEOPLE: Record<string, [string, number]> = {
  ines: ["Inês Moreira", 20], tomas: ["Tomás Ferreira", 250], ama: ["Ama Owusu", 150], leo: ["Leo Park", 300],
  kofi: ["Kofi Mensah", 60], rui: ["Rui Lopes", 200],
};
type Answer = "yes" | "no" | "maybe";
type Ev = {
  day: number; from: string; to: string; hue: number | null; what: string; note: string;
  call?: string; place?: string;
  /** who's invited, the organiser first, and what each has said (null: not yet) */
  guests?: [keyof typeof PEOPLE, Answer | null][];
  you?: Answer | null;
};
function Guest({ id, said, organiser }: { id: keyof typeof PEOPLE; said: Answer | null; organiser: boolean }) {
  const [name, hue] = PEOPLE[id];
  return (
    <li className="flex items-center gap-2.5">
      <span className="relative mr-0.5 grid size-7 flex-none place-items-center rounded-full text-[10px] font-semibold"
        style={{ background: `oklch(0.86 0.07 ${hue})`, color: `oklch(0.32 0.08 ${hue})` }}>
        {name.split(" ").map((w) => w[0]).join("")}
        {said === "yes" && (
          <span className="absolute -right-1.5 -bottom-1.5 grid size-4 place-items-center rounded-full" style={{ ...accent, border: "1.5px solid var(--gk-expandable-card-surface)" }}>
            <HugeiconsIcon icon={Tick02Icon} size={8} strokeWidth={3} />
          </span>
        )}
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block truncate">{name}</span>
        {organiser && <span className="block text-[11px] text-muted">Organiser</span>}
      </span>
    </li>
  );
}
/* the answers so far, yours included: "5 guests · 3 yes, 2 awaiting" */
function tally(e: Ev, you: Answer | null) {
  const all = [...(e.guests ?? []).map(([, a]) => a), you];
  const n = (a: Answer | null) => all.filter((x) => x === a).length;
  const said = [["yes", n("yes")], ["no", n("no")], ["maybe", n("maybe")], ["awaiting", n(null)]].filter(([, k]) => k).map(([w, k]) => `${k} ${w}`);
  return `${all.length} guests · ${said.join(", ")}`;
}
const item = (e: Ev, you: Answer | null, answer: (a: Answer) => void): ExpandableItem => {
  const t = e.hue == null ? tint(0, 0) : tint(e.hue);
  // the AM or PM once, when both ends share it: 9 – 9:30 AM
  const same = hours(e.from) < 12 === hours(e.to) < 12;
  const when = `${DAYS[e.day].join(" ")} · ${same ? clock(e.from).replace(/ [AP]M$/, "") : clock(e.from)} – ${clock(e.to)}`;
  return {
    label: `${e.what}, ${DAYS[e.day].join(" ")}, ${clock(e.from)} to ${clock(e.to)}`,
    title: (
      <span className="flex gap-2.5">
        {/* in a column as wide as the icons below it, so the title and the rest line up */}
        <span className="mt-[6px] grid w-4 flex-none justify-items-center"><span className="size-2 rounded-full" style={{ background: t.ink }} /></span>
        <span><span className="block">{e.what}</span><span className="block text-[12px] font-normal text-muted">{when}</span></span>
      </span>
    ),
    style: {
      gridColumn: e.day + 1, gridRow: `${at(e.from)} / ${at(e.to)}`, padding: "1px 3px",
      "--gk-expandable-card-surface": t.fill, "--gk-expandable-card-border": `1px solid ${t.edge}`,
    } as CSSProperties,
    card: (
      <span className="block h-full overflow-hidden text-[11px] leading-[14px]" style={{ color: t.ink }}>
        <span className="block truncate font-semibold">{e.what}</span>
        {at(e.to) - at(e.from) > 1 && <span className="block truncate">{clock(e.from)}</span>}
      </span>
    ),
    detail: (
      <div className="flex min-h-full flex-col gap-4 text-[13px]">
        {/* where to be: the call to join, first, or the room */}
        {e.call ? (
          <div className="flex gap-2.5">
            <HugeiconsIcon icon={Video01Icon} size={16} strokeWidth={1.8} className="mt-0.5 flex-none text-muted" />
            <span className="min-w-0">
              <button type="button" className="-my-[3px] block py-[3px] font-medium" style={{ color: "var(--gk-color-accent-text)" }}>Join call</button>
              <span className="block truncate text-muted">{e.call}</span>
            </span>
          </div>
        ) : e.place && (
          <div className="flex items-center gap-2.5"><HugeiconsIcon icon={Location01Icon} size={16} strokeWidth={1.8} className="flex-none text-muted" />{e.place}</div>
        )}
        {e.guests && (
          <div className="flex gap-2.5">
            <HugeiconsIcon icon={UserGroupIcon} size={16} strokeWidth={1.8} className="mt-0.5 flex-none text-muted" />
            <div className="min-w-0 flex-1">
              <p className="text-muted">{tally(e, you)}</p>
              <ul className="mt-2 flex flex-col gap-2">
                {e.guests.map(([id, said], k) => <Guest key={id} id={id} said={said} organiser={k === 0} />)}
              </ul>
            </div>
          </div>
        )}
        <p className="leading-snug">{e.note}</p>
        {/* asked to it: your answer, at the foot, and the count above follows it */}
        {e.guests && (
          <div className="mt-auto flex flex-col gap-1.5">
            <span id={`going-${e.day}-${e.from}`} className="text-muted">Going?</span>
            <SegmentedControl aria-labelledby={`going-${e.day}-${e.from}`} value={you ?? ""} onValueChange={(v) => answer(v as Answer)}
              options={[{ value: "yes", label: "Yes" }, { value: "no", label: "No" }, { value: "maybe", label: "Maybe" }]} />
          </div>
        )}
      </div>
    ),
  };
};
const TEAM_CALL: Ev["guests"] = [["ines", "yes"], ["tomas", "yes"], ["ama", null], ["leo", "yes"]];
const WEEK: Ev[] = [
  { day: 0, from: "09:00", to: "09:30", hue: null, what: "Stand-up", call: "meet.studio.co/stand-up", guests: TEAM_CALL, you: "yes", note: "Blockers first, then what shipped." },
  { day: 0, from: "13:00", to: "14:30", hue: 240, what: "Onboarding", place: "Room 2, second floor", guests: [["ama", "yes"], ["kofi", "yes"], ["rui", null]], you: null, note: "Walk the new starters through the design system and where things live." },
  { day: 1, from: "10:00", to: "11:00", hue: 350, what: "Design review", place: "Room 2, second floor", guests: [["ines", "yes"], ["tomas", "maybe"]], you: "yes", note: "Two versions of the checkout's address step to pick between." },
  { day: 2, from: "09:00", to: "09:30", hue: null, what: "Stand-up", call: "meet.studio.co/stand-up", guests: TEAM_CALL, you: "yes", note: "Blockers first, then what shipped." },
  { day: 2, from: "14:00", to: "16:00", hue: 220, what: "Launch notes", note: "Draft the release notes and the post for Thursday. No meetings." },
  { day: 3, from: "11:00", to: "12:00", hue: 290, what: "1:1 with Leo", place: "Café on the corner", guests: [["leo", "yes"]], you: null, note: "Roadmap for the new year, and the hiring plan." },
  { day: 4, from: "12:30", to: "13:30", hue: 155, what: "Team lunch", place: "Tasca do Chico", guests: [["tomas", "yes"], ["ines", "yes"], ["ama", "no"], ["leo", null]], you: "maybe", note: "Table booked under the studio." },
  { day: 4, from: "15:00", to: "16:00", hue: 85, what: "Demo day", call: "meet.studio.co/demo-day", guests: [["leo", "yes"], ["ines", "yes"], ["tomas", null]], you: null, note: "Five minutes each. Show the thing, not the slides." },
];
const LINE = "color-mix(in srgb, var(--gk-color-fg) 10%, transparent)";   // the line token is too close to the panel in dark
function Week() {
  const now = (at(NOW) - 1) * HALF;
  const [answers, setAnswers] = useState(() => WEEK.map((e) => e.you ?? null));
  const items = WEEK.map((e, i) => item(e, answers[i], (a) => setAnswers((all) => all.map((x, k) => (k === i ? a : x)))));
  return (
    <ExpandableCard items={items} columns={5} placement="side" aria-label="This week's events" className="w-full max-w-[620px] rounded-2xl"
      style={{
        "--gk-expandable-card-side": "236px",
        "--gk-expandable-card-row": `${HALF}px`, "--gk-expandable-card-gap": "0",
        "--gk-expandable-card-padding": "3px 6px", "--gk-expandable-card-radius": "6px",
      } as CSSProperties}>
      {(cards) => (
        <DemoFrame heading="Week 51" status="8 events">
          <div className="-mx-1 grid grid-cols-[52px_1fr]">
            <span />
            <div className="grid grid-cols-5 pb-2 text-center text-[11px] text-muted">
              {DAYS.map(([d, n], i) => (
                <span key={d} className="flex items-center justify-center gap-1">
                  {d}
                  <span className={`grid h-5 min-w-5 place-items-center rounded-full px-1 font-semibold ${i === TODAY ? "" : "text-fg"}`}
                    style={i === TODAY ? accent : undefined}>{n}</span>
                </span>
              ))}
            </div>
            {/* the hours, each label centred on its line; and now, in the accent */}
            <div className="relative text-right text-[11px] tabular-nums text-muted" style={{ height: HALF * ROWS }}>
              {[9, 10, 11, 12, 13, 14, 15, 16].map((h) => Math.abs(hours(NOW) - h) > 0.4 && (
                <span key={h} className="absolute right-2 -translate-y-1/2 whitespace-nowrap" style={{ top: (h - 8.5) * HALF * 2 }}>{clock(`${h}:00`)}</span>
              ))}
              <span className="absolute right-2 -translate-y-1/2 font-medium whitespace-nowrap" style={{ top: now, color: "var(--gk-color-accent-text)" }}>{clock(NOW)}</span>
            </div>
            <div className="relative" style={{
              height: HALF * ROWS,
              // a line on the hour only (the grid starts on the half hour, so it's half way down each hour-long repeat)
              backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 ${HALF}px, ${LINE} ${HALF}px ${HALF + 1}px, transparent ${HALF + 1}px ${HALF * 2}px)`,
            }}>
              {/* the days' dividers, under the events */}
              <div aria-hidden="true" className="absolute inset-0 grid grid-cols-5">
                {DAYS.map(([d]) => <span key={d} style={{ borderLeft: `1px solid ${LINE}` }} />)}
              </div>
              <div className="relative">{cards}</div>
              {/* now: a dotted line across today only, so it never runs through another day's events, with a bead where it starts */}
              <div aria-hidden="true" className="pointer-events-none absolute" style={{ top: now, left: `${TODAY * 20}%`, width: "20%", borderTop: "1.5px dotted var(--gk-color-accent)" }}>
                <span className="absolute -top-[4px] -left-[3.5px] size-[6.5px] rounded-full" style={{ background: "var(--gk-color-accent)" }} />
              </div>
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
        <div className="flex min-h-full flex-col gap-1">
          <Line id={`${id}-n`} control={<Switch checked={notify} onCheckedChange={setNotify} aria-labelledby={`${id}-n`} />}>Allow notifications</Line>
          <Line id={`${id}-q`} control={<Switch checked={quiet} onCheckedChange={setQuiet} disabled={!notify} aria-labelledby={`${id}-q`} />}>Quiet 22:00–07:00</Line>
          <p id={`${id}-s`} className={`${muted} mt-auto pt-3 pb-1.5`}>Sound</p>
          <SegmentedControl aria-labelledby={`${id}-s`} value={sound} onValueChange={setSound} disabled={!notify}
            options={[{ value: "chime", label: "Chime" }, { value: "pop", label: "Pop" }, { value: "none", label: "None" }]} />
        </div>
      ),
    },
    {
      label: "Playback",
      card: face(PlayCircleIcon, "Playback", `${{ auto: "Auto", high: "High", saver: "Data saver" }[quality]} · volume ${volume}%`),
      detail: (
        <div className="flex min-h-full flex-col">
          <p id={`${id}-v`} className={`${muted} mb-1`}>Video quality</p>
          <SegmentedControl aria-labelledby={`${id}-v`} value={quality} onValueChange={setQuality}
            options={[{ value: "auto", label: "Auto" }, { value: "high", label: "High" }, { value: "saver", label: "Data saver" }]} />
          <div className={`${muted} flex justify-between tabular-nums mt-auto pt-2`}><span id={`${id}-vol`}>Volume</span><span aria-hidden="true">{`${volume}%`}</span></div>
          <GooSlider className="[--gk-goo-slider-width:100%]" aria-labelledby={`${id}-vol`} value={volume} onValueChange={setVolume} min={0} max={100} step={5} formatValue={(v) => `${v}%`} />
        </div>
      ),
    },
    {
      label: "Storage",
      card: face(Database01Icon, "Storage", `Cache up to ${cache} GB${clear ? " · cleared on exit" : ""}`),
      detail: (
        <div className="flex min-h-full flex-col">
          <div className={`${muted} flex justify-between tabular-nums`}><span id={`${id}-c`}>Offline cache</span><span aria-hidden="true">{`${cache} GB`}</span></div>
          <GooSlider className="[--gk-goo-slider-width:100%]" aria-labelledby={`${id}-c`} value={cache} onValueChange={setCache} min={1} max={10} step={1} formatValue={(v) => `${v} GB`} />
          <div className="mt-auto pt-3"><Line id={`${id}-x`} control={<Switch checked={clear} onCheckedChange={setClear} aria-labelledby={`${id}-x`} />}>Clear it when I close the app</Line></div>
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
