"use client";

/* From the command to it working, for whichever component you pick: the command, the files and the example all follow. */

import { useState } from "react";
import { Select } from "../../../../components/select/select";
import { CodeBlock } from "../../../docs/_shell/code-block";
import { Command, Files } from "../../../docs/_shell/get";
import { Section } from "../../../docs/_shell/page-parts";
import type { Pick } from "../../../docs/_shell/picks";
import { shadcnCommand } from "../../../../registry/address.js";

export function Steps({ picks }: { picks: Pick[] }) {
  const [name, setName] = useState(picks[0].name), { title, files, code } = picks.find((p) => p.name === name)!;
  return (
    <>
      <Section id="add" title="1. Add a component" action={<div className="w-44"><Select aria-label="Component" options={picks.map((p) => ({ value: p.name, label: p.title }))} value={name} onValueChange={setName} /></div>}>
        <p className="text-sm text-muted text-pretty">Run its command in your project. These are a few to start with; every component has its own on its page.</p>
        <Command name={name} />
        <p className="text-sm text-muted text-pretty">It runs shadcn for you. To run that yourself: <Code>{shadcnCommand(name)}</Code></p>
        <Files name={name} files={files} />
      </Section>
      <Section id="tokens" title="2. Bring in the colours, once">
        <p className="text-sm text-muted text-pretty">Every colour comes from this one file. Import it where your app starts: <Code>app/layout.tsx</Code> in Next.js, <Code>src/main.tsx</Code> in Vite.</p>
        <CodeBlock label="Where your app starts" code={'import "@/dropling/theme/tokens.css";'} />
      </Section>
      <Section id="use" title="3. Use it">
        <p className="text-sm text-muted text-pretty">Save this as a file of its own, and put <Code>{`<${code.match(/export function (\w+)/)![1]} />`}</Code> on a page.</p>
        <CodeBlock label={`${title} example`} code={code} />
      </Section>
    </>
  );
}

export const Code = ({ children }: { children: string }) => <code className="rounded bg-line/50 px-1 py-px font-mono text-[0.9em] text-fg">{children}</code>;
