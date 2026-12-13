"use client";

/* Live demos for Checkbox List: the places a few options are picked as a set,
   each with something around it that follows the ticks, so a run of them
   joining into one ribbon reads as "these go together". */

import { useId, useState, type ReactNode } from "react";
import { CheckboxList } from "../../../components/checkbox-list/checkbox-list";
import { DemoStage } from "../_shell/demo-stage";

function Titled({ title, wide, children }: { title: string; wide?: boolean; children: (labelId: string) => ReactNode }) {
  const id = useId();
  return (
    <div className={`flex flex-col gap-2 ${wide ? "w-80" : "w-72"}`}>
      <span id={id} className="text-sm text-muted">{title}</span>
      {children(id)}
    </div>
  );
}
/* a label that fills the row, with something on its right (a size, a count) */
const SPREAD = "[&_.gk-checkbox-list-item]:w-full [&_.gk-checkbox-list-text]:flex-1";
const Spread = ({ left, right }: { left: ReactNode; right: ReactNode }) => (
  <span className="flex justify-between gap-4"><span>{left}</span><span className="font-normal text-muted tabular-nums">{right}</span></span>
);

/* notifications, with a select all on top: tick it and the ribbon runs down the list */
function Notifications() {
  const [on, setOn] = useState(["comments", "mentions"]);
  return (
    <Titled title="Notify me about">
      {(id) => (
        <CheckboxList aria-labelledby={id} value={on} onValueChange={setOn} selectAll="All activity" options={[
          { value: "comments", label: "Comments" },
          { value: "mentions", label: "Mentions" },
          { value: "followers", label: "New followers" },
          { value: "updates", label: "Product updates" },
        ]} />
      )}
    </Titled>
  );
}

/* the hero: notifications */
export function Hero() {
  return <Notifications />;
}

/* a checklist: done steps are struck through, and the count follows */
const STEPS = [
  { value: "domain", label: "Connect your domain" },
  { value: "payments", label: "Set up payments" },
  { value: "products", label: "Add three products" },
  { value: "shipping", label: "Choose shipping rates" },
  { value: "launch", label: "Turn off the password page" },
];
function Checklist() {
  const [done, setDone] = useState(["domain", "payments"]);
  return (
    <Titled title="Before you launch">
      {(id) => (
        <>
          <CheckboxList aria-labelledby={id} value={done} onValueChange={setDone}
            options={STEPS.map((s) => ({ ...s, label: <span className={done.includes(s.value) ? "text-muted line-through" : ""}>{s.label}</span> }))} />
          <div className="mt-1 flex items-center gap-3 text-sm text-muted tabular-nums">
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
              <span className="block h-full rounded-full bg-fg transition-[width] duration-300" style={{ width: `${(done.length / STEPS.length) * 100}%` }} />
            </span>
            {/* both messages share one cell, the unused one hidden, so the slot (and the bar) never change width */}
            <span className="inline-grid justify-items-end [&>*]:[grid-area:1/1]">
              <span className={done.length === STEPS.length ? "" : "invisible"}>Ready to launch</span>
              <span className={done.length === STEPS.length ? "invisible" : ""}>{done.length} of {STEPS.length} done</span>
            </span>
          </div>
        </>
      )}
    </Titled>
  );
}

