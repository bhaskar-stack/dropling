/* What a card hands to a coding agent, and the code it hands to a person. The
   prompt stands on its own: someone pastes it into any agent, in a project
   that has never heard of the kit, and it's enough to get the component in and
   working. The guide has the rest, so the prompt only points to it. */

import { addCommand, GUIDE_COMMAND } from "./address.js";

/**
 * The usage example, with an orb's own material in it: the orbs share one component, and so one example.
 * @param {string} example  the file in registry/examples
 * @param {string} slug
 * @param {string} name     the registry item; for an orb, "orb"
 */
export const usage = (example, slug, name) =>
  (name === "orb" ? example.replace(/material="\w+"/, `material="${slug}"`) : example).trim() + "\n";

/** @param {{ title: string, name: string, summary: string, notFor?: string, code: string }} what */
export const agentPrompt = ({ title, name, summary, notFor, code }) => `Add the ${title} component to this project.

What it is: ${summary}${notFor ? `\nNot for: ${notFor}` : ""}

1. Install it: ${addCommand(name)}
   The files land in dropling/ and import each other, so keep them where they are.
2. The first time only: add import "@/dropling/theme/tokens.css"; where the app starts (app/layout.tsx in Next.js, src/main.tsx in Vite), and set "allowJs": true in the tsconfig that covers dropling/.
3. Use it where it fits in what we're building, starting from the example below. If it isn't clear where it belongs, ask me first.
4. Match the project's colours by overriding the --dl-color-* tokens. Don't edit the files in dropling/, and don't add focus rings or shadows: focus and motion are built in.

\`\`\`tsx
${code.trim()}
\`\`\`

For the full guide to the kit: ${GUIDE_COMMAND}
`;
