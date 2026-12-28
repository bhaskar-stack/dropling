/* Where the kit is installed from, said once: the docs pages, registry.json and
   the agent guide all take it from here. If it
   ever moves, change this (and the mentions in README.md, which a test checks)
   and run `npm run registry`. */

/** The GitHub repo, which the skills CLI takes as an address. */
export const REPO = "bhaskar-stack/dropling";

/** Where the site lives. The image and address shown when a link is shared are made from it. */
export const SITE = "https://dropling.live";

/** Where one component is installed from: a file on the site with all its code in it (app/r). */
export const itemUrl = (name) => `${SITE}/r/${name}.json`;

/** The command that adds one component, or several. It's our own small package on npm (cli/), which runs the one below. */
export const addCommand = (...names) => `npx dropling add ${names.join(" ")}`;

/** The same thing said to shadcn itself. */
export const shadcnCommand = (...names) => `npx shadcn@latest add ${names.map(itemUrl).join(" ")}`;

/** The command that gives a coding agent the guide. */
export const GUIDE_COMMAND = `npx skills add ${REPO}`;
