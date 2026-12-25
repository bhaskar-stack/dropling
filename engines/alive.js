/*
  What makes the creature (creature.js) a living thing, whoever it is: it
  breathes, blinks, looks about and turns toward the pointer; it goes from one
  pose to the next on springs; it twists round to face another way; poked, it
  squashes and two drops jump off its head and fall back in. Mascot, Blob and
  Persona each say what pose they want, and this gets them there.

  They're all the same goo, so one that takes another's place on the page
  doesn't swap with it: it starts as the old one, just as that was, and melts
  into itself (character-melt.js), as one goo orb does into the next.

  The root holds a canvas and the still drawing the server made. The still
  stays up until the first frame is drawn, and for good where there's no
  graphics card to draw with.

  It moves all the time it's on screen, and not at all when it isn't. Under
  reduced motion each pose is held still, and changes cut.
*/

import { reduced, spring } from "../core/spring.js";
import { MELTS, leave, take, turning } from "./character-melt.js";
import { FEEL, REST, draw, drawAll, tones } from "./creature.js";
import { clamp, ease } from "./orb-math.js";
import { watchPointer } from "./pointer.js";

/** @typedef {"front" | "left" | "right" | "away"} Facing */
/** @typedef {typeof REST} Pose */
/** @typedef {import("./creature.js").Kin} Kin */

/** The way it faces, in radians: more than nothing carries its face to the right. @type {Readonly<Record<Facing, number>>} */
export const FACING = Object.freeze({ front: 0, right: 0.62, left: -0.62, away: Math.PI });
/* turning: the head is quick, the middle follows and the foot trails and swings past; that spread is the twist */
const TWIST = [{ stiffness: 130, damping: 18 }, { stiffness: 60, damping: 10 }, { stiffness: 26, damping: 6.4 }];
/** Seconds a drop is off its head. */
export const POP = 0.62;

/** Where to turn to from an angle: the short way round, and from half a turn on the way it was already going. */
export function turnTo(from, to, way = 1) {
  const all = Math.PI * 2, by = ((((to - from) % all) + all * 1.5) % all) - Math.PI;
  return from + (Math.abs(Math.abs(by) - Math.PI) < 1e-6 ? Math.PI * way : by);
}

/**
 * Everyone who's moving, on one clock: they all take their step, then they're all drawn, which costs a page full of them
 * little more than one (orb-gpu.js). Each one's own clocks, its breath and its blinks, are still its own.
 * @typedef {{ to: CanvasRenderingContext2D, is: import("./creature.js").Seen }} Drawn
 * @typedef {{ step: (now: number) => Drawn[], drawn: (got: string[]) => void }} Mover
 *   step: a frame on, and what there is to draw of it now, if anything; drawn: what became of each
 */
const crowd = /** @type {Set<Mover>} */ (new Set());
let ticking = 0;
function together(now) {
  ticking = requestAnimationFrame(together);
  const up = [...crowd].map((one) => ({ one, looks: one.step(now) })), got = drawAll(up.flatMap(({ looks }) => looks));
  for (const { one, looks } of up) if (looks.length) one.drawn(got.splice(0, looks.length));
  if (!crowd.size) { cancelAnimationFrame(ticking); ticking = 0; }
}
/** Move with the others, until you leave. @param {Mover} one */
export function join(one) { crowd.add(one); ticking ||= requestAnimationFrame(together); }
/** @param {Mover} one */
export function part(one) { crowd.delete(one); }

/** The two drops knocked off its head, a while after a poke: up, out and back in. */
export function drops(since) {
  const x = since / POP;
  if (!(x > 0 && x < 1)) return undefined;
  const up = 4 * x * (1 - x), r = 0.085 * Math.min(1, 5 * x, 5 * (1 - x)), top = 0.18;
  return [[-0.16 - 0.26 * x, top + 0.62 * up, 0.12, r], [0.12 + 0.3 * x, top + 0.48 * up, 0.12, r * 0.8]];
}

/**
 * @param {HTMLElement} root
 * @param {import("../core/mount.js").Scope} scope
 * @param {object} is
 * @param {Kin} is.kin
 * @param {(px: number, pose: Pose, look: import("./creature.js").Look) => import("./creature.js").Seen} is.see  what it looks like in a pose
 * @param {Facing} [is.facing]
 * @param {boolean} is.watch
 * @param {() => Pose} is.held  the pose for now, when nothing may move
 * @param {(now: { t: number, dt: number, gaze: [number, number], glance: number, hover: boolean, rush: number, poked: number }) => Partial<Pose>} is.want
 *   the pose it's after this frame. gaze: the pointer; glance: where it has idly looked; rush: how suddenly the pointer has come; poked: seconds since a poke
 * @param {() => { lv?: number, spin?: number, pace?: number, side?: number }} [is.more]  its voice, how far round its curl has wound, how fast it breathes, which side the ear is
 * @param {(up: number) => void} [is.poked]  told as it's poked, and how many times in a row that makes
 * @param {Record<string, number>} [is.rest]  every number its pose has, standing still
 * @param {Record<string, readonly number[]>} [is.feel]  how stiff and how damped each of them is
 */
