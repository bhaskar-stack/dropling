import type { DocsEntry } from "./types";

export const mascotEntry: DocsEntry = {
  slug: "mascot",
  title: "Mascot",
  category: "Characters",
  relationships: ["Attraction", "Commitment", "Origin", "Removal"],
  summary: "A Blob that shows what an agent is doing by how its goo behaves.",
  description:
    "A Blob with a job: the face of an assistant or an AI feature, telling the user what the agent is doing by what its goo does. " +
    "Idle, it's a Blob: it breathes, blinks, watches the pointer and fidgets. Listening, it leans toward the input with wide eyes and " +
    "reaches a lobe out on a neck like an arm, pulsing with the voice. Thinking, it glances up while a drop buds off its head, circles it " +
    "and melts back in. Speaking, a mouth opens and closes with the voice and little drops pop off its sides. Done, it gulps, wobbles, " +
    "smiles and a tick of goo draws itself beside it. Error, it shudders, its eyes go worried and a red drop drips off its side. " +
    "Sleeping, it sags, shuts its eyes, breathes slowly and blows bubbles that float away. Nothing swaps between states: the eyes bend " +
    "from one shape to the next and each state's goo grows in or draws back. By default its colour stays the accent, shifting a step brighter " +
    "when done and dimmer asleep, and the only other colour is the danger red of the error drop. Turn on colors and each state wears its own " +
    "(blue idle, teal listening, purple thinking, amber speaking, green done, red error, slate asleep), easing from one to the next; the same " +
    "colours are there as CSS variables for a dot or a badge beside it. Intensity says how hard it's working: more drops, " +
    "moving faster, and quicker breathing.",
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
    "A poke (click or tap) is only for delight and does nothing else, so there's nothing a keyboard user misses.",
    "The state never rests on colour alone, with or without colors: the error's red comes with worried eyes and a shudder, done's green or brighter shade with a smile and a tick.",
    "With colors, the eyes turn white on the light theme and near black on the dark one, where the colours are lighter, so they keep their contrast on every state.",
  ],
  reducedMotion:
    "Each state is a still pose and changes cut from one to the next: the arm reached out, one drop above its head, the mouth half open, " +
    "the tick drawn, the red drop hanging, one bubble afloat, the sag and shut eyes. No breathing, blinking, fidgeting or reacting. " +
    "The sheen, the floor glow and the shade shift stay.",
  clip:
    "10 s loop: idle and watching; text is typed below and it leans in, reaching toward it; sent, it thinks, drops starting to circle " +
    "faster as intensity rises; the reply streams in and its mouth talks, popping drops; done, it gulps and the tick draws itself; a short " +
    "error shudders and drips red; then it sags and falls asleep, bubbles floating off.",
  files: [
    "components/mascot/mascot.tsx",
    "components/mascot/mascot.css",
    "engines/mascot.js",
    "engines/character.js",
    "core/body.js",
    "core/spring.js",
    "core/filter.js",
    "core/mount.js",
  ],
};
