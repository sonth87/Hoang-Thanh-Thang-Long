import * as THREE from 'three';
import type { Mats } from './materials';
import type { Textures } from './textures';
import { PartSystem, type PartOpts, type ZoneId } from './parts';

export interface BuildCtx {
  scene: THREE.Scene;
  root: THREE.Group;
  m: Mats;
  T: Textures;
  parts: PartSystem;
  anchors: Map<string, THREE.Object3D>;
  lanternLights: THREE.Vector3[];
  flags: { present: THREE.Mesh[]; past: THREE.Mesh[] };
  /** add obj to root at (x,y,z) and register it as an assembly */
  part(obj: THREE.Object3D, x: number, y: number, z: number, o: PartOpts, ry?: number): THREE.Object3D;
  anchor(name: string, parent: THREE.Object3D, x: number, y: number, z: number): void;
  ceremony: THREE.Object3D[];
  water: THREE.ShaderMaterial;
  zoneCenters: Record<ZoneId, THREE.Vector3>;
}

export function makeCtx(scene: THREE.Scene, m: Mats, T: Textures, water: THREE.ShaderMaterial): BuildCtx {
  const root = new THREE.Group();
  scene.add(root);
  const parts = new PartSystem();
  const anchors = new Map<string, THREE.Object3D>();
  const ctx: BuildCtx = {
    scene, root, m, T, parts, anchors, lanternLights: [], flags: { present: [], past: [] }, ceremony: [], water,
    zoneCenters: {
      cotco: new THREE.Vector3(4, 0, 17), doanmon: new THREE.Vector3(4, 0, 7.5), sanchau: new THREE.Vector3(4, 0, 2.2),
      kinhthien: new THREE.Vector3(4, 0, -8), haulau: new THREE.Vector3(4, 0, -17.5), khaoco: new THREE.Vector3(-22.5, 0, 11.5),
    },
    part(obj, x, y, z, o, ry = 0) {
      obj.position.set(x, y, z);
      obj.rotation.y = ry;
      root.add(obj);
      parts.add(obj, o);
      return obj;
    },
    anchor(name, parent, x, y, z) {
      const a = new THREE.Object3D();
      a.position.set(x, y, z);
      parent.add(a);
      anchors.set(name, a);
    },
  };
  return ctx;
}
