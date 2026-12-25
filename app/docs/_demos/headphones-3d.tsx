"use client";

/*
  The headphones in the Colour Swatches demo, modelled here in code (three.js,
  loaded only for this) from a few turned and swept shapes. Three parts take a
  colour of their own: the cups, the band and the cushions. A part is made of
  more than one piece, so a pick pours into every piece of it you can see, and
  a piece that's facing away changes along with them. Picking a part turns
  the headphones to show it; press a part to pick it, drag to turn them, or
  use the arrow keys. It only draws while something's moving.
*/

import { useEffect, useLayoutEffect, useRef } from "react";
import type * as THREE from "three";
import { DROPS, splashing } from "./splash-3d";

export type Part = "cups" | "band" | "cushions";

const deg = (d: number) => (d * Math.PI) / 180;
const VIEW: Record<Part, number> = { cups: deg(-40), band: deg(-16), cushions: deg(-50) };   // where each part shows best
const FLOOD_MS = 760;          // a piece taking its new colour
const THROW_MS = 260;          // the splash drops flying out ahead
const TURN = 7;                // how fast it turns to a part, per second: it closes most of the way in a third of one
const DRAG_RAD_PX = 0.011;
const KEY_RAD = Math.PI / 6;
const TAP_PX = 5;              // a press that moved less than this was a press, not a drag

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

interface Piece {
  part: Part;
  mesh: THREE.Mesh;
  uniforms: ReturnType<typeof splashing>;
  anchor: HTMLElement;       // where a pour aims for it, kept over the spot it'll hit
  spots: THREE.Vector3[];    // points on it a pour could hit, the best first
  hit: THREE.Vector3;
  reach: number;
  since: number | null;      // when its splash began; -1 for "on the next frame"
  drops: { to: THREE.Vector3; r: number }[];
}

