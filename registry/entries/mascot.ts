import type { DocsEntry } from "./types";

export const mascotEntry: DocsEntry = {
  slug: "mascot",
  title: "Mascot",
  category: "Characters",
  relationships: ["Attraction", "Commitment", "Origin", "Removal"],
  summary: "A Blob that shows what an agent is doing by how its goo behaves.",
  whenToUse: [
    "The face of an assistant or AI feature, beside a chat or an input.",
    "Showing what an agent is doing at a glance.",
  ],
  notFor: "Screens where the agent is the whole page: use Persona.",
  states: [
    { name: "Idle", color: "var(--gk-mascot-idle)", does: "Breathes, blinks and watches the pointer." },
    { name: "Listening", color: "var(--gk-mascot-listening)", does: "Leans in and reaches an arm toward the input." },
    { name: "Thinking", color: "var(--gk-mascot-thinking)", does: "Glances up as a drop buds off and circles its head." },
    { name: "Speaking", color: "var(--gk-mascot-speaking)", does: "Its mouth moves with the voice; little drops pop off." },
    { name: "Done", color: "var(--gk-mascot-done)", does: "Gulps, wobbles and smiles; a goo tick draws itself." },
    { name: "Error", color: "var(--gk-mascot-error)", does: "Shudders, looks worried and drips a red drop." },
    { name: "Sleeping", color: "var(--gk-mascot-sleeping)", does: "Sags, shuts its eyes and blows bubbles." },
  ],
  props: [
    { name: "state", type: "\"idle\" | \"listening\" | \"thinking\" | \"speaking\" | \"done\" | \"error\" | \"sleeping\"", default: "\"idle\"", description: "What the agent is doing." },
    { name: "intensity", type: "number", default: "0.5", description: "How hard it's working, 0 to 1: more drops, faster, and quicker breathing." },
    { name: "level", type: "number", description: "The voice, 0 to 1: drives the mouth when speaking and the reach when listening. Leave it out and it babbles on its own." },
    { name: "toward", type: "\"down\" | \"up\" | \"left\" | \"right\"", default: "\"down\"", description: "Where the input is, so listening leans and reaches that way." },
    { name: "seed", type: "string | number", default: "\"mascot\"", description: "Its body: the same seed always gives the same Mascot, so a product can pick its own." },
    { name: "size", type: "number", default: "96", description: "Width and height in px." },
    { name: "name", type: "string", default: "\"Assistant\"", description: "Who it is, for its label: \"Assistant, thinking\"." },
    { name: "labels", type: "Partial<Record<state, string>>", description: "The words for each state in its label and announcements, to change them or translate them." },
    { name: "colors", type: "boolean | Partial<Record<state, string>>", default: "false", description: "Give each state a colour of its own instead of the accent: true for the kit's, or your own for any of them. Also set as --gk-mascot-idle, --gk-mascot-thinking… for the rest of the page." },
    { name: "facing", type: "\"front\" | \"left\" | \"right\" | \"away\"", default: "\"front\"", description: "Which way it faces, in any state. Turn it away while someone types a password, or when it's busy with something else." },
    { name: "announce", type: "boolean", default: "false", description: "Read state changes aloud through a polite live region." },
    { name: "watch", type: "boolean", default: "true", description: "Follow the pointer when idle, and fidget when left alone." },
  ],
  keyboard: [
    { keys: "Tab", action: "Passes over it: it isn't a control, so it never takes focus." },
  ],
  accessibility: [
    "It's an image (role=\"img\") named by its name and state, like \"Assistant, thinking\", so the state is there whenever it's read.",
    "With announce, each change of state is also said through a polite live region (role=\"status\"). Turn it on only when nothing else on the page says what the agent is doing, so it isn't said twice.",
    "The words for each state can be changed or translated with labels; an error reads \"ran into a problem\" by default.",
    "Facing away isn't announced. When it means something, say so on the page or through labels.",
    "A poke (click or tap) is only for delight and does nothing else, so there's nothing a keyboard user misses.",
    "The state never rests on colour alone, with or without colors: the error's red comes with worried eyes and a shudder, done's green or brighter shade with a smile and a tick.",
    "With colors, the eyes turn white on the light theme and near black on the dark one, where the colours are lighter, so they keep their contrast on every state.",
  ],
  reducedMotion:
    "Each state is a still pose and changes cut from one to the next: the arm reached out, one drop above its head, the mouth half open, " +
    "the tick drawn, the red drop hanging, one bubble afloat, the sag and shut eyes. No breathing, blinking, fidgeting or reacting, and it faces another way at once. " +
    "The sheen, the floor glow and the shade shift stay.",
  clip:
    "10 s loop: idle and watching; text is typed below and it leans in, reaching toward it; sent, it thinks, drops starting to circle " +
    "faster as intensity rises; the reply streams in and its mouth talks, popping drops; done, it gulps and the tick draws itself; a short " +
    "error shudders and drips red; then it sags and falls asleep, bubbles floating off.",
};
