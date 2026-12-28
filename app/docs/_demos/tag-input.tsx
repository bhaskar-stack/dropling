"use client";

/* Live demos for Tag Input: the places words become a set of tags, each with
   something that follows them, so a tag budding out of the text and melting
   back into it reads as the words changing form, not as a box appearing. */

import { useState } from "react";
import { TagInput } from "../../../components/tag-input/tag-input";
import { DemoStage } from "../_shell/demo-stage";
import { Field } from "../_shell/form";


/* recipients: only addresses get in, tidied to lower case */
function Recipients() {
  const [to, setTo] = useState(["maya@example.com", "jon@example.com"]);
  const [refused, setRefused] = useState("");
  return (
    <Field className="w-80" label="To">
      {(id) => (
        <>
          <TagInput id={id} value={to} onValueChange={(v) => { setTo(v); setRefused(""); }} placeholder="Add people by email"
            normalize={(t) => { const e = t.toLowerCase(); if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return e; setRefused(t); return null; }} />
          <p className="h-5 px-1 text-xs text-muted" aria-live="polite">{refused ? `"${refused}" isn’t an email address` : !to.length ? "Add at least one person" : `${to.length} ${to.length === 1 ? "person" : "people"} will get this`}</p>
        </>
      )}
    </Field>
  );
}

/* skills on a profile, up to eight */
function Skills() {
  const [skills, setSkills] = useState(["Figma", "Prototyping", "Motion"]);
  return (
    <Field className="w-80" label="Skills" aside={`${skills.length} of 8`}>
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
    <Field className="w-80" label="Labels">
      {(id) => (
        <>
          <TagInput id={id} value={labels} onValueChange={setLabels} placeholder="Add a label" />
          <div className="flex min-h-7 flex-wrap gap-1.5 px-1">
            {left.map((s) => (
              <button key={s} type="button" onClick={() => setLabels([...labels, s])}
                className="h-7 rounded-lg border border-line px-2.5 text-xs text-muted hover:text-fg">+ {s}</button>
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
    <Field className="w-80" label="Ingredients" aside={<button type="button" className="font-medium text-fg underline underline-offset-2"
      onClick={() => setItems(items.length ? [] : PANTRY)}>{items.length ? "Clear" : "Paste a list"}</button>}>
      {(id) => <TagInput id={id} value={items} onValueChange={setItems} placeholder="Type or paste, with commas" />}
    </Field>
  );
}

/* hashtags: tidied as they're added, so "Type Design" becomes #typedesign */
function Hashtags() {
  return (
    <Field className="w-80" label="Tags for your post">
      {(id) => (
        <TagInput id={id} defaultValue={["#design", "#motion"]} placeholder="Add a tag"
          normalize={(t) => { const h = t.toLowerCase().replace(/[^a-z0-9]/g, ""); return h ? `#${h}` : null; }} />
      )}
    </Field>
  );
}

export function Demos() {
  return (
    <DemoStage phone={192} scenes={[
      { name: "Recipients", demo: <Recipients /> },
      { name: "Skills", demo: <Skills /> },
      { name: "Labels", demo: <Labels /> },
      { name: "Pantry", demo: <Pantry /> },
      { name: "Hashtags", demo: <Hashtags /> },
    ]} />
  );
}
