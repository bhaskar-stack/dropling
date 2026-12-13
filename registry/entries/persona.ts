import type { DocsEntry } from "./types";

export const personaEntry: DocsEntry = {
  slug: "persona",
  title: "Persona",
  category: "Characters",
  relationships: ["Origin", "Commitment", "Attraction", "Removal"],
  summary: "The agent's full figure: a goo bust that grows its body and glows in its state's colours.",
  whenToUse: [
    "Screens where the agent is the whole page: an assistant's landing, voice mode, onboarding.",
    "A large, expressive presence that grows a body when it gets to work.",
  ],
  notFor: "Small spots beside a chat or an input: use Mascot.",
  states: [
    { name: "Idle", color: "var(--gk-persona-idle)", does: "A lone head, breathing and watching you." },
    { name: "Listening", color: "var(--gk-persona-listening)", does: "Its body comes out; it leans in, glowing with the voice." },
    { name: "Thinking", color: "var(--gk-persona-thinking)", does: "Turns its head side to side, glancing up." },
    { name: "Speaking", color: "var(--gk-persona-speaking)", does: "Its mouth opens with the voice." },
    { name: "Done", color: "var(--gk-persona-done)", does: "Grins with crescent eyes and nods." },
    { name: "Error", color: "var(--gk-persona-error)", does: "Scowls as its head swells into goo spikes." },
    { name: "Sleeping", color: "var(--gk-persona-sleeping)", does: "Eyes shut, head drooping; goo z's rise off it." },
  ],
  props: [
    { name: "state", type: "\"idle\" | \"listening\" | \"thinking\" | \"speaking\" | \"done\" | \"error\" | \"sleeping\"", default: "\"idle\"", description: "What the agent is doing." },
    { name: "intensity", type: "number", default: "0.5", description: "How hard it's working, 0 to 1: faster colours, a brighter glow, taller spikes." },
    { name: "level", type: "number", description: "The voice, 0 to 1: brightens the glow when listening, moves the mouth when speaking. Leave it out and it babbles on its own." },
    { name: "body", type: "boolean", default: "true", description: "Let the body grow out of the head whenever it's at work (any state but idle). false keeps just the head." },
    { name: "palette", type: "\"state\" | \"accent\"", default: "\"state\"", description: "Each state's own colours, or shades of the accent to match a brand (an error still runs red). Every state's colours are also CSS variables, like --gk-persona-thinking." },
    { name: "size", type: "number", default: "280", description: "Width and height in px." },
    { name: "name", type: "string", default: "\"Assistant\"", description: "Who it is, for its label: \"Assistant, thinking\"." },
    { name: "labels", type: "Partial<Record<state, string>>", description: "The words for each state in its label and announcements." },
    { name: "announce", type: "boolean", default: "false", description: "Read state changes aloud through a polite live region." },
    { name: "watch", type: "boolean", default: "true", description: "Turn its head toward the pointer when idle, speaking or done." },
  ],
  keyboard: [
    { keys: "Tab", action: "Passes over it: it isn't a control, so it never takes focus." },
  ],
  accessibility: [
    "It's an image (role=\"img\") named by its name and state, like \"Assistant, thinking\".",
    "With announce, each change of state is also said through a polite live region (role=\"status\"). Turn it on only when nothing else on the page says what the agent is doing.",
    "The state never rests on colour alone: each has its own pose and face as well (spikes and worried eyes for an error, a nod and a smile for done).",
    "Its eyes and mouth are light with a soft glow, so they read on every state's colours, on light pages and dark.",
    "A poke (click or tap) is only for delight and does nothing else, so there's nothing a keyboard user misses.",
  ],
  reducedMotion:
    "The body is simply there or not (idle is the head alone), with no growing in. The colours hold still, and each state is a still pose that cuts to the next: the head " +
    "turned and glancing up for thinking, the head swollen into spikes for an error, the droop and three still z's for sleeping. No breathing, blinking or startling.",
  clip:
    "10 s loop on a dark page: a lone blue head floats and looks at the pointer; it starts listening and, glowing teal, a drop runs " +
    "down from under its chin into a neck and spreads into shoulders, the head rising and settling onto it with a bob; then thinks, turning its head as purple and pink flow faster; " +
    "it speaks in amber; done, it nods and a wave of light runs down it in green; then it sags to sleep in grey.",
  files: [
    "components/persona/persona.tsx",
    "components/persona/persona.css",
    "engines/persona.js",
    "engines/character.js",
    "engines/mascot.js",
    "core/body.js",
    "core/spring.js",
    "core/mount.js",
  ],
};
