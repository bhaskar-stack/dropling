import type { DocsEntry, Relationship } from "./types";

/* The Orbs: one component with six bodies, a page each. What they share (props, access, files) is written
   once here; each page says what its own goo does. */

const STATES = ["Listening", "Thinking", "Searching", "Speaking", "Done", "Error"] as const;

interface Material {
  slug: "swarm" | "taffy" | "spike" | "shell" | "bead" | "lava";
  title: string;
  relationships: Relationship[];
  summary: string;
  whenToUse: string[];
  does: Record<(typeof STATES)[number], string>;
  reducedMotion: string;
  clip: string;
}

const orbPage = ({ slug, title, relationships, summary, whenToUse, does, reducedMotion, clip }: Material): DocsEntry => ({
  slug, title, category: "Orbs", relationships, summary, clip,
  whenToUse: [...whenToUse, "All six orbs take the same props, so one can stand in for another."],
  notFor: "An agent with a face and moods beside a chat (use Mascot), or one that's the whole page (Persona).",
  states: STATES.map((name) => ({ name, color: "var(--gk-color-goo)", does: does[name] })),
  props: [
    { name: "material", type: "\"swarm\" | \"taffy\" | \"spike\" | \"shell\" | \"bead\" | \"lava\"", default: "\"swarm\"", description: `Which orb it is: "${slug}" for this one. The files below hold all six.` },
    { name: "state", type: "\"thinking\" | \"searching\" | \"listening\" | \"speaking\" | \"done\" | \"error\"", default: "\"listening\"", description: "What the agent is doing. Done is also how it rests between jobs." },
    { name: "level", type: "number | (() => number)", default: "0", description: "The voice, 0 to 1: how far it reacts to what it hears while listening, and to its own voice while speaking. A function is read every frame, for a mic's or a player's level." },
    { name: "toward", type: "\"down\" | \"up\" | \"left\" | \"right\"", default: "\"down\"", description: "Where the voice is, so it turns that way while listening." },
    { name: "size", type: "number", default: "96", description: "Width and height in px, with room round it for the goo to move. Most are drawn with fewer, bigger parts as they get smaller, and suit 32 and up; Swarm and Bead stay fine at any size." },
    { name: "name", type: "string", default: "\"Assistant\"", description: "Who it is, for its label: \"Assistant, thinking\"." },
    { name: "labels", type: "Partial<Record<state, string>>", description: "The words for each state in its label and announcements, to change them or translate them." },
    { name: "announce", type: "boolean", default: "false", description: "Say each change of state through a polite live region." },
    { name: "touch", type: "boolean", default: "true", description: "The goo answers a pointer passing over it. It's only for feel, and does nothing." },
  ],
  keyboard: [
    { keys: "Tab", action: "Passes over it: it isn't a control, so it never takes focus." },
  ],
  accessibility: [
    "It's an image (role=\"img\") named by its name and state, like \"Assistant, listening\", so the state is there whenever it's read.",
    "With announce, each change of state is also said through a polite live region (role=\"status\"). Turn it on only when nothing else on the page says what the agent is doing, so it isn't said twice.",
    "The words for each state can be changed or translated with labels; an error reads \"ran into a problem\" by default.",
    "The state is never told by colour: each state gathers, moves or opens differently, and holds a pose of its own when motion is reduced.",
  ],
  reducedMotion: `Each state is a still pose, and changes cut from one to the next: ${reducedMotion} It doesn't follow the pointer.`,
  files: [
    "components/orb/orb.tsx",
    "components/orb/orb.css",
    "engines/orb.js",
    "engines/orb-swarm.js",
    "engines/orb-taffy.js",
    "engines/orb-spike.js",
    "engines/orb-shell.js",
    "engines/orb-bead.js",
    "engines/orb-lava.js",
    "engines/orb-gpu.js",
    "engines/orb-math.js",
    "core/filter.js",
    "core/spring.js",
    "core/mount.js",
    "theme/tokens.css",
  ],
});

export const swarmEntry = orbPage({
  slug: "swarm",
  title: "Swarm",
  relationships: ["Belonging", "Attraction", "Letting go"],
  summary: "A flock of fine grains on a ball, for a voice agent. Where they gather and how they fly says what it's doing.",
  whenToUse: ["An agent working through many things at once: sources, files, messages."],
  does: {
    Listening: "They crowd to the side the voice is on, and each sound ripples back through them.",
    Thinking: "The flock folds over on itself: it bunches into ribbons that roll, split and fold into others.",
    Searching: "They gather into slanted lanes and race along them, as if reading.",
    Speaking: "Its voice throws them off the ball, and they fall back between words.",
    Done: "They settle into a spiral, like the seeds in a sunflower, with a pulse.",
    Error: "The spiral's eye won't close. It twists itself nearly shut, strains, and slips open again.",
  },
  reducedMotion: "crowded on the voice's side (listening), bunched into ribbons (thinking), in slanted lanes (searching), thrown off the ball (speaking), a spiral (done), a spiral with its eye open (error).",
  clip: "8 s loop on the research: the flock folds as it plans, races in lanes as it reads, jumps with its answer, and settles into a spiral when it's saved.",
});

