import type { DocsEntry } from "./types";

export const personaEntry: DocsEntry = {
  slug: "persona",
  title: "Persona",
  category: "Characters",
  relationships: ["Origin", "Commitment", "Attraction", "Removal"],
  summary: "The agent as a whole figure that acts out what it's doing: a goo person, the Mascot grown up, or a portrait.",
  whenToUse: [
    "Screens where the agent is the whole page: an assistant's landing, voice mode, onboarding.",
    "A large, expressive presence: a lone head that pours out a body when it gets to work.",
    "A tile in a call or a voice screen: the portrait fills its own frame.",
  ],
  notFor: "Small spots beside a chat or an input: use Mascot.",
  states: [
    { name: "Idle", color: "var(--dl-persona-idle)", does: "A lone head, breathing and turning to the pointer." },
    { name: "Listening", color: "var(--dl-persona-listening)", does: "Its body pours out; it leans in and cups a hand behind its ear." },
    { name: "Thinking", color: "var(--dl-persona-thinking)", does: "Its chin in its hand, the other arm folded under." },
    { name: "Speaking", color: "var(--dl-persona-speaking)", does: "Its mouth opens with the voice, and its hands rise with it." },
    { name: "Done", color: "var(--dl-persona-done)", does: "Both arms up, grinning." },
    { name: "Error", color: "var(--dl-persona-error)", does: "Melts down into its own shoulders." },
    { name: "Sleeping", color: "var(--dl-persona-sleeping)", does: "Slumps onto its folded arms and breathes slowly." },
  ],
  props: [
    { name: "figure", type: "\"person\" | \"mascot\" | \"portrait\"", default: "\"person\"", description: "Who it is: a goo person with hair, the Mascot grown up, or a portrait, close up in a frame, which does with its head what the others do with their hands. Change it and one grows into the next." },
    { name: "state", type: "\"idle\" | \"listening\" | \"thinking\" | \"speaking\" | \"done\" | \"error\" | \"sleeping\"", default: "\"idle\"", description: "What the agent is doing." },
    { name: "intensity", type: "number", default: "0.5", description: "How hard it's working, 0 to 1: it fidgets quicker as it thinks, and breathes faster." },
    { name: "level", type: "number", description: "The voice, 0 to 1: opens its mouth and lifts its hands when speaking. Leave it out and it babbles on its own." },
    { name: "body", type: "boolean", default: "true", description: "Let the body pour out of the head whenever it's at work (any state but idle). false keeps just the head. The portrait never has one." },
    { name: "colors", type: "boolean | Partial<Record<state, string>>", default: "false", description: "Give each state a colour of its own instead of the accent: the kit's, or yours. They're also CSS variables, like --dl-persona-thinking." },
    { name: "size", type: "number", default: "280", description: "Width and height in px." },
    { name: "name", type: "string", default: "\"Assistant\"", description: "Who it is, for its label: \"Assistant, thinking\"." },
    { name: "labels", type: "Partial<Record<state, string>>", description: "The words for each state in its label and announcements." },
    { name: "announce", type: "boolean", default: "false", description: "Read state changes aloud through a polite live region." },
    { name: "watch", type: "boolean", default: "true", description: "Turn toward the pointer when idle, and look about when left alone." },
  ],
  keyboard: [
    { keys: "Tab", action: "Passes over it: it isn't a control, so it never takes focus." },
  ],
  accessibility: [
    "It's an image (role=\"img\") named by its name and state, like \"Assistant, thinking\".",
    "With announce, each change of state is also said through a polite live region (role=\"status\"). Turn it on only when nothing else on the page says what the agent is doing.",
    "The state never rests on colour alone: each has its own pose and face as well (melted into a puddle for an error, both arms up for done).",
    "Its eyes and mouth are in the colour that sits on the accent, so they keep their contrast on every shade, on light pages and dark.",
    "A poke (click or tap) is only for delight and does nothing else, so there's nothing a keyboard user misses.",
  ],
  reducedMotion:
    "Each state is a still pose that cuts to the next: the hand at its ear, its chin in its hand, the puddle, the slump. The body is simply there or not, and one figure cuts to another. " +
    "No breathing, blinking, following the pointer or reacting to a poke.",
  clip:
    "10 s loop: a lone goo head with a sweep of hair floats and looks at the pointer; it starts listening and a body pours out from under its chin, an arm coming up to cup its ear; " +
    "it thinks with its chin in its hand, then talks with both hands; done, its arms go up. Then its hair draws up into a curl and it's the Mascot, and its head swells to fill the frame: the portrait.",
};