/** The headphones. Put art on the page, and give into to Colour Swatches' pourInto. */
export function useHeadphones3D(colours: Record<Part, string>, part: Part, onPart: (part: Part) => void) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<{ wear: () => void; show: (part: Part) => void; aim: (part: Part) => HTMLElement[] } | null>(null);
  const now = useRef({ colours, part, onPart });
  useLayoutEffect(() => { now.current = { colours, part, onPart }; });

  useEffect(() => {
    const el = wrap.current!, cv = canvas.current!;
    let alive = true, cleanup = () => {};
    const build = async () => {
      const T = await import("three");
      const { RoomEnvironment } = await import("three/addons/environments/RoomEnvironment.js");
      if (!alive) return;
      let renderer: THREE.WebGLRenderer;
      try { renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch { return; }   // no WebGL: no headphones
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
      renderer.outputColorSpace = T.SRGBColorSpace;
      renderer.toneMapping = T.NeutralToneMapping;   // keeps the swatch's colour true

      const stage = new T.Scene();
      const pmrem = new T.PMREMGenerator(renderer);
      stage.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      stage.environmentIntensity = 0.42;
      const key = new T.DirectionalLight(0xffffff, 1.2);
      key.position.set(-1.4, 2.4, 2.4);
      const rim = new T.DirectionalLight(0xffffff, 0.9);
      rim.position.set(1.8, 1.2, -2);
      stage.add(key, rim);
      const camera = new T.PerspectiveCamera(22, 1, 0.1, 20);
      camera.position.set(0, 0.42, 2.84);
      camera.lookAt(0, -0.035, 0);

      const phones = new T.Group();
      stage.add(phones);
      const pieces: Piece[] = [], spare: { dispose: () => void }[] = [pmrem];
      const metal = new T.MeshStandardMaterial({ color: 0xb9bcc2, metalness: 0.85, roughness: 0.34 });
      const mesh = new T.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.95 });
      spare.push(metal, mesh);

      /* ---- the shapes ---- */
      /* the arch over the head: a round tube swept along a curve, then pulled wide, so it's a strap */
      const strap = (inset: number, thick: number, wide: number, from: number) => {
        const w = 0.375 - inset, top = 0.47 - inset, n = 40;
        const pts = Array.from({ length: n + 1 }, (_, i) => {
          const th = from + (Math.PI - 2 * from) * (i / n), c = Math.cos(th), s = Math.sin(th);
          return new T.Vector3(Math.sign(c) * w * Math.abs(c) ** 0.86, -0.04 + (top + 0.04) * s ** 0.92, 0);
        });
        const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 120, thick, 24).scale(1, 1, wide);
        g.computeVertexNormals();
        return g;
      };
      /* a cup: an outline spun round, softly domed on the outside */
      const cup = () => {
        const line = new T.CatmullRomCurve3([[0.001, 0.074], [0.07, 0.072], [0.125, 0.062], [0.165, 0.042], [0.186, 0.012], [0.188, -0.022], [0.176, -0.046], [0.14, -0.052]]
          .map(([r, h]) => new T.Vector3(r, h, 0)));
        return new T.LatheGeometry(line.getPoints(60).map((p) => new T.Vector2(Math.max(0, p.x), p.y)).reverse(), 96);
      };
      const paint = (part: Part, geometry: THREE.BufferGeometry, look: THREE.MeshPhysicalMaterialParameters, into: THREE.Object3D = phones) => {
        const material = new T.MeshPhysicalMaterial({ color: 0xffffff, ...look });
        const uniforms = splashing(T, material, now.current.colours[part]);
        const m = new T.Mesh(geometry, material);
        into.add(m);
        spare.push(geometry, material);
        const anchor = document.createElement("span");
        anchor.className = "pointer-events-none absolute -ml-4 -mt-4 size-8";
        el.append(anchor);
        pieces.push({ part, mesh: m, uniforms, anchor, spots: [], hit: new T.Vector3(), reach: 1, since: null, drops: [] });
        return m;
      };
      const plain = (geometry: THREE.BufferGeometry, material: THREE.Material, into: THREE.Object3D) => {
        const m = new T.Mesh(geometry, material);
        into.add(m);
        spare.push(geometry);
        return m;
      };

      paint("band", strap(0, 0.02, 3.1, 0.12), { roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.5 });
      paint("cushions", strap(0.03, 0.017, 2.9, 0.72), { roughness: 0.82, sheen: 0.3, sheenRoughness: 0.7 });
      for (const side of [-1, 1]) {
        /* each ear: built facing up, then laid on its side, taller than it's wide, and tipped in a little */
        const ear = new T.Group();
        ear.position.set(side * 0.375, -0.24, 0);
        ear.rotation.z = side * -(Math.PI / 2 - 0.09);
        ear.scale.set(1.18, 1, 1);
        phones.add(ear);
        paint("cups", cup(), { roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.35 }, ear);
        plain(new T.TorusGeometry(0.118, 0.0028, 10, 90).rotateX(Math.PI / 2), metal, ear).position.y = 0.0645;
        plain(new T.CylinderGeometry(0.15, 0.15, 0.03, 64), mesh, ear).position.y = -0.056;
        paint("cushions", new T.TorusGeometry(0.128, 0.05, 32, 96).rotateX(Math.PI / 2), { roughness: 0.78, sheen: 0.35, sheenRoughness: 0.7 }, ear).position.y = -0.088;
        /* the arm that slides out of the band */
        const arm = plain(new T.CapsuleGeometry(0.0135, 0.2, 8, 20).scale(1, 1, 1.7), metal, phones);
        arm.position.set(side * 0.3725, -0.075, 0);
      }
      phones.position.y = -0.02;
      phones.updateMatrixWorld(true);

      /* spots a pour could hit, spread over each piece */
      for (const p of pieces) {
        const at = p.mesh.geometry.getAttribute("position"), n = Math.min(260, at.count);
        p.spots = Array.from({ length: n }, (_, i) => new T.Vector3().fromBufferAttribute(at, Math.floor((i * 0.618034 % 1) * at.count)));
      }

      /* ---- one loop, drawing only while something's moving ---- */
      let turn = VIEW[now.current.part], goal: number | null = null, dragging = false, raf = 0, last = 0;
      const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
      const size = () => {
        renderer.setSize(el.clientWidth, el.clientHeight, false);
        camera.aspect = el.clientWidth / el.clientHeight;
        camera.updateProjectionMatrix();
      };
      size();
      const seen = new T.Vector3();
      const over = (p: Piece) => {
        seen.copy(p.hit).applyMatrix4(p.mesh.matrixWorld).project(camera);
        p.anchor.style.left = `${((seen.x + 1) / 2) * el.clientWidth}px`;
        p.anchor.style.top = `${((1 - seen.y) / 2) * el.clientHeight}px`;
      };
      const frame = (t: number) => {
        const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
        last = t;
        let busy = dragging;
        if (goal !== null) {
          turn += (goal - turn) * (1 - Math.exp(-TURN * dt));
          if (Math.abs(goal - turn) < 0.002) { turn = goal; goal = null; } else busy = true;
        }
        phones.rotation.y = turn;
        phones.updateMatrixWorld(true);
        for (const p of pieces) {
          over(p);
          if (p.since === null) continue;
          if (p.since < 0) p.since = t;
          const ms = t - p.since, u = p.uniforms;
          const g = clamp01(ms / FLOOD_MS), f = g * g * (3 - 2 * g), out = 1 - (1 - clamp01(ms / THROW_MS)) ** 3;
          u.uR.value = 0.03 + p.reach * 1.2 * f;
          p.drops.forEach((d, i) => {
            seen.copy(p.hit).lerp(d.to, out);
            u.uDrops.value[i].set(seen.x, seen.y, seen.z, d.r * Math.min(1, ms / 60) * (1 + f));
          });
          if (g < 1) busy = true;
          else rest(p);
        }
        renderer.render(stage, camera);
        if (busy) raf = requestAnimationFrame(frame);
        else { raf = 0; last = 0; }
      };
      const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
      const rest = (p: Piece) => {
        p.since = null;
        p.uniforms.uFrom.value.copy(p.uniforms.uTo.value);
        p.uniforms.uR.value = 0;
        p.uniforms.uDrops.value.forEach((v) => v.set(0, 0, 0, 0));
      };
      const dye = (p: Piece, colour: string) => { p.uniforms.uTo.value.set(colour); rest(p); wake(); };
      const splash = (p: Piece, colour: string) => {
        rest(p);   // one still spreading lands at once
        p.uniforms.uTo.value.set(colour);
        p.uniforms.uC.value.copy(p.hit);
        const far = p.spots.reduce((m, s) => Math.max(m, s.distanceTo(p.hit)), 0);
        p.reach = far;
        const near = p.spots.filter((s) => { const d = s.distanceTo(p.hit); return d > 0.07 && d < Math.max(0.16, far * 0.6); });
        p.drops = Array.from({ length: DROPS }, (_, i) => near.length
          ? { to: near[Math.floor(((i * 0.618034 + 0.13) % 1) * near.length)], r: 0.012 + 0.016 * ((i * 0.381966) % 1) } : { to: p.hit, r: 0 });
        p.since = -1;
        wake();
      };

      /* ---- where a pour can hit: the most open spot on each piece that nothing else is in front of ---- */
      const ray = new T.Raycaster(), eye = new T.Vector3(), spot = new T.Vector3(), mid = new T.Vector3();
      const solid: THREE.Object3D[] = [];
      phones.traverse((o) => { if ((o as THREE.Mesh).isMesh) solid.push(o); });
      const open = (p: Piece) => {
        mid.set(0, 0, 0).applyMatrix4(p.mesh.matrixWorld);
        /* the band's own middle is thin air under it; the rest are aimed at near their middle, on the side facing us */
        const arch = p.mesh.parent === phones;
        if (arch) mid.set(0, 0.6, 0);
        mid.lerp(camera.position, 0.12);
        const best = p.spots.map((s) => ({ s, d: spot.copy(s).applyMatrix4(p.mesh.matrixWorld).distanceTo(mid) })).sort((a, b) => a.d - b.d);
        for (let i = 0; i < 24; i++) {
          const { s } = best[Math.floor((i / 24) ** 1.6 * best.length)];
          spot.copy(s).applyMatrix4(p.mesh.matrixWorld);
          eye.copy(spot).sub(camera.position);
          const way = eye.length();
          ray.set(camera.position, eye.normalize());
          const on = ray.intersectObjects(solid, false)[0];
          if (on && on.object === p.mesh && on.distance > way - 0.02) { p.hit.copy(p.mesh.worldToLocal(on.point.clone())); return true; }
        }
        return false;
      };
      const pouring = (part: Part) => pieces.some((p) => p.part === part && p.anchor.hasAttribute("data-pouring"));
      const aim = (part: Part) => {
        const mine = pieces.filter((p) => p.part === part);
        if (pouring(part) || still()) return mine.map((p) => p.anchor);
        const shown = mine.filter(open);
        mine.filter((p) => !shown.includes(p)).forEach((p) => p.hit.copy(p.spots[0]));
        shown.forEach(over);
        return shown.map((p) => p.anchor);
      };
      /* a colour that came some other way than a pour */
      const wear = () => {
        const probe = new T.Color();
        for (const p of pieces) if (!pouring(p.part) && !p.uniforms.uTo.value.equals(probe.set(now.current.colours[p.part]))) dye(p, now.current.colours[p.part]);
      };
      const show = (part: Part) => {
        if (still()) { turn = VIEW[part]; goal = null; }
        else goal = VIEW[part] + Math.round((turn - VIEW[part]) / (2 * Math.PI)) * 2 * Math.PI;   // the short way round
        wake();
      };
      scene.current = { wear, show, aim };
      wake();
      el.dataset.ready = "";

      const owner = (e: Event) => pieces.find((p) => p.anchor === e.target);
      const onLand = (e: Event) => {
        const p = owner(e), { colour } = (e as CustomEvent<{ colour: string }>).detail;
        if (!p) return;
        splash(p, colour);
        /* and the pieces of this part nothing was poured into, facing away */
        pieces.filter((q) => q.part === p.part && !q.anchor.hasAttribute("data-pouring") && q.since === null).forEach((q) => splash(q, colour));
      };
      const onFill = (e: Event) => {
        const p = owner(e), { colour } = (e as CustomEvent<{ colour: string }>).detail;
        if (p) pieces.filter((q) => q.part === p.part && !q.uniforms.uTo.value.equals(new T.Color(colour))).forEach((q) => dye(q, colour));
      };

      /* ---- turning it by hand, and pressing a part to pick it ---- */
      let x0 = 0, y0 = 0, px = 0;
      const onDown = (e: PointerEvent) => {
        if (e.button !== 0) return;
        dragging = true; goal = null;
        x0 = px = e.clientX; y0 = e.clientY;
        try { el.setPointerCapture(e.pointerId); } catch { /* a pointer that isn't down any more */ }
        el.dataset.dragging = "";
        wake();
      };
      const onMove = (e: PointerEvent) => {
        if (!dragging) return;
        turn += (e.clientX - px) * DRAG_RAD_PX;
        px = e.clientX;
      };
      const onUp = (e: PointerEvent) => {
        if (!dragging) return;
        dragging = false;
        delete el.dataset.dragging;
        if (e.type === "pointercancel" || Math.hypot(e.clientX - x0, e.clientY - y0) > TAP_PX) return;
        const r = el.getBoundingClientRect();
        ray.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
        const on = ray.intersectObjects(solid, false)[0], p = pieces.find((q) => q.mesh === on?.object);
        if (p) now.current.onPart(p.part);
      };
      const onKey = (e: KeyboardEvent) => {
        const step = { ArrowLeft: -KEY_RAD, ArrowRight: KEY_RAD }[e.key];
        if (!step) return;
        e.preventDefault();
        if (still()) turn += step; else goal = (goal ?? turn) + step;
        wake();
      };
      const ro = new ResizeObserver(() => { size(); wake(); });
      ro.observe(el);
      el.addEventListener("dl-colour-swatches-land", onLand);
      el.addEventListener("dl-colour-swatches-fill", onFill);
      el.addEventListener("pointerdown", onDown);
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerup", onUp);
      el.addEventListener("pointercancel", onUp);
      el.addEventListener("keydown", onKey);
      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        scene.current = null;
        el.removeEventListener("dl-colour-swatches-land", onLand);
        el.removeEventListener("dl-colour-swatches-fill", onFill);
        el.removeEventListener("pointerdown", onDown);
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerup", onUp);
        el.removeEventListener("pointercancel", onUp);
        el.removeEventListener("keydown", onKey);
        delete el.dataset.ready;
        pieces.forEach((p) => p.anchor.remove());
        spare.forEach((s) => s.dispose());
        renderer.dispose();
      };
    };
    /* made when it's about to be seen, not before, as the T-shirt is */
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); build(); } }, { rootMargin: "200px" });
    near.observe(el);
    return () => { alive = false; near.disconnect(); cleanup(); };
  }, []);

  useEffect(() => { scene.current?.wear(); }, [colours]);
  useEffect(() => { scene.current?.show(part); }, [part]);

  const art = (
    <div ref={wrap} tabIndex={0} role="img" aria-label="Wireless headphones. Drag, or use the arrow keys, to turn them."
      className="group relative mx-auto size-56 cursor-grab touch-pan-y select-none rounded-2xl outline-none focus-visible:outline-2 focus-visible:outline-dotted focus-visible:outline-current data-[dragging]:cursor-grabbing">
      <canvas ref={canvas} className="size-full opacity-0 transition-opacity duration-300 group-data-[ready]:opacity-100" />
    </div>
  );
  return { art, into: () => scene.current?.aim(part) ?? [] };
}