export const taffyEntry = orbPage({
  slug: "taffy",
  title: "Taffy",
  relationships: ["Attraction", "Commitment"],
  summary: "A ball of pulled goo, lit from within, calm in the middle and finely pleated at its edge, for a voice agent. How the pleats lie says what it's doing.",
  whenToUse: ["A voice call, or anywhere it's the main thing on screen: its pleats are fine, so give it 96px or more."],
  does: {
    Listening: "Pleats ring out from the side the voice is on, deeper the louder it is.",
    Thinking: "It's pulled and folded: pleats gather round one side, then another, with a light folded between them.",
    Searching: "One comb of pleats sweeps from end to end, with a light ahead of it.",
    Speaking: "Its voice goes out through the edge, which stands up in a fringe, higher the louder it is, and lights it up from inside.",
    Done: "They lie combed and even, and the light settles, with a pulse.",
    Error: "The pleats lie even but for one snag that drags them towards it. It nearly smooths out, and catches again.",
  },
  reducedMotion: "rings from the voice's side (listening), crossing folds (thinking), one comb (searching), a fringe all round the edge (speaking), even pleats (done), snagged, and grey there (error).",
  clip: "8 s loop on the call: pleats ring out from your voice, fold over as it thinks, sweep as it looks, fringe its edge as it answers, and lie even when the table's booked.",
});

export const spikeEntry = orbPage({
  slug: "spike",
  title: "Spike",
  relationships: ["Attraction", "Growth", "Letting go"],
  summary: "One solid mass of goo that grows points, for a voice agent, the way iron-filled goo does near a magnet.",
  whenToUse: ["Dictation, or anywhere it only has to hear you well: nothing shows how loud you are more plainly."],
  does: {
    Listening: "Points grow toward the voice, longer the louder it is.",
    Thinking: "Folds chase each other across it, each with a row of points along its crest.",
    Searching: "A crest of points runs round and round it.",
    Speaking: "It bristles all over with the sound.",
    Done: "The points settle from the top down, short and even all over, with a pulse.",
    Error: "One side caves in. A single point stands up in the dent as it's pushed out, and goes under when it buckles again.",
  },
  reducedMotion: "points on the voice's side (listening), rows of points along its folds (thinking), points on one side (searching), points all over (speaking), short even points (done), caved in on one side (error).",
  clip: "7 s loop taking a note: points jump toward you with every word, folds chase across it as it tidies up, and they settle, short and even, when it's saved.",
});

export const shellEntry = orbPage({
  slug: "shell",
  title: "Shell",
  relationships: ["Belonging", "Letting go"],
  summary: "A ball in pieces, held on by goo from the middle, for a voice agent. It comes apart to work, and shuts when it's sure.",
  whenToUse: ["An agent that digs through things: files, mail, a long list. It opens piece by piece to look."],
  does: {
    Listening: "Pieces open on the side the voice is on.",
    Thinking: "The halves lift apart and turn against each other.",
    Searching: "Pieces push out in turn, as if it were checking under each.",
    Speaking: "The sound blows it apart, and it draws back between words.",
    Done: "Every seam shuts, with a pulse.",
    Error: "The bottom half drops and hangs from the top by its goo. It hauls itself up, nearly shuts, and drops again.",
  },
  reducedMotion: "open on the voice's side (listening), halves apart (thinking), one piece out (searching), apart (speaking), shut (done), the bottom half hanging (error).",
  clip: "8 s loop on finding a file: it opens to your voice, pushes pieces out as it looks, falls to bits when the file isn't there, gathers, looks again, and shuts when it's found.",
});

export const beadEntry = orbPage({
  slug: "bead",
  title: "Bead",
  relationships: ["Attraction", "Belonging"],
  summary: "A ball of threads strung with fine beads, for a voice agent. The beads never leave their thread; how the threads lie says what it's doing.",
  whenToUse: ["An agent's avatar beside its messages: it stays a clear round shape, even at 24px."],
  does: {
    Listening: "The threads cross like lace all over the ball, round a mouth turned to the voice. Each sound opens the mouth and winds them tighter round it.",
    Thinking: "They stand on end and close up into a sheaf that goes round the ball, as if turning something over.",
    Searching: "They cross and slide over each other, going over every part of the ball.",
    Speaking: "They draw in to a belt, and its voice bursts them into a waveform.",
    Done: "They lie side by side, a ball wound evenly to the end, with a pulse.",
    Error: "Some of them snap and leave a tear in front, loose ends hanging into it. They haul it nearly shut, and it gives.",
  },
  reducedMotion: "lace with its mouth to the voice (listening), a fan of upright threads (thinking), a tangle (searching), a waveform round the middle (speaking), a ball wound even (done), one with a tear in it (error).",
  clip: "6 s loop in the chat: the threads fan round as it thinks, burst into a waveform with each word of the reply, and wind up even when it's sent.",
});

export const lavaEntry = orbPage({
  slug: "lava",
  title: "Lava",
  relationships: ["Belonging", "Letting go", "Origin"],
  summary: "Globs of fine grains in a glass ball, for a voice agent. They join when they meet and pinch apart again, as in a lava lamp.",
  whenToUse: ["Where it's there for a while: a meeting, a long call, a screen left open. It's the calmest of the six."],
  does: {
    Listening: "They pool on the side the voice is on. The pool swells with each sound, and small ones run down the glass into it.",
    Thinking: "They rise up one side and sink down the other, joining and parting as they pass.",
    Searching: "They circle in a slanted ring, and the quick ones catch up with the slow.",
    Speaking: "The other way round: they gather up to the right, and each word pushes small ones out, to run down the glass.",
    Done: "They all join, and fill the glass, with a pulse.",
    Error: "They join, all but one. It's hauled in by its neck, nearly joins, and springs away.",
  },
  reducedMotion: "pooled on the voice's side (listening), spread up and down (thinking), in a ring (searching), gathered up to the right with small ones leaving (speaking), one ball (done), one glob apart (error).",
  clip: "8 s loop in the meeting: it pools toward one person, then the other; the globs rise and part to think, small ones pour out as it sums up, and join into one ball.",
});
