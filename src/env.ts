import * as THREE from 'three';
import { Builder, M, mulberry32 } from './kit';
import { makeHall } from './roof';
import { LAYOUT, type BuildCtx } from './context';
import { buildTrees, type TreeSpec } from './trees';

export const PLINTH = LAYOUT.plinth;

function streetTex(label: string) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#3a3836'; g.fillRect(0, 0, 1024, 128);
  const r = mulberry32(17);
  for (let i = 0; i < 3000; i++) { const v = 40 + r() * 30; g.fillStyle = `rgb(${v},${v - 2},${v - 4})`; g.fillRect(r() * 1024, r() * 128, 2, 2); }
  g.fillStyle = 'rgba(230,225,210,0.75)';
  for (let x = 0; x < 1024; x += 64) g.fillRect(x, 62, 34, 4);
  g.fillStyle = 'rgba(225,215,190,0.55)'; g.fillRect(0, 6, 1024, 3); g.fillRect(0, 119, 1024, 3);
  g.font = '600 30px Georgia, "Times New Roman", serif'; g.fillStyle = 'rgba(240,230,205,0.55)';
  for (const x of [120, 620]) g.fillText(label, x, 48);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

/* rectangle exclusion test for procedural tree scatter */
type Rect = [number, number, number, number];
const inside = (x: number, z: number, r: Rect, pad = 0) => x > r[0] - pad && x < r[1] + pad && z > r[2] - pad && z < r[3] + pad;