export function alive(root, scope, { kin, see, facing = "front", watch, held, want, more = () => ({}), poked: ouch = () => {}, rest = REST, feel = FEEL }) {
  const canvas = /** @type {HTMLCanvasElement} */ (root.querySelector("canvas")), to = canvas.getContext("2d");
  let faces = facing, way = 1, t = Math.random() * 20, lid = 1, blink = 0.6 + Math.random() * 3, glance = 0, look = 2 + Math.random() * 2, px = 0, drawn = false;
  let now_ = /** @type {import("./creature.js").Seen | null} */ (null), box = canvas.getBoundingClientRect();
  let melt = reduced() ? null : take(box);          // whoever was here a moment ago, to start from
  let next = kin, hover = false, rush = 0, poked = 9, row = 0, seen = 0, frame = 0;
  const is = { ...kin }, at = { ...held() }, speed = Object.fromEntries(Object.keys(rest).map((k) => [k, 0]));
  const turn = TWIST.map((feel) => spring(FACING[facing], feel));
  const gaze = [0, 0], eye = [0, 0];                    // where the pointer is, and how far round to it its face has come

  /* ---- colour: read off the page, so it follows the accent, the theme and the state as they change ---- */

  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  probe.canvas.width = probe.canvas.height = 1;
  const read = (colour) => {
    probe.clearRect(0, 0, 1, 1); probe.fillStyle = colour; probe.fillRect(0, 0, 1, 1);
    return [...probe.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v / 255);
  };
  let ink = "", eyes = "", floor = "", tone = tones([0, 0, 0], [1, 1, 1]), fresh = 0;
  const colours = () => {
    const cs = getComputedStyle(canvas);
    floor = cs.caretColor;
    if (cs.color === ink && cs.outlineColor === eyes) return;
    ink = cs.color; eyes = cs.outlineColor;              // the css hands over the eyes' colour on the outline and its shadow's on the caret, neither of which is ever drawn
    tone = tones(read(ink), read(eyes));
  };

  const size = () => {
    const wide = Math.max(1, Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1)));
    if (wide === px) return false;
    px = wide; canvas.width = canvas.height = px;
    return true;
  };

  /* ---- a frame ---- */

  const asIs = () => {
    const { lv = 0, spin = 0, pace = 2, side = 1 } = more();
    now_ = see(px, at, {
      t, lv, lid, spin, breath: Math.sin(t * pace), side, turn: turn.map((s) => s.x), small: clamp((72 - root.clientWidth) / 36),
      kin: is, pops: at.melt < 0.3 ? drops(poked) : undefined, tones: tone, floor,
    });
    if (melt && (melt.go >= 1 || melt.from.is.kind === now_.kind)) melt = null;       // there; or it was one of its own all along
    return now_;
  };
  /* the first of it is on the canvas, so the still can go */
  const seenAs = (got) => {
    if (got !== "goo" || drawn) return;
    drawn = true;
    root.setAttribute("data-live", "");
  };
  const paint = () => { const now = asIs(); seenAs(melt ? turning(to, melt, now, box) : draw(to, now)); };

  const step = (dt) => {
    if (melt?.ready) melt.go = Math.min(1, melt.go + dt / MELTS);
    t += dt; poked += dt; rush = Math.max(0, rush - dt * 1.6);
    /* left alone, it glances about, and settles on one side a while */
    if ((look -= dt) < 0) { look = 2.4 + Math.random() * 3; glance = watch ? [-0.6, 0, 0, 0.5, 0.9][Math.floor(Math.random() * 5)] : 0; }
    if ((blink -= dt) < 0) blink = 2.2 + Math.random() * 3.4;
    lid = 1 - 0.94 * Math.max(0, 1 - Math.abs(blink - 0.08) / 0.07);
    for (const i of [0, 1]) eye[i] += ((watch ? gaze[i] : 0) - eye[i]) * ease(dt, 9);
    for (const k in next) is[k] += (next[k] - is[k]) * ease(dt, 7);          // another seed: it grows into its new self

    const after = { ...rest, ...want({ t, dt, gaze: /** @type {any} */ (eye), glance, hover, rush, poked }) };
    for (const k of Object.keys(rest)) {
      if (k === "hop" && after.hop > 0) { at.hop = after.hop; speed.hop = 0; continue; }     // in the air it falls the way anything does
      if (k === "hop") { at.hop = Math.max(0, at.hop - dt * 3); continue; }
      const [pull, drag] = feel[k] ?? feel.other;
      for (let n = 0, h = dt / 4; n < 4; n++) { speed[k] += ((after[k] - at[k]) * pull - speed[k] * drag) * h; at[k] += speed[k] * h; }
    }
  };

  let last = 0, shown = true, checking = false;
  /* its turn in the crowd: it hands back how it looks now, or nothing when it has seen to that itself */
  /** @type {Mover} */
  const me = { step: (now) => {
    if (reduced()) { part(me); hold(); return []; }
    const dt = Math.min(0.033, Math.max(0, now - last) / 1000);
    last = now;
    if (fresh-- > 0 || frame % 12 === 0) colours();
    if (frame++ % 12 === 0) box = canvas.getBoundingClientRect();
    step(dt); size();
    const is = asIs();
    if (!melt) return [{ to, is }];
    seenAs(turning(to, melt, is, box));                                              // melting out of another, it's drawn by itself
    return [];
  }, drawn: ([got]) => seenAs(got) };
  const run = () => {
    part(me);
    if (!shown || !scope.alive()) return;
    if (reduced()) { hold(); return; }
    last = performance.now();
    join(me);
  };

  /* reduced motion: one still pose. It looks in now and then for motion coming back (a playground's switch, say),
     the theme, or a shader still compiling */
  function hold() {
    t = 0; lid = 1; poked = 9; melt = null;
    Object.assign(at, held()); Object.assign(is, next);
    for (const k in speed) speed[k] = 0;
    for (const s of turn) s.jump(FACING[faces]);
    size(); colours(); paint();
    if (checking) return;
    checking = true;
    scope.timeout(function check() {
      checking = false;
      if (!reduced()) run();
      else if (shown) hold();
      else { checking = true; scope.timeout(check, 400); }
    }, 400);
  }

  /* ---- the pointer ---- */

  let unwatch = () => {};
  const follow = () => {
    unwatch();
    unwatch = () => {};
    gaze[0] = gaze[1] = rush = 0;
    if (!watch || (typeof matchMedia === "function" && !matchMedia("(hover: hover)").matches)) return;
    let was = 9;
    unwatch = watchPointer((p) => {
      if (!p) { gaze[0] = gaze[1] = 0; was = 9; return; }
      if (!shown) return;
      const b = root.getBoundingClientRect(), far = Math.max(260, b.width * 1.6), x = p.x - b.left - b.width / 2, y = b.top + b.height / 2 - p.y, now = performance.now();
      gaze[0] = clamp(x / far, -1, 1); gaze[1] = clamp(y / far, -1, 1);
      /* come at in a hurry, it's taken aback */
      const near = Math.hypot(x, y) / b.width, pace = (was - near) / Math.max(8, now - seen) * 1000;
      if (near < 1.6 && near > 0.5 && pace > 9) rush = 1;
      was = near; seen = now;
    });
  };
  follow();
  scope.defer(() => unwatch());
  scope.on(root, "pointerenter", (e) => { hover = e.pointerType === "mouse"; });
  scope.on(root, "pointerleave", () => { hover = false; });
  /* poked, it squashes and springs back, and shuts its eyes for a moment */
  scope.on(root, "pointerdown", () => { if (reduced()) return; speed.sy -= 5.5; speed.tx += 2.4; blink = 0.14; row = poked < POP ? Math.min(4, row + 1) : 0; poked = 0; ouch(row); });

  colours(); size();
  scope.resize(canvas, () => { if (size() && !reduced()) paint(); });     // a new size wipes it; otherwise it's drawn with the others
  scope.observe(new IntersectionObserver(([entry]) => { shown = entry.isIntersecting; run(); })).observe(canvas);
  scope.defer(() => {
    if (drawn && now_ && !reduced()) leave(melt && melt.go < 0.4 ? melt.from : { is: now_, box });
    part(me); root.removeAttribute("data-live");
  });
  if (melt) paint();                                                // and on the page at once, so there's never a gap
  run();

  /** Something about it changed: the css eases a new colour in, so it's read every frame until it's there. */
  const changed = () => { fresh = 45; if (reduced()) hold(); };
  return {
    changed,
    /** @param {Kin} v */
    setKin(v) { next = v; is.way = v.way; changed(); },
    /** @param {boolean} v */
    setWatch(v) { if (v === watch) return; watch = v; if (!v) glance = 0; follow(); },
    /** @param {Facing} v */
    setFacing(v) {
      if (v === faces) return;
      const go = turnTo(turn[0].target, FACING[v], way);
      way = go < turn[0].target ? -1 : 1; faces = v;
      for (const s of turn) s.set(go);
      changed();
    },
  };
}
