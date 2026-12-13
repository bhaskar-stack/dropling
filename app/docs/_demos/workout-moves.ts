/*
  The workout figure's anatomy and its moves, as data.

  The figure is drawn side on, facing right, on a floor at y = 100 of a
  320-wide stage. Its skeleton hangs off the hip; each pose gives the pinned
  part's place and where every bone points (degrees: 0 right, 90 down, -90
  up), so a planted foot stays planted through the rep and the limbs swing
  round their joints. "N" is the near limb, "F" the far one.

  The proportions are chunky on purpose (a big head, a solid trunk, thick
  limbs ending in round hands and feet), so the figure reads as a defined
  little body and not a stick drawing, and every pose keeps the hands clear
  of the trunk so they can be seen.

  Each move loops between its two keys: go, hold, come back, hold (ms). still
  is the key that tells the move best, shown alone under reduced motion.
  muscles is what the move works, named for the card and picked out on the
  figure in solid accent.
*/

type Pose = Record<string, number[]>;

export const BONES = {
  hip: {},
  chest: { from: "hip", length: 22 },
  head: { from: "chest", length: 20 },        // long enough that the head clears the shoulders and a neck shows between
  kneeN: { from: "hip", length: 19 }, ankleN: { from: "kneeN", length: 19 }, toeN: { from: "ankleN", length: 7 },
  kneeF: { from: "hip", length: 19 }, ankleF: { from: "kneeF", length: 19 }, toeF: { from: "ankleF", length: 7 },
  /* the shoulder sits on the chest: it's where the arm grows out of the trunk, so the arm never starts in mid-air */
  shoulderN: { from: "chest", length: 0 }, elbowN: { from: "shoulderN", length: 13 }, handN: { from: "elbowN", length: 12 },
  shoulderF: { from: "chest", length: 0 }, elbowF: { from: "shoulderF", length: 13 }, handF: { from: "elbowF", length: 12 },
  weight: { from: "handN", length: 7 },        // the goblet squat's weight, resting on the hands at the chest
};

export const RADII: Record<string, number> = {
  head: 9.5, chest: 9, hip: 8.5,
  kneeN: 5.8, ankleN: 4.8, toeN: 3.4, kneeF: 5.8, ankleF: 4.8, toeF: 3.4,
  shoulderN: 5.4, elbowN: 4.4, handN: 4.6, shoulderF: 5.4, elbowF: 4.4, handF: 4.6,
  weight: 7,
};
/* the ends trail their joints a little */
export const LOOSE = ["head", "handN", "handF", "toeN", "toeF", "weight"];

const limb = (s: string) => [
  { from: "hip", to: `knee${s}`, beads: 2, taper: 0.95 },
  { from: `knee${s}`, to: `ankle${s}`, beads: 2, taper: 0.9 },
  { from: `ankle${s}`, to: `toe${s}`, beads: 1, taper: 0.95 },
];
const arm = (s: string) => [
  { from: `shoulder${s}`, to: `elbow${s}`, beads: 2, taper: 0.95 },
  { from: `elbow${s}`, to: `hand${s}`, beads: 1, taper: 0.85 },
];
/* beads along each bone, so the circles read as limbs; the neck pinches */
export const JOINS = [
  { from: "hip", to: "chest", beads: 2, taper: 1 },
  { from: "chest", to: "head", beads: 1, taper: 0.4 },    // the neck: one thin bead, so it pinches in under the head
  ...limb("N"), ...limb("F"), ...arm("N"), ...arm("F"),
];
const names = (js: { from: string; to: string }[]) => js.map((j) => `${j.from}-${j.to}`);

/*
  The figure is drawn in layers, back to front, each through the goo filter:
  the far limbs in the palest tint, so they sit behind; the trunk, head and
  near leg a step stronger; the head on its own, so the goo can't fill the
  fold under it and it sits as a ball on its neck; the near arm stronger
  again, so it reads where it crosses the trunk, growing out of a round
  shoulder; and last the
  worked muscles in solid accent. The weight is a prop, not the body: a layer
  of its own in a neutral ink, under the near arm, so the hand closes over it
  as a hand instead of melting into it.
*/
export const LAYERS = {
  far: { parts: ["kneeF", "ankleF", "toeF", "shoulderF", "elbowF", "handF"], joins: names([...limb("F"), ...arm("F")]) },
  trunk: { parts: ["hip", "chest", "kneeN", "ankleN", "toeN"], joins: names([JOINS[0], JOINS[1], ...limb("N")]) },
  head: { parts: ["head"], joins: [] },
  weight: { parts: ["weight"], joins: [] },
  arm: { parts: ["shoulderN", "elbowN", "handN"], joins: names(arm("N")) },
};

