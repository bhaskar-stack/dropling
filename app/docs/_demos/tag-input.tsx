"use client";

/* Live demos for Tag Input: the places words become a set of tags, each with
   something that follows them, so a tag budding out of the text and melting
   back into it reads as the words changing form, not as a box appearing. */

import { useId, useState, type ReactNode } from "react";
import { TagInput } from "../../../components/tag-input/tag-input";
import { DemoStage } from "../_shell/demo-stage";

function Field({ label, aside, children }: { label: string; aside?: ReactNode; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="flex w-80 flex-col gap-1.5">
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="text-sm font-medium">{label}</label>
        {aside && <span className="text-xs text-muted tabular-nums">{aside}</span>}
      </div>
      {children(id)}
    </div>
  );
}

/* recipients: only addresses get in, tidied to lower case */
function Recipients() {
  const [to, setTo] = useState(["maya@studio.co", "jon@studio.co"]);
  const [refused, setRefused] = useState("");
  return (
    <Field label="To">
      {(id) => (
        <>
          <TagInput id={id} value={to} onValueChange={(v) => { setTo(v); setRefused(""); }} placeholder="Add people by email"
            normalize={(t) => { const e = t.toLowerCase(); if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return e; setRefused(t); return null; }} />
          <p className="h-5 px-1 text-xs text-muted" aria-live="polite">{refused ? `"${refused}" isn't an email address` : !to.length ? "Add at least one person" : `${to.length} ${to.length === 1 ? "person" : "people"} will get this`}</p>
        </>
      )}
    </Field>
  );
}

/* the hero: recipients */
export function Hero() {
  return <Recipients />;
}

/* skills on a profile, up to eight */
function Skills() {
  const [skills, setSkills] = useState(["Figma", "Prototyping", "Motion"]);
  return (
    <Field label="Skills" aside={`${skills.length} of 8`}>
      {(id) => <TagInput id={id} value={skills} onValueChange={setSkills} max={8} placeholder="Add a skill" />}
    </Field>
  );
}

/* quick picks under the field: each one buds into the field as it's picked */
const SUGGESTED = ["Bug", "Design", "Docs", "Urgent", "Good first issue"];
function Labels() {
  const [labels, setLabels] = useState(["Design"]);
  const left = SUGGESTED.filter((s) => !labels.includes(s));
  return (
    <Field label="Labels">
      {(id) => (
        <>
          <TagInput id={id} value={labels} onValueChange={setLabels} placeholder="Add a label" />
          <div className="flex min-h-7 flex-wrap gap-1.5 px-1">
            {left.map((s) => (
              <button key={s} type="button" onClick={() => setLabels([...labels, s])}
                className="h-7 rounded-full border border-line px-2.5 text-xs text-muted hover:text-fg">+ {s}</button>
            ))}
          </div>
        </>
      )}
    </Field>
  );
}

/* a whole list at once: the tags come out one after another */
const PANTRY = ["Flour", "Butter", "Eggs", "Sugar", "Vanilla", "Salt"];
function Pantry() {
  const [items, setItems] = useState<string[]>([]);
  return (
    <Field label="Ingredients" aside={<button type="button" className="font-medium text-fg underline underline-offset-2"
      onClick={() => setItems(items.length ? [] : PANTRY)}>{items.length ? "Clear" : "Paste a list"}</button>}>
      {(id) => <TagInput id={id} value={items} onValueChange={setItems} placeholder="Type or paste, with commas" />}
    </Field>
  );
}

/* hashtags: tidied as they're added, so "Goo Kit" becomes #gookit */
function Hashtags() {
  return (
    <Field label="Tags for your post">
      {(id) => (
        <TagInput id={id} defaultValue={["#design", "#motion"]} placeholder="Add a tag"
          normalize={(t) => { const h = t.toLowerCase().replace(/[^a-z0-9]/g, ""); return h ? `#${h}` : null; }} />
      )}
    </Field>
  );
}

export function Demos() {
  return (
    <DemoStage scenes={[
      { name: "Recipients", note: "Type an address and press Enter: it buds out of the text. Backspace in the empty field melts the last one back to edit.", demo: <Recipients /> },
      { name: "Skills", note: "Up to eight; add one that's there already and that tag pops instead of doubling.", demo: <Skills /> },
      { name: "Labels", note: "Pick from the suggestions: each buds into the field, and the text glides along to make room.", demo: <Labels /> },
      { name: "Pantry", note: "A pasted list comes in a tag at a time; press a tag's × and it melts into its neighbour.", demo: <Pantry /> },
      { name: "Hashtags", note: "Tidied as they go in: type Goo Kit and press Enter to get #gookit.", demo: <Hashtags /> },
    ]} />
  );
}
