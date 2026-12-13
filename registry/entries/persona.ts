import type { DocsEntry } from "./types";

export const personaEntry: DocsEntry = {
  slug: "persona",
  title: "Persona",
  category: "Characters",
  relationships: ["Origin", "Commitment", "Attraction", "Removal"],
  summary: "The agent's full figure: a goo bust that grows its body and glows in its state's colours.",
  description:
    "Mascot's big sibling, for the places an agent is the whole screen: an assistant's landing, a voice mode, onboarding. Idle, it's a " +
    "lone head floating there, breathing, blinking and watching the pointer. Give it something to do and its body comes out of it: a " +
    "drop swells from under its chin, runs down into a broad neck and spreads into shoulders, while the head rises and settles onto it " +
    "with a bob; back to idle, the body draws back in. The head is a skull, broad in the crown and narrowing to a soft chin, and its " +
    "face is light: oval eyes whose glow spills onto the cheeks below, lids that close over them from above and below to make each " +
    "mood, and a thin, slightly lopsided mouth. The neck is lit from within, with the jaw's shadow across its top, and the shoulders " +
    "deepen as they melt into the page. Pools of colour drift about inside it and a glow of the same colours spills round it. Each " +
    "state has colours of its own that cross-fade as it changes, and a face and pose to match: idle is the head alone, turning toward " +
    "you; listening leans in, eyes level and half-lidded, glowing with the voice; thinking turns its head side to side, glancing up, " +
    "mouth pressed flat, the colours flowing faster; speaking opens its mouth with the voice; done grins with crescent eyes and nods as " +
    "a wave of light runs down it; error scowls and its head swells into a crown of goo spikes, shuddering now and then; sleeping shuts " +
    "its eyes, its head drooping on its neck, and goo z's rise off it, each a drop that unfolds into a Z and thins away. Poke it and it startles: eyes wide, mouth an O, spikes flicking out. It takes Mascot's " +
    "states and props, so one can stand in for the other.",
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
