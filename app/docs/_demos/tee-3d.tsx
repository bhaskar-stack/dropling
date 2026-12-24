"use client";

/*
  The T-shirt in the Colour Swatches demo, in real 3D (three.js, loaded only
  here). It's a pour target that paints itself: when a colour's drop lands on
  it, the new colour splashes onto the fabric right where it hit, as goo (a
  main blob and a few drops thrown ahead, melting into one as metaballs do),
  and spreads over the whole shirt. Because the splash lives on the shirt's
  own surface, it turns with the shirt. The fabric gives where it's hit: a
  ripple runs out through the cloth from that point, and the shirt squashes a
  little. The first time, the shirt turns once to show it's 3D; after that
  it's yours to turn, by dragging (it coasts to a stop) or with the arrow
  keys. It only draws while something's moving.
*/

import { useEffect, useRef } from "react";
import type * as THREE from "three";

const MODEL = "/demos/tee/tee.glb";
const DRACO = "/demos/tee/draco/";

const START_TURN = (-20 * Math.PI) / 180;   // a three-quarter view, so it reads as 3D at rest
const TURN_MS = 1300;                        // the first pick's turn, easing in and out
const TURN_AFTER_MS = 380;                   // the splash spreads a moment first, then it turns
const FLOOD_MS = 900;                        // the new colour covering the whole shirt
const THROW_MS = 300;                        // the splash drops flying out ahead
const RIPPLE_S = 1.1;                        // how long the cloth keeps moving after the hit
const DRAG_RAD_PX = 0.011;                   // radians of turn per px of drag: a full turn is a long drag
const COAST = 3.5;                           // how fast a let-go turn slows, per second
const KEY_RAD = Math.PI / 6;                 // an arrow key: 30°
const DROPS = 7;

const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/* the flood and the ripple, added to the standard material: a metaball field round the hit decides each point's colour,
   and a wave running out from the hit moves the cloth along its normal */
const VERTEX_HEAD = /* glsl */ `
  uniform vec3 uHit; uniform float uWave; uniform float uT;
  varying vec3 vObj;`;
const VERTEX_BODY = /* glsl */ `
  #include <begin_vertex>
  vObj = position;
  float hitD = distance(position, uHit);
  transformed += normal * uWave * exp(-uT * 4.0) * exp(-hitD * 2.6) * sin(hitD * 42.0 - uT * 46.0);`;
const FRAGMENT_HEAD = /* glsl */ `
  uniform vec3 uFrom; uniform vec3 uTo; uniform vec3 uC; uniform float uR; uniform vec4 uDrops[${DROPS}];
  varying vec3 vObj;`;
const FRAGMENT_BODY = /* glsl */ `
  #include <color_fragment>
  vec3 q = vObj - uC;
  float field = uR * uR / max(1e-6, dot(q, q));
  for (int i = 0; i < ${DROPS}; i++) { vec3 e = vObj - uDrops[i].xyz; field += uDrops[i].w * uDrops[i].w / max(1e-6, dot(e, e)); }
  /* lobes, so the edge isn't a circle */
  field *= 1.0 + 0.14 * sin(vObj.x * 23.0 + 1.3) * sin(vObj.y * 19.0) * sin(vObj.z * 17.0 + 0.7);
  float inside = smoothstep(0.94, 1.06, field);
  diffuseColor.rgb = mix(uFrom, uTo, inside);`;

