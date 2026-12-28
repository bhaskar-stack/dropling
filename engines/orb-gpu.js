/*
  The graphics card, for the orbs that need it: one context shared by every orb
  on the page (browsers only allow a handful, and a chat can hold many orbs),
  and a program per kind of goo, built the first time it's asked for.
*/

import { TURN } from "./orb-math.js";

const CORNERS = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID % 2, gl_VertexID / 2) * 4. - 1., 0, 1); }`;

let gl = /** @type {WebGL2RenderingContext | null | undefined} */ (undefined);   // undefined: not asked for yet; null: there isn't one
let sheet = /** @type {HTMLCanvasElement | null} */ (null);
let programs = {};

function context() {
  if (gl !== undefined) return gl;
  sheet = document.createElement("canvas");
  sheet.width = sheet.height = 1;                  // square from the start: a canvas is 300 by 150 until told otherwise
  /* no emulated card: that's slower than drawing on a 2D canvas */
  gl = sheet.getContext("webgl2", { premultipliedAlpha: true, antialias: false, failIfMajorPerformanceCaveat: true });
  /* the browser can take the card away (a laptop switching GPUs); drops stand in until it's back */
  sheet.addEventListener("webglcontextlost", (e) => { e.preventDefault(); programs = {}; });
  return gl;
}

function program(kind, fragment, vertex = CORNERS, keep = null) {
  const had = programs[kind];
  if (had) {
    if (had.ready === undefined) {
      const slow = gl.getExtension("KHR_parallel_shader_compile");
      if (slow && !gl.getProgramParameter(had.id, slow.COMPLETION_STATUS_KHR)) return had;
      had.ready = !!gl.getProgramParameter(had.id, gl.LINK_STATUS);
      if (!had.ready && !gl.isContextLost()) console.warn(`Orb: ${kind} didn't compile, drawing it flat instead.`, gl.getProgramInfoLog(had.id));
    }
    return had;
  }
  const id = gl.createProgram();
  /* drawn beside others on the sheet (drawShaders), a goo still finds its middle from its own corner */
  fragment = fragment.replace("precision highp float;", "precision highp float;uniform vec2 corner_;").replaceAll("gl_FragCoord.xy", "(gl_FragCoord.xy-corner_)");
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(id, shader);
  }
  if (keep) gl.transformFeedbackVaryings(id, keep, gl.INTERLEAVED_ATTRIBS);
  gl.linkProgram(id);
  return (programs[kind] = { id, at: {}, ready: undefined });
}

/**
 * Run one fragment shader over an orb's own canvas.
 * @param {CanvasRenderingContext2D} to
 * @param {string} kind  its name, to find its program again
 * @param {string} fragment
 * @param {number} px  the canvas's width in real pixels
 * @param {Record<string, number | number[] | Float32Array>} uniforms  by name; more than three numbers is a list of vec4
 * @param {number} [fine]  how many of those to work out, the rest filled in between: for goo that's costly, and moving too fast to tell
 * @returns {"goo" | "waiting" | "none"}  waiting while the shader compiles; none when there's no card to draw with
 */
export function drawShader(to, kind, fragment, px, uniforms, fine = px) {
  if (!context() || gl.isContextLost()) return "none";
  const p = program(kind, fragment);
  if (p.ready === undefined) return "waiting";
  if (!p.ready) return "none";
  room(fine, fine);
  shade(p, uniforms, fine, 0, 0);
  copy(to, px, fine);
  return "goo";
}

/**
 * A canvas as big as it should be, and square. A new one is 300 by 150 until it's told otherwise, so one that's meant to be
 * 300 across already has the right width: look at the height too, or the goo is drawn in half the room and stretched back out.
 * Setting either one wipes the canvas, so it's left alone when it's already right.
 * @param {HTMLCanvasElement} canvas @param {number} px
 */
export function square(canvas, px) {
  if (canvas.width !== px || canvas.height !== px) canvas.width = canvas.height = px;
}

/** The sheet only ever grows. */
function room(wide, high) {
  if (sheet.width < wide) sheet.width = wide;
  if (sheet.height < high) sheet.height = high;
}

