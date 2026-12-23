"use client";

/* What you get, for the one who'll be living with the code. Pick a component and the command and its files change
   together: what's only that component's is in ink, and what it shares with the rest of the kit is grey. */

import { useEffect, useState } from "react";
import { Copy01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Select } from "../../components/select/select";
import { Tabs } from "../../components/tabs/tabs";
import { addCommand } from "../../registry/address.js";

export interface Kept { name: string; title: string; files: string[] }

/* how each package manager runs something it hasn't installed */
const RUNNERS = { npm: "npx", pnpm: "pnpm dlx", yarn: "yarn dlx", bun: "bunx --bun" };

function Command({ code }: { code: string }) {
  const [copied, setCopied] = useState("");
  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(""), 1400);
    return () => clearTimeout(id);
  }, [copied]);
  const done = copied === code;
  return (
    <div className="land-command">
      <code>{code}</code>
      <button type="button" aria-label="Copy the command" onClick={() => navigator.clipboard?.writeText(code).then(() => setCopied(code), () => {})}><HugeiconsIcon icon={done ? Tick02Icon : Copy01Icon} size={16} strokeWidth={1.8} aria-hidden /></button>
      <span className="sr-only" role="status">{done ? "Copied" : ""}</span>
    </div>
  );
}

export function Yours({ items }: { items: Kept[] }) {
  const [name, setName] = useState(items[0].name), { files } = items.find((i) => i.name === name)!;
  const inside = (folder: string) => files.filter((f) => f.startsWith(folder)).map((f) => f.slice(folder.length));
  const own = `components/${name}/`, shared = inside("core/").length;
  return (
    <div className="land-yours">
      <Select aria-label="Component" options={items.map((i) => ({ value: i.name, label: i.title }))} value={name} onValueChange={setName} />
      <Tabs aria-label="Package manager" items={Object.entries(RUNNERS).map(([value, run]) => ({ value, label: value, content: <Command code={addCommand(name).replace("npx", run)} /> }))} />
      <ul className="land-files" aria-label="Files it adds">
        <li>goo/
          <ul>
            <li>{own}<ul>{inside(own).map((f) => <li key={f} data-own="">{f}</li>)}</ul></li>
            <li>engines/<ul>{inside("engines/").map((f) => <li key={f} data-own="">{f}</li>)}</ul></li>
            <li>core/ <span>{shared} files, shared by the kit</span></li>
            <li>theme/tokens.css <span>every colour</span></li>
            <li>LICENSE</li>
          </ul>
        </li>
      </ul>
    </div>
  );
}
