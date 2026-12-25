"use client";

/* The ground the page stands on: rows of small dots rising from its bottom edge and thinning out as they go up. They're
   goo, so where a few swell at once they join, pool, and let go again, slowly enough to be noticed only when looked for.
   Those near the pointer swell too, and as the section leaves they sink away, so the edge of it is never seen.

   They float on water you only see when it moves: pass over it and rings run out from there (pool.ts), and a press lets a
   drop fall in. It's seen from a little above, so the rings are oval, and lit from the upper left, so one side of each
   catches the light, the other falls into shade, and the dots ride over them.

   How big each dot is, is worked out here, one number a dot; the graphics card draws them and joins them up. Without one
   there are no dots, and nothing's missed. */

import { useEffect, useRef } from "react";
import { reduced } from "../../core/index.js";
import { pool } from "./pool";

const PITCH = 10;       // px from one dot to the next
const NEAR = 84;        // how far from the pointer the dots feel it
const LIFT = .3;        // how much a ring grows the dots it's under, and shrinks the ones between
const FLAT = 2;         // how many times wider than tall a ring is, from looking at the water at a slant
const HIGH = .5;        // how high a full ring stands: the light, the shade and the dots' lift all come from it
const SHOW = 3.4;       // how soon a ring counts as a full one, so it can still be seen when it's gone a long way
const CALM = 32;        // ms between drawings while nothing but the drift is moving

