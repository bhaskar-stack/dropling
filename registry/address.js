/* Where the kit is installed from, said once: the docs pages, registry.json and
   the agent guide all take it from here. The repo still has its old name. When
   it's renamed, change this (and the mentions in README.md, which a test checks)
   and run `npm run registry`. */

/** The GitHub repo, which the shadcn and skills CLIs both take as an address. */
export const REPO = "bhaskar-stack/goo-kit";

/** Where the site lives. The image and address shown when a link is shared are made from it. */
export const SITE = "https://dropling.dev";

/** The command that adds one component, or several. */
export const addCommand = (...names) => `npx shadcn@latest add ${names.map((n) => `${REPO}/${n}`).join(" ")}`;

/** The command that gives a coding agent the guide. */
export const GUIDE_COMMAND = `npx skills add ${REPO}`;
