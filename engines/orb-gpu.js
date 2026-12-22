/*
  The graphics card, for the orbs that need it: one context shared by every orb
  on the page (browsers only allow a handful, and a chat can hold many orbs),
  and a program per kind of goo, built the first time it's asked for.
*/

const CORNERS = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID % 2, gl_VertexID / 2) * 4. - 1., 0, 1); }`;

let gl = /** @type {WebGL2RenderingContext | null | undefined} */ (undefined);   // undefined: not asked for yet; null: there isn't one
let sheet = /** @type {HTMLCanvasElement | null} */ (null);
let programs = {};

function context() {
  if (gl !== undefined) return gl;
  sheet = document.createElement("canvas");
  sheet.width = sheet.height = 1;                  // square from the start: a canvas is 300 by 150 until told otherwise
  /* no emulated card: that's slower than drawing drops on a 2D canvas */
  gl = sheet.getContext("webgl2", { premultipliedAlpha: true, antialias: false, failIfMajorPerformanceCaveat: true });
  /* the browser can take the card away (a laptop switching GPUs); drops stand in until it's back */
  sheet.addEventListener("webglcontextlost", (e) => { e.preventDefault(); programs = {}; });
  return gl;
}

function program(kind, fragment) {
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
  for (const [type, source] of [[gl.VERTEX_SHADER, CORNERS], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(id, shader);
  }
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
 * @returns {"goo" | "waiting" | "none"}  waiting while the shader compiles; none when there's no card to draw with
 */
export function drawShader(to, kind, fragment, px, uniforms) {
  if (!context() || gl.isContextLost()) return "none";
  const p = program(kind, fragment);
  if (p.ready === undefined) return "waiting";
  if (!p.ready) return "none";
  if (sheet.width < px) sheet.width = sheet.height = px;
  gl.useProgram(p.id);
  gl.viewport(0, 0, px, px);
  for (const [name, v] of Object.entries({ ...uniforms, res: [px, px] })) {
    const at = (p.at[name] ??= gl.getUniformLocation(p.id, name));
    if (typeof v === "number") gl.uniform1f(at, v);
    else if (v.length === 2) gl.uniform2f(at, v[0], v[1]);
    else if (v.length === 3) gl.uniform3f(at, v[0], v[1], v[2]);
    else gl.uniform4fv(at, v);
  }
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  /* copied over in the same breath: the sheet is wiped once the browser gets to it */
  to.save();
  to.setTransform(1, 0, 0, 1, 0, 0);
  to.clearRect(0, 0, px, px);
  to.drawImage(sheet, 0, sheet.height - px, px, px, 0, 0, px, px);
  to.restore();
  return "goo";
}
