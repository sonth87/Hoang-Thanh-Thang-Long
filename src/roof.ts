import * as THREE from 'three';
import { Builder, curve, lanternGeom, lotusBase, M, sweep } from './kit';
import type { Mats } from './materials';

/* ------------------------------------------------------------------
 * Sweeping Vietnamese hip roof (mái chảy cong, đao cong) generated as a
 * crease-aligned heightfield + GPU-instanced ribbed tile rows (ngói ống).
 * ------------------------------------------------------------------ */

export interface RoofOpts {
  w: number; d: number; h: number;
  lift?: number;
  tile: THREE.Material; rib: THREE.Material; under: THREE.Material; fascia: THREE.Material; ridge: THREE.Material;
  orn?: THREE.Material;
  ornament?: 'imperial' | 'simple' | 'none';
  ribSpacing?: number;
  thick?: number;
}

export function roofHeightFn(a: number, b: number, h: number, lift: number) {
  return (x: number, z: number) => {
    const ex = a - Math.abs(x), ez = b - Math.abs(z);
    const d = Math.max(0, Math.min(ex, ez));
    const u = Math.min(1, d / b);
    let y = h * Math.pow(Math.max(u, 1e-5), 1.55);
    const c = Math.max(ex, ez);
    const k = Math.max(0, 1 - c / (b * 0.95));
    y += lift * k * k;
    return y;
  };
}

const ribGeo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
const _up = new THREE.Vector3(0, 1, 0);

