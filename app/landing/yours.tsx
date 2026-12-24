"use client";

/* What you get, for the one who'll be living with the code. Pick a component and the command, the prompt and the files change together. */

import { useState } from "react";
import { Select } from "../../components/select/select";
import { Command, Files } from "../docs/_shell/get";
import type { Pick } from "../docs/_shell/picks";

export function Yours({ picks }: { picks: Omit<Pick, "code">[] }) {
  const [name, setName] = useState(picks[0].name), { files, prompt } = picks.find((p) => p.name === name)!;
  return (
    <div className="land-yours">
      <Select aria-label="Component" options={picks.map((p) => ({ value: p.name, label: p.title }))} value={name} onValueChange={setName} />
      <Command name={name} prompt={prompt} />
      <Files name={name} files={files} />
    </div>
  );
}
