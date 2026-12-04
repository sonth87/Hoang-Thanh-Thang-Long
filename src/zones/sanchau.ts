import * as THREE from 'three';
import { Builder, M } from '../kit';
import { makeHall } from '../roof';
import { LAYOUT, type BuildCtx } from '../context';

/* Sân Chầu (Long Trì / Đan Trì) & Mạch Nước Cổ — the ceremonial court between
 * Đoan Môn and the Kính Thiên dragon steps (≈125 m deep), crossed by an ancient canal. */
export function buildSanChau(ctx: BuildCtx) {
  const { m } = ctx;
  const X = LAYOUT.axisX;
  const LT = LAYOUT.longTri;
  const C = LAYOUT.canal;
  const CZ0 = C.z0, CZ1 = C.z1, cz = (CZ0 + CZ1) / 2;

  /* courtyard paving (gạch Bát Tràng) + imperial path (ngự đạo) */
  const pv = new Builder();
  const W = LT.x1 - LT.x0;
  pv.boxB(m.paving, W, 0.04, CZ0 - LT.z0 - 0.3, X, 0, (LT.z0 + CZ0 - 0.3) / 2, 0, 0.6);
  pv.boxB(m.paving, W, 0.04, LT.z1 - CZ1 - 0.3, X, 0, (CZ1 + 0.3 + LT.z1) / 2, 0, 0.6);
  pv.boxB(m.pavingStone, 1.6, 0.05, LT.z1 - LT.z0, X, 0, (LT.z0 + LT.z1) / 2, 0, 0.6);
  for (const s of [-1, 1]) pv.boxB(m.stone, 0.15, 0.08, LT.z1 - LT.z0, X + s * W / 2, 0, (LT.z0 + LT.z1) / 2, 0, 1);
  const paving = pv.build(false, true);
  ctx.part(paving, 0, 0.001, 0, { zone: 'sanchau', layer: 0, explode: new THREE.Vector3() });
  ctx.anchor('sc_paving', paving, X - 0.5, 0.05, LT.z1 - 3);

  /* canal embankments (kè đá) + drainage culverts */
  const kb = new Builder();
  for (const z of [CZ0 - 0.15, CZ1 + 0.15]) kb.boxB(m.stone, C.x1 - C.x0, 0.22, 0.3, (C.x0 + C.x1) / 2, 0, z, 0, 1.0);
  kb.boxB(m.stone, 0.3, 0.22, CZ1 - CZ0 + 0.6, C.x0, 0, cz, 0, 1);
  for (const x of [-12, -6, 6, 12]) kb.add(new THREE.CylinderGeometry(0.13, 0.13, 0.34, 10, 1, true), m.brickVo, M(x, 0.13, CZ0 - 0.15, 0, Math.PI / 2), 2);
  const bank = kb.build();
  ctx.part(bank, 0, 0, 0, { zone: 'sanchau', layer: 0, explode: new THREE.Vector3() });
  ctx.anchor('sc_culvert', bank, -6, 0.15, CZ0 - 0.15);

  const water = new THREE.Mesh(new THREE.PlaneGeometry(C.x1 - C.x0, CZ1 - CZ0).rotateX(-Math.PI / 2), ctx.water);
  water.position.set((C.x0 + C.x1) / 2, 0.12, cz);
  ctx.root.add(water);
  ctx.anchor('sc_canal', bank, -9.5, 0.18, cz);

  /* arched stone bridge on the imperial axis */
  const bb = new Builder();
  const sh = new THREE.Shape();
  const span = 1.8, rise = 0.4;
  sh.moveTo(-span / 2 - 0.5, 0);
  sh.lineTo(-span / 2 * 0.8, 0);
  for (let i = 0; i <= 12; i++) { const a = Math.PI - (i / 12) * Math.PI; sh.lineTo(Math.cos(a) * span / 2 * 0.8, Math.sin(a) * rise * 0.6); }
  sh.lineTo(span / 2 + 0.5, 0); sh.lineTo(span / 2 + 0.5, 0.2);
  sh.quadraticCurveTo(0, rise * 1.6, -span / 2 - 0.5, 0.2);
  sh.closePath();
  bb.add(new THREE.ExtrudeGeometry(sh, { depth: 1.8, bevelEnabled: false, curveSegments: 10 }), m.stoneWarm, M(X - 0.9, 0, cz, Math.PI / 2), 1);
  for (const s of [-1, 1]) {
    for (let k = 0; k <= 6; k++) {
      const t = k / 6 - 0.5;
      bb.boxB(m.stoneWarm, 0.08, 0.24, 0.08, X + s * 0.85, 0.2 + (1 - Math.pow(t * 2, 2)) * rise * 0.55, cz + t * (span + 1), 0, 2);
    }
    bb.box(m.stoneWarm, 0.06, 0.05, span + 1.1, X + s * 0.85, 0.55, cz, 0, 2);
  }
  const bridge = bb.build();
  ctx.part(bridge, 0, 0, 0, { zone: 'sanchau', layer: 0, explode: new THREE.Vector3(0, 0.9, 0) });
  ctx.anchor('sc_bridge', bridge, X + 0.85, 0.55, cz);

  /* steles near Đoan Môn */
  const st = new Builder();
  for (const s of [-1, 1]) {
    st.boxB(m.stone, 0.6, 0.2, 0.45, X + s * 5.5, 0, LT.z1 - 2.2, 0, 1);
    st.boxB(m.stoneWarm, 0.42, 0.9, 0.12, X + s * 5.5, 0.2, LT.z1 - 2.2, 0, 1);
    st.boxB(m.stone, 0.52, 0.12, 0.22, X + s * 5.5, 1.1, LT.z1 - 2.2, 0, 1);
  }
  const steles = st.build();
  ctx.part(steles, 0, 0, 0, { zone: 'sanchau', layer: 0, explode: new THREE.Vector3(0, 0.6, 0) });
  ctx.anchor('sc_stele', steles, X - 5.5, 0.9, LT.z1 - 2.2);

  /* past: tả vu / hữu vu long galleries flanking the court */
  for (const s of [-1, 1]) {
    const gal = makeHall(m, { nx: 12, nz: 1, bx: 1.15, bz: 1.1, colH: 0.85, colR: 0.06, baseH: 0.16, baseMargin: 0.15, roofH: 0.55, overhang: 0.35, tile: 'green', ornament: 'simple', lanterns: true, steps: false });
    const gx = X + s * (W / 2 - 1.3), gz = (CZ1 + 0.8 + LT.z1 - 0.6) / 2; // north of the canal, up to Đoan Môn
    const ry = Math.PI / 2;
    ctx.part(gal.base, gx, 0, gz, { zone: 'sanchau', layer: 0, era: 'past' }, ry);
    const fr = new THREE.Group(); fr.add(gal.columns, gal.beams, gal.walls);
    ctx.part(fr, gx, 0, gz, { zone: 'sanchau', layer: 1, era: 'past', from: new THREE.Vector3(s * 4, 4, 0) }, ry);
    ctx.part(gal.roofLow, gx, gal.eaveY, gz, { zone: 'sanchau', layer: 2, era: 'past', from: new THREE.Vector3(0, 6, 0) }, ry);
    if (gal.lanterns) ctx.part(gal.lanterns, gx, 0, gz, { zone: 'sanchau', layer: 2, era: 'past', delay: 1, from: new THREE.Vector3(0, 3, 0) }, ry);
    if (s === -1) {
      ctx.anchor('sc_gallery', fr, -4, 0.6, 0.55);
      ctx.anchor('sc_galroof', gal.roofLow, -6, 0.25, 0.7);
    }
  }

  /* past: bronze incense tripod (đỉnh đồng) on the axis */
  const ib = new Builder();
  const prof = [new THREE.Vector2(0.001, 0), new THREE.Vector2(0.3, 0.02), new THREE.Vector2(0.38, 0.3), new THREE.Vector2(0.3, 0.42), new THREE.Vector2(0.18, 0.5), new THREE.Vector2(0.22, 0.75), new THREE.Vector2(0.001, 0.9)];
  ib.add(new THREE.LatheGeometry(prof, 18), m.gold, M(0, 0.45, 0), 2);
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; ib.cyl(m.gold, 0.04, 0.05, 0.45, Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25, 6, 2); }
  ib.boxB(m.stone, 1.0, 0.12, 1.0, 0, -0.12, 0, 0, 1);
  const incense = ib.build();
  incense.scale.setScalar(0.6);
  ctx.part(incense, X, 0.07, 8.4, { zone: 'sanchau', layer: 2, era: 'past', delay: 0.4, from: new THREE.Vector3(0, 4, 0) });
  ctx.anchor('sc_incense', incense, 0, 1.0, 0);

  /* ceremony: ranks of mandarins (văn ban east / võ ban west) — human scale ≈ 1.7 m */
  const fig = new Builder();
  const k = 0.55;
  const body = new THREE.CylinderGeometry(0.07 * k, 0.13 * k, 0.42 * k, 8);
  const head = new THREE.SphereGeometry(0.055 * k, 10, 8);
  const hat = new THREE.CylinderGeometry(0.07 * k, 0.07 * k, 0.05 * k, 8);
  const rows = (z0: number, nRows: number) => {
    for (const s of [-1, 1]) for (let row = 0; row < nRows; row++) for (let col = 0; col < 9; col++) {
      const x = X + s * (1.3 + col * 0.36), z = z0 + row * 0.42;
      fig.add(body, row % 3 === 0 ? (s < 0 ? m.figureRobe : m.figureRobe2) : m.figureRobe, M(x, 0.27 * k + 0.04, z), false);
      fig.add(head, m.figureFace, M(x, 0.53 * k + 0.04, z), false);
      fig.add(hat, m.hatBlack, M(x, 0.6 * k + 0.04, z, 0, 0, 0, 1.3, 1, 1), false);
    }
  };
  rows(6.8, 9);
  rows(14.4, 14);
  const ranks = fig.build(true, false);
  ranks.visible = false;
  ctx.root.add(ranks);
  ctx.ceremony.push(ranks);
}