export function makeRoof(o: RoofOpts): THREE.Group {
  const grp = new THREE.Group();
  const b0 = o.d / 2;
  const cell = Math.max(0.12, Math.min(0.3, b0 / 14));
  const nb = Math.max(4, Math.round(b0 / cell));
  const c = b0 / nb;
  const nx = Math.max(nb, Math.round((o.w / 2) / c));
  const a = nx * c, b = nb * c;
  const lift = o.lift ?? b * 0.16;
  const H = roofHeightFn(a, b, o.h, lift);
  const thick = o.thick ?? Math.max(0.05, b * 0.025);
  const uvS = 0.34;

  const top: number[] = [], topN: number[] = [], topUV: number[] = [];
  const bot: number[] = [], botN: number[] = [];
  const v0 = new THREE.Vector3(), nrm = new THREE.Vector3();
  const eps = c * 0.02;
  const normalAt = (x: number, z: number, cx: number, cz: number, out: THREE.Vector3) => {
    const qx = x + (cx - x) * 0.3, qz = z + (cz - z) * 0.3;
    const dx = (H(qx + eps, qz) - H(qx - eps, qz)) / (2 * eps);
    const dz = (H(qx, qz + eps) - H(qx, qz - eps)) / (2 * eps);
    out.set(-dx, 1, -dz).normalize();
  };
  const pushTri = (pts: [number, number][]) => {
    const cx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, cz = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
    const side = (a - Math.abs(cx)) < (b - Math.abs(cz));
    for (const [x, z] of pts) {
      const y = H(x, z);
      top.push(x, y, z);
      normalAt(x, z, cx, cz, nrm);
      topN.push(nrm.x, nrm.y, nrm.z);
      if (side) topUV.push(z * uvS, Math.abs(x) * uvS); else topUV.push(x * uvS, Math.abs(z) * uvS);
    }
    for (let i = 2; i >= 0; i--) {
      const [x, z] = pts[i];
      bot.push(x, H(x, z) - thick, z);
      normalAt(x, z, cx, cz, nrm);
      botN.push(-nrm.x, -nrm.y, -nrm.z);
    }
  };
  for (let i = -nx; i < nx; i++) for (let j = -nb; j < nb; j++) {
    const x0 = i * c, x1 = (i + 1) * c, z0 = j * c, z1 = (j + 1) * c;
    const sx = Math.sign(x0 + x1), sz = Math.sign(z0 + z1);
    if (sx * sz >= 0) {
      pushTri([[x0, z0], [x0, z1], [x1, z1]]);
      pushTri([[x0, z0], [x1, z1], [x1, z0]]);
    } else {
      pushTri([[x1, z0], [x0, z0], [x0, z1]]);
      pushTri([[x1, z0], [x0, z1], [x1, z1]]);
    }
  }
  const gTop = new THREE.BufferGeometry();
  gTop.setAttribute('position', new THREE.Float32BufferAttribute(top, 3));
  gTop.setAttribute('normal', new THREE.Float32BufferAttribute(topN, 3));
  gTop.setAttribute('uv', new THREE.Float32BufferAttribute(topUV, 2));
  const mTop = new THREE.Mesh(gTop, o.tile); mTop.castShadow = true; mTop.receiveShadow = true;
  grp.add(mTop);

  const bld = new Builder();
  const gBot = new THREE.BufferGeometry();
  gBot.setAttribute('position', new THREE.Float32BufferAttribute(bot, 3));
  gBot.setAttribute('normal', new THREE.Float32BufferAttribute(botN, 3));
  bld.add(gBot, o.under, null, 1.2);

  // fascia strip around the perimeter
  const fas: number[] = [];
  const edge = (x0: number, z0: number, x1: number, z1: number) => {
    const y0 = H(x0, z0), y1 = H(x1, z1);
    const t2 = thick * 2.2;
    fas.push(x0, y0, z0, x0, y0 - t2, z0, x1, y1, z1);
    fas.push(x1, y1, z1, x0, y0 - t2, z0, x1, y1 - t2, z1);
    fas.push(x0, y0, z0, x1, y1, z1, x0, y0 - t2, z0);
    fas.push(x1, y1, z1, x1, y1 - t2, z1, x0, y0 - t2, z0);
  };
  for (let i = -nx; i < nx; i++) { edge(i * c, b, (i + 1) * c, b); edge((i + 1) * c, -b, i * c, -b); }
  for (let j = -nb; j < nb; j++) { edge(a, (j + 1) * c, a, j * c); edge(-a, j * c, -a, (j + 1) * c); }
  const gF = new THREE.BufferGeometry();
  gF.setAttribute('position', new THREE.Float32BufferAttribute(fas, 3));
  gF.computeVertexNormals();
  bld.add(gF, o.fascia, null, 2);

  /* ribbed tiles (GPU instanced) */
  const sp = o.ribSpacing ?? Math.max(0.16, b * 0.045);
  const rr = sp * 0.26;
  const segs: [THREE.Vector3, THREE.Vector3][] = [];
  const addRib = (pts: THREE.Vector3[]) => { for (let k = 0; k < pts.length - 1; k++) segs.push([pts[k], pts[k + 1]]); };
  const step = 0.32;
  for (const s of [1, -1]) {
    for (let x = -a + sp * 0.5; x < a - sp * 0.4; x += sp) {
      const zEnd = Math.max(0, b - (a - Math.abs(x)));
      const len = b - zEnd; if (len < 0.08) continue;
      const n = Math.max(1, Math.ceil(len / step));
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= n; k++) { const z = b - (len * k) / n; pts.push(new THREE.Vector3(x, H(x, z) + rr * 0.55, z * s)); }
      addRib(pts);
    }
    for (let z = -b + sp * 0.5; z < b - sp * 0.4; z += sp) {
      const xEnd = a - (b - Math.abs(z));
      const len = a - xEnd; if (len < 0.08) continue;
      const n = Math.max(1, Math.ceil(len / step));
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= n; k++) { const x = a - (len * k) / n; pts.push(new THREE.Vector3(x * s, H(x, z) + rr * 0.55, z)); }
      addRib(pts);
    }
  }
  const inst = new THREE.InstancedMesh(ribGeo, o.rib, segs.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), dir = new THREE.Vector3(), mid = new THREE.Vector3(), sc = new THREE.Vector3();
  segs.forEach(([p0, p1], i) => {
    dir.subVectors(p1, p0); const L = dir.length(); dir.normalize();
    q.setFromUnitVectors(_up, dir);
    mid.addVectors(p0, p1).multiplyScalar(0.5);
    sc.set(rr, L * 1.04, rr);
    m4.compose(mid, q, sc);
    inst.setMatrixAt(i, m4);
  });
  inst.castShadow = true; inst.receiveShadow = true;
  inst.computeBoundingSphere();
  grp.add(inst);

  /* ridges, hips, upturned corners (đao) and ridge ornaments */
  const rs = Math.max(0.5, b / 4);
  const ridgeLen = 2 * (a - b);
  if (ridgeLen > 0.05) bld.box(o.ridge, ridgeLen + 0.3 * rs, 0.26 * rs, 0.22 * rs, 0, o.h + 0.06 * rs, 0, 0, 2);
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const pts: [number, number, number][] = [];
    for (let k = 0; k <= 10; k++) {
      const t = k / 10;
      const x = sx * (a - t * b), z = sz * (b - t * b);
      pts.push([x, H(x, z) + 0.05 * rs, z]);
    }
    bld.add(sweep(curve(pts), () => 0.075 * rs, 20, 6), o.ridge, null, 2);
    const P = new THREE.Vector3(sx * a, H(sx * a, sz * b), sz * b);
    const cv = curve([
      [P.x - sx * 0.25 * rs, P.y - 0.08 * rs, P.z - sz * 0.25 * rs],
      [P.x, P.y + 0.02, P.z],
      [P.x + sx * 0.28 * rs, P.y + 0.2 * rs, P.z + sz * 0.28 * rs],
      [P.x + sx * 0.38 * rs, P.y + 0.55 * rs, P.z + sz * 0.38 * rs],
      [P.x + sx * 0.26 * rs, P.y + 0.78 * rs, P.z + sz * 0.26 * rs],
    ]);
    bld.add(sweep(cv, (t) => (0.09 - t * 0.065) * rs, 18, 6), o.orn ?? o.ridge, null, 2);
  }
  const orn = o.ornament ?? 'simple';
  const om = o.orn ?? o.ridge;
  const ry = o.h + 0.12 * rs;
  if (ridgeLen > 0.05) {
    for (const sx of [1, -1]) {
      const ex = sx * (a - b + 0.1 * rs);
      const scale = orn === 'imperial' ? 1.3 : 0.8;
      const cv = curve([
        [ex - sx * 0.15 * rs, ry, 0],
        [ex + sx * 0.1 * rs, ry + 0.25 * rs * scale, 0],
        [ex + sx * 0.05 * rs, ry + 0.7 * rs * scale, 0],
        [ex - sx * 0.2 * rs, ry + 0.85 * rs * scale, 0],
        [ex - sx * 0.32 * rs, ry + 0.6 * rs * scale, 0],
        [ex - sx * 0.2 * rs, ry + 0.48 * rs * scale, 0],
      ]);
      bld.add(sweep(cv, (t) => (0.14 - t * 0.09) * rs, 24, 8), om, null, 2);
    }
  }
  if (orn === 'imperial') {
    // lưỡng long chầu nguyệt: twin dragons facing the pearl
    const pr = 0.24 * rs;
    bld.add(new THREE.CylinderGeometry(pr, pr, 0.08 * rs, 18), om, M(0, ry + 0.42 * rs, 0, 0, Math.PI / 2), 2);
    for (let k = 0; k < 7; k++) {
      const ang = (k / 7) * Math.PI * 2;
      bld.add(new THREE.ConeGeometry(0.05 * rs, 0.16 * rs, 5), om, M(Math.cos(ang) * pr * 1.25, ry + 0.42 * rs + Math.sin(ang) * pr * 1.25, 0, 0, 0, ang - Math.PI / 2), 2);
    }
    for (const sx of [1, -1]) {
      const cv = curve([
        [sx * Math.min(a - b, 2.4 * rs), ry, 0],
        [sx * 1.7 * rs, ry + 0.35 * rs, 0],
        [sx * 1.2 * rs, ry + 0.08 * rs, 0],
        [sx * 0.75 * rs, ry + 0.38 * rs, 0],
        [sx * 0.42 * rs, ry + 0.3 * rs, 0],
      ]);
      bld.add(sweep(cv, (t) => (0.06 + Math.sin(t * Math.PI) * 0.05) * rs, 30, 8), om, null, 2);
      bld.add(new THREE.ConeGeometry(0.07 * rs, 0.22 * rs, 6), om, M(sx * 0.38 * rs, ry + 0.4 * rs, 0, 0, 0, sx * 1.2), 2);
    }
  } else if (ridgeLen <= 0.05) {
    // pavilion finial (bầu hồ lô)
    bld.add(new THREE.SphereGeometry(0.18 * rs, 14, 10), om, M(0, o.h + 0.25 * rs, 0), 2);
    bld.add(new THREE.SphereGeometry(0.12 * rs, 14, 10), om, M(0, o.h + 0.5 * rs, 0), 2);
    bld.add(new THREE.ConeGeometry(0.05 * rs, 0.3 * rs, 8), om, M(0, o.h + 0.75 * rs, 0), 2);
  }
  grp.add(bld.build());
  grp.userData.a = a; grp.userData.b = b; grp.userData.H = H;
  return grp;
}

