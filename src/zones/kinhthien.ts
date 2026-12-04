import * as THREE from 'three';
import { Builder, curve, lanternGeom, M, sweep } from '../kit';
import { makeHall, makeRoof } from '../roof';
import type { BuildCtx } from '../context';
import type { Mats } from '../materials';

/** carved bluestone dragon (Rồng đá thời Lê) descending a balustrade */
export function addDragon(b: Builder, m: Mats, x: number, yTop: number, zTop: number, yBot: number, zBot: number, k = 1) {
  const L = zBot - zTop;
  const pts: [number, number, number][] = [];
  const N = 12;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const z = zTop + L * t;
    const y = yTop + (yBot - yTop) * t + 0.2 * k + Math.sin(t * Math.PI * 3.2) * 0.1 * k * (1 - t * 0.4);
    pts.push([x + Math.sin(t * Math.PI * 2) * 0.03, y, z]);
  }
  const body = curve(pts);
  b.add(sweep(body, (t) => (0.08 + 0.17 * Math.pow(t, 0.7)) * k, 60, 12, 1.05), m.stoneScales, null, 3);
  // dorsal fins (vây lưng)
  for (let i = 1; i < 22; i++) {
    const t = i / 22;
    const p = body.getPointAt(t);
    const tg = body.getTangentAt(t);
    const r = (0.08 + 0.17 * Math.pow(t, 0.7)) * k;
    const fin = new THREE.ConeGeometry(0.045 * k + r * 0.25, 0.14 * k + r * 0.6, 4);
    const ang = Math.atan2(tg.y, tg.z);
    b.add(fin, m.stoneScales, M(p.x, p.y + r * 0.9, p.z, 0, -ang + 0.6), 3);
  }
  // head at the bottom, raised and facing forward (all head detail scaled by k)
  const hp = body.getPointAt(1);
  const hx = hp.x, hy = hp.y + 0.12 * k, hz = hp.z + 0.08 * k;
  const P = (dx: number, dy: number, dz: number, ry = 0, rx = 0, rz = 0) => M(hx + dx * k, hy + dy * k, hz + dz * k, ry, rx, rz, k, k, k);
  b.add(new THREE.BoxGeometry(0.3, 0.26, 0.42), m.stoneScales, P(0, 0, 0.08, 0, -0.15), 3);
  b.add(new THREE.BoxGeometry(0.22, 0.12, 0.3), m.stoneScales, P(0, -0.08, 0.32, 0, 0.12), 3); // jaw
  b.add(new THREE.SphereGeometry(0.1, 12, 8), m.stoneScales, P(0, 0.04, 0.42), 3); // snout
  for (const s of [-1, 1]) {
    b.add(new THREE.ConeGeometry(0.035, 0.3, 6), m.stoneScales, P(s * 0.09, 0.2, -0.08, 0, -0.9, s * 0.3), 3); // horns
    b.add(sweep(curve([[hx + s * 0.1 * k, hy, hz + 0.38 * k], [hx + s * 0.25 * k, hy + 0.05 * k, hz + 0.3 * k], [hx + s * 0.32 * k, hy + 0.15 * k, hz + 0.08 * k]]), (t) => (0.022 - t * 0.015) * k, 10, 5), m.stoneScales, null, 3); // whiskers
    b.add(new THREE.SphereGeometry(0.04, 8, 6), m.stone, P(s * 0.12, 0.1, 0.22), 3); // eyes
  }
  // mane flames
  for (let j = 0; j < 6; j++) b.add(new THREE.ConeGeometry(0.05, 0.22, 5), m.stoneScales, P(0, 0.12 + j * 0.03, -0.12 - j * 0.07, 0, -1.2 - j * 0.08), 3);
  // pearl held near the mouth
  b.add(new THREE.SphereGeometry(0.07, 12, 10), m.stoneWarm, P(0, -0.02, 0.56), 3);
}

