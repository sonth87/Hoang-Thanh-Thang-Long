import * as THREE from 'three';
import { Builder, curve, mulberry32, sweep } from './kit';
import type { Mats } from './materials';
import type { Textures } from './textures';

export interface TreeSpec { x: number; z: number; s: number; kind: 'da' | 'sau' | 'bang' | 'hoe' }

/**
 * Ancient trees: swept bark branches merged into one mesh + thousands of
 * GPU-instanced alpha-cutout leaf-cluster cards (no low-poly blobs).
 */
export function buildTrees(scene: THREE.Object3D, m: Mats, T: Textures, specs: TreeSpec[], uTime: { value: number }) {
  const rng = mulberry32(2024);
  const bark = new Builder();
  const cards: { p: THREE.Vector3; q: THREE.Quaternion; s: number; c: THREE.Color }[] = [];

  const grow = (base: THREE.Vector3, dir: THREE.Vector3, len: number, rad: number, depth: number, kind: TreeSpec['kind'], s: number) => {
    const bend = new THREE.Vector3((rng() - 0.5) * 0.5, 0, (rng() - 0.5) * 0.5).multiplyScalar(len * 0.25);
    const end = base.clone().addScaledVector(dir, len);
    const mid = base.clone().lerp(end, 0.5).add(bend);
    const c = curve([[base.x, base.y, base.z], [mid.x, mid.y, mid.z], [end.x, end.y, end.z]]);
    bark.add(sweep(c, (t) => rad * (1 - t * 0.55), 8, 7), m.bark, null, 2);
    if (depth === 0) {
      // leaf cluster around branch tip
      const n = kind === 'da' ? 30 : kind === 'sau' ? 22 : 26;
      const R = (kind === 'da' ? 1.25 : 1.0) * s;
      for (let i = 0; i < n; i++) {
        const u = rng() * Math.PI * 2, v = Math.acos(2 * rng() - 1), r = Math.cbrt(rng()) * R;
        const p = new THREE.Vector3(Math.sin(v) * Math.cos(u) * r, Math.cos(v) * r * 0.55 + 0.15 * s, Math.sin(v) * Math.sin(u) * r).add(end);
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler((rng() - 0.5) * 1.6, rng() * Math.PI * 2, (rng() - 0.5) * 1.2));
        let col: THREE.Color;
        const roll = rng();
        if (kind === 'bang' && roll < 0.45) col = new THREE.Color().setRGB(1.7, 0.75 + rng() * 0.3, 0.35);
        else if (roll < 0.18) col = new THREE.Color().setRGB(1.55, 1.15, 0.45);
        else col = new THREE.Color().setRGB(0.85 + rng() * 0.25, 0.95 + rng() * 0.2, 0.75 + rng() * 0.15);
        cards.push({ p, q, s: (0.75 + rng() * 0.5) * s, c: col });
      }
      return;
    }
    const nb = kind === 'sau' ? 2 + Math.floor(rng() * 2) : 3;
    for (let i = 0; i < nb; i++) {
      const a = (i / nb) * Math.PI * 2 + rng();
      const spread = kind === 'da' ? 0.95 : kind === 'sau' ? 0.45 : 0.75;
      const nd = dir.clone().multiplyScalar(1 - spread * 0.5).add(new THREE.Vector3(Math.cos(a) * spread, 0.1 + rng() * 0.3, Math.sin(a) * spread)).normalize();
      grow(end, nd, len * (0.62 + rng() * 0.15), rad * 0.6, depth - 1, kind, s);
    }
  };

  for (const t of specs) {
    const h = (t.kind === 'sau' ? 2.6 : t.kind === 'da' ? 1.6 : 2.0) * t.s;
    const base = new THREE.Vector3(t.x, 0, t.z);
    // root flare for banyan
    if (t.kind === 'da') {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + rng();
        const c = curve([[t.x + Math.cos(a) * 0.7 * t.s, 0, t.z + Math.sin(a) * 0.7 * t.s], [t.x + Math.cos(a) * 0.25 * t.s, 0.35 * t.s, t.z + Math.sin(a) * 0.25 * t.s], [t.x, 0.9 * t.s, t.z]]);
        bark.add(sweep(c, (u) => 0.05 * t.s + u * 0.06 * t.s, 8, 6), m.bark, null, 2);
      }
    }
    grow(base, new THREE.Vector3((rng() - 0.5) * 0.15, 1, (rng() - 0.5) * 0.15).normalize(), h, 0.2 * t.s, t.kind === 'sau' ? 3 : 3, t.kind, t.s);
  }
  const barkMesh = bark.build(true, true);
  scene.add(barkMesh);

  const geo = new THREE.PlaneGeometry(1, 1);
  const mat = new THREE.MeshStandardMaterial({ map: T.leaves, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.82, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ip = instanceMatrix[3].xyz;
        float sw = sin(uTime * 1.4 + ip.x * 0.8 + ip.z * 0.6) * 0.06 + sin(uTime * 2.3 + ip.y * 3.0) * 0.03;
        transformed.x += sw * (position.y + 0.5);
        transformed.z += sw * 0.6 * (position.y + 0.5);
      #endif`);
  };
  const inst = new THREE.InstancedMesh(geo, mat, cards.length);
  const m4 = new THREE.Matrix4();
  cards.forEach((c, i) => {
    m4.compose(c.p, c.q, new THREE.Vector3(c.s, c.s, c.s));
    inst.setMatrixAt(i, m4);
    inst.setColorAt(i, c.c);
  });
  inst.castShadow = true; inst.receiveShadow = true;
  inst.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: T.leaves, alphaTest: 0.42 });
  inst.computeBoundingSphere();
  scene.add(inst);
  return { leafCount: cards.length, bark: barkMesh, leaves: inst };
}