/* ------------------------------------------------------------------
 * Timber hall generator: platform, lotus column bases, lacquered columns,
 * tie-beams, đấu củng bracket sets, lattice walls, single/double roofs.
 * ------------------------------------------------------------------ */
export interface HallOpts {
  nx: number; nz: number; bx: number; bz: number;
  colH: number; colR: number;
  baseH: number; baseMargin: number;
  roofH: number; overhang: number;
  double?: boolean; upperH?: number;
  tile: 'gold' | 'green' | 'old' | 'grey';
  ornament?: 'imperial' | 'simple' | 'none';
  lanterns?: boolean;
  baseMat?: THREE.Material;
  colMat?: THREE.Material;
  steps?: boolean;
  /** skip platform & column bases (they already exist, e.g. excavated footings) */
  bare?: boolean;
}

export interface HallParts {
  base: THREE.Group; columns: THREE.Group; beams: THREE.Group; walls: THREE.Group;
  roofLow: THREE.Group; roofUp: THREE.Group | null; lanterns: THREE.Group | null;
  eaveY: number; topY: number; W: number; D: number;
  lanternPts: THREE.Vector3[];
}

export function tileMats(m: Mats, kind: HallOpts['tile']) {
  switch (kind) {
    case 'gold': return { tile: m.tileGold, rib: m.ribGold, orn: m.tileGreen };
    case 'green': return { tile: m.tileGreen, rib: m.ribGreen, orn: m.tileGold };
    case 'old': return { tile: m.tileOld, rib: m.ribOld, orn: m.tileOld };
    default: return { tile: m.tileGrey, rib: m.ribGrey, orn: m.ribGrey };
  }
}