/* work one out on the sheet, with its corner at x, y (from the bottom left, as the card counts) */
function shade(p, uniforms, fine, x, y) {
  gl.useProgram(p.id);
  gl.viewport(x, y, fine, fine);
  for (const [name, v] of Object.entries({ ...uniforms, res: [fine, fine], corner_: [x, y] })) {
    const at = (p.at[name] ??= gl.getUniformLocation(p.id, name));
    if (typeof v === "number") gl.uniform1f(at, v);
    else if (v.length === 2) gl.uniform2f(at, v[0], v[1]);
    else if (v.length === 3) gl.uniform3f(at, v[0], v[1], v[2]);
    else gl.uniform4fv(at, v);
  }
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

const MOST = 2048;                                 // px: as big as the sheet gets for several at once

/**
 * Several goos in one go: all of them worked out side by side on the sheet, and only then copied out. Safari reads back the
 * whole sheet the first time it's copied from after a drawing, so a row of small ones drawn and copied one by one costs a
 * sheet each, every frame, and this way it's one between them.
 * @param {{ to: CanvasRenderingContext2D, kind: string, fragment: string, px: number, set: Record<string, number | number[] | Float32Array>, fine: number }[]} list  each as drawShader would be given it
 * @returns {("goo" | "waiting" | "none")[]}  what became of each, in the same order
 */
export function drawShaders(list) {
  if (!context() || gl.isContextLost()) return list.map(() => "none");
  const got = list.map(({ kind, fragment }) => { const { ready } = program(kind, fragment); return ready === undefined ? "waiting" : ready ? "goo" : "none"; });
  /* the biggest first, in rows, on a sheet about as wide as it's high */
  const left = list.filter((_, i) => got[i] === "goo").sort((a, b) => b.fine - a.fine);
  while (left.length) {
    const wide = Math.min(MOST, Math.max(left[0].fine, Math.ceil(Math.sqrt(left.reduce((sum, { fine }) => sum + fine * fine, 0)))));
    const seats = [];
    let x = 0, y = 0, row = left[0].fine;
    for (; left.length; left.shift()) {
      const { fine } = left[0];
      if (x && x + fine > wide) { x = 0; y += row; row = fine; }
      if (y && y + fine > MOST) break;                   // no more room: these first, then the rest
      seats.push({ one: left[0], x, y });
      x += fine;
    }
    room(Math.max(...seats.map((s) => s.x + s.one.fine)), Math.max(...seats.map((s) => s.y + s.one.fine)));
    for (const { one, x, y } of seats) shade(programs[one.kind], one.set, one.fine, x, y);
    for (const { one, x, y } of seats) copy(one.to, one.px, one.fine, x, y);
  }
  return got;
}

/**
 * Is a shader ready to draw with? Asking starts it compiling.
 * @returns {"goo" | "waiting" | "none"}
 */
export function readied(kind, fragment) {
  if (!context() || gl.isContextLost()) return "none";
  const { ready } = program(kind, fragment);
  return ready === undefined ? "waiting" : ready ? "goo" : "none";
}

/* copied over in the same breath: the sheet is wiped once the browser gets to it */
function copy(to, px, from = px, x = 0, y = 0) {
  to.save();
  to.setTransform(1, 0, 0, 1, 0, 0);
  to.clearRect(0, 0, px, px);
  /* Stretched up to size, the outermost pixels are blended with whatever lies next to them, and next to them on the sheet is
     someone else: a hairline of another goo down the side. So a stretched one is taken from the middle of its edge pixels. */
  const in_ = from === px ? 0 : 0.5, wide = from - in_ * 2;
  to.drawImage(sheet, x + in_, sheet.height - y - from + in_, wide, wide, 0, 0, px, px);
  to.restore();
}

/** Colour in what's been drawn in white: this way it can be any colour css can. */
export function tint(to, px, colour) {
  if (to.takes) return;
  to.save();
  to.setTransform(1, 0, 0, 1, 0, 0);
  to.globalCompositeOperation = "source-in";
  to.fillStyle = colour;
  to.fillRect(0, 0, px, px);
  to.restore();
}

/* a grain: a small square with an ellipse in it, soft for one pixel at its edge. Not a gl point: how big those may be is up to the device, and 1px is allowed */
const GRAIN = `#version 300 es
layout(location = 0) in vec4 a;
layout(location = 1) in vec2 b;
uniform vec2 res;
out vec2 at;
flat out vec2 reach;
flat out float solid;
void main() {
  reach = max(a.zw, .5);
  solid = b.y * min(1., a.w / .5);
  at = (vec2(gl_VertexID % 2, gl_VertexID / 2) * 2. - 1.) * (reach + 1.);   // lying along its own length
  vec2 p = a.xy + vec2(at.x * cos(b.x) - at.y * sin(b.x), at.x * sin(b.x) + at.y * cos(b.x));
  gl_Position = vec4(p.x / res.x * 2., -p.y / res.y * 2., 0, 1);
}`;
const GRAIN_INK = `#version 300 es
precision highp float;
in vec2 at;
flat in vec2 reach;
flat in float solid;
out vec4 o;
void main() {
  /* how far this pixel is from the ellipse's edge, near enough */
  float d = length(at / reach), e = d < .001 ? -reach.y : (d - 1.) * d / length(at / (reach * reach));
  o = vec4(clamp(.5 - e, 0., 1.) * solid);
}`;

/**
 * Many small grains, in white. Six numbers each: x and y from the middle, half its length, half its width, the angle it
 * lies at, and how solid it is, 0 to 1; all but the last two in real pixels.
 * @param {CanvasRenderingContext2D | ReturnType<typeof import("./orb-morph.js").taker>} to  a canvas, or someone taking the grains themselves
 * @param {number} px
 * @param {Float32Array} grains
 * @param {number} n
 * @returns {"goo" | "flat"}  flat when they were drawn without the card
 */
export function drawGrains(to, px, grains, n) {
  if (to.takes) { to.list = grains; to.n = n; return "goo"; }
  const p = context() && !gl.isContextLost() ? program("grains", GRAIN_INK, GRAIN) : null;
  if (!p?.ready) { flatGrains(to, px, grains, n); return "flat"; }
  room(px, px);
  if (!p.list) {
    p.list = gl.createVertexArray(); p.store = gl.createBuffer();
    gl.bindVertexArray(p.list); gl.bindBuffer(gl.ARRAY_BUFFER, p.store);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0); gl.vertexAttribDivisor(0, 1);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16); gl.vertexAttribDivisor(1, 1);
  }
  gl.useProgram(p.id);
  gl.viewport(0, 0, px, px);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform2f((p.at.res ??= gl.getUniformLocation(p.id, "res")), px, px);
  gl.bindVertexArray(p.list); gl.bindBuffer(gl.ARRAY_BUFFER, p.store);
  gl.bufferData(gl.ARRAY_BUFFER, grains, gl.STREAM_DRAW);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  gl.disable(gl.BLEND); gl.bindVertexArray(null);
  copy(to, px);
  return "goo";
}

