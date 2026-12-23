"use client";

/* The ground the page stands on: rows of small dots rising from its bottom edge and thinning out as they go up. They're
   goo, so where a few swell at once they join, pool, and let go again, slowly enough to be noticed only when looked for.
   Those near the pointer swell too. As its section leaves, the dots sink away, so the edge of it is never seen.

   How big each dot is, is worked out here, one number a dot; the graphics card draws them and joins them up. Without one
   there are no dots, and nothing's missed. */

import { useEffect, useRef } from "react";
import { reduced } from "../../core/index.js";

const PITCH = 10;       // px from one dot to the next
const NEAR = 84;        // how far from the pointer the dots feel it
const CALM = 32;        // ms between drawings while nothing but the drift is moving

const VERTEX = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const FRAGMENT = `precision highp float;
uniform sampler2D dots; uniform vec2 grid; uniform float cell, high, ink, most;
void main(){
  vec2 at = vec2(gl_FragCoord.x, gl_FragCoord.y) / cell, id = floor(at), f = at - id - .5;
  float sum = 0., tone = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(float(x), float(y));
    float s = texture2D(dots, (id + o + .5) / grid).r;
    if (s < .02) continue;
    float near = exp(-9. * (length(f - o) - s * .56));   // close edges add up, which is what makes a neck between two dots
    sum += near; tone += near * s;
  }
  if (sum <= 0.) discard;
  float edge = log(sum) / 9. * cell, up = 1. - gl_FragCoord.y / high;
  float a = clamp(edge + .5, 0., 1.) * most * mix(.5, 1., tone / sum) * smoothstep(0., .75, up);
  gl_FragColor = vec4(vec3(ink) * a, a);
}`;

/* a fixed number from 0 to 1 for a place on the grid, and the smooth hills between them */
const dice = (x: number, y: number, z: number) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
const ease = (t: number) => t * t * (3 - 2 * t);
function hills(x: number, y: number, z: number) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = ease(x - X), v = ease(y - Y), w = ease(z - Z);
  const row = (j: number, k: number) => dice(X, Y + j, Z + k) * (1 - u) + dice(X + 1, Y + j, Z + k) * u;
  const flat = (k: number) => row(0, k) * (1 - v) + row(1, k) * v;
  return flat(0) * (1 - w) + flat(1) * w;
}

export function Field() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!, foot = canvas.closest<HTMLElement>(".land-foot"), gl = canvas.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" });
    if (!gl) return;
    const program = gl.createProgram()!;
    for (const [kind, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, code); gl.compileShader(shader); gl.attachShader(program, shader);
    }
    gl.linkProgram(program); gl.useProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    const buffer = gl.createBuffer(), texture = gl.createTexture(), say = (n: string) => gl.getUniformLocation(program, n);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(gl.getAttribLocation(program, "p"), 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const [grid, cell, high, ink, most] = ["grid", "cell", "high", "ink", "most"].map(say);

    let cols = 0, rows = 0, size = new Float32Array(0), bytes = new Uint8Array(0), raf = 0, was = 0, there = -1, seen = false, touched = -1e9;
    const pointer = { x: -1e4, y: -1e4 };
    const fit = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
      if (!w || !h) return;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      cols = Math.ceil(w / PITCH); rows = Math.ceil(h / PITCH);
      size = new Float32Array(cols * rows); bytes = new Uint8Array(cols * rows);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(grid, cols, rows); gl.uniform1f(cell, PITCH * dpr); gl.uniform1f(high, canvas.height);
      was = 0; there = -1;
    };
    const tint = () => {
      const dark = document.documentElement.getAttribute("data-gk-theme") === "dark";
      gl.uniform1f(ink, dark ? 1 : 0); gl.uniform1f(most, dark ? .15 : .12); was = 0;
    };
    const draw = (now: number) => {
      raf = seen ? requestAnimationFrame(draw) : 0;
      const still = reduced(), box = canvas.getBoundingClientRect(), room = innerHeight;
      const here = still ? 1 : ease(Math.max(0, Math.min(1, 1 - Math.abs(box.bottom - (room - (foot?.offsetHeight ?? 0))) / (room * .6))));
      const awake = Math.abs(here - there) > .001 || now - touched < 900;
      if (was && (still ? !awake : !awake && now - was < CALM)) return;
      const dt = was ? Math.min(.1, (now - was) / 1000) : 10, t = still ? 4 : now / 1000, follow = 1 - Math.exp(-dt / .16);
      was = now; there = here;
      const px = pointer.x - box.left, py = box.bottom - pointer.y;
      for (let y = 0, i = 0; y < rows; y++) {
        const up = (y + .5) / rows, stand = Math.pow(1 - up, 1.3) * here;
        for (let x = 0; x < cols; x++, i++) {
          const a = x * .102 + y * .066, b = y * .102 - x * .066;   // turned off the grid's own lines, or the pools come out square
          const pool = Math.max(0, (hills(a + t * .05, b - t * .06, t * .15) * .7 + hills(a * 2.3 + 9, b * 2.3, t * .2 + 5) * .3 - .46) * 2.9);
          const own = dice(x, y, 7), beat = .5 + .5 * Math.sin(t * (.35 + own * .6) + own * 40);
          let to = stand * (.2 + pool * .85 + own * beat * .34);
          if (!still) {
            const dx = (x + .5) * PITCH - px, dy = (y + .5) * PITCH - py, d = Math.sqrt(dx * dx + dy * dy);
            if (d < NEAR) to += ease(1 - d / NEAR) * .62 * here * Math.min(1, (1 - up) * 2.4);
          }
          size[i] += (Math.min(1, to) - size[i]) * follow;
          bytes[i] = size[i] * 255;
        }
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, cols, rows, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, bytes);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const onMove = (e: PointerEvent) => { if (e.pointerType !== "touch") { pointer.x = e.clientX; pointer.y = e.clientY; touched = performance.now(); } };
    const onLeave = () => { pointer.x = pointer.y = -1e4; touched = performance.now(); };

    fit(); tint();
    const ro = new ResizeObserver(fit), mo = new MutationObserver(tint);
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) { was = 0; raf = requestAnimationFrame(draw); } });   // not drawn while it can't be seen
    ro.observe(canvas); io.observe(canvas); mo.observe(document.documentElement, { attributeFilter: ["data-gk-theme"] });
    addEventListener("pointermove", onMove, { passive: true }); document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); mo.disconnect();
      removeEventListener("pointermove", onMove); document.documentElement.removeEventListener("pointerleave", onLeave);
      gl.deleteTexture(texture); gl.deleteBuffer(buffer); gl.deleteProgram(program);
    };
  }, []);
  return <canvas ref={ref} aria-hidden className="land-field" />;
}