/* Dark-walnut & brushed-brass exhibition plinth, site terrain, streets, walls, pond, trees */
export function buildEnvironment(ctx: BuildCtx, uTime: { value: number }) {
  const { m, root } = ctx;
  const L = LAYOUT;
  const { x0, x1, z0, z1 } = L.plinth;
  const P = L.pit;
  const W = x1 - x0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;

  /* cabinet: three walnut blocks around the strata pit (pit's west face is the exposed cutaway) */
  const cb = new Builder();
  cb.boxB(m.walnut, W + 1.2, 1.4, D + 1.2, cx, -5.6, cz, 0, 0.12);
  const blocks: Rect[] = [[x0, x1, z0, P.z0], [P.x1, x1, P.z0, P.z1], [x0, x1, P.z1, z1]];
  for (const [a, b, c, d] of blocks) cb.boxB(m.walnut, b - a, 3.9, d - c, (a + b) / 2, -4.2, (c + d) / 2, 0, 0.12);
  // raised walnut frame mouldings on the south face
  for (let x = x0 + 6; x < x1 - 6; x += 12) { cb.box(m.walnut, 10, 0.08, 0.06, x + 5, -1.0, z1 + 0.02, 0, 0.2); cb.box(m.walnut, 10, 0.08, 0.06, x + 5, -3.7, z1 + 0.02, 0, 0.2); }
  // brushed brass bands & rim trims
  cb.boxB(m.brass, W + 1.26, 0.14, D + 1.26, cx, -4.3, cz, 0, 0.4);
  cb.boxB(m.brass, W + 1.26, 0.1, D + 1.26, cx, -5.64, cz, 0, 0.4);
  cb.box(m.brass, W + 0.12, 0.12, 0.12, cx, -0.05, z0, 0, 0.4);
  cb.box(m.brass, W + 0.12, 0.12, 0.12, cx, -0.05, z1, 0, 0.4);
  cb.box(m.brass, 0.12, 0.12, D + 0.12, x1, -0.05, cz, 0, 0.4);
  cb.box(m.brass, 0.12, 0.12, P.z0 - z0, x0, -0.05, (z0 + P.z0) / 2, 0, 0.4);
  cb.box(m.brass, 0.12, 0.12, z1 - P.z1, x0, -0.05, (P.z1 + z1) / 2, 0, 0.4);
  cb.box(m.brass, P.x1 - P.x0, 0.08, 0.08, (P.x0 + P.x1) / 2, 0.0, P.z0, 0, 0.4);
  cb.box(m.brass, P.x1 - P.x0, 0.08, 0.08, (P.x0 + P.x1) / 2, 0.0, P.z1, 0, 0.4);
  cb.box(m.brass, 0.08, 0.08, P.z1 - P.z0, P.x1, 0.0, (P.z0 + P.z1) / 2, 0, 0.4);
  root.add(cb.build(true, true));

  const plq = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.5), m.plaque);
  plq.position.set(-8, -2.35, z1 + 0.05);
  root.add(plq);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(420, 64), new THREE.MeshStandardMaterial({ color: 0x16120f, roughness: 0.55, metalness: 0.1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -5.66; floor.receiveShadow = true;
  root.add(floor);

  /* terrain top + streets + paths */
  const gb = new Builder();
  for (const [a, b, c, d] of blocks) gb.boxB(m.grass, b - a, 0.3, d - c, (a + b) / 2, -0.3, (c + d) / 2, 0, 0.08);
  // paved/gravel courts of the central sector
  gb.boxB(m.gravel, 2 * L.innerWall.x, 0.02, L.innerWall.z1 - L.innerWall.z0, L.axisX, 0, (L.innerWall.z0 + L.innerWall.z1) / 2, 0, 0.3);
  gb.boxB(m.paving, 3.2, 0.03, L.cotcoZ - 4.6 - (L.doanmonZ + 2.6), L.axisX, 0, (L.cotcoZ - 4.6 + L.doanmonZ + 2.6) / 2, 0, 0.6); // axis walk Đoan Môn → Cột Cờ
  gb.boxB(m.paving, 14, 0.03, 4, L.axisX, 0, L.doanmonZ + 4.4, 0, 0.6); // plaza before Đoan Môn
  gb.boxB(m.gravel, 11, 0.02, 11, L.axisX, 0, L.cotcoZ, 0, 0.3); // Cột Cờ forecourt
  gb.boxB(m.gravel, 12, 0.02, 1.4, -19.5, 0, 0, 0, 0.3); // west gate path to Hoàng Diệu
  const ground = gb.build(false, true);
  root.add(ground);

  const hdTex = streetTex('ĐƯỜNG HOÀNG DIỆU');
  hdTex.repeat.set(D / 20, 1);
  const hd = new THREE.Mesh(new THREE.PlaneGeometry(D, L.hoangDieu.x1 - L.hoangDieu.x0), new THREE.MeshStandardMaterial({ map: hdTex, roughness: 0.85 }));
  hd.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  hd.position.set((L.hoangDieu.x0 + L.hoangDieu.x1) / 2, 0.025, cz);
  hd.receiveShadow = true;
  root.add(hd);
  const dbTex = streetTex('ĐƯỜNG ĐIỆN BIÊN PHỦ');
  dbTex.repeat.set(W / 20, 1);
  const db = new THREE.Mesh(new THREE.PlaneGeometry(W, L.dienBienPhu.z1 - L.dienBienPhu.z0), new THREE.MeshStandardMaterial({ map: dbTex, roughness: 0.85 }));
  db.rotation.x = -Math.PI / 2;
  db.position.set(cx, 0.03, (L.dienBienPhu.z0 + L.dienBienPhu.z1) / 2);
  db.receiveShadow = true;
  root.add(db);
  // pavements (vỉa hè)
  const sw = new Builder();
  for (const x of [L.hoangDieu.x0 - 0.5, L.hoangDieu.x1 + 0.5]) sw.boxB(m.pavingStone, 1.0, 0.06, D, x, 0, cz, 0, 0.8);
  for (const z of [L.dienBienPhu.z0 - 0.5, L.dienBienPhu.z1 + 0.45]) sw.boxB(m.pavingStone, W, 0.06, z === L.dienBienPhu.z0 - 0.5 ? 1.0 : 0.9, cx, 0, z, 0, 0.8);
  root.add(sw.build(false, true));

  /* walls of the central sector (tường bao khu trung tâm) */
  const wb = new Builder();
  const wall = (ax: number, az: number, bx: number, bz: number) => {
    const len = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bx - ax, bz - az);
    wb.boxB(m.brickVo, 0.35, 0.75, len, (ax + bx) / 2, 0, (az + bz) / 2, ang, 1.2);
    wb.boxB(m.tileOld, 0.55, 0.1, len + 0.1, (ax + bx) / 2, 0.75, (az + bz) / 2, ang, 1);
  };
  const IW = L.innerWall;
  wall(-IW.x, IW.z0, -IW.x, -0.7); wall(-IW.x, 0.7, -IW.x, IW.z1);
  wall(IW.x, IW.z0, IW.x, IW.z1);
  wall(-IW.x, IW.z0, -1.6, IW.z0); wall(1.6, IW.z0, IW.x, IW.z0);
  for (const x of [-1.6, 1.6]) wb.boxB(m.brickVo, 0.6, 1.3, 0.6, x, 0, IW.z0, 0, 1.2);
  root.add(wb.build());

  /* lotus pond (hồ sen) east of the court, fed by the canal */
  const PD = L.pond;
  const pb = new Builder();
  pb.boxB(m.stone, PD.x1 - PD.x0 + 0.6, 0.22, 0.3, (PD.x0 + PD.x1) / 2, 0, PD.z0 - 0.15, 0, 1);
  pb.boxB(m.stone, PD.x1 - PD.x0 + 0.6, 0.22, 0.3, (PD.x0 + PD.x1) / 2, 0, PD.z1 + 0.15, 0, 1);
  pb.boxB(m.stone, 0.3, 0.22, PD.z1 - PD.z0, PD.x1 + 0.15, 0, (PD.z0 + PD.z1) / 2, 0, 1);
  pb.boxB(m.stone, 0.3, 0.22, L.canal.z0 - PD.z0, PD.x0 - 0.15, 0, (PD.z0 + L.canal.z0) / 2, 0, 1);
  pb.boxB(m.stone, 0.3, 0.22, PD.z1 - L.canal.z1, PD.x0 - 0.15, 0, (L.canal.z1 + PD.z1) / 2, 0, 1);
  root.add(pb.build());
  const pond = new THREE.Mesh(new THREE.PlaneGeometry(PD.x1 - PD.x0, PD.z1 - PD.z0).rotateX(-Math.PI / 2), ctx.water);
  pond.position.set((PD.x0 + PD.x1) / 2, 0.12, (PD.z0 + PD.z1) / 2);
  root.add(pond);
  const rng = mulberry32(5);
  const padG = new THREE.CircleGeometry(0.2, 14, 0.3, Math.PI * 2 - 0.3).rotateX(-Math.PI / 2);
  const padM = new THREE.MeshStandardMaterial({ color: 0x4d7a3a, roughness: 0.55, side: THREE.DoubleSide });
  const nPads = 160;
  const pads = new THREE.InstancedMesh(padG, padM, nPads);
  const m4 = new THREE.Matrix4();
  const lotusPts: THREE.Vector3[] = [];
  const tx = (PD.x0 + PD.x1) / 2, tz = (PD.z0 + PD.z1) / 2;
  for (let i = 0; i < nPads; i++) {
    let x = PD.x0 + 0.4 + rng() * (PD.x1 - PD.x0 - 0.8), z = PD.z0 + 0.4 + rng() * (PD.z1 - PD.z0 - 0.8);
    if (Math.abs(x - tx) < 1.5 && Math.abs(z - tz) < 1.5) { x = PD.x1 - 0.6; }
    const s = 0.6 + rng() * 0.8;
    m4.compose(new THREE.Vector3(x, 0.14 + rng() * 0.02, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rng() * 6.28, 0)), new THREE.Vector3(s, 1, s));
    pads.setMatrixAt(i, m4);
    pads.setColorAt(i, new THREE.Color().setHSL(0.24 + rng() * 0.06, 0.45, 0.28 + rng() * 0.12));
    if (rng() < 0.2) lotusPts.push(new THREE.Vector3(x + 0.08, 0.18, z));
  }
  pads.receiveShadow = true;
  root.add(pads);
  const lb = new Builder();
  const petal = new THREE.ConeGeometry(0.05, 0.14, 6);
  const lotusMat = new THREE.MeshStandardMaterial({ color: 0xe9a0b0, roughness: 0.6 });
  for (const p of lotusPts) for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; lb.add(petal, lotusMat, M(p.x + Math.cos(a) * 0.035, p.y + 0.07, p.z + Math.sin(a) * 0.035, 0, Math.cos(a) * 0.4, -Math.sin(a) * 0.4), false); }
  root.add(lb.build());
  // water pavilion (thủy đình)
  const tp = makeHall(m, { nx: 1, nz: 1, bx: 1.2, bz: 1.2, colH: 0.8, colR: 0.05, baseH: 0.3, baseMargin: 0.2, roofH: 0.65, overhang: 0.4, tile: 'old', ornament: 'simple', steps: false, colMat: m.woodDark, baseMat: m.stoneWarm });
  const tg = new THREE.Group();
  tg.add(tp.base, tp.columns, tp.beams);
  tp.roofLow.position.y = tp.eaveY;
  tg.add(tp.roofLow);
  tg.position.set(tx, 0.05, tz);
  root.add(tg);

  /* trees: street rows (sấu / bàng) along Hoàng Diệu & Điện Biên Phủ + scattered park trees */
  const specs: TreeSpec[] = [];
  const kinds: TreeSpec['kind'][] = ['da', 'sau', 'bang', 'hoe'];
  for (let z = z0 + 4; z < z1 - 6; z += 9) {
    specs.push({ x: L.hoangDieu.x0 - 1.4, z: z + rng() * 2, s: 0.55 + rng() * 0.15, kind: 'sau' });
    specs.push({ x: L.hoangDieu.x1 + 1.4, z: z + 4 + rng() * 2, s: 0.55 + rng() * 0.15, kind: 'sau' });
  }
  for (let x = x0 + 4; x < x1 - 2; x += 8) specs.push({ x: x + rng() * 2, z: L.dienBienPhu.z0 - 1.6, s: 0.55 + rng() * 0.15, kind: 'bang' });
  const exclude: Rect[] = [
    [P.x0 - 1, P.x1 + 1, P.z0 - 1, P.z1 + 1],
    [L.hoangDieu.x0 - 2.5, L.hoangDieu.x1 + 2.5, z0, z1],
    [x0, x1, L.dienBienPhu.z0 - 3, z1],
    [-IW.x - 1.2, IW.x + 1.2, IW.z0 - 1.2, L.doanmonZ + 7],
    [PD.x0 - 1, PD.x1 + 1, PD.z0 - 1, PD.z1 + 1],
    [L.canal.x0 - 1, PD.x0, L.canal.z0 - 1.5, L.canal.z1 + 1.5],
    [-7, 7, L.cotcoZ - 7, L.cotcoZ + 7.5],
    [-2.5, 2.5, L.doanmonZ, L.cotcoZ],
    [-21, -17.5, -1.5, 1.5],
  ];
  let tries = 0;
  while (specs.length < 95 && tries < 4000) {
    tries++;
    const x = x0 + 2.5 + rng() * (W - 5), z = z0 + 2.5 + rng() * (D - 5);
    if (exclude.some((r) => inside(x, z, r, 1.5))) continue;
    if (specs.some((t) => Math.hypot(t.x - x, t.z - z) < 4.2)) continue;
    specs.push({ x, z, s: 0.55 + rng() * 0.4, kind: kinds[Math.floor(rng() * 4)] });
  }
  return buildTrees(root, m, ctx.T, specs, uTime);
}
