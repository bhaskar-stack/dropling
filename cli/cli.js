#!/usr/bin/env node
/* The short way to add a component: `npx dropling add slider`. It hands each name to shadcn as an address on the site, and
   shadcn copies the code in, so there's nothing here to keep up to date but the address. */
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { realpathSync } from "node:fs";

export const SITE = "https://dropling.live";

/* whatever ran this runs shadcn too: someone with only bun has no npx */
const RUNNERS = { bun: ["bunx", "--bun"], pnpm: ["pnpm", "dlx"] };
const HELP = `Dropling

  npx dropling add slider
  npx dropling add slider popover

Every component: ${SITE}/overview`;

/**
 * What to run, or what to say instead.
 * @param {string[]} args  what was typed after `dropling`
 * @param {string} [agent]  who's running it, as package managers put it: "pnpm/12.4.2 npm/? node/v26"
 * @returns {{ run: string[] } | { say: string, wrong: boolean }}
 */
export function plan([what, ...rest], agent = "") {
  const flags = rest.filter((a) => a.startsWith("-")), names = rest.filter((a) => !a.startsWith("-"));
  if (what !== "add" || !names.length) return { say: HELP, wrong: !!what && !["help", "--help", "-h"].includes(what) };
  /* these end up in a command, so only plain ones go any further */
  const name = names.find((n) => !/^[a-z0-9-]+$/.test(n)), flag = flags.find((f) => !/^--?[a-z][a-z-]*$/.test(f));
  if (name) return { say: `"${name}" isn't a component's name. They're all at ${SITE}/overview`, wrong: true };
  if (flag) return { say: `"${flag}" isn't an option this takes. Try --yes or --overwrite.`, wrong: true };
  return { run: [...(RUNNERS[agent.split("/")[0]] ?? ["npx"]), "shadcn@latest", "add", ...names.map((n) => `${SITE}/r/${n}.json`), ...flags] };
}

/* only when it's run, not when a test reads it; npx gets here through a link, so follow that first */
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const next = plan(process.argv.slice(2), process.env.npm_config_user_agent);
  if ("say" in next) {
    console.log(next.say);
    process.exit(next.wrong ? 1 : 0);
  }
  /* npx tells whatever it runs which package it came from, and a second npx would take that as its own */
  const env = { ...process.env };
  delete env.npm_config_package;
  const [run, ...args] = next.run, { status, error } = spawnSync(run, args, { stdio: "inherit", shell: process.platform === "win32", env });
  if (error) console.error(`Couldn't start ${run}: ${error.message}`);
  process.exit(status ?? 1);
}