/* without the card: the same grains as ellipses, in a few steps from faint to solid */
const STEPS = 5;
function flatGrains(to, px, grains, n) {
  to.save();
  to.setTransform(1, 0, 0, 1, 0, 0);
  to.clearRect(0, 0, px, px);
  to.translate(px / 2, px / 2);
  for (let step = 1; step <= STEPS; step++) {
    to.fillStyle = `rgb(255 255 255 / ${step / STEPS})`;
    to.beginPath();
    for (let o = 0; o < n * 6; o += 6) {
      if (grains[o + 5] <= 0 || Math.max(1, Math.round(grains[o + 5] * STEPS)) !== step) continue;
      to.moveTo(grains[o] + Math.cos(grains[o + 4]) * grains[o + 2], grains[o + 1] + Math.sin(grains[o + 4]) * grains[o + 2]);
      to.ellipse(grains[o], grains[o + 1], grains[o + 2], grains[o + 3], grains[o + 4], 0, TURN);
    }
    to.fill();
  }
  to.restore();
}

/* the same grain, but where it goes is worked out on the card, from its place on a ball turned and seen from a little above */
const CLOTH = (shader) => `#version 300 es
precision highp float;
layout(location = 0) in vec3 place;
uniform vec2 res;
uniform float scale, turn;
out vec2 at;
flat out vec2 reach;
flat out float solid;
out vec4 got;                                                    // where it's gone, its size and how solid, for anyone taking them
${shader}
void main() {
  float c = cos(turn), s = sin(turn);
  vec3 d = vec3(place.x * c + place.z * s, place.y, place.z * c - place.x * s);
  vec4 g = grain(vec3(d.x, d.y * .913 - d.z * .408, d.y * .408 + d.z * .913));
  got = g.w <= .004 ? vec4(0) : vec4(vec2(g.x, -g.y) * scale, g.zw);
  if (g.w <= .004) { gl_Position = vec4(2, 2, 2, 1); return; }      // out of sight: put off the canvas
  reach = max(vec2(g.z), .5);
  solid = g.w * min(1., g.z / .5);
  at = (vec2(gl_VertexID % 2, gl_VertexID / 2) * 2. - 1.) * (reach + 1.);
  vec2 p = vec2(g.x, -g.y) * scale + at;
  gl_Position = vec4(p.x / res.x * 2., -p.y / res.y * 2., 0, 1);
}`;
const LISTS = 6;                                                 // how many sizes of cloth are kept on the card at once