export function makeHall(m: Mats, o: HallOpts): HallParts {
  const W = o.nx * o.bx, D = o.nz * o.bz;
  const baseMat = o.baseMat ?? m.stone;
  const colMat = o.colMat ?? m.lacquer;
  const y0 = o.baseH;

  // base platform + lotus column bases
  const bb = new Builder();
  if (!o.bare) {
  bb.boxB(baseMat, W + o.baseMargin * 2, o.baseH, D + o.baseMargin * 2, 0, 0, 0, 0, 0.8);
  bb.boxB(m.stoneWarm, W + o.baseMargin * 2 + 0.12, 0.1, D + o.baseMargin * 2 + 0.12, 0, o.baseH - 0.1, 0, 0, 1);
  }
  if (o.steps !== false && !o.bare) {
    const sw = Math.min(W * 0.45, o.bx * 3);
    const n = Math.max(2, Math.round(o.baseH / 0.16));
    for (let k = 0; k < n; k++) {
      const h = o.baseH * (1 - k / n);
      bb.boxB(baseMat, sw, h, 0.28, 0, 0, D / 2 + o.baseMargin + 0.14 + k * 0.28, 0, 0.8);
    }
  }
  const lb = lotusBase(o.colR * 1.5, o.colR * 1.1);
  const colPts: [number, number][] = [];
  for (let i = 0; i <= o.nx; i++) for (let j = 0; j <= o.nz; j++) colPts.push([-W / 2 + i * o.bx, -D / 2 + j * o.bz]);
  if (!o.bare) for (const [x, z] of colPts) bb.add(lb, m.stone, M(x, y0, z), 2);
  const base = bb.build();

  // columns
  const cb = new Builder();
  for (const [x, z] of colPts) cb.cyl(colMat, o.colR * 0.92, o.colR, o.colH, x, y0 + o.colR * 1.0, z, 12, 1.5);
  const columns = cb.build();

  // beams + brackets (đấu củng)
  const be = new Builder();
  const yt = y0 + o.colR + o.colH;
  for (let j = 0; j <= o.nz; j++) be.boxB(m.woodDark, W + 0.3, 0.2, 0.18, 0, yt - 0.28, -D / 2 + j * o.bz, 0, 2);
  for (let i = 0; i <= o.nx; i++) be.boxB(m.woodDark, 0.18, 0.2, D + 0.3, -W / 2 + i * o.bx, yt - 0.28, 0, 0, 2);
  const br = o.colR;
  for (const [x, z] of colPts) {
    be.boxB(m.gold, br * 2.1, br * 0.9, br * 2.1, x, yt - 0.08, z, 0, 3);
    be.boxB(m.lacquer, br * 6, br * 0.7, br * 1.2, x, yt + br * 0.8 - 0.08, z, 0, 3);
    be.boxB(m.lacquer, br * 1.2, br * 0.7, br * 6, x, yt + br * 0.8 - 0.08, z, 0, 3);
    for (const s of [-1, 1]) {
      be.boxB(m.gold, br * 1.2, br * 0.6, br * 1.2, x + s * br * 2.6, yt + br * 1.5 - 0.08, z, 0, 3);
      be.boxB(m.gold, br * 1.2, br * 0.6, br * 1.2, x, yt + br * 1.5 - 0.08, z + s * br * 2.6, 0, 3);
    }
    be.boxB(m.lacquer, br * 2.4, br * 0.6, br * 2.4, x, yt + br * 2.1 - 0.08, z, 0, 3);
  }
  // wall plate ring
  be.boxB(m.lacquer, W + o.overhang * 0.6, 0.16, 0.16, 0, yt + br * 2.6 - 0.08, D / 2 + 0.08, 0, 2);
  be.boxB(m.lacquer, W + o.overhang * 0.6, 0.16, 0.16, 0, yt + br * 2.6 - 0.08, -D / 2 - 0.08, 0, 2);
  const beams = be.build();

  // lattice walls & doors set back one bay
  const wb = new Builder();
  const wallH = o.colH * 0.82;
  const inZ = D / 2 - (o.nz > 2 ? o.bz : 0.001);
  const inX = W / 2 - (o.nx > 3 ? o.bx : 0.001);
  const panel = (x: number, z: number, w: number, ry: number) => {
    const g = new THREE.PlaneGeometry(w * 0.96, wallH);
    wb.add(g, m.lattice, M(x, y0 + o.colR + wallH / 2, z, ry), false);
    wb.add(new THREE.PlaneGeometry(w * 0.96, wallH), m.lattice, M(x, y0 + o.colR + wallH / 2, z, ry + Math.PI), false);
  };
  for (let i = 0; i < o.nx; i++) {
    const x = -W / 2 + (i + 0.5) * o.bx;
    if (Math.abs(x) > inX + 0.01) continue;
    panel(x, inZ, o.bx, 0); panel(x, -inZ, o.bx, Math.PI);
  }
  for (let j = 0; j < o.nz; j++) {
    const z = -D / 2 + (j + 0.5) * o.bz;
    if (Math.abs(z) > inZ + 0.01) continue;
    wb.boxB(m.lacquerPanel, 0.12, wallH, o.bz, inX, y0 + o.colR, z, 0, 0.6);
    wb.boxB(m.lacquerPanel, 0.12, wallH, o.bz, -inX, y0 + o.colR, z, 0, 0.6);
  }
  // railings around veranda
  wb.boxB(m.lacquer, W, 0.06, 0.06, 0, y0 + 0.42, D / 2, 0, 2);
  const walls = wb.build();

  const tm = tileMats(m, o.tile);
  const eaveY = yt + br * 2.6;
  const roofLow = makeRoof({
    w: W + o.overhang * 2, d: D + o.overhang * 2, h: o.roofH,
    tile: tm.tile, rib: tm.rib, under: m.woodDark, fascia: m.lacquer, ridge: tm.rib, orn: tm.orn,
    ornament: o.double ? 'none' : (o.ornament ?? 'simple'),
  });
  roofLow.position.y = eaveY;
  let roofUp: THREE.Group | null = null;
  let topY = eaveY + o.roofH;
  if (o.double) {
    const g = new THREE.Group();
    const cw = W - o.bx * 1.2, cd = D - o.bz * 1.2;
    const ch = o.roofH * 0.95 + 0.5;
    const cbld = new Builder();
    cbld.boxB(m.lacquerPanel, cw, ch, cd, 0, 0, 0, 0, 0.5);
    for (let i = 0; i <= 6; i++) cbld.boxB(m.lacquer, 0.12, ch, 0.12, -cw / 2 + (i * cw) / 6, 0, cd / 2 + 0.04, 0, 2);
    g.add(cbld.build());
    const up = makeRoof({
      w: cw + o.overhang * 1.6, d: cd + o.overhang * 1.6, h: o.upperH ?? o.roofH * 1.1,
      tile: tm.tile, rib: tm.rib, under: m.woodDark, fascia: m.lacquer, ridge: tm.rib, orn: tm.orn,
      ornament: o.ornament ?? 'imperial',
    });
    up.position.y = ch;
    g.add(up);
    g.position.y = eaveY;
    roofUp = g;
    topY = eaveY + ch + (o.upperH ?? o.roofH * 1.1);
  }

  let lanterns: THREE.Group | null = null;
  const lanternPts: THREE.Vector3[] = [];
  if (o.lanterns) {
    const lb2 = new Builder();
    const lg = lanternGeom(0.16, 0.36);
    const zz = D / 2 + o.overhang * 0.55;
    for (let i = 0; i <= o.nx; i++) {
      if (i % 2 === 1 && o.nx > 4) continue;
      const x = -W / 2 + i * o.bx;
      for (const s of [1, -1]) {
        const y = eaveY - 0.75;
        lb2.add(lg, m.lantern, M(x, y, s * zz), false);
        lb2.cyl(m.lanternCap, 0.06, 0.08, 0.05, x, y + 0.36, s * zz, 8, false);
        lb2.cyl(m.iron, 0.008, 0.008, 0.4, x, y + 0.4, s * zz, 4, false);
        if (s === 1) lanternPts.push(new THREE.Vector3(x, y + 0.18, zz));
      }
    }
    lanterns = lb2.build(false, false);
  }
  return { base, columns, beams, walls, roofLow, roofUp, lanterns, eaveY, topY, W, D, lanternPts };
}
