/*
  Mascot: the creature (engines/creature.js), posed by what an agent is doing.
  Every state is a shape you could name from its outline:

    idle       breathes, blinks, looks about and turns toward the pointer
    listening  leans toward the input and grows an ear on that side, which
               swells with the voice
    thinking   its curl winds up like soft serve, faster the harder it works
    speaking   its mouth opens with the level (or its own babble), and each
               word runs up its curl as a swell
    done       squashes, hops twice with its arms up, and lands grinning
    error      melts into a puddle, its curl sinking in and its eyes sliding
    sleeping   sinks flat, its curl hanging, with a bubble on the end that
               fills as it breathes out

  Between states nothing swaps. The ear draws back in, the puddle gathers
  itself up, the curl unwinds: each number of the pose has its own spring.

    const { api } = mount(root, gooMascot, { state: "thinking", intensity: 0.6 });
    api.setState("speaking"); api.setLevel(0.8);

  How it breathes, blinks, turns round and gets from one pose to the next is
  shared with Blob (alive.js).
*/

import { alive } from "./alive.js";
import { HOP, HOPS, PLAIN, REST, dice, pose, seeCreature } from "./creature.js";
import { reduced } from "../core/spring.js";
import { clamp, ease, mix } from "./orb-math.js";
import { pitch, voice as ofItsOwn } from "./voice.js";

/** @typedef {import("./creature.js").Mood} MascotState */
/** @typedef {"down" | "up" | "left" | "right"} Toward */
/** @typedef {import("./alive.js").Facing} Facing */

/** @type {readonly MascotState[]} */
export const MASCOT_STATES = ["idle", "listening", "thinking", "speaking", "done", "error", "sleeping"];

/** The words for each state in a label ("Assistant, thinking"); Persona uses them too. */
/** @type {Readonly<Record<MascotState, string>>} */
export const MASCOT_WORDS = {
  idle: "ready", listening: "listening", thinking: "thinking", speaking: "speaking",
  done: "done", error: "ran into a problem", sleeping: "asleep",
};

/** Where the input is: which side the ear grows on, and whether it looks up or down to it. */
export const TOWARD = Object.freeze({ down: [1, -1], up: [1, 1], left: [-1, 0], right: [1, 0] });

/** Its own babble when it speaks without a level: syllables, a few words, a breath. t is in milliseconds. */
export const babble = (t, intensity) => {
  const s = Math.sin(t / 95) * 0.5 + Math.sin(t / 37 + 1.3) * 0.3 + Math.sin(t / 211) * 0.4;
  return clamp(0.45 + s * (0.45 + 0.25 * intensity)) * (Math.sin(t / 900) > -0.75 ? 1 : 0.15);
};

/**
 * What's heard as it arrives in a state, and when: the hops and landings are the ones it makes. The other states are quiet.
 * @type {Partial<Record<MascotState, readonly (readonly [at: number, says: import("./voice.js").Says, up?: number])[]>>}
 */
export const HEARD = Object.freeze({
  done: [[HOPS[0], "hop"], [HOPS[0] + HOP, "land"], [HOPS[1], "hop", 1], [HOPS[1] + HOP, "cheer"]],
  error: [[0.12, "melt"]],
});

/** The moment each state is held at when nothing may move: arms up, mouth open, bubble half full. */
export const HELD = Object.freeze({ idle: 0, listening: 1, thinking: 1.2, speaking: 1, done: 2.4, error: 3, sleeping: 1.4 });
/** A state, held still. @param {MascotState} state @param {Toward} [toward] */
export const held = (state, toward = "down") => {
  const [side, up] = TOWARD[toward];
  return { ...REST, ...pose(state, { t: HELD[state], lv: state === "speaking" || state === "listening" ? 0.6 : 0, hard: 0.5, side, up, gaze: [0, 0], glance: 0 }) };
};

/**
 * Its build, from a seed: a little wider or longer in the curl, its eyes nearer or further apart. The kit's own is the plain one.
 * @param {string | number} seed
 * @returns {import("./creature.js").Kin}
 */
export function mascotKin(seed) {
  if (seed === "mascot") return PLAIN;
  const next = dice(seed);
  return { ...PLAIN, wide: mix(0.9, 1.1, next()), curl: mix(0.82, 1.12, next()), apart: mix(0.84, 1.18, next()), way: next() < 0.5 ? -1 : 1 };
}

/**
 * @param {HTMLElement} root
 * @param {import("../core/mount.js").Scope} scope
 * @param {{ state?: MascotState, intensity?: number, level?: number | null, toward?: Toward, seed?: string | number, watch?: boolean, facing?: Facing, sound?: boolean | number }} [options]
 */
export function gooMascot(root, scope, { state: first = "idle", intensity = 0.5, level = null, toward = "down", seed = "mascot", watch = true, facing = "front", sound = false } = {}) {
  let state = first, hard = clamp(intensity), voice = level, input = toward;
  let since = HELD[first], spin = 1, heard = 0;                // a cold start shows it already in its state, as the still did
  const mouth = ofItsOwn({ sound, k: () => pitch(seed, root.clientWidth) });
  scope.defer(mouth.quit);
  const talks = () => state === "speaking" || state === "listening";

  const life = alive(root, scope, {
    kin: mascotKin(seed), see: seeCreature, facing, watch,
    held() { spin = 1; heard = talks() ? 0.6 : 0; return held(state, input); },
    want({ t, dt, gaze, glance }) {
      since += dt;
      for (const [at, says, up] of HEARD[state] ?? []) if (at > since - dt && at <= since) mouth.say(says, up);
      heard += ((talks() ? voice ?? babble(t * 1000, hard) : 0) - heard) * ease(dt, 22);
      spin += dt * (2 + 5 * hard);
      const [side, up] = TOWARD[input];
      return pose(state, { t: since, lv: heard, hard, side, up, gaze, glance });
    },
    more: () => ({ lv: heard, spin, pace: 1.6 + hard, side: TOWARD[input][0] }),
    poked: (up) => mouth.say("poke", up),
  });

  return {
    /** @param {MascotState} next */
    setState(next) {
      if (next === state) return;
      state = next; since = 0; mouth.hush(); life.changed();
      /* held still there are no hops to hear, but it can still say how it went */
      const last = HEARD[next]?.at(-1);
      if (last && reduced()) mouth.say(last[1]);
    },
    /** @param {number} v */
    setIntensity(v) { hard = clamp(v); },
    /** The voice: drives its mouth when speaking and its ear when listening. null lets it babble on its own. @param {number | null} v */
    setLevel(v) { voice = v === null ? null : clamp(v); },
    /** @param {Toward} v */
    setToward(v) { input = v; life.changed(); },
    /** @param {string | number} v */
    setSeed(v) { seed = v; life.setKin(mascotKin(v)); },
    setWatch: life.setWatch,
    setFacing: life.setFacing,
    /** Whether it has a voice, or how loud, 0 to 1. @param {boolean | number} v */
    setSound: mouth.setSound,
  };
}
