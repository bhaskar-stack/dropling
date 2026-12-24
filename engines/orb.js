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
    huddle  seven segments round one middle      orb-huddle.js
    glaze   goo poured over a ball               orb-glaze.js
    knot    one thick rope, tied                 orb-knot.js

  All take the same states (listening, thinking, searching, speaking,
  done, error), so one can stand in for another. This file is what they share:
  the frame loop, the voice, how far along a change of state is, the colours,
  the pulse when it's done, the shake and the trying again when it's failed, and
  holding still under reduced motion.

  Six of them are nothing but grains (swarm, taffy, urchin, shell, bead and
  lava), and one of those turns into another with the same grains: they fly from
  where the old one has them to where the new one wants them (orb-morph.js). That
  goes for an orb given another material, and for one that takes another's place
  on the page: it carries on from the old one's last frame. The solid ones melt
  into each other the same way, the goo of one drawing in as the other's fills
  out (orb-melt.js). Between one of grains and a solid one there's nothing to
  hand over, so the new one swells up afresh.

  The level (0 to 1) is read every frame, so listening and speaking move with
  what's actually said.
*/

import { spring, reduced } from "../core/spring.js";
import { ensureGooFilter } from "../core/filter.js";
import { drawGrains, letGo, tint } from "./orb-gpu.js";
import { MELTS, melt } from "./orb-melt.js";
import { PER, TAKES, fly, pairs, taker } from "./orb-morph.js";
import { TURN, clamp, ease, mix, shake, slip, touched } from "./orb-math.js";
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

/** The ones that are nothing but grains, and can turn into each other. */
export const GRAINY = ["swarm", "taffy", "urchin", "shell", "bead", "lava"];
/** The ones that are solid goo, and melt into each other. */
export const SOLID = ["spike", "huddle", "glaze", "knot"];
/* two that have something to hand each other */
const kin = (a, b) => GRAINY.includes(a) === GRAINY.includes(b);

export const ORB_STATES = ["listening", "thinking", "searching", "speaking", "done", "error"];
/* how fast it turns in each, in radians a second */
const SPIN = { listening: 0.12, thinking: 0.5, searching: 0.15, speaking: 0.3, done: 0.12, error: 0.03 };
const TALKS = { listening: true, speaking: true };

/* the orb that has just left the page, for the one taking its place to carry on from: only in the same breath, at the same size, and near enough the same spot */
let left = /** @type {any} */ (null);
const follows = (box, wide) => left && performance.now() - left.when < 120 && left.wide === wide && Math.hypot(left.box.x - box.x, left.box.y - box.y) < wide;

/**
 * @param {HTMLCanvasElement} canvas  the Orb's canvas; the server's empty ball behind it goes once this has drawn
 * @param {import("../core/mount.js").Scope} scope
 * @param {{ material: Material, state: string, level: () => number, toward?: () => number, touch?: () => boolean }} opts  toward: the voice's direction, degrees (0 right, 90 down)
 */
