import * as THREE from 'three';
import type { Mats } from './materials';
import type { Textures } from './textures';
import { EXPLODE_SPACING, PartSystem, type PartOpts, type ZoneId } from './parts';

/* ------------------------------------------------------------------
 * True-to-site layout. 1 world unit = 5 m (horizontal). North = −z.
 * Real-world references (approximate, published figures):
 *  · Kính Thiên foundation ≈ 57 × 41.5 m, h ≈ 2.3 m; dragon steps 13.7 × 4.45 m
 *  · Đoan Môn ≈ 46.5 m E–W, ≈ 6 m high masonry, ≈ 150 m south of Kính Thiên
 *  · Cột Cờ base tiers 42.5 / 27 / 12.8 m, height 33.4 m, ≈ 220 m south of Đoan Môn
 *  · Hậu Lâu on the northern axis, ≈ 150 m north of Kính Thiên
 *  · 18 Hoàng Diệu excavation ≈ 100 m west of the Kính Thiên foundation, across Hoàng Diệu street
 * The archaeological strata are vertically exaggerated (museum cutaway convention).
 * ------------------------------------------------------------------ */
export const LAYOUT = {
  unitM: 5,
  axisX: 0,
  kinhthienZ: 0,
  doanmonZ: 33,
  cotcoZ: 77,
  haulauZ: -30,
  pit: { x0: -56, x1: -28, z0: -14, z1: 14 },
  hoangDieu: { x0: -26.5, x1: -22.5 },          // Hoàng Diệu street (N–S)
  dienBienPhu: { z0: 86, z1: 91 },               // Điện Biên Phủ street (south edge)
  plinth: { x0: -56, x1: 28, z0: -44, z1: 92 },
  longTri: { x0: -15, x1: 15, z0: 5.6, z1: 30.2 }, // Sân Rồng / Long Trì between Kính Thiên steps and Đoan Môn
  canal: { x0: -15, x1: 18, z0: 12.0, z1: 13.4 },
  pond: { x0: 18, x1: 26, z0: 6, z1: 19 },
  innerWall: { x: 16.5, z0: -40, z1: 3.2 },
};

/** per-zone placement: author-space (ox, oz) maps to world (tx, tz) with uniform scale s */
export interface ZoneXform { ox: number; oz: number; tx: number; tz: number; s: number }

export interface BuildCtx {
  scene: THREE.Scene;
  root: THREE.Group;
  m: Mats;
  T: Textures;
  parts: PartSystem;
  anchors: Map<string, THREE.Object3D>;
  lanternLights: THREE.Vector3[];
  flags: { present: THREE.Mesh[]; past: THREE.Mesh[] };
  /** add obj at author-space (x,y,z) through the active zone transform and register it as an assembly */
  part(obj: THREE.Object3D, x: number, y: number, z: number, o: PartOpts, ry?: number): THREE.Object3D;
  /** place a static (non-assembly) object through the active zone transform */
  place(obj: THREE.Object3D, x: number, y: number, z: number): THREE.Object3D;
  anchor(name: string, parent: THREE.Object3D, x: number, y: number, z: number): void;
  /** run a zone builder inside a placement transform */
  withXform(xf: ZoneXform | null, fn: () => void): void;
  ceremony: THREE.Object3D[];
  water: THREE.ShaderMaterial;
  zoneCenters: Record<ZoneId, THREE.Vector3>;
}

export function makeCtx(scene: THREE.Scene, m: Mats, T: Textures, water: THREE.ShaderMaterial): BuildCtx {
  const root = new THREE.Group();
  scene.add(root);
  const parts = new PartSystem();
  const anchors = new Map<string, THREE.Object3D>();
  let xf: ZoneXform | null = null;
  const L = LAYOUT;
  const apply = (obj: THREE.Object3D, x: number, y: number, z: number) => {
    if (!xf) { obj.position.set(x, y, z); return; }
    obj.position.set(xf.tx + (x - xf.ox) * xf.s, y * xf.s, xf.tz + (z - xf.oz) * xf.s);
    obj.scale.multiplyScalar(xf.s);
  };
  const ctx: BuildCtx = {
    scene, root, m, T, parts, anchors, lanternLights: [], flags: { present: [], past: [] }, ceremony: [], water,
    zoneCenters: {
      cotco: new THREE.Vector3(L.axisX, 0, L.cotcoZ), doanmon: new THREE.Vector3(L.axisX, 0, L.doanmonZ),
      sanchau: new THREE.Vector3(L.axisX, 0, (L.longTri.z0 + L.longTri.z1) / 2),
      kinhthien: new THREE.Vector3(L.axisX, 0, L.kinhthienZ), haulau: new THREE.Vector3(L.axisX, 0, L.haulauZ),
      khaoco: new THREE.Vector3((L.pit.x0 + L.pit.x1) / 2, 0, (L.pit.z0 + L.pit.z1) / 2),
    },
    part(obj, x, y, z, o, ry = 0) {
      apply(obj, x, y, z);
      obj.rotation.y = ry;
      root.add(obj);
      const s = xf?.s ?? 1;
      const opts: PartOpts = { ...o };
      opts.explode = o.explode ? o.explode.clone().multiplyScalar(s) : new THREE.Vector3(0, o.layer * EXPLODE_SPACING[o.zone], 0);
      if (o.from) opts.from = o.from.clone().multiplyScalar(Math.max(0.6, s));
      parts.add(obj, opts);
      return obj;
    },
    place(obj, x, y, z) { apply(obj, x, y, z); root.add(obj); return obj; },
    anchor(name, parent, x, y, z) {
      const a = new THREE.Object3D();
      a.position.set(x, y, z);
      parent.add(a);
      anchors.set(name, a);
    },
    withXform(t, fn) {
      const before = ctx.lanternLights.length;
      xf = t;
      fn();
      if (t) for (let i = before; i < ctx.lanternLights.length; i++) {
        const p = ctx.lanternLights[i];
        p.set(t.tx + (p.x - t.ox) * t.s, p.y * t.s, t.tz + (p.z - t.oz) * t.s);
      }
      xf = null;
    },
  };
  return ctx;
}