const VERTEX = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const FRAGMENT = `precision highp float;
uniform sampler2D dots, water; uniform vec2 grid; uniform float cell, high, ink, most;
void main(){
  float up = 1. - gl_FragCoord.y / high;
  vec3 w = texture2D(water, gl_FragCoord.xy / (cell * grid)).rgb * 2. - 1.;
  w = sign(w) * max(vec3(0.), abs(w) - .006);                         // as good as flat counts as flat, so nothing of it shows at rest
  vec3 face = normalize(vec3(-w.x * 1.5, -w.y * 1.9, 1.)), sun = normalize(vec3(-.52, .62, .62));
  float turned = dot(face, sun) - sun.z, clear = smoothstep(.02, .36, up);   // out of the way of the words above
  float glint = pow(max(0., dot(face, normalize(sun + vec3(0., 0., 1.)))), 60.) - pow(max(0., normalize(sun + vec3(0., 0., 1.)).z), 60.);
  float bright = max(0., turned) * clear, shade = max(0., -turned) * clear;
  /* on a dark page it's the lit side that shows, and on a light one the shaded */
  float sheet = mix(shade * .30, bright * .30 + max(0., glint) * .20 * clear, ink);

  vec2 at = (gl_FragCoord.xy - vec2(0., w.z * cell * .9 * clear)) / cell, id = floor(at), f = at - id - .5;
  float sum = 0., tone = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(float(x), float(y));
    float s = texture2D(dots, (id + o + .5) / grid).r;
    if (s < .02) continue;
    float near = exp(-9. * (length(f - o) - s * .56));   // close edges add up, which is what makes a neck between two dots
    sum += near; tone += near * s;
  }
  float a = 0.;
  if (sum > 0.) {
    float lit = mix(.5, 1., tone / sum) * smoothstep(0., .75, up);
    lit = lit * (1. - .75 * smoothstep(0., .4, mix(bright, shade, ink))) + smoothstep(0., .5, mix(shade, bright, ink)) * .8;
    a = clamp(log(sum) / 9. * cell + .5, 0., 1.) * most * lit;
  }
  float all = a + sheet * (1. - a);
  gl_FragColor = vec4(vec3(ink) * all, all);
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

/* Over a button, a link or the window, the hand is there for that, so the dots leave it alone. */
const onSomething = (e: Event) => e.target instanceof Element && !!e.target.closest("a, button, .window");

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
    const buffer = gl.createBuffer(), texture = gl.createTexture(), sheet = gl.createTexture(), say = (n: string) => gl.getUniformLocation(program, n);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(gl.getAttribLocation(program, "p"), 2, gl.FLOAT, false, 0, 0);
    for (const [k, t, how] of [[1, sheet, gl.LINEAR], [0, texture, gl.NEAREST]] as const) {
      gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, how], [gl.TEXTURE_MAG_FILTER, how], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, n, v);
    }
    gl.uniform1i(say("water"), 1);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const [grid, cell, high, ink, most] = ["grid", "cell", "high", "ink", "most"].map(say);

    let cols = 0, rows = 0, size = new Float32Array(0), bytes = new Uint8Array(0), raf = 0, was = 0, there = -1, seen = false, touched = -1e9, water = pool(0, 0), tall = new Float32Array(0), faces = new Uint8Array(0), wet = true;
    const pointer = { x: -1e4, y: -1e4, busy: false }, last = { x: -1e4, y: -1e4 };
    const fit = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
      if (!w || !h) return;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      cols = Math.ceil(w / PITCH); rows = Math.ceil(h / PITCH);
      size = new Float32Array(cols * rows); bytes = new Uint8Array(cols * rows);
      water = pool(cols, rows * FLAT); tall = new Float32Array(cols * rows * FLAT); faces = new Uint8Array(cols * rows * FLAT * 4); wet = true;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(grid, cols, rows); gl.uniform1f(cell, PITCH * dpr); gl.uniform1f(high, canvas.height);
      was = 0; there = -1;
    };
    const tint = () => {
      const dark = document.documentElement.getAttribute("data-dl-theme") === "dark";
      gl.uniform1f(ink, dark ? 1 : 0); gl.uniform1f(most, dark ? .15 : .12); was = 0;
    };
    const draw = (now: number) => {
      raf = seen ? requestAnimationFrame(draw) : 0;
      const still = reduced(), box = canvas.getBoundingClientRect(), room = innerHeight;
      const here = still ? 1 : ease(Math.max(0, Math.min(1, 1 - Math.abs(box.bottom - (room - (foot?.offsetHeight ?? 0))) / (room * .6))));
      const awake = Math.abs(here - there) > .001 || now - touched < 900 || water.awake;
      if (was && (still ? !awake : !awake && now - was < CALM)) return;
      const dt = was ? Math.min(.1, (now - was) / 1000) : 10, t = still ? 4 : now / 1000, follow = 1 - Math.exp(-dt / .16);
      was = now; there = here;
      const px = pointer.busy ? -1e4 : pointer.x - box.left, py = box.bottom - pointer.y;
      if (!still) {
        /* stirred by how far the pointer went, all along the way it came, so a quick sweep leaves a wake and not a row of dots.
           Only by the pointer moving: the page scrolling under it doesn't stir anything */
        const gone = Math.hypot(pointer.x - last.x, pointer.y - last.y);
        if (!pointer.busy && gone > 0 && gone < 600) for (let k = 1, many = Math.ceil(gone / PITCH); k <= many; k++) {
          const back = 1 - k / many;
          water.press((px - (pointer.x - last.x) * back) / PITCH, (py + (pointer.y - last.y) * back) / PITCH * FLAT, -Math.min(gone, 90) / many * .16);
        }
        water.run(dt);
      }
      last.x = pointer.x; last.y = pointer.y;
      if (wet || water.awake) {
        /* which way each place faces, for the light, and how high it stands. A tall one is held back and a low one brought up,
           so a ring can still be seen when it's gone a long way */
        const down = rows * FLAT; wet = water.awake && !still;
        for (let i = 0; i < tall.length; i++) { const h = still ? 0 : water.high[i] * SHOW; tall[i] = h / (1 + Math.abs(h)) * HIGH * here; }
        for (let y = 0, i = 0; y < down; y++) for (let x = 0; x < cols; x++, i++) {
          const across = tall[x < cols - 1 ? i + 1 : i] - tall[x ? i - 1 : i], along = tall[y < down - 1 ? i + cols : i] - tall[y ? i - cols : i];
          faces[i * 4] = Math.max(0, Math.min(255, Math.round(127.5 + across * 150))); faces[i * 4 + 1] = Math.max(0, Math.min(255, Math.round(127.5 + along * 150)));
          faces[i * 4 + 2] = Math.round(127.5 + tall[i] * 127); faces[i * 4 + 3] = 255;
        }
        gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols, down, 0, gl.RGBA, gl.UNSIGNED_BYTE, faces); gl.activeTexture(gl.TEXTURE0);
      }
      for (let y = 0, i = 0; y < rows; y++) {
        const up = (y + .5) / rows, stand = Math.pow(1 - up, 1.3) * here;
        for (let x = 0; x < cols; x++, i++) {
          const a = x * .102 + y * .066, b = y * .102 - x * .066;   // turned off the grid's own lines, or the pools come out square
          const pool = Math.max(0, (hills(a + t * .05, b - t * .06, t * .15) * .7 + hills(a * 2.3 + 9, b * 2.3, t * .2 + 5) * .3 - .46) * 2.9);
          const own = dice(x, y, 7), beat = .5 + .5 * Math.sin(t * (.35 + own * .6) + own * 40);
          let to = stand * (.2 + pool * .85 + own * beat * .34);
          if (!still) {
            const dx = (x + .5) * PITCH - px, dy = (y + .5) * PITCH - py, d = Math.sqrt(dx * dx + dy * dy);
            if (d < NEAR) to += ease(1 - d / NEAR) * .34 * here * Math.min(1, (1 - up) * 2.4);
          }
          size[i] += (Math.min(1, to) - size[i]) * follow;
          bytes[i] = Math.max(0, Math.min(1, size[i] + tall[y * FLAT * cols + x] * LIFT * Math.min(1, (1 - up) * 2.6))) * 255;
        }
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, cols, rows, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, bytes);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const onMove = (e: PointerEvent) => { if (e.pointerType !== "touch") { pointer.x = e.clientX; pointer.y = e.clientY; pointer.busy = onSomething(e); touched = performance.now(); } };
    const onPress = (e: MouseEvent) => {
      if (!e.detail || !seen || reduced() || onSomething(e)) return;   // no detail: pressed from the keyboard, so nowhere in particular
      const box = canvas.getBoundingClientRect(); if (e.clientY < box.top || e.clientY > box.bottom) return;
      water.drop((e.clientX - box.left) / PITCH, (box.bottom - e.clientY) / PITCH * FLAT, -80); touched = performance.now();
    };
    const onLeave = () => { pointer.x = pointer.y = -1e4; touched = performance.now(); };

    fit(); tint();
    const ro = new ResizeObserver(fit), mo = new MutationObserver(tint);
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) { was = 0; raf = requestAnimationFrame(draw); } });   // not drawn while it can't be seen
    ro.observe(canvas); io.observe(canvas); mo.observe(document.documentElement, { attributeFilter: ["data-dl-theme"] });
    /* Clicking quickly means select a word, and with none under the pointer the browser takes the nearest, which is a button's.
       So on the dots, or an empty part of the window, it selects nothing; on words it still does. */
    const onAgain = (e: MouseEvent) => {
      if (e.detail < 2 || !seen || !(e.target instanceof Element) || e.target.closest("a, button, input, textarea, select, [contenteditable], [role], [tabindex]")) return;
      const box = canvas.getBoundingClientRect(); if (e.clientY < box.top || e.clientY > box.bottom) return;
      if (![...e.target.childNodes].some((n) => n.nodeType === 3 && n.nodeValue?.trim())) e.preventDefault();
    };
    addEventListener("mousedown", onAgain); addEventListener("pointermove", onMove, { passive: true }); addEventListener("click", onPress); document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); mo.disconnect();
      removeEventListener("mousedown", onAgain); removeEventListener("pointermove", onMove); removeEventListener("click", onPress); document.documentElement.removeEventListener("pointerleave", onLeave);
      gl.deleteTexture(texture); gl.deleteTexture(sheet); gl.deleteBuffer(buffer); gl.deleteProgram(program);
    };
  }, []);
  return <canvas ref={ref} aria-hidden className="land-field" />;
}