export function orb(canvas, scope, { material: made, state: first, level, toward = () => 90, touch = () => true }) {
  let material = made;
  const { layers } = BODIES[material];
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
  let going = /** @type {any} */ (null);            // on its way to being another orb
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
    const soft = Math.max(8, Math.round(wide / 8) * 8), url = layers.goo.length ? ensureGooFilter(`dl-orb-goo-${soft}${layers.blur ? `-${material}` : ""}`, { blur: soft * (layers.blur ?? 0.0135), alpha: 20, bias: -8.6, crisp: false, region: [0, 0] }) : "";
    canvas.style.filter = layers.goo.includes("front") ? url : "";
    if (behind) behind.style.filter = layers.goo.includes("back") ? url : "";
    body = BODIES[material].make(wide);
    if (going) drop();                              // a new size part way: straight to the new one
    if (born) body.step(9, look());                 // a new size starts where it was, not from nothing
  };

  /* ---- a frame ---- */

  function look(still = false) {
    const a = (side * Math.PI) / 180;
    return {
      state, w, t, turn, still, open, lv: heard, born, lit, ink, side: shade, rgb,
      voice: [Math.cos(a), -Math.sin(a)], press: at.press, pt: [at.x, at.y], finger: touched(at.x, at.y),
    };
  }

  function paint(k, dt = 0) {
    for (const c of [front, back, ball]) {
      if (!c) continue;
      c.setTransform(1, 0, 0, 1, 0, 0);
      if (layers.back || layers.goo.length) c.clearRect(0, 0, px, px);
      c.translate(px / 2, px / 2);
      c.fillStyle = c.strokeStyle = ink;
    }
    const s = (px / 2 / 1.35) * (0.3 + 0.7 * born), how = going ? (going.melts ? melting(s, k, dt) : change(s, k, dt)) : body.draw(front, back, s, k, px, ball);
    if (how === "waiting") return false;
    canvas.setAttribute("data-live", how);
    return true;
  }

  /* ---- turning into another ---- */

  /** A frame of it on its way. Until there's somewhere to go it's still the old one. */
  function change(s, k, dt) {
    const { body: next, from, to } = going, there = next.draw(to, null, s, k, px);
    if (!going.plan) {
      if (!from.list) body.draw(from, null, s, k, px);
      if (from.list && to.list && there !== "waiting") {
        going.plan = pairs(from.list.slice(0, from.n * PER), from.n, to.list, to.n);
        if (!going.plan.many) { settle(); return body.draw(front, back, s, k, px, ball); }
      } else if (!going.held) return body.draw(front, back, s, k, px, ball);
      else { const how = drawGrains(front, px, from.list, from.n); tint(front, px, k.ink); return how; }     // turned aside part way: held where they are
    }
    going.p += dt / TAKES;
    if (going.p >= 1) { settle(); return body.draw(front, back, s, k, px, ball); }
    const n = fly(going.plan, to.list, to.n, going.p, dt), how = drawGrains(front, px, going.plan.sent, n);
    going.n = n;
    tint(front, px, k.ink);
    return how;
  }

  /** The same for solid goo. Until the card's ready to draw the two as one, it's still the old one. */
  function melting(s, k, dt) {
    const { from, into, next, back: undo } = going, how = melt(front, from, into, going.p, k, px);
    if (how === "waiting") return body.draw(front, back, s, k, px, ball);
    if (how === "none") { settle(); return body.draw(front, back, s, k, px, ball); }
    going.p = clamp(going.p + ((undo ? -1 : 1) * dt * (next ? 2.4 : 1)) / MELTS);        // in a hurry if it's wanted as something else already
    if (going.p === (undo ? 0 : 1)) {
      body = undo ? from.body : into.body;
      going = null;
      if (next) melts(undo ? from.name : into.name, body, next);
    }
    return how;
  }
  function melts(name, was, next) {
    const to = BODIES[next].make(wide);
    to.step(9, look());
    going = { melts: true, from: { name, part: BODIES[name].PART, body: was }, into: { name: next, part: BODIES[next].PART, body: to }, next: null, back: false, p: 0 };
  }

  /** Straight to what it was turning into. */
  function settle() {
    if (going.melts) {
      const at = [going.into, going.from].find((o) => o.name === material);
      if (at) body = at.body;
      else { body = BODIES[material].make(wide); body.step(9, look()); }
    } else body = going.body;
    drop();
  }
  function drop() {
    letGo(going.from); letGo(going.to);
    going = null;
  }

  function become(next) {
    if (next === material) return;
    const flows = kin(next, material) && !reduced() && body && born > 0.05, grainy = flows && GRAINY.includes(next), was = material;
    material = next;
    if (flows && !grainy) {
      if (!going) melts(was, body, next);
      /* asked for something else part way: back the way it came if that's what's wanted, or on to the end and then there */
      else if (next === going.from.name) { going.back = true; going.next = null; }
      else { going.back = false; going.next = next === going.into.name ? null : next; }
      return;
    }
    const is = BODIES[next].make(wide);
    is.step(9, look());
    if (!grainy) {
      if (going) drop();
      body = is;
      if (!reduced()) born = 0;
      return;
    }
    /* turned aside part way, they set off again from wherever they've got to */
    const from = taker(), held = !!(going?.plan || going?.held);
    if (going?.plan) { from.list = going.plan.sent.slice(0, going.n * PER); from.n = going.n; }
    else if (held) { from.list = going.from.list; from.n = going.from.n; }
    if (going) drop();
    going = { body: is, from, to: taker(), held, plan: null, p: 0, n: 0 };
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
    if (going?.melts) { going.from.body.step(dt, k); going.into.body.step(dt, k); return k; }
    if (!going?.plan) body.step(dt, k);
    going?.body.step(dt, k);
    return k;
  }

  /* it moves all the time it's on screen, and not at all when it isn't */
  let raf = 0, last = 0, shown = true, waiting = false;
  const loop = (now) => {
    if (!scope.alive()) return;
    if (reduced()) { hold(); return; }
    const dt = Math.min(0.033, Math.max(0, now - last) / 1000);
    last = now;
    if (looks++ % 12 === 0) { colours(); box = canvas.getBoundingClientRect(); }
    const k = step(dt);
    size();
    if (paint(k, dt)) born += (1 - born) * ease(dt, 4);     // the goo swells up out of nothing the first time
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
    if (going) settle();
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
  /* in the place of one that's just gone: it takes over where that one was, and turns into itself from there */
  let box = canvas.getBoundingClientRect();
  if (!reduced() && follows(box, canvas.clientWidth) && kin(made, left.material)) {
    ({ material, body, going, wide, t, turn, heard, born, side, since, open } = left);    // part way to being another, if that's how it left
    Object.assign(w, left.w);
  }
  left = null;
  measure();
  if (material !== made) become(made);
  if (born && !reduced()) paint(look());             // and on the page at once, so there's never a gap
  scope.resize(canvas, () => { measure(); run(); });
  const io = scope.observe(new IntersectionObserver(([entry]) => { shown = entry.isIntersecting; run(); }));
  io.observe(canvas);
  scope.defer(() => {
    left = body && born > 0.05 ? { when: performance.now(), box, material, body, going, wide, w, t, turn, heard, born, side, since, open } : null;
    cancelAnimationFrame(raf); canvas.removeAttribute("data-live"); canvas.style.scale = canvas.style.translate = canvas.style.filter = "";
  });
  run();

  return {
    /**
     * Be another orb: with the same grains if both are made of them, or melting into it if both are solid.
     * @param {Material} m
     */
    setMaterial(m) {
      become(m);
      if (reduced()) hold();
    },
    /** Move to another state. */
    setState(s) {
      if (s === state) return;
      state = s; since = 0;
      if (s === "done") pulse.kick(1.5);
      if (reduced()) hold();
    },
  };
}