/** The shirt, and the element to pour into: pass target as Colour Swatches' pourInto, and put art on the page. */
export function useTee3D(from: string, label: string) {
  const target = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const first = useRef(from);

  useEffect(() => {
    const wrap = target.current!, cv = canvas.current!;
    let alive = true, cleanup = () => {};
    const build = async () => {
      const T = await import("three");
      const [{ GLTFLoader }, { DRACOLoader }, { RoomEnvironment }] = await Promise.all([
        import("three/addons/loaders/GLTFLoader.js"),
        import("three/addons/loaders/DRACOLoader.js"),
        import("three/addons/environments/RoomEnvironment.js"),
      ]);
      if (!alive) return;
      let renderer: THREE.WebGLRenderer;
      try { renderer = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch { return; }   // no WebGL: no shirt
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
      renderer.outputColorSpace = T.SRGBColorSpace;
      renderer.toneMapping = T.NeutralToneMapping;   // keeps the swatch's colour true on the shirt

      const scene = new T.Scene();
      const pmrem = new T.PMREMGenerator(renderer);
      const room = new RoomEnvironment();
      scene.environment = pmrem.fromScene(room, 0.04).texture;
      scene.environmentIntensity = 0.32;
      const key = new T.DirectionalLight(0xffffff, 1.15);
      key.position.set(-1.6, 2.2, 2.4);
      const rim = new T.DirectionalLight(0xffffff, 0.55);
      rim.position.set(1.8, 1.4, -2);
      scene.add(key, rim);

      const camera = new T.PerspectiveCamera(22, 1, 0.1, 20);
      camera.position.set(0, 0.42, 2.97);
      camera.lookAt(0, 0, 0);

      const uniforms = {
        uFrom: { value: new T.Color(first.current) }, uTo: { value: new T.Color(first.current) },
        uC: { value: new T.Vector3() }, uR: { value: 0 },
        uDrops: { value: Array.from({ length: DROPS }, () => new T.Vector4(0, 0, 0, 0)) },
        uHit: { value: new T.Vector3() }, uWave: { value: 0 }, uT: { value: 0 },
      };
      const cloth = new T.MeshPhysicalMaterial({
        color: 0xffffff, roughness: 0.9, sheen: 0.5, sheenRoughness: 0.8, sheenColor: new T.Color(0.18, 0.18, 0.18), side: T.DoubleSide,
      });
      cloth.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\n${VERTEX_HEAD}`).replace("#include <begin_vertex>", VERTEX_BODY);
        shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\n${FRAGMENT_HEAD}`).replace("#include <color_fragment>", FRAGMENT_BODY);
      };

      const draco = new DRACOLoader().setDecoderPath(DRACO);
      const gltf = await new GLTFLoader().setDRACOLoader(draco).loadAsync(MODEL).catch(() => null);
      if (!alive || !gltf) { renderer.dispose(); pmrem.dispose(); draco.dispose(); return; }
      const shirt = new T.Group();
      const meshes: THREE.Mesh[] = [];
      gltf.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) { (o as THREE.Mesh).material = cloth; meshes.push(o as THREE.Mesh); } });
      shirt.add(gltf.scene);
      shirt.rotation.y = START_TURN;
      scene.add(shirt);
      /* points on the cloth, for the splash drops to fly to */
      const points = meshes.flatMap((m) => {
        const p = m.geometry.getAttribute("position");
        return Array.from({ length: Math.floor(p.count / 7) }, (_, i) => new T.Vector3().fromBufferAttribute(p, i * 7).applyMatrix4(m.matrix));
      });
      const box = new T.Box3().setFromObject(gltf.scene);

      /* ---- the state of things, and one loop that draws only while something's moving ---- */
      let turn = START_TURN, vel = 0, dragging = false, turned = false;
      let landAt: number | null = null, spinFrom = 0, spinOn = false, raf = 0, last = 0;
      const drops: { to: THREE.Vector3; r: number }[] = [];
      const hit = new T.Vector3();
      let reach = 1;
      const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

      const size = () => {
        const w = wrap.clientWidth, h = wrap.clientHeight;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      size();

      const frame = (now: number) => {
        const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
        last = now;
        let busy = dragging;
        if (landAt !== null) {
          if (landAt < 0) landAt = now;
          const ms = now - landAt, s = ms / 1000;
          /* the splash: drops thrown ahead, the main blob spreading after them */
          /* the blob starts slow, so the thrown drops show ahead of it before it swallows them */
          const g = clamp01(ms / FLOOD_MS), f = g * g * (3 - 2 * g), out = 1 - (1 - clamp01(ms / THROW_MS)) ** 3;
          uniforms.uR.value = 0.05 + reach * 1.15 * f;
          drops.forEach((d, i) => {
            const at = hit.clone().lerp(d.to, out);
            uniforms.uDrops.value[i].set(at.x, at.y, at.z, d.r * Math.min(1, ms / 60) * (1 + f));
          });
          /* the cloth */
          uniforms.uT.value = s;
          const kick = Math.exp(-5 * s) * Math.sin(2 * Math.PI * 2.2 * s);
          shirt.scale.set(1 + 0.016 * kick, 1 - 0.024 * kick, 1 + 0.016 * kick);
          /* the first pick turns it once */
          if (spinOn) {
            const t = clamp01((ms - TURN_AFTER_MS) / TURN_MS);
            turn = spinFrom + easeInOut(t) * Math.PI * 2;
            if (t >= 1) spinOn = false;
          }
          if (ms < FLOOD_MS || s < RIPPLE_S || spinOn) busy = true;
          else {
            landAt = null;
            uniforms.uFrom.value.copy(uniforms.uTo.value);
            uniforms.uR.value = 0;
            uniforms.uDrops.value.forEach((v) => v.set(0, 0, 0, 0));
            uniforms.uWave.value = 0;
            shirt.scale.set(1, 1, 1);
          }
        }
        if (!spinOn && !dragging && Math.abs(vel) > 0.02) {
          turn += vel * dt;
          vel *= Math.exp(-COAST * dt);
          busy = true;
        }
        shirt.rotation.y = turn;
        renderer.render(scene, camera);
        if (busy) raf = requestAnimationFrame(frame);
        else { raf = 0; last = 0; }
      };
      const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
      wake();
      wrap.dataset.ready = "";

      /* ---- the pour lands: find where on the cloth, and splash there ---- */
      const ray = new T.Raycaster();
      const onLand = (e: Event) => {
        const { colour, x, y } = (e as CustomEvent<{ colour: string; x: number; y: number }>).detail;
        if (landAt !== null) uniforms.uFrom.value.copy(uniforms.uTo.value);   // a splash still spreading lands at once
        uniforms.uTo.value.set(colour);
        if (still()) { uniforms.uFrom.value.set(colour); wake(); return; }
        shirt.updateMatrixWorld(true);
        ray.setFromCamera(new T.Vector2((x / wrap.clientWidth) * 2 - 1, -(y / wrap.clientHeight) * 2 + 1), camera);
        let on = ray.intersectObjects(meshes, false)[0];
        if (!on) {
          // landed past the shirt's edge: splash where the middle of the shirt faces the camera instead
          ray.set(camera.position, new T.Vector3().sub(camera.position).normalize());
          on = ray.intersectObjects(meshes, false)[0];
        }
        if (!on) { uniforms.uFrom.value.set(colour); wake(); return; }
        hit.copy(on.object.worldToLocal(on.point.clone()));
        uniforms.uC.value.copy(hit);
        uniforms.uHit.value.copy(hit);
        uniforms.uWave.value = 0.014;
        /* far enough to cover the shirt from here, front and back */
        reach = Math.max(...[0, 1].flatMap((a) => [0, 1].flatMap((b) => [0, 1].map((c) => hit.distanceTo(new T.Vector3(
          a ? box.max.x : box.min.x, b ? box.max.y : box.min.y, c ? box.max.z : box.min.z))))));
        /* the splash drops: points on the cloth in a ring round the hit, each a different way out */
        drops.length = 0;
        const near = points.filter((p) => { const d = p.distanceTo(hit); return d > 0.16 && d < 0.36; });
        for (let i = 0; i < DROPS && near.length; i++) drops.push({ to: near[Math.floor(((i * 0.618034 + 0.13) % 1) * near.length)], r: 0.024 + 0.026 * ((i * 0.381966) % 1) });
        while (drops.length < DROPS) drops.push({ to: hit.clone(), r: 0 });
        if (!turned && !dragging) { turned = true; spinOn = true; spinFrom = turn; }
        landAt = -1;
        wake();
      };
      const onFill = (e: Event) => {
        const { colour } = (e as CustomEvent<{ colour: string }>).detail;
        uniforms.uFrom.value.set(colour);
        uniforms.uTo.value.set(colour);
        wake();
      };

      /* ---- turning it by hand ---- */
      let px = 0, pt = 0;
      const onDown = (e: PointerEvent) => {
        if (e.button !== 0) return;
        dragging = true; turned = true; spinOn = false; vel = 0;
        px = e.clientX; pt = e.timeStamp;
        try { wrap.setPointerCapture(e.pointerId); } catch { /* a pointer that isn't down any more: the drag still works over the shirt */ }
        wrap.dataset.dragging = "";
        wake();
      };
      const onMove = (e: PointerEvent) => {
        if (!dragging) return;
        const dx = e.clientX - px, dts = (e.timeStamp - pt) / 1000;
        turn += dx * DRAG_RAD_PX;
        if (dts > 0) vel = 0.6 * vel + 0.4 * ((dx * DRAG_RAD_PX) / dts);
        px = e.clientX; pt = e.timeStamp;
      };
      const onUp = () => {
        if (!dragging) return;
        dragging = false;
        delete wrap.dataset.dragging;
        if (still()) vel = 0;
        wake();
      };
      const onKey = (e: KeyboardEvent) => {
        const step = { ArrowLeft: -KEY_RAD, ArrowRight: KEY_RAD }[e.key];
        if (!step) return;
        e.preventDefault();
        turned = true; spinOn = false;
        if (still()) turn += step; else vel = step * COAST;   // a nudge that coasts about that far
        wake();
      };
      const ro = new ResizeObserver(() => { size(); wake(); });
      ro.observe(wrap);
      wrap.addEventListener("gk-colour-swatches-land", onLand);
      wrap.addEventListener("gk-colour-swatches-fill", onFill);
      wrap.addEventListener("pointerdown", onDown);
      wrap.addEventListener("pointermove", onMove);
      wrap.addEventListener("pointerup", onUp);
      wrap.addEventListener("pointercancel", onUp);
      wrap.addEventListener("keydown", onKey);
      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        wrap.removeEventListener("gk-colour-swatches-land", onLand);
        wrap.removeEventListener("gk-colour-swatches-fill", onFill);
        wrap.removeEventListener("pointerdown", onDown);
        wrap.removeEventListener("pointermove", onMove);
        wrap.removeEventListener("pointerup", onUp);
        wrap.removeEventListener("pointercancel", onUp);
        wrap.removeEventListener("keydown", onKey);
        delete wrap.dataset.ready;
        meshes.forEach((m) => m.geometry.dispose());
        cloth.dispose(); pmrem.dispose(); draco.dispose(); renderer.dispose();
      };
    };
    /* it's made when it's about to be seen, not before: it's a scene to download and shaders to compile, and in Safari that
       holds up everything else on the page that's being drawn */
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); build(); } }, { rootMargin: "200px" });
    near.observe(wrap);
    return () => { alive = false; near.disconnect(); cleanup(); };
  }, []);

  const art = (
    <div ref={target} tabIndex={0} role="img" aria-label={`${label}. Drag, or use the arrow keys, to turn it.`}
      className="group relative mx-auto size-64 cursor-grab touch-pan-y select-none rounded-2xl outline-none focus-visible:outline-2 focus-visible:outline-dotted focus-visible:outline-current data-[dragging]:cursor-grabbing">
      <canvas ref={canvas} className="size-full opacity-0 transition-opacity duration-300 group-data-[ready]:opacity-100" />
    </div>
  );
  return { target, art };
}
