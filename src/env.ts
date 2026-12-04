import * as THREE from 'three';
import { Builder, M, mulberry32 } from './kit';
import { makeHall } from './roof';
import type { BuildCtx } from './context';
import { buildTrees, type TreeSpec } from './trees';

export const PLINTH = { x0: -30, x1: 30, z0: -22, z1: 22, top: 0, bottom: -5.6 };

/* Dark-walnut & brushed-brass exhibition plinth, terrain, paths, inner walls, lotus pond, trees */
export function buildEnvironment(ctx: BuildCtx, uTime: { value: number }) {
  const { m, root } = ctx;
  const { x0, x1, z0, z1 } = PLINTH;

  /* cabinet */
  const cb = new Builder();
  cb.boxB(m.walnut, x1 - x0 + 1.0, 1.4, z1 - z0 + 1.0, 0, -5.6, 0, 0, 0.18);
  // upper walnut body (minus archaeology corner which shows strata)
  cb.boxB(m.walnut, x1 - x0, 3.9, 1 - z0, 0, -4.2, (z0 + 1) / 2, 0, 0.18);
  cb.boxB(m.walnut, x1 - -15, 3.9, z1 - 1, (-15 + x1) / 2, -4.2, (1 + z1) / 2, 0, 0.18);
  // plinth face panels (raised walnut frames)
  for (const z of [z1 + 0.01]) for (let i = 0; i < 5; i++) {
    const x = -12 + i * 8.4;
    if (x - 3.6 < -15) continue;
    cb.box(m.walnut, 7.2, 0.06, 0.05, x, -1.0, z, 0, 0.2);
    cb.box(m.walnut, 7.2, 0.06, 0.05, x, -3.7, z, 0, 0.2);
  }
  // brushed brass bands
  cb.boxB(m.brass, x1 - x0 + 1.06, 0.12, z1 - z0 + 1.06, 0, -4.28, 0, 0, 0.5);
  cb.boxB(m.brass, x1 - x0 + 1.06, 0.08, z1 - z0 + 1.06, 0, -5.62, 0, 0, 0.5);
  cb.box(m.brass, x1 - x0 + 0.1, 0.1, 0.1, 0, -0.05, z0, 0, 0.5);
  cb.box(m.brass, 0.1, 0.1, z1 - z0 + 0.1, x1, -0.05, 0, 0, 0.5);
  cb.box(m.brass, x1 + 15 + 0.1, 0.1, 0.1, (x1 - 15) / 2, -0.05, z1, 0, 0.5);
  cb.box(m.brass, 0.1, 0.1, 1 - z0, x0, -0.05, (z0 + 1) / 2, 0, 0.5);
  // inner pit edge trims
  cb.box(m.brass, 0.08, 0.08, z1 - 1, -15, 0.0, (1 + z1) / 2, 0, 0.5);
  cb.box(m.brass, 15, 0.08, 0.08, -22.5, 0.0, 1, 0, 0.5);
  const cab = cb.build(true, true);
  root.add(cab);

  // engraved brass plaque
  const plq = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.9), m.plaque);
  plq.position.set(8, -2.3, z1 + 0.04);
  root.add(plq);

  // museum floor
  const floor = new THREE.Mesh(new THREE.CircleGeometry(220, 64), new THREE.MeshStandardMaterial({ color: 0x16120f, roughness: 0.55, metalness: 0.1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -5.62; floor.receiveShadow = true;
  root.add(floor);

  /* terrain top */
  const gb = new Builder();
  gb.boxB(m.grass, x1 - x0, 0.3, 1 - z0, 0, -0.3, (z0 + 1) / 2, 0, 0.12);
  gb.boxB(m.grass, x1 + 15, 0.3, z1 - 1, (x1 - 15) / 2, -0.3, (1 + z1) / 2, 0, 0.12);
  // paths & gravel courts
  gb.boxB(m.gravel, 25, 0.02, 21.2, 4, 0, -10.9, 0, 0.35);
  gb.boxB(m.paving, 16, 0.03, 3.4, 4, 0, 11.2, 0, 0.6);
  gb.boxB(m.gravel, 10.5, 0.02, 8.2, 4, 0, 17, 0, 0.35);
  gb.boxB(m.pavingStone, 3, 0.035, 3.6, 4, 0, 11.2, 0, 0.6);
  gb.boxB(m.gravel, 1.6, 0.02, 24, -12, 0, -9, 0, 0.35);
  gb.boxB(m.gravel, 9, 0.02, 1.6, 22.5, 0, 7.4, 0, 0.35);
  const ground = gb.build(false, true);
  root.add(ground);

  /* inner citadel walls (tường thành nội) */
  const wb = new Builder();
  const wall = (ax: number, az: number, bx: number, bz: number) => {
    const L = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bx - ax, bz - az);
    wb.boxB(m.brickVo, 0.45, 1.0, L, (ax + bx) / 2, 0, (az + bz) / 2, ang, 1.2);
    wb.boxB(m.tileOld, 0.7, 0.12, L + 0.1, (ax + bx) / 2, 1.0, (az + bz) / 2, ang, 1);
    wb.boxB(m.ribOld, 0.14, 0.1, L + 0.1, (ax + bx) / 2, 1.12, (az + bz) / 2, ang, 1);
  };
  wall(-9.5, -21.4, -9.5, -0.6);
  wall(17.5, -21.4, 17.5, -0.6);
  wall(-9.5, -21.4, 2.3, -21.4);
  wall(5.7, -21.4, 17.5, -21.4);
  for (const x of [2.3, 5.7]) wb.boxB(m.brickVo, 0.7, 1.6, 0.7, x, 0, -21.4, 0, 1.2);
  root.add(wb.build());

  /* east lotus pond (hồ sen) */
  const pb = new Builder();
  const PX0 = 19.5, PX1 = 28.5, PZ0 = -8, PZ1 = 4.5;
  pb.boxB(m.stone, PX1 - PX0 + 0.6, 0.28, 0.3, (PX0 + PX1) / 2, 0, PZ0 - 0.15, 0, 1);
  pb.boxB(m.stone, PX1 - PX0 + 0.6, 0.28, 0.3, (PX0 + PX1) / 2, 0, PZ1 + 0.15, 0, 1);
  pb.boxB(m.stone, 0.3, 0.28, PZ1 - PZ0, PX1 + 0.15, 0, (PZ0 + PZ1) / 2, 0, 1);
  pb.boxB(m.stone, 0.3, 0.28, 1.0 - PZ0, PX0 - 0.15, 0, (PZ0 + 1.0) / 2 - 0.15, 0, 1);
  pb.boxB(m.stone, 0.3, 0.28, PZ1 - 2.4, PX0 - 0.15, 0, (PZ1 + 2.4) / 2 + 0.15, 0, 1);
  root.add(pb.build());
  const pond = new THREE.Mesh(new THREE.PlaneGeometry(PX1 - PX0, PZ1 - PZ0).rotateX(-Math.PI / 2), ctx.water);
  pond.position.set((PX0 + PX1) / 2, 0.14, (PZ0 + PZ1) / 2);
  root.add(pond);
  // lotus pads & blossoms (instanced)
  const rng = mulberry32(5);
  const padG = new THREE.CircleGeometry(0.28, 14, 0.3, Math.PI * 2 - 0.3).rotateX(-Math.PI / 2);
  const padM = new THREE.MeshStandardMaterial({ color: 0x4d7a3a, roughness: 0.55, side: THREE.DoubleSide });
  const nPads = 120;
  const pads = new THREE.InstancedMesh(padG, padM, nPads);
  const m4 = new THREE.Matrix4();
  const lotusPts: THREE.Vector3[] = [];
  for (let i = 0; i < nPads; i++) {
    const x = PX0 + 0.5 + rng() * (PX1 - PX0 - 1), z = PZ0 + 0.5 + rng() * (PZ1 - PZ0 - 1);
    if (Math.abs(x - 24) < 1.6 && Math.abs(z + 2) < 1.6) continue;
    const s = 0.6 + rng() * 0.8;
    m4.compose(new THREE.Vector3(x, 0.16 + rng() * 0.02, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rng() * 6.28, 0)), new THREE.Vector3(s, 1, s));
    pads.setMatrixAt(i, m4);
    pads.setColorAt(i, new THREE.Color().setHSL(0.24 + rng() * 0.06, 0.45, 0.28 + rng() * 0.12));
    if (rng() < 0.2) lotusPts.push(new THREE.Vector3(x + 0.1, 0.2, z));
  }
  pads.receiveShadow = true;
  root.add(pads);
  const lb = new Builder();
  const petal = new THREE.ConeGeometry(0.07, 0.2, 6);
  const lotusMat = new THREE.MeshStandardMaterial({ color: 0xe9a0b0, roughness: 0.6 });
  for (const p of lotusPts) {
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; lb.add(petal, lotusMat, M(p.x + Math.cos(a) * 0.05, p.y + 0.1, p.z + Math.sin(a) * 0.05, 0, Math.cos(a) * 0.4, -Math.sin(a) * 0.4), false); }
  }
  root.add(lb.build());

  // water pavilion (thủy đình) on stilts
  const tp = makeHall(m, { nx: 1, nz: 1, bx: 1.6, bz: 1.6, colH: 1.1, colR: 0.07, baseH: 0.4, baseMargin: 0.3, roofH: 0.9, overhang: 0.5, tile: 'old', ornament: 'simple', steps: false, colMat: m.woodDark, baseMat: m.stoneWarm });
  const tg = new THREE.Group();
  tg.add(tp.base, tp.columns, tp.beams);
  tp.roofLow.position.y = tp.eaveY;
  tg.add(tp.roofLow);
  tg.position.set(24, 0.05, -2);
  root.add(tg);
  const bridge = new Builder();
  bridge.boxB(m.woodRaw, 0.8, 0.08, 3.0, 24, 0.35, 0.55, 0, 1);
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) bridge.cyl(m.woodDark, 0.04, 0.04, 0.45, 24 + s * 0.4, 0.0, -0.6 + k * 0.85, 6, 1);
  root.add(bridge.build());

  /* trees */
  const specs: TreeSpec[] = [
    { x: -27, z: -19, s: 1.4, kind: 'da' }, { x: -21.5, z: -17.5, s: 1.1, kind: 'sau' }, { x: -16.5, z: -20, s: 1.0, kind: 'bang' },
    { x: -26.5, z: -11.5, s: 1.2, kind: 'hoe' }, { x: -19.5, z: -9, s: 1.3, kind: 'da' }, { x: -27.5, z: -3.5, s: 1.0, kind: 'bang' },
    { x: -17.5, z: -2.5, s: 1.0, kind: 'sau' }, { x: -12.2, z: -15, s: 0.95, kind: 'sau' }, { x: -12.2, z: -5, s: 0.9, kind: 'hoe' },
    { x: -11.5, z: 7.5, s: 1.0, kind: 'bang' }, { x: -9.5, z: 14, s: 1.25, kind: 'da' }, { x: -4.5, z: 18.5, s: 0.85, kind: 'hoe' },
    { x: 20.5, z: -19.5, s: 1.2, kind: 'da' }, { x: 27, z: -16, s: 1.1, kind: 'sau' }, { x: 22.5, z: -12, s: 0.9, kind: 'bang' },
    { x: 18.8, z: 9, s: 1.1, kind: 'hoe' }, { x: 26.5, z: 9.5, s: 1.2, kind: 'da' }, { x: 22, z: 16, s: 1.0, kind: 'bang' },
    { x: 28, z: 19, s: 0.9, kind: 'sau' }, { x: -13, z: 19, s: 0.8, kind: 'sau' }, { x: 12.5, z: 13.5, s: 0.8, kind: 'hoe' },
    { x: -7.8, z: -18.5, s: 0.85, kind: 'bang' }, { x: 15.8, z: -18.5, s: 0.85, kind: 'hoe' }, { x: -7.6, z: -6, s: 0.75, kind: 'sau' },
  ];
  return buildTrees(root, m, ctx.T, specs, uTime);
}