/* Thềm Rồng & Điện Kính Thiên — central palace axis */
export function buildKinhThien(ctx: BuildCtx) {
  const { m } = ctx;
  const X = 4, Zc = -8;
  const PW = 20, PD = 14.56, PH = 0.8; // ×0.57 placement → 57 × 41.5 m, h ≈ 2.3 m
  const front = Zc + PD / 2; // z = -3

  /* platform: bluestone retaining wall + brick core, perimeter balustrade */
  const pb = new Builder();
  pb.boxB(m.brickDark, PW, PH - 0.3, PD, 0, 0, 0, 0, 1.0);
  pb.boxB(m.stone, PW + 0.25, 0.3, PD + 0.25, 0, 0, 0, 0, 0.8);
  pb.boxB(m.stoneWarm, PW + 0.2, 0.12, PD + 0.2, 0, PH - 0.3, 0, 0, 1);
  pb.boxB(m.pavingStone, PW - 0.2, 0.18, PD - 0.2, 0, PH - 0.18, 0, 0, 0.7);
  for (const s of [-1, 1]) {
    pb.boxB(m.stoneWarm, PW, 0.08, 0.1, 0, PH + 0.32, s * (PD / 2 - 0.08), 0, 1);
    pb.boxB(m.stoneWarm, 0.1, 0.08, PD, s * (PW / 2 - 0.08), PH + 0.32, 0, 0, 1);
    for (let x = -PW / 2 + 0.1; x <= PW / 2; x += 0.8) {
      if (s === 1 && Math.abs(x) < 2.6) continue;
      pb.boxB(m.stoneWarm, 0.1, 0.4, 0.1, x, PH, s * (PD / 2 - 0.08), 0, 1);
    }
    for (let z = -PD / 2 + 0.1; z <= PD / 2; z += 0.8) pb.boxB(m.stoneWarm, 0.1, 0.4, 0.1, s * (PW / 2 - 0.08), PH, z, 0, 1);
  }
  const platform = pb.build();
  ctx.part(platform, X, 0, Zc, { zone: 'kinhthien', layer: 0, explode: new THREE.Vector3(0, 0, 0) });
  ctx.anchor('kt_platform', platform, -PW / 2 + 0.5, 1.0, PD / 2);

  /* Thềm Rồng: three flights divided by two pairs of stone dragons */
  const sb = new Builder();
  const nSteps = 9, rise = PH / nSteps, tread = 0.17; // 9 bậc · 20 cm × 40 cm
  const run = nSteps * tread;
  const flights: [number, number][] = [[-1.6, 1.25], [0, 1.55], [1.6, 1.25]];
  for (const [cx, w] of flights) {
    for (let k = 0; k < nSteps; k++) {
      const h = PH - k * rise;
      sb.boxB(m.stone, w, h, tread + 0.02, cx, 0, front + k * tread + tread / 2, 0, 0.8);
    }
  }
  // balustrade walls (ramps) carrying the dragons + outer cloud-carved walls
  for (const bx of [-0.8, 0.8, -2.35, 2.35]) {
    const g = new THREE.BufferGeometry();
    const w = Math.abs(bx) > 2 ? 0.25 : 0.3;
    const x0 = bx - w / 2, x1 = bx + w / 2, z0 = front, z1 = front + run + 0.2;
    const yT = PH + 0.12, yB = 0.12;
    const v = [
      [x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1],
      [x0, yT, z0], [x1, yT, z0], [x1, yB, z1], [x0, yB, z1],
    ];
    const f = [[0, 3, 7, 4], [1, 5, 6, 2], [4, 7, 6, 5], [3, 2, 6, 7], [0, 4, 5, 1]];
    const pos: number[] = [];
    for (const q of f) for (const i of [q[0], q[1], q[2], q[0], q[2], q[3]]) pos.push(...v[i]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    sb.add(g, m.stoneWarm, null, 1.2);
  }
  const stairs = sb.build();
  ctx.part(stairs, X, 0, 0, { zone: 'kinhthien', layer: 0, explode: new THREE.Vector3(0, 0, 1.5) });
  ctx.anchor('kt_steps', stairs, 0, 0.9, front + run * 0.5);

  const db = new Builder();
  for (const bx of [-0.8, 0.8]) addDragon(db, m, bx, PH, front + 0.05, 0.12, front + run, 0.62);
  const dragons = db.build();
  ctx.part(dragons, X, 0, 0, { zone: 'kinhthien', layer: 0, explode: new THREE.Vector3(0, 0.8, 1.5) });
  ctx.anchor('kt_dragon', dragons, 1.2, 0.9, front + run * 0.7);

  /* present: French colonial "Nhà Rồng" built over the foundation (1886) */
  const fb = new Builder();
  const BW = 11, BD = 4.2, BH = 3.2;
  fb.boxB(m.plaster, BW, BH, BD, 0, 0, 0, 0, 0.6);
  fb.boxB(m.plaster, 3.0, BH + 0.5, BD + 0.8, 0, 0, 0.2, 0, 0.6); // central portico
  fb.boxB(m.lime, BW + 0.2, 0.18, BD + 0.2, 0, BH / 2 - 0.1, 0, 0, 1);
  fb.boxB(m.lime, BW + 0.3, 0.22, BD + 0.3, 0, BH - 0.1, 0, 0, 1);
  for (let i = 0; i < 9; i++) {
    const x = -BW / 2 + 0.75 + i * 1.19;
    if (Math.abs(x) < 1.4) continue;
    for (const fy of [0.35, 1.85]) {
      const g = new THREE.CylinderGeometry(0.34, 0.34, 0.08, 16, 1, false, 0, Math.PI);
      fb.boxB(m.glassDark, 0.62, 0.9, 0.06, x, fy, BD / 2 + 0.01, 0, 1);
      fb.add(g, m.glassDark, M(x, fy + 0.9, BD / 2 + 0.01, 0, Math.PI / 2, Math.PI / 2), 1);
      fb.boxB(m.lime, 0.8, 0.07, 0.12, x, fy - 0.06, BD / 2 + 0.03, 0, 1);
    }
  }
  for (const s of [-1, 1]) fb.boxB(m.lime, 0.36, BH + 0.5, 0.36, s * 1.3, 0, BD / 2 + 0.5, 0, 1);
  fb.boxB(m.glassDark, 1.1, 1.8, 0.05, 0, 0, BD / 2 + 0.61, 0, 1);
  const french = fb.build();
  ctx.part(french, X, PH, Zc - 0.6, { zone: 'kinhthien', layer: 1, era: 'present' });
  const froof = makeRoof({ w: BW + 0.5, d: BD + 0.5, h: 1.1, lift: 0.02, tile: m.tileGrey, rib: m.ribGrey, under: m.lime, fascia: m.lime, ridge: m.ribGrey, ornament: 'none', ribSpacing: 0.25 });
  ctx.part(froof, X, PH + BH, Zc - 0.6, { zone: 'kinhthien', layer: 2, era: 'present' });
  ctx.anchor('kt_french', french, BW / 2 - 0.5, 1.5, BD / 2);

  /* past: Điện Kính Thiên reconstruction — 9 bays, double roof, glazed gold tiles */
  const hall = makeHall(m, { nx: 9, nz: 5, bx: 1.55, bz: 1.4, colH: 2.1, colR: 0.15, baseH: 0.35, baseMargin: 0.55, roofH: 1.55, overhang: 1.0, double: true, upperH: 1.8, tile: 'gold', ornament: 'imperial', lanterns: true, baseMat: m.stone });
  const HY = PH, HZ = Zc - 0.6;
  ctx.part(hall.base, X, HY, HZ, { zone: 'kinhthien', layer: 0, era: 'past', from: new THREE.Vector3(0, -2.5, 0), arc: 0 });
  // columns rise in rows for a staged look
  ctx.part(hall.columns, X, HY, HZ, { zone: 'kinhthien', layer: 1, era: 'past', delay: 0.0, from: new THREE.Vector3(-5, 6, 3) });
  ctx.part(hall.beams, X, HY, HZ, { zone: 'kinhthien', layer: 1, era: 'past', delay: 0.75, from: new THREE.Vector3(5, 7, -2) });
  ctx.part(hall.walls, X, HY, HZ, { zone: 'kinhthien', layer: 1, era: 'past', delay: 1.0, from: new THREE.Vector3(0, 5, 6) });
  ctx.part(hall.roofLow, X, HY + hall.eaveY, HZ, { zone: 'kinhthien', layer: 2, era: 'past', delay: 0.0, from: new THREE.Vector3(0, 8, 0) });
  if (hall.roofUp) ctx.part(hall.roofUp, X, HY + hall.eaveY, HZ, { zone: 'kinhthien', layer: 2, era: 'past', delay: 0.55, from: new THREE.Vector3(0, 10, 0) });
  if (hall.lanterns) ctx.part(hall.lanterns, X, HY, HZ, { zone: 'kinhthien', layer: 2, era: 'past', delay: 1.0, from: new THREE.Vector3(0, 4, 0) });
  for (const p of hall.lanternPts) ctx.lanternLights.push(p.clone().add(new THREE.Vector3(X, HY, HZ)));
  ctx.anchor('kt_cols', hall.columns, -hall.W / 2, 1.2, hall.D / 2);
  ctx.anchor('kt_brackets', hall.beams, hall.W / 2, hall.eaveY - 0.05, hall.D / 2);
  ctx.anchor('kt_roof', hall.roofLow, hall.W / 2 + 0.6, 0.35, hall.D / 2 + 0.6);
  if (hall.roofUp) ctx.anchor('kt_ridge', hall.roofUp, -2.2, 3.2, 0);
  ctx.anchor('kt_base', hall.base, -hall.W / 2 - 0.3, 0.2, hall.D / 2 + 0.3);

  /* past: bronze cauldrons (vạc đồng) & incense burners on the terrace */
  const vb = new Builder();
  for (const s of [-1, 1]) {
    const pts = [new THREE.Vector2(0.001, 0), new THREE.Vector2(0.28, 0.05), new THREE.Vector2(0.4, 0.25), new THREE.Vector2(0.42, 0.5), new THREE.Vector2(0.38, 0.55)];
    vb.add(new THREE.LatheGeometry(pts, 18), m.gold, M(s * 7.6, 0, 5.4), 2);
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; vb.cyl(m.gold, 0.04, 0.05, 0.25, s * 7.6 + Math.cos(a) * 0.25, -0.2, 5.4 + Math.sin(a) * 0.25, 6, 2); }
    vb.add(new THREE.TorusGeometry(0.12, 0.025, 6, 12), m.gold, M(s * 7.6 + 0.4, 0.55, 5.4, 0, 0, Math.PI / 2), 2);
    vb.add(new THREE.TorusGeometry(0.12, 0.025, 6, 12), m.gold, M(s * 7.6 - 0.4, 0.55, 5.4, 0, 0, Math.PI / 2), 2);
  }
  const caul = vb.build();
  ctx.part(caul, X, PH + 0.2, Zc, { zone: 'kinhthien', layer: 2, era: 'past', delay: 0.85, from: new THREE.Vector3(0, 3, 0) });

  /* lantern posts flanking the stairway (both eras) */
  const lp = new Builder();
  const lg = lanternGeom(0.17, 0.38);
  for (const s of [-1, 1]) {
    const x = s * 4.3, z = front + 2.2;
    lp.cyl(m.stone, 0.18, 0.22, 0.3, x, 0, z, 8, 1);
    lp.cyl(m.woodDark, 0.05, 0.05, 2.2, x, 0.3, z, 6, 1);
    lp.boxB(m.woodDark, 0.6, 0.06, 0.06, x + s * 0.25, 2.4, z, 0, 1);
    lp.add(lg, m.lantern, M(x + s * 0.48, 1.85, z), false);
    lp.cyl(m.lanternCap, 0.06, 0.08, 0.05, x + s * 0.48, 2.23, z, 8, false);
    ctx.lanternLights.push(new THREE.Vector3(X + x + s * 0.48, 2.05, z));
  }
  const posts = lp.build();
  ctx.part(posts, X, 0, 0, { zone: 'kinhthien', layer: 1 });
}