export type Move = {
  pin: string; keys: [Pose, Pose]; beats: [number, number, number, number]; still: 0 | 1;
  muscles: { label: string; parts: string[]; joins: string[] };
};

export const MOVES: Record<"squat" | "lunge" | "bridge" | "plank", Move> = {
  /* stand, then sit back until the thighs are level, the weight hugged to the chest */
  squat: {
    pin: "ankleN",
    keys: [
      { hip: [165, 95], chest: [-90], head: [-90], kneeN: [90], ankleN: [90], toeN: [0], kneeF: [92], ankleF: [90], toeF: [0],
        elbowN: [40], handN: [-40], elbowF: [44], handF: [-36], weight: [-120, 1] },
      { hip: [165, 95], chest: [-65], head: [-72], kneeN: [15], ankleN: [105], toeN: [0], kneeF: [18], ankleF: [104], toeF: [0],
        elbowN: [45], handN: [-30], elbowF: [49], handF: [-26], weight: [-120, 1] },
    ],
    beats: [750, 250, 650, 450],
    still: 1,
    muscles: { label: "Quads · Glutes", parts: ["hip", "kneeN"], joins: ["hip-kneeN"] },
  },
  /* stand on the front foot, step back and lower the back knee to the floor, hands clasped out in front */
  lunge: {
    pin: "ankleN",
    keys: [
      { hip: [176, 95], chest: [-90], head: [-90], kneeN: [90], ankleN: [90], toeN: [0], kneeF: [90], ankleF: [90], toeF: [0],
        elbowN: [60], handN: [0], elbowF: [64], handF: [4], weight: [90, 0] },
      { hip: [176, 95], chest: [-88], head: [-86], kneeN: [5], ankleN: [90], toeN: [0], kneeF: [110], ankleF: [190], toeF: [110],
        elbowN: [60], handN: [0], elbowF: [64], handF: [4], weight: [90, 0] },
    ],
    beats: [700, 250, 650, 450],
    still: 1,
    muscles: { label: "Glutes · Quads", parts: ["hip", "kneeN"], joins: ["hip-kneeN"] },
  },
  /* on the back, knees up, arms reaching up: drive the hips up into a line and hold the squeeze */
  bridge: {
    pin: "ankleN",
    keys: [
      { hip: [190, 95], chest: [180], head: [183], kneeN: [-45], ankleN: [70], toeN: [0], kneeF: [-42], ankleF: [72], toeF: [0],
        elbowN: [-80], handN: [-85], elbowF: [-74], handF: [-80], weight: [90, 0] },
      { hip: [190, 95], chest: [155], head: [183], kneeN: [-15], ankleN: [80], toeN: [0], kneeF: [-12], ankleF: [82], toeF: [0],
        elbowN: [-80], handN: [-85], elbowF: [-74], handF: [-80], weight: [90, 0] },
    ],
    beats: [500, 1000, 600, 350],
    still: 1,
    muscles: { label: "Glutes · Hamstrings", parts: ["hip"], joins: ["hip-kneeN"] },
  },
  /* up on straight arms and toes in one line; the hold breathes rather than reps */
  plank: {
    pin: "toeN",
    keys: [
      { hip: [112, 96.5], chest: [-20], head: [-15], kneeN: [162.5], ankleN: [162.5], toeN: [100], kneeF: [163.5], ankleF: [163.5], toeF: [100],
        elbowN: [90], handN: [90], elbowF: [93], handF: [87], weight: [90, 0] },
      { hip: [112, 96.5], chest: [-18.5], head: [-13], kneeN: [164], ankleN: [164], toeN: [100], kneeF: [165], ankleF: [165], toeF: [100],
        elbowN: [91], handN: [89], elbowF: [94], handF: [86], weight: [90, 0] },
    ],
    beats: [1300, 300, 1300, 300],
    still: 0,
    muscles: { label: "Core · Shoulders", parts: ["chest"], joins: ["hip-chest", "shoulderN-elbowN"] },
  },
};
