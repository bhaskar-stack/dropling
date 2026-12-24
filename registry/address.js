/* Where the kit is installed from, said once: the docs pages, registry.json and
   the agent guide all take it from here. The repo still has its old name. When
   it's renamed, or the kit has a site of its own, change this (and the two
   mentions in README.md) and run `npm run registry`. */

/** The GitHub repo, which the shadcn and skills CLIs both take as an address. */
export const REPO = "bhaskar-stack/goo-kit";

/** The command that adds one component, or several. */
export const addCommand = (...names) => `npx shadcn@latest add ${names.map((n) => `${REPO}/${n}`).join(" ")}`;

/** The command that gives a coding agent the guide. */
export const GUIDE_COMMAND = `npx skills add ${REPO}`;
