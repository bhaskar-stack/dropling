/*
  Orb: a faceless body of goo for a voice agent. What it's doing is told by the
  shape it takes. There are ten, and they differ in what they're made of, so
  they can be told apart by outline alone:

    swarm   a flock of fine grains on a ball     orb-swarm.js
    taffy   a pulled ball, in a cloth of grains  orb-taffy.js
    spike   one solid mass that grows points     orb-spike.js
    urchin  a ball of spines, laid in grains     orb-urchin.js
    shell   a ball in plates, ringed with grains orb-shell.js
    bead    a ball of threads strung with beads  orb-bead.js
    lava    globs of grains in a glass ball      orb-lava.js
    huddle  twelve lobes that stick together     orb-huddle.js
    glaze   goo poured over a ball               orb-glaze.js
    knot    one thick rope, tied                 orb-knot.js

  All take the same states (listening, thinking, searching, speaking,
  done, error), so one can stand in for another. This file is what they share:
  the frame loop, the voice, how far along a change of state is, the colours,
  the pulse when it's done, the shake and the trying again when it's failed, and
  holding still under reduced motion.

  The level (0 to 1) is read every frame, so listening and speaking move with
  what's actually said.
*/

import { spring, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { TURN, clamp, ease, mix, shake, slip } from "./orb-math.js";
import * as swarm from "./orb-swarm.js";
import * as taffy from "./orb-taffy.js";
import * as spike from "./orb-spike.js";
import * as urchin from "./orb-urchin.js";
import * as shell from "./orb-shell.js";
import * as bead from "./orb-bead.js";
import * as lava from "./orb-lava.js";
import * as huddle from "./orb-huddle.js";
import * as glaze from "./orb-glaze.js";
import * as knot from "./orb-knot.js";

/** @typedef {"swarm" | "taffy" | "spike" | "urchin" | "shell" | "bead" | "lava" | "huddle" | "glaze" | "knot"} Material */
export const BODIES = { swarm, taffy, spike, urchin, shell, bead, lava, huddle, glaze, knot };

export const ORB_STATES = ["listening", "thinking", "searching", "speaking", "done", "error"];
/* how fast it turns in each, in radians a second */
const SPIN = { listening: 0.12, thinking: 0.5, searching: 0.15, speaking: 0.3, done: 0.12, error: 0.03 };
const TALKS = { listening: true, speaking: true };

/**
 * @param {HTMLCanvasElement} canvas  the Orb's canvas; the server's empty ball behind it goes once this has drawn
 * @param {import("../core/mount.js").Scope} scope
 * @param {{ material: Material, state: string, level: () => number, toward?: () => number, touch?: () => boolean }} opts  toward: the voice's direction, degrees (0 right, 90 down)
 */
export function orb(canvas, scope, { material, state: first, level, toward = () => 90, touch = () => true }) {
  const { layers, make } = BODIES[material];
  /* what's round the back is drawn on a canvas of its own, behind and paler */
  const behind = layers.back ? scope.append(canvas.parentElement, document.createElement("canvas"), canvas) : null;
  /* and under that, for a body that has one, the ball the goo is on: fainter still, and left out of the goo */
  const under = layers.ball ? scope.append(canvas.parentElement, document.createElement("canvas"), behind ?? canvas) : null;
  const sheets = [canvas, behind, under].filter(Boolean);
  for (const [c, pale] of [[behind, layers.back], [under, layers.ball]]) if (c) { c.setAttribute("aria-hidden", "true"); c.style.opacity = String(pale); }
  const front = canvas.getContext("2d"), back = behind?.getContext("2d") ?? null, ball = under?.getContext("2d") ?? null;

  const pulse = spring(1, { stiffness: 220, damping: 11 });
  const w = Object.fromEntries(ORB_STATES.map((s) => [s, s === first ? 1 : 0]));   // how much of each state it's in; they add up to 1
  let state = first, t = 0, turn = 0, heard = 0, born = 0, side = toward(), since = 0, open = 1, body = null, wide = 0, px = 0;
  const at = { on: false, x: 0, y: 0, press: 0 };

  /* ---- colour: read off the page, so it follows the accent and the theme ---- */

  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  probe.canvas.width = probe.canvas.height = 1;
  const read = (colour) => {
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = colour;
    probe.fillRect(0, 0, 1, 1);
    return [...probe.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v / 255);
  };
  const light = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b;
  const css = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(" ")})`;
  let ink = "", page = "", shade = "", rgb = { ink: [0, 0, 0], side: [0, 0, 0], glint: [0, 0, 0], page: [0, 0, 0] }, lit = 1, looks = 0;
  const colours = () => {
    const cs = getComputedStyle(canvas);
    if (cs.color === ink && cs.outlineColor === page) return;
    ink = cs.color; page = cs.outlineColor;        // the css hands the page's colour over on the outline, which is never drawn
    const goo = read(ink), under = read(page), toward = (to, k) => goo.map((v, i) => mix(v, to[i], k));
    lit = light(goo) >= light(under) ? 1 : -1;
    rgb = { ink: goo, page: under, side: toward(under, lit > 0 ? 0.45 : 0.4), glint: toward([1, 1, 1], lit > 0 ? 0.6 : 0.75) };
    shade = css(rgb.side);
  };

  /* ---- size ---- */

  const measure = () => {
    const was = wide;
    wide = canvas.clientWidth;
    px = Math.max(1, Math.round(wide * Math.min(2, devicePixelRatio || 1)));
    for (const c of sheets) if (c.width !== px) c.width = c.height = px;
    if (wide === was && body) return;
    /* the goo's reach goes with the size: a filter for every few px, shared by all the orbs that big */
    const soft = Math.max(8, Math.round(wide / 8) * 8), url = layers.goo.length ? ensureGooFilter(`gk-orb-goo-${soft}${layers.blur ? `-${material}` : ""}`, { blur: soft * (layers.blur ?? 0.0135), alpha: 20, bias: -8.6, crisp: false, region: [0, 0] }) : "";
    canvas.style.filter = layers.goo.includes("front") ? url : "";
    if (behind) behind.style.filter = layers.goo.includes("back") ? url : "";
    body = make(wide);
    if (born) body.step(9, look());                 // a new size starts where it was, not from nothing
  };

  /* ---- a frame ---- */

  function look(still = false) {
    const a = (side * Math.PI) / 180, r = Math.min(1, Math.hypot(at.x, at.y));
    return {
      state, w, t, turn, still, open, lv: heard, born, lit, ink, side: shade, rgb,
      voice: [Math.cos(a), -Math.sin(a)], press: at.press, pt: [at.x, at.y], finger: [at.x, at.y, Math.sqrt(1 - r * r)],
    };
  }

  function paint(k) {
    for (const c of [front, back, ball]) {
      if (!c) continue;
      c.setTransform(1, 0, 0, 1, 0, 0);
      if (layers.back || layers.goo.length) c.clearRect(0, 0, px, px);
      c.translate(px / 2, px / 2);
      c.fillStyle = c.strokeStyle = ink;
    }
    const how = body.draw(front, back, (px / 2 / 1.35) * (0.3 + 0.7 * born), k, px, ball);
    if (how === "waiting") return false;
    canvas.setAttribute("data-live", how);
    return true;
  }
  const size = () => {
    const aside = state === "error" && !reduced() ? shake(since) : 0;
    for (const c of sheets) { c.style.scale = pulse.x === 1 ? "" : pulse.x.toFixed(4); c.style.translate = aside ? `${(aside * 100).toFixed(2)}% 0` : ""; }
  };

  function step(dt) {
    t += dt; since += dt;
    if (state === "error") open = slip(since);                  // kept as it was on the way out, so it closes from there
    let sum = 0;
    for (const s of ORB_STATES) { w[s] += ((s === state ? 1 : 0) - w[s]) * ease(dt, 4.4); sum += w[s]; }
    for (const s of ORB_STATES) w[s] /= sum;
    turn = (turn + dt * ORB_STATES.reduce((n, s) => n + SPIN[s] * w[s], 0)) % TURN;
    side += (((toward() - side + 540) % 360 + 360) % 360 - 180) * ease(dt, 5);
    const said = TALKS[state] ? clamp(level() || 0) : 0;
    heard += (said - heard) * ease(dt, said > heard ? 18 : 7);   // quick to rise with a sound, slower to fall away
    at.press += ((at.on && touch() ? 1 : 0) - at.press) * ease(dt, 8);
    const k = look();
    body.step(dt, k);
    return k;
  }

  /* it moves all the time it's on screen, and not at all when it isn't */
  let raf = 0, last = 0, shown = true, waiting = false;
  const loop = (now) => {
    if (!scope.alive()) return;
    if (reduced()) { hold(); return; }
    const dt = Math.min(0.033, Math.max(0, now - last) / 1000);
    last = now;
    if (looks++ % 12 === 0) colours();
    const k = step(dt);
    size();
    if (paint(k)) born += (1 - born) * ease(dt, 4);     // the goo swells up out of nothing the first time
    raf = requestAnimationFrame(loop);
  };
  const run = () => {
    cancelAnimationFrame(raf);
    if (!shown || !scope.alive()) return;
    if (reduced()) { hold(); return; }
    last = performance.now();
    raf = requestAnimationFrame(loop);
  };

  /* reduced motion: one still pose a state. It looks in now and then for motion
     coming back (a playground's switch, say), the theme, or a shader still compiling */
  function hold() {
    pulse.jump(1); size();
    for (const s of ORB_STATES) w[s] = s === state ? 1 : 0;
    t = 1.6; turn = 0.35; open = 1; born = 1; side = toward(); at.press = 0;
    heard = TALKS[state] ? 0.55 : 0;
    colours();
    const k = look(true);
    body.step(9, k);
    paint(k);
    if (waiting) return;
    waiting = true;
    const check = () => {
      waiting = false;
      if (!reduced()) run();
      else if (shown) hold();
      else { waiting = true; scope.timeout(check, 400); }
    };
    scope.timeout(check, 400);
  }

  /* the goo answers a pointer passing over it */
  scope.on(canvas, "pointermove", (e) => {
    const b = canvas.getBoundingClientRect(), room = 1.35;
    at.x = (((e.clientX - b.left) / b.width) * 2 - 1) * room;
    at.y = -(((e.clientY - b.top) / b.height) * 2 - 1) * room;
    at.on = Math.hypot(at.x, at.y) < 1.15;
  });
  scope.on(canvas, "pointerleave", () => { at.on = false; });
  scope.on(canvas, "pointercancel", () => { at.on = false; });
  scope.frame(size);

  colours();
  measure();
  scope.resize(canvas, () => { measure(); run(); });
  const io = scope.observe(new IntersectionObserver(([entry]) => { shown = entry.isIntersecting; run(); }));
  io.observe(canvas);
  scope.defer(() => { cancelAnimationFrame(raf); canvas.removeAttribute("data-live"); canvas.style.scale = canvas.style.translate = canvas.style.filter = ""; });
  run();

  return {
    /** Move to another state. */
    setState(s) {
      if (s === state) return;
      state = s; since = 0;
      if (s === "done") pulse.kick(1.5);
      if (reduced()) hold();
    },
  };
}