/**
 * Many small grains, in white, moved by the card: far more of them than could be worked out one by one.
 * @param {CanvasRenderingContext2D} to
 * @param {string} kind  its name, to find its program again
 * @param {string} shader  with a grain(vec3 d) that takes a place on the ball and gives x, y, its size in real pixels, and how solid it is
 * @param {number} px
 * @param {Float32Array} places  three numbers each; the same array every frame, as it's only sent once
 * @param {Record<string, number | number[] | Float32Array>} uniforms  by name (a Float32Array is a list of vec4s); "scale" (real pixels to the ball's radius) and "turn" among them
 * @returns {"goo" | "waiting" | "none"}
 */
export function drawCloth(to, kind, shader, px, places, uniforms) {
  if (!context() || gl.isContextLost()) return "none";
  const p = program(kind, GRAIN_INK, CLOTH(shader), ["got"]);
  if (p.ready === undefined) return "waiting";
  if (!p.ready) return "none";
  if (to.takes) return take(to, p, px, places, uniforms);
  room(px, px);
  const list = laid(p, places);
  gl.useProgram(p.id);
  gl.viewport(0, 0, px, px);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  set(p, px, uniforms);
  gl.bindVertexArray(list.is);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, places.length / 3);
  gl.disable(gl.BLEND); gl.bindVertexArray(null);
  copy(to, px);
  return "goo";
}

/* a cloth's places, sent to the card once */
function laid(p, places) {
  p.lists ??= new Map();
  let list = p.lists.get(places);
  if (!list) {
    list = { is: gl.createVertexArray(), store: gl.createBuffer() };
    gl.bindVertexArray(list.is); gl.bindBuffer(gl.ARRAY_BUFFER, list.store);
    gl.bufferData(gl.ARRAY_BUFFER, places, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0); gl.vertexAttribDivisor(0, 1);
  }
  /* the one drawn longest ago makes room for a new one */
  p.lists.delete(places); p.lists.set(places, list);
  if (p.lists.size > LISTS) { const [old, { is, store }] = p.lists.entries().next().value; gl.deleteVertexArray(is); gl.deleteBuffer(store); p.lists.delete(old); }
  return list;
}

function set(p, px, uniforms) {
  for (const [name, v] of Object.entries({ ...uniforms, res: [px, px] })) {
    const at = (p.at[name] ??= gl.getUniformLocation(p.id, name));
    if (typeof v === "number") gl.uniform1f(at, v);
    else if (v instanceof Float32Array) gl.uniform4fv(at, v);
    else if (v.length === 2) gl.uniform2f(at, v[0], v[1]);
    else gl.uniform3f(at, v[0], v[1], v[2]);
  }
}

/* the same places, but written down and handed back, for when each grain has somewhere else to be (one orb turning into
   another). Asked for one frame and read the next, once the card says it's done, so nothing waits on it */
function take(to, p, px, places, uniforms) {
  const n = places.length / 3, asked = to.busy;
  if (asked) {
    if (gl.clientWaitSync(asked.fence, 0, 0) === gl.TIMEOUT_EXPIRED) return to.list ? "goo" : "waiting";
    const got = new Float32Array(asked.n * 4), list = to.n === asked.n && to.list ? to.list : new Float32Array(asked.n * 6);
    gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, asked.store);
    gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER, 0, got);
    gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, null);
    for (let f = 0, o = 0; f < got.length; f += 4, o += 6) { list[o] = got[f]; list[o + 1] = got[f + 1]; list[o + 2] = list[o + 3] = got[f + 2]; list[o + 5] = got[f + 3]; }
    to.list = list; to.n = asked.n;
    letGo(to);
  }
  /* somewhere new to write it each time: using one again while the browser still has its copy is slower */
  const store = gl.createBuffer(), list = laid(p, places);
  gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, store);
  gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, n * 16, gl.STREAM_READ);
  gl.useProgram(p.id);
  set(p, px, uniforms);
  gl.bindVertexArray(list.is); gl.bindBuffer(gl.ARRAY_BUFFER, null);
  gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, store);
  gl.enable(gl.RASTERIZER_DISCARD);
  gl.beginTransformFeedback(gl.POINTS); gl.drawArraysInstanced(gl.POINTS, 0, 1, n); gl.endTransformFeedback();
  gl.disable(gl.RASTERIZER_DISCARD);
  gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null); gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, null); gl.bindVertexArray(null);
  to.busy = { n, store, fence: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) };
  gl.flush();
  return to.list ? "goo" : "waiting";
}

/** Done taking: what it kept on the card goes. */
export function letGo(to) {
  if (!to?.busy || !gl) return;
  gl.deleteBuffer(to.busy.store);
  gl.deleteSync(to.busy.fence);
  to.busy = null;
}
