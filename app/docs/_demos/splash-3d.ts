/*
  Paint splashing onto a 3D thing, as goo: a main blob spreading out from
  where the pour hit and a few drops thrown ahead of it, melting into one as
  metaballs do. It's added to a standard three.js material, and it lives on
  the thing's own surface, so it turns with it. The T-shirt and the
  headphones in the Colour Swatches demos are both painted this way.
*/

import type * as THREE from "three";

export const DROPS = 7;

/* a wave running out from the hit moves the surface along its normal (cloth; leave uWave at 0 for anything hard) */
const VERTEX_HEAD = /* glsl */ `
  uniform vec3 uHit; uniform float uWave; uniform float uT;
  varying vec3 vObj;`;
const VERTEX_BODY = /* glsl */ `
  #include <begin_vertex>
  vObj = position;
  float hitD = distance(position, uHit);
  transformed += normal * uWave * exp(-uT * 4.0) * exp(-hitD * 2.6) * sin(hitD * 42.0 - uT * 46.0);`;
/* a metaball field round the hit decides each point's colour */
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

/** Makes a material splash, starting in one colour. What it gives back is what to move, frame by frame. */
export function splashing(T: typeof THREE, material: THREE.Material, colour: string) {
  const uniforms = {
    uFrom: { value: new T.Color(colour) }, uTo: { value: new T.Color(colour) },
    uC: { value: new T.Vector3() }, uR: { value: 0 },
    uDrops: { value: Array.from({ length: DROPS }, () => new T.Vector4(0, 0, 0, 0)) },
    uHit: { value: new T.Vector3() }, uWave: { value: 0 }, uT: { value: 0 },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\n${VERTEX_HEAD}`).replace("#include <begin_vertex>", VERTEX_BODY);
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\n${FRAGMENT_HEAD}`).replace("#include <color_fragment>", FRAGMENT_BODY);
  };
  return uniforms;
}