/* bulk select in a file list: sizes on the right, and a bar that says what's picked */
const FILES = [
  { value: "guide", name: "Brand guide.pdf", mb: 2.4 },
  { value: "logo", name: "Logo.svg", mb: 0.1 },
  { value: "deck", name: "Q3 review.key", mb: 18.6 },
  { value: "notes", name: "Meeting notes.md", mb: 0.02 },
  { value: "photos", name: "Offsite photos.zip", mb: 312 },
];
const size = (mb: number) => (mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(mb * 1000))} KB`);
function Files() {
  const [picked, setPicked] = useState(["guide", "logo"]);
  const total = FILES.filter((f) => picked.includes(f.value)).reduce((t, f) => t + f.mb, 0);
  return (
    <Titled title="Shared with you" wide>
      {(id) => (
        <>
          <CheckboxList aria-labelledby={id} className={SPREAD} value={picked} onValueChange={setPicked} selectAll="Name"
            options={FILES.map((f) => ({ value: f.value, label: <Spread left={f.name} right={size(f.mb)} /> }))} />
          <div className="mt-1 flex h-9 items-center justify-between rounded-xl border border-line bg-surface px-3 text-sm tabular-nums">
            <span className="text-muted">{picked.length ? `${picked.length} selected · ${size(total)}` : "Nothing selected"}</span>
            <button type="button" disabled={!picked.length} className="font-medium text-fg disabled:text-muted disabled:opacity-60">Download</button>
          </div>
        </>
      )}
    </Titled>
  );
}

/* shop filters with counts: the results follow the ticks */
const COLOURS = [
  { value: "black", label: "Black", n: 24 },
  { value: "white", label: "White", n: 18 },
  { value: "olive", label: "Olive", n: 9 },
  { value: "navy", label: "Navy", n: 14 },
  { value: "sand", label: "Sand", n: 7 },
];
function Filters() {
  const [on, setOn] = useState(["olive", "navy"]);
  const shown = on.length ? COLOURS.filter((c) => on.includes(c.value)).reduce((t, c) => t + c.n, 0) : 72;
  return (
    <Titled title="Colour">
      {(id) => (
        <>
          <CheckboxList aria-labelledby={id} className={SPREAD} value={on} onValueChange={setOn}
            options={COLOURS.map((c) => ({ value: c.value, label: <Spread left={c.label} right={c.n} /> }))} />
          <p className="mt-1 text-sm text-muted tabular-nums">Showing <b className="font-semibold text-fg">{shown}</b> of 72 jackets</p>
        </>
      )}
    </Titled>
  );
}

/* permissions with a line each; one is needed and stays on */
function Permissions() {
  return (
    <Titled title="Scanner would like to use" wide>
      {(id) => (
        <CheckboxList aria-labelledby={id} defaultValue={["camera", "photos"]} options={[
          { value: "camera", label: "Camera", description: "Needed to scan documents", disabled: true },
          { value: "photos", label: "Photos", description: "To import scans you already have" },
          { value: "files", label: "Files", description: "To save scans as PDFs" },
          { value: "location", label: "Location", description: "To tag where a scan was made" },
        ]} />
      )}
    </Titled>
  );
}

/* sign-up: the button only wakes once every box is ticked and the ribbon runs the whole way */
function Consent() {
  const [on, setOn] = useState<string[]>(["terms"]);
  const ready = on.length === 3;
  return (
    <Titled title="Before you continue">
      {(id) => (
        <>
          <CheckboxList aria-labelledby={id} value={on} onValueChange={setOn} options={[
            { value: "terms", label: "I agree to the Terms of Service" },
            { value: "privacy", label: "I've read the Privacy Policy" },
            { value: "age", label: "I'm 16 or older" },
          ]} />
          <button type="button" disabled={!ready}
            className="mt-2 h-10 rounded-full bg-fg text-sm font-medium text-bg transition-opacity duration-200 disabled:opacity-30">
            Create account
          </button>
        </>
      )}
    </Titled>
  );
}

export function Demos() {
  return (
    <DemoStage tall scenes={[
      { name: "Notifications", note: "Tick All activity: the boxes fill one after another and join into one ribbon. Untick Mentions and it pinches in two.", demo: <Notifications /> },
      { name: "Checklist", note: "Done steps join up as you go; finish the last one and the whole list is one ribbon.", demo: <Checklist /> },
      { name: "Files", note: "Select files to download: the ones you pick are tied together, and the bar adds them up.", demo: <Files /> },
      { name: "Filters", note: "Colours you filter by join; tick Black and White to see two runs.", demo: <Filters /> },
      { name: "Permissions", note: "Rows of different heights, and Camera is needed so it stays on: the ribbon still runs box to box.", demo: <Permissions /> },
      { name: "Consent", note: "Create account wakes only once all three are ticked and the ribbon runs the whole way.", demo: <Consent /> },
    ]} />
  );
}
