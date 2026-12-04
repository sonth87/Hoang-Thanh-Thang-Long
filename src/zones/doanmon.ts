import * as THREE from 'three';
import { Builder, M } from '../kit';
import { makeHall } from '../roof';
import type { BuildCtx } from '../context';

/* Đoan Môn — five-arch gate of baked-clay brick (gạch vồ) with upper watch pavilion */
export function buildDoanMon(ctx: BuildCtx) {
  const { m } = ctx;
  const X = 4, Z0 = 5.5, Z1 = 9.5; // back face z0, front face z1
  const W = 15, H = 2.0, Dp = Z1 - Z0; // ×0.62 placement → 46.5 m × 6.2 m

  /* rampart with five arched portals via extruded shape-with-holes */
  const arches: [number, number, number][] = [[-5.1, 0.95, 0.5], [-2.7, 1.2, 0.6], [0, 1.6, 0.72], [2.7, 1.2, 0.6], [5.1, 0.95, 0.5]];
  const shape = new THREE.Shape();
  shape.moveTo(-W / 2, 0);
  for (const [cx, w, hs] of arches) {
    const r = w / 2;
    shape.lineTo(cx - r, 0); shape.lineTo(cx - r, hs);
    for (let i = 1; i < 16; i++) { const a = Math.PI - (i / 16) * Math.PI; shape.lineTo(cx + Math.cos(a) * r, hs + Math.sin(a) * r); }
    shape.lineTo(cx + r, hs); shape.lineTo(cx + r, 0);
  }
  shape.lineTo(W / 2, 0); shape.lineTo(W / 2, H); shape.lineTo(-W / 2, H); shape.closePath();
  const ext = new THREE.ExtrudeGeometry(shape, { depth: Dp, bevelEnabled: false, curveSegments: 14 });
  const rb = new Builder();
  rb.add(ext, m.brickVo, M(0, 0, -Dp / 2), 1.2);
  // stone plinth course between portals & cornice
  let lastX = -W / 2;
  for (const [cx, w] of [...arches, [W / 2 + 0.0, 0, 0] as [number, number, number]]) {
    const x0 = lastX, x1 = cx - w / 2;
    if (x1 - x0 > 0.05) for (const s of [1, -1]) rb.boxB(m.stone, x1 - x0, 0.4, 0.14, (x0 + x1) / 2, 0, s * (Dp / 2 + 0.05), 0, 0.8);
    lastX = cx + w / 2;
  }
  rb.boxB(m.stoneWarm, W + 0.25, 0.14, Dp + 0.25, 0, H - 0.05, 0, 0, 1);
  // arch keystone voussoir rings (stone)
  for (const [cx, w, hs] of arches) {
    const ring = new THREE.TorusGeometry(w / 2 + 0.08, 0.09, 6, 16, Math.PI);
    rb.add(ring, m.stoneWarm, M(cx, hs, Dp / 2 + 0.01), 2);
    rb.add(ring, m.stoneWarm, M(cx, hs, -Dp / 2 - 0.01), 2);
  }
  // inscription tablet above central arch
  rb.boxB(m.stone, 1.4, 0.24, 0.08, 0, 1.6, Dp / 2 + 0.04, 0, 1);
  rb.boxB(m.gold, 1.5, 0.05, 0.1, 0, 1.86, Dp / 2 + 0.05, 0, 2);
  const rampart = rb.build();
  ctx.part(rampart, X, 0, (Z0 + Z1) / 2, { zone: 'doanmon', layer: 0, explode: new THREE.Vector3(0, 0, 0) });
  ctx.anchor('dm_arch', rampart, 0, 1.4, Dp / 2);
  ctx.anchor('dm_brick', rampart, -W / 2 + 0.4, 2.2, Dp / 2);

  /* parapet + crenellations (lỗ châu mai) */
  const pb = new Builder();
  for (const s of [1, -1]) {
    pb.boxB(m.brickVo, W, 0.25, 0.3, 0, 0, s * (Dp / 2 - 0.15), 0, 1.2);
    for (let x = -W / 2 + 0.25; x < W / 2; x += 0.6) pb.boxB(m.brickVo, 0.35, 0.3, 0.3, x, 0.25, s * (Dp / 2 - 0.15), 0, 1.2);
  }
  for (const s of [1, -1]) pb.boxB(m.brickVo, 0.3, 0.35, Dp, s * (W / 2 - 0.15), 0, 0, 0, 1.2);
  pb.boxB(m.paving, W - 0.6, 0.04, Dp - 0.6, 0, 0, 0, 0, 1);
  const parapet = pb.build();
  ctx.part(parapet, X, H + 0.09, (Z0 + Z1) / 2, { zone: 'doanmon', layer: 0, explode: new THREE.Vector3(0, 1.0, 0) });
  ctx.anchor('dm_parapet', parapet, W / 2 - 1.5, 0.4, Dp / 2);

  /* stepped side stairs (back, both ends) */
  const sb = new Builder();
  const n = 9;
  for (const s of [1, -1]) {
    const sx = s * (W / 2 - 1.0);
    for (let k = 0; k < n; k++) {
      const h = H * ((k + 1) / n);
      sb.boxB(m.stone, 1.5, h, 0.2, sx, 0, -Dp / 2 - 1.8 + k * 0.2, 0, 0.8);
    }
    sb.boxB(m.brickVo, 0.22, H + 0.3, 1.9, sx + s * 0.86, 0, -Dp / 2 - 0.95, 0, 1.2);
  }
  const stairs = sb.build();
  ctx.part(stairs, X, 0, (Z0 + Z1) / 2, { zone: 'doanmon', layer: 0, explode: new THREE.Vector3(0, 0, -1.2) });
  ctx.anchor('dm_stairs', stairs, -W / 2 + 1.0, 1.6, -Dp / 2 - 1.2);

  /* present-day watch pavilion (Lầu Đoan Môn hiện trạng) */
  const Y = H + 0.13;
  const pres = makeHall(m, { nx: 5, nz: 3, bx: 1.35, bz: 1.0, colH: 1.45, colR: 0.11, baseH: 0.22, baseMargin: 0.35, roofH: 0.95, overhang: 0.55, double: true, upperH: 1.0, tile: 'old', ornament: 'simple', steps: false, colMat: m.woodDark, baseMat: m.stoneWarm });
  const PZ = (Z0 + Z1) / 2;
  ctx.part(pres.base, X, Y, PZ, { zone: 'doanmon', layer: 0 });
  const pf = new THREE.Group(); pf.add(pres.columns, pres.beams, pres.walls);
  ctx.part(pf, X, Y, PZ, { zone: 'doanmon', layer: 1, era: 'present' });
  ctx.part(pres.roofLow, X, Y + pres.eaveY, PZ, { zone: 'doanmon', layer: 2, era: 'present' });
  if (pres.roofUp) ctx.part(pres.roofUp, X, Y + pres.eaveY, PZ, { zone: 'doanmon', layer: 2, era: 'present' });

  /* reconstructed past pavilion — lacquered timber, glazed gold tiles, imperial ridge */
  const past = makeHall(m, { nx: 5, nz: 3, bx: 1.35, bz: 1.0, colH: 1.55, colR: 0.12, baseH: 0.22, baseMargin: 0.35, roofH: 1.0, overhang: 0.65, double: true, upperH: 1.15, tile: 'gold', ornament: 'imperial', lanterns: true, steps: false });
  const down = (y: number) => new THREE.Vector3(0, y, 0);
  ctx.part(past.columns, X, Y, PZ, { zone: 'doanmon', layer: 1, era: 'past', from: new THREE.Vector3(-4, 5, 2) });
  ctx.part(past.beams, X, Y, PZ, { zone: 'doanmon', layer: 1, era: 'past', delay: 0.9, from: new THREE.Vector3(3, 5, -2) });
  ctx.part(past.walls, X, Y, PZ, { zone: 'doanmon', layer: 1, era: 'past', delay: 0.6, from: new THREE.Vector3(0, 4, 4) });
  ctx.part(past.roofLow, X, Y + past.eaveY, PZ, { zone: 'doanmon', layer: 2, era: 'past', delay: 0.1, from: down(6) });
  if (past.roofUp) ctx.part(past.roofUp, X, Y + past.eaveY, PZ, { zone: 'doanmon', layer: 2, era: 'past', delay: 0.6, from: down(8) });
  if (past.lanterns) ctx.part(past.lanterns, X, Y, PZ, { zone: 'doanmon', layer: 2, era: 'past', delay: 1.0, from: down(3) });
  for (const p of past.lanternPts) ctx.lanternLights.push(p.clone().add(new THREE.Vector3(X, Y, PZ)));
  ctx.anchor('dm_cols', past.columns, -past.W / 2, 1.0, past.D / 2);
  ctx.anchor('dm_brackets', past.beams, past.W / 2, past.eaveY - 0.1, past.D / 2);
  ctx.anchor('dm_roof', past.roofLow, -past.W / 2, 0.3, past.D / 2 + 0.4);
  if (past.roofUp) ctx.anchor('dm_ridge', past.roofUp, 0, 2.6, 0);

  /* past: lacquered gate leaves inside portals */
  const gb = new Builder();
  for (const [cx, w, hs] of arches) {
    for (const s of [-1, 1]) gb.boxB(m.lacquerPanel, w / 2 - 0.04, hs + w * 0.3, 0.08, cx + s * (w / 4), 0.02, Dp / 2 - 0.7, 0, 0.7);
    for (let k = 0; k < 4; k++) gb.box(m.gold, w - 0.1, 0.04, 0.1, cx, 0.2 + k * 0.26, Dp / 2 - 0.64, 0, 2);
  }
  const gates = gb.build();
  ctx.part(gates, X, 0, PZ, { zone: 'doanmon', layer: 1, era: 'past', from: new THREE.Vector3(0, 0, 5), arc: 0.6 });

  /* past: ceremonial banners along the parapet */
  const fb = new Builder();
  const flagG = new THREE.PlaneGeometry(0.6, 0.9);
  for (let i = 0; i < 6; i++) {
    const x = -W / 2 + 1.2 + i * ((W - 2.4) / 5);
    if (Math.abs(x) < 3.3) continue;
    fb.cyl(m.lacquer, 0.03, 0.03, 2.2, x, 0, Dp / 2 - 0.15, 6, false);
    fb.add(flagG, m.flagPast, M(x + 0.32, 1.6, Dp / 2 - 0.15), false);
  }
  const banners = fb.build();
  ctx.part(banners, X, Y, PZ, { zone: 'doanmon', layer: 2, era: 'past', delay: 0.95, from: down(3) });
}
