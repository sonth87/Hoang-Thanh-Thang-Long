import * as THREE from 'three';
import { Builder, M, mulberry32 } from '../kit';
import { makeHall } from '../roof';
import type { BuildCtx } from '../context';

/* Sân Chầu & Mạch Nước Cổ — ceremonial courtyard, ancient canal, stone bridge, flanking galleries */
export function buildSanChau(ctx: BuildCtx) {
  const { m } = ctx;
  const X = 4;
  const CZ0 = 1.0, CZ1 = 2.4; // canal band
  const cx0 = -14, cx1 = 19.5;

  /* courtyard paving (gạch Bát Tràng) */
  const pv = new Builder();
  pv.boxB(m.paving, 24, 0.05, CZ0 - (-0.3), X, 0, (CZ0 - 0.3) / 2, 0, 0.6);
  pv.boxB(m.paving, 24, 0.05, 5.5 - CZ1, X, 0, (5.5 + CZ1) / 2, 0, 0.6);
  pv.boxB(m.pavingStone, 2.4, 0.06, 5.8, X, 0, 2.6, 0, 0.6); // ngự đạo (imperial path)
  const paving = pv.build(false, true);
  ctx.part(paving, 0, 0.001, 0, { zone: 'sanchau', layer: 0, explode: new THREE.Vector3() });
  ctx.anchor('sc_paving', paving, X - 0.6, 0.05, 4.6);

  /* canal embankments (kè đá) and water */
  const kb = new Builder();
  for (const z of [CZ0 - 0.15, CZ1 + 0.15]) {
    kb.boxB(m.stone, cx1 - cx0, 0.28, 0.3, (cx0 + cx1) / 2, 0, z, 0, 1.0);
  }
  kb.boxB(m.stone, 0.3, 0.28, CZ1 - CZ0 + 0.6, cx0, 0, (CZ0 + CZ1) / 2, 0, 1);
  // drainage culverts feeding the canal (cống cổ)
  for (const x of [-9, -2, 10, 15]) {
    kb.add(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 10, 1, true), m.brickVo, M(x, 0.18, CZ0 - 0.15, 0, Math.PI / 2), 2);
  }
  const bank = kb.build();
  ctx.part(bank, 0, 0, 0, { zone: 'sanchau', layer: 0, explode: new THREE.Vector3() });

  const wg = new THREE.PlaneGeometry(cx1 - cx0, CZ1 - CZ0, 1, 1).rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(wg, ctx.water);
  water.position.set((cx0 + cx1) / 2, 0.14, (CZ0 + CZ1) / 2);
  water.receiveShadow = false;
  ctx.root.add(water);
  ctx.anchor('sc_canal', ctx.root, -6, 0.2, (CZ0 + CZ1) / 2);
  ctx.anchor('sc_culvert', bank, -9, 0.2, CZ0 - 0.15);

  /* arched stone bridge on the imperial axis */
  const bb = new Builder();
  const sh = new THREE.Shape();
  const span = 2.4, rise = 0.55;
  sh.moveTo(-span / 2 - 0.5, 0);
  sh.lineTo(-span / 2 * 0.8, 0);
  for (let i = 0; i <= 12; i++) { const a = Math.PI - (i / 12) * Math.PI; sh.lineTo(Math.cos(a) * span / 2 * 0.8, Math.sin(a) * rise * 0.6 + 0.0); }
  sh.lineTo(span / 2 + 0.5, 0);
  sh.lineTo(span / 2 + 0.5, 0.25);
  sh.quadraticCurveTo(0, rise * 1.6, -span / 2 - 0.5, 0.25);
  sh.closePath();
  const deck = new THREE.ExtrudeGeometry(sh, { depth: 2.6, bevelEnabled: false, curveSegments: 10 });
  bb.add(deck, m.stoneWarm, M(X - 1.3, 0, (CZ0 + CZ1) / 2, Math.PI / 2), 1);
  for (const s of [-1, 1]) {
    for (let k = 0; k <= 6; k++) {
      const t = k / 6 - 0.5;
      const z = (CZ0 + CZ1) / 2 + t * (span + 1);
      const y = 0.25 + (1 - Math.pow(t * 2, 2)) * rise * 0.55;
      bb.boxB(m.stoneWarm, 0.1, 0.34, 0.1, X + s * 1.2, y, z, 0, 2);
    }
    bb.box(m.stoneWarm, 0.08, 0.06, span + 1.1, X + s * 1.2, 0.72, (CZ0 + CZ1) / 2, 0, 2);
  }
  const bridge = bb.build();
  ctx.part(bridge, 0, 0, 0, { zone: 'sanchau', layer: 0, explode: new THREE.Vector3(0, 0.9, 0) });
  ctx.anchor('sc_bridge', bridge, X + 1.2, 0.7, (CZ0 + CZ1) / 2);

  /* both eras: stone stele & present-day visitor markers */
  const st = new Builder();
  for (const s of [-1, 1]) {
    st.boxB(m.stone, 0.7, 0.25, 0.5, X + s * 8.3, 0, 4.4, 0, 1);
    st.boxB(m.stoneWarm, 0.5, 1.2, 0.14, X + s * 8.3, 0.25, 4.4, 0, 1);
    st.boxB(m.stone, 0.62, 0.14, 0.24, X + s * 8.3, 1.45, 4.4, 0, 1);
  }
  const steles = st.build();
  ctx.part(steles, 0, 0, 0, { zone: 'sanchau', layer: 0, explode: new THREE.Vector3(0, 0.6, 0) });
  ctx.anchor('sc_stele', steles, X - 8.3, 1.2, 4.4);

  /* past: tả vu / hữu vu flanking galleries along the courtyard */
  for (const s of [-1, 1]) {
    const gal = makeHall(m, { nx: 3, nz: 1, bx: 0.95, bz: 1.3, colH: 1.35, colR: 0.09, baseH: 0.22, baseMargin: 0.2, roofH: 0.7, overhang: 0.45, tile: 'green', ornament: 'simple', lanterns: true, steps: false });
    const gx = X + s * 10.2, gz = 4.0;
    const ry = Math.PI / 2;
    ctx.part(gal.base, gx, 0, gz, { zone: 'sanchau', layer: 0, era: 'past' }, ry);
    const fr = new THREE.Group(); fr.add(gal.columns, gal.beams, gal.walls);
    ctx.part(fr, gx, 0, gz, { zone: 'sanchau', layer: 1, era: 'past', from: new THREE.Vector3(s * 4, 4, 0) }, ry);
    ctx.part(gal.roofLow, gx, gal.eaveY, gz, { zone: 'sanchau', layer: 2, era: 'past', from: new THREE.Vector3(0, 6, 0) }, ry);
    if (gal.lanterns) ctx.part(gal.lanterns, gx, 0, gz, { zone: 'sanchau', layer: 2, era: 'past', delay: 1, from: new THREE.Vector3(0, 3, 0) }, ry);
    if (s === 1) {
      ctx.anchor('sc_gallery', fr, 0, 1.0, 0.7);
      ctx.anchor('sc_galroof', gal.roofLow, -1.2, 0.3, 0.9);
    }
  }

  /* past: bronze incense tripod (đỉnh đồng) on the axis */
  const ib = new Builder();
  const prof = [new THREE.Vector2(0.001, 0), new THREE.Vector2(0.3, 0.02), new THREE.Vector2(0.38, 0.3), new THREE.Vector2(0.3, 0.42), new THREE.Vector2(0.18, 0.5), new THREE.Vector2(0.22, 0.75), new THREE.Vector2(0.001, 0.9)];
  ib.add(new THREE.LatheGeometry(prof, 18), m.gold, M(0, 0.45, 0), 2);
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; ib.cyl(m.gold, 0.04, 0.05, 0.45, Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25, 6, 2); }
  ib.boxB(m.stone, 1.0, 0.12, 1.0, 0, -0.12, 0, 0, 1);
  const incense = ib.build();
  ctx.part(incense, X, 0.12, 4.0, { zone: 'sanchau', layer: 2, era: 'past', delay: 0.4, from: new THREE.Vector3(0, 4, 0) });
  ctx.anchor('sc_incense', incense, 0, 1.0, 0);

  /* ceremony: ranks of mandarins (văn ban / võ ban) facing the throne hall */
  const fig = new Builder();
  const r = mulberry32(9);
  const body = new THREE.CylinderGeometry(0.07, 0.13, 0.42, 8);
  const head = new THREE.SphereGeometry(0.055, 10, 8);
  const hat = new THREE.CylinderGeometry(0.07, 0.07, 0.05, 8);
  for (const s of [-1, 1]) {
    for (let row = 0; row < 4; row++) for (let col = 0; col < 7; col++) {
      const x = X + s * (1.9 + col * 0.42), z = -0.0 + row * 0.55 + (row > 1 ? 2.1 : 0) + 0.2;
      if (z > CZ0 - 0.2 && z < CZ1 + 0.2) continue;
      fig.add(body, row % 2 === 0 ? (s < 0 ? m.figureRobe : m.figureRobe2) : m.figureRobe, M(x, 0.27, z), false);
      fig.add(head, m.figureFace, M(x, 0.53, z), false);
      fig.add(hat, m.hatBlack, M(x, 0.6, z, 0, 0, 0, 1.3, 1, 1), false);
      void r;
    }
  }
  const ranks = fig.build(true, false);
  ranks.visible = false;
  ctx.root.add(ranks);
  ctx.ceremony.push(ranks);
}
