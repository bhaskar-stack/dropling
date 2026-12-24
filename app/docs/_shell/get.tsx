"use client";

/* Getting a component, shown the same way wherever it comes up: the landing, Installation, and the component's own page. */

import { Tabs } from "../../../components/tabs/tabs";
import { addCommand } from "../../../registry/address.js";
import { CopyButton } from "./code-block";
import "./get.css";

/* how each package manager runs something it hasn't installed */
const RUNNERS = { npm: "npx", pnpm: "pnpm dlx", yarn: "yarn dlx", bun: "bunx --bun" };

/* `prompt` adds one more way in: for someone who'd rather hand it to their coding agent. It shows how the prompt starts and
   copies all of it, in a box the same size as a command's, so nothing moves going from one to the other. */
export function Command({ name, prompt }: { name: string; prompt?: string }) {
  const ways = Object.entries(RUNNERS).map(([value, run]) => {
    const code = addCommand(name).replace("npx", run);
    return { value, label: value, content: <div className="get-command"><code>{code}</code><CopyButton code={code} what="the command" /></div> };
  });
  if (prompt) ways.push({
    value: "agent", label: "agent",
    content: <div className="get-command" data-prompt=""><p><code>{prompt.split("\n")[0].replace(/\.$/, "…")}</code><span>The full prompt for your coding agent.</span></p><CopyButton code={prompt} what="the prompt" /></div>,
  });
  return <Tabs aria-label={prompt ? "Ways to add it" : "Package manager"} items={ways} />;
}

/* what lands in the project. What's this component's is in ink, and what it shares with the rest of the kit is grey */
export function Files({ name, files }: { name: string; files: string[] }) {
  const folders = new Map<string, string[]>(), loose: string[] = [];
  for (const f of files) {
    const cut = f.lastIndexOf("/") + 1, folder = f.slice(0, cut);
    if (/^(components|engines)\//.test(f)) folders.set(folder, [...(folders.get(folder) ?? []), f.slice(cut)]);
    else if (!f.startsWith("core/")) loose.push(f);
  }
  const shared = files.filter((f) => f.startsWith("core/")).length;
  return (
    <ul className="get-files" aria-label="Files it adds">
      <li>dropling/
        <ul>
          {[...folders].map(([folder, inside]) => (
            <li key={folder}>{folder}<ul>{inside.map((f) => <li key={f} data-own={folder === "engines/" || folder === `components/${name}/` ? "" : undefined}>{f}</li>)}</ul></li>
          ))}
          <li>core/ <span>{shared} files, shared by the kit</span></li>
          {loose.map((f) => <li key={f}>{f}{f.endsWith("tokens.css") && <> <span>every colour</span></>}</li>)}
        </ul>
      </li>
    </ul>
  );
}
