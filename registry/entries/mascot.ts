import type { DocsEntry } from "./types";

export const mascotEntry: DocsEntry = {
  slug: "mascot",
  title: "Mascot",
  category: "Characters",
  relationships: ["Attraction", "Commitment", "Origin", "Removal"],
  summary: "A drop of goo with a face, that shows what an agent is doing by the shape it takes.",
  whenToUse: [
    "The face of an assistant or AI feature, beside a chat or an input.",
    "Showing what an agent is doing at a glance.",
  ],
  notFor: "Screens where the agent is the whole page: use Persona.",
  states: [
    { name: "Idle", color: "var(--dl-mascot-idle)", does: "Breathes, blinks, looks about and turns toward the pointer." },
    { name: "Listening", color: "var(--dl-mascot-listening)", does: "Leans toward the input and grows an ear that swells with the voice." },
    { name: "Thinking", color: "var(--dl-mascot-thinking)", does: "Its curl winds up like soft serve, faster the harder it works." },
    { name: "Speaking", color: "var(--dl-mascot-speaking)", does: "Its mouth opens with the voice, and each word runs up its curl." },
    { name: "Done", color: "var(--dl-mascot-done)", does: "Squashes, hops twice with its arms up and lands grinning." },
    { name: "Error", color: "var(--dl-mascot-error)", does: "Melts into a puddle, its eyes sliding down." },
    { name: "Sleeping", color: "var(--dl-mascot-sleeping)", does: "Sinks flat, eyes shut, with a bubble that fills as it breathes out." },
  ],
  props: [
    { name: "state", type: "\"idle\" | \"listening\" | \"thinking\" | \"speaking\" | \"done\" | \"error\" | \"sleeping\"", default: "\"idle\"", description: "What the agent is doing." },
    { name: "intensity", type: "number", default: "0.5", description: "How hard it’s working, 0 to 1: its curl winds tighter and faster, and it breathes quicker." },
    { name: "level", type: "number", description: "The voice, 0 to 1: drives its mouth when speaking and its ear when listening. Leave it out and it babbles on its own." },
    { name: "toward", type: "\"down\" | \"up\" | \"left\" | \"right\"", default: "\"down\"", description: "Where the input is, so listening leans that way and grows its ear on that side." },
    { name: "seed", type: "string | number", default: "\"mascot\"", description: "Its build, a little wider, taller or wider-eyed: the same seed always gives the same Mascot, so a product can pick its own." },
    { name: "size", type: "number", default: "96", description: "Width and height in px." },
    { name: "name", type: "string", default: "\"Assistant\"", description: "Who it is, for its label: \"Assistant, thinking\"." },
    { name: "labels", type: "Partial<Record<state, string>>", description: "The words for each state in its label and announcements, to change them or translate them." },
    { name: "colors", type: "boolean | Partial<Record<state, string>>", default: "false", description: "Give each state a colour of its own instead of the accent: true for the kit’s, or your own for any of them. Also set as --dl-mascot-idle, --dl-mascot-thinking… for the rest of the page." },
    { name: "facing", type: "\"front\" | \"left\" | \"right\" | \"away\"", default: "\"front\"", description: "Which way it faces, in any state. Turn it away while someone types a password, or when it’s busy with something else." },
    { name: "sound", type: "boolean | number", default: "false", description: "Give it a voice, made from code: true, or how loud from 0 to 1. A poke pops, done is two hops and a cheer, and an error sags. Its size and seed set its note. Nothing plays before the first click, tap or key on the page." },
    { name: "announce", type: "boolean", default: "false", description: "Read state changes aloud through a polite live region." },
    { name: "watch", type: "boolean", default: "true", description: "Follow the pointer when idle, and fidget when left alone." },
  ],
  keyboard: [
    { keys: "Tab", action: "Passes over it: it isn’t a control, so it never takes focus." },
  ],
  accessibility: [
    "It’s an image (role=\"img\") named by its name and state, like \"Assistant, thinking\", so the state is there whenever it’s read.",
    "With announce, each change of state is also said through a polite live region (role=\"status\"). Turn it on only when nothing else on the page says what the agent is doing, so it isn’t said twice.",
    "The words for each state can be changed or translated with labels; an error reads \"ran into a problem\" by default.",
    "Facing away isn’t announced. When it means something, say so on the page or through labels.",
    "A poke (click or tap) is only for delight and does nothing else, so there’s nothing a keyboard user misses.",
    "Sound is off unless you turn it on, and never the only sign of anything: every sound goes with a move or a change of state you can see. Give people a way to turn it off.",
    "The state never rests on colour alone, with or without colors: every state has an outline of its own, so error is a puddle and done has its arms up, whatever the colour.",
    "With colors, the eyes turn white on the light theme and near black on the dark one, where the colours are lighter, so they keep their contrast on every state.",
  ],
  reducedMotion:
    "Each state is a still pose and changes cut from one to the next: the ear out, the curl wound, the mouth open, the arms up, the puddle, the bubble half full. " +
    "No breathing, blinking, hopping or reacting, and it faces another way at once. With sound on, done and error are still heard, without the hops.",
  clip:
    "10 s loop: idle and watching; text is typed beside it and it leans in, growing an ear; sent, its curl winds up, faster as intensity rises; " +
    "the reply streams in and its mouth talks, each word running up the curl; done, it hops with its arms up; an error melts it into a puddle; " +
    "then it gathers itself up, sinks and falls asleep, a bubble filling as it breathes.",
};
