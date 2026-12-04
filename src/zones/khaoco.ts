import * as THREE from 'three';
import { Builder, lotusBase, M, mulberry32 } from '../kit';
import { makeHall } from '../roof';
import { LAYOUT, type BuildCtx } from '../context';

export const PIT = LAYOUT.pit; // ≈140 × 140 m excavation west of Hoàng Diệu street
export const STRATA = [
  { key: 'nguyen', top: 0, bot: -0.6, inset: 1.2 },
  { key: 'le', top: -0.6, bot: -1.3, inset: 2.3 },
  { key: 'tran', top: -1.3, bot: -2.1, inset: 3.4 },
  { key: 'ly', top: -2.1, bot: -3.0, inset: -1 },
  { key: 'daila', top: -3.0, bot: -4.2, inset: -1 },
];

/* Địa tầng khảo cổ 18 Hoàng Diệu — stepped stratigraphic cutaway at the plinth corner */
export function buildKhaoCo(ctx: BuildCtx) {
  const { m } = ctx;
  const { x0, x1, z0, z1 } = PIT;
  const rng = mulberry32(31);
  const lyCols: { cx: number; cz: number; nx: number; nz: number; bx: number; bz: number; rebuild: boolean }[] = [
    { cx: -47, cz: -6, nx: 5, nz: 3, bx: 1.3, bz: 1.4, rebuild: true },
    { cx: -37, cz: -6, nx: 5, nz: 3, bx: 1.3, bz: 1.4, rebuild: false },
    { cx: -47, cz: 6, nx: 5, nz: 3, bx: 1.3, bz: 1.4, rebuild: false },
    { cx: -37, cz: 6, nx: 5, nz: 3, bx: 1.3, bz: 1.4, rebuild: true },
  ];

  const wellPos = new THREE.Vector3();
  STRATA.forEach((L, k) => {
    const b = new Builder();
    const h = L.top - L.bot, yc = L.bot;
    const mat = m.strata[k];
    const uv = 0.55;
    if (L.inset < 0) {
      b.boxB(mat, x1 - x0, h, z1 - z0, (x0 + x1) / 2, yc, (z0 + z1) / 2, 0, uv);
    } else {
      const i = L.inset;
      const hx0 = x0 + i, hx1 = x1 - i, hz0 = z0 + i, hz1 = z1 - i;
      b.boxB(mat, x1 - x0, h, hz0 - z0, (x0 + x1) / 2, yc, (z0 + hz0) / 2, 0, uv);
      b.boxB(mat, x1 - x0, h, z1 - hz1, (x0 + x1) / 2, yc, (hz1 + z1) / 2, 0, uv);
      b.boxB(mat, hx0 - x0, h, hz1 - hz0, (x0 + hx0) / 2, yc, (hz0 + hz1) / 2, 0, uv);
      b.boxB(mat, x1 - hx1, h, hz1 - hz0, (hx1 + x1) / 2, yc, (hz0 + hz1) / 2, 0, uv);
    }
    // thin divider seam between layers (sharp museum cut line)
    b.boxB(m.earth, 0.02, 0.025, z1 - z0 + 0.02, x0 - 0.001, L.bot - 0.012, (z0 + z1) / 2, 0, 1);

    /* features per layer */
    if (L.key === 'nguyen') {
      // visitor boardwalk with railing along the rim (present-day site)
      b.boxB(m.woodRaw, x1 - x0 - 0.4, 0.06, 0.8, (x0 + x1) / 2, 0, z0 + 0.5, 0, 1);
      b.boxB(m.woodRaw, 0.8, 0.06, z1 - z0 - 1.2, x1 - 0.5, 0, (z0 + z1) / 2 + 0.3, 0, 1);
      for (let x = x0 + 0.4; x < x1 - 0.2; x += 0.9) b.cyl(m.iron, 0.025, 0.025, 0.55, x, 0.06, z0 + 0.92, 6, false);
      for (let z = z0 + 1.2; z < z1 - 0.2; z += 0.9) b.cyl(m.iron, 0.025, 0.025, 0.55, x1 - 0.92, 0.06, z, 6, false);
      b.box(m.iron, x1 - x0 - 0.6, 0.03, 0.03, (x0 + x1) / 2, 0.6, z0 + 0.92, 0, false);
      b.box(m.iron, 0.03, 0.03, z1 - z0 - 1.4, x1 - 0.92, 0.6, (z0 + z1) / 2 + 0.4, 0, false);
      // Nguyễn brick paving remnants on the west/south rim
      for (let n = 0; n < 14; n++) b.boxB(m.brickRed, 0.5 + rng() * 0.4, 0.05, 0.3 + rng() * 0.2, x0 + 0.3 + rng() * 0.4, 0, z0 + 2 + rng() * (z1 - z0 - 3), rng(), 2);
      // terracotta pipe section (ống cống) exposed on the west face
    }
    if (L.key === 'le') {
      // Lê brick wall footings running along the band
      const i0 = STRATA[0].inset, i1 = L.inset;
      const mid = (i0 + i1) / 2;
      b.boxB(m.brickVo, x1 - x0 - 2 * mid, 0.22, 0.32, (x0 + x1) / 2, L.top, z0 + mid, 0, 2);
      b.boxB(m.brickVo, 0.32, 0.22, z1 - z0 - 2 * mid, x0 + mid, L.top, (z0 + z1) / 2, 0, 2);
      b.boxB(m.brickVo, 0.32, 0.22, z1 - z0 - 2 * mid, x1 - mid, L.top, (z0 + z1) / 2, 0, 2);
      for (let n = 0; n < 10; n++) b.boxB(m.gravel, 0.5, 0.06, 0.5, x0 + mid + 0.9 + n * 1.25, L.top, z1 - mid, 0, 2);
    }
    if (L.key === 'tran') {
      // Trần brick well (giếng cổ) on the north band
      const wx = -45, wz = z0 + (STRATA[1].inset + L.inset) / 2;
      for (let r = 0; r < 4; r++) b.add(new THREE.TorusGeometry(0.34, 0.07, 6, 18), m.brickVo, M(wx, L.top + 0.05 + r * 0.09, wz, 0, Math.PI / 2), 3);
      b.add(new THREE.CircleGeometry(0.3, 18), m.glassDark, M(wx, L.top + 0.02, wz, 0, -Math.PI / 2), 1);
      wellPos.set(wx, L.top + 0.4, wz);
      // terracotta drain pipe in section on the west face
      for (let r = 0; r < 3; r++) b.add(new THREE.TorusGeometry(0.17, 0.05, 6, 14), m.brickRed, M(x0 - 0.02, L.top - 0.4, -8 + r * 6, Math.PI / 2), 3);
      // scattered Trần tiles with lotus-ends
      for (let n = 0; n < 12; n++) b.boxB(m.tileOld, 0.22, 0.04, 0.16, x1 - 2.85 + (rng() - 0.5) * 0.4, L.top, z0 + 4 + rng() * (z1 - z0 - 8), rng() * 3, 2);
    }
    if (L.key === 'ly') {
      const y = L.top;
      // Lý gravel pads + lotus column bases (chân tảng hoa sen) for two halls
      const lb = lotusBase(0.24, 0.17);
      for (const g of lyCols) {
        const W = g.nx * g.bx, D = g.nz * g.bz;
        for (let i = 0; i <= g.nx; i++) for (let j = 0; j <= g.nz; j++) {
          const x = g.cx - W / 2 + i * g.bx, z = g.cz - D / 2 + j * g.bz;
          b.boxB(m.gravel, 0.75, 0.05, 0.75, x, y, z, 0, 2);
          b.add(lb, m.stone, M(x, y + 0.05, z), 2);
          if (rng() < 0.25) b.cyl(m.woodDark, 0.12, 0.14, 0.18 + rng() * 0.25, x, y + 0.2, z, 10, 2); // charred stump
        }
      }
      // brick drainage channel (cống thoát nước) across the Lý floor
      const cz = 0;
      b.boxB(m.brickVo, 21, 0.16, 0.12, x0 + 10.5, y, cz - 0.24, 0, 2);
      b.boxB(m.brickVo, 21, 0.16, 0.12, x0 + 10.5, y, cz + 0.24, 0, 2);
      b.boxB(m.brickRed, 21, 0.03, 0.4, x0 + 10.5, y, cz, 0, 2);
      for (let x = x0 + 4; x < x0 + 20.5; x += 1.2) b.boxB(m.tileOld, 0.5, 0.04, 0.6, x, y + 0.16, cz, 0, 2);
      // second well (Lý)
      for (let r = 0; r < 3; r++) b.add(new THREE.TorusGeometry(0.3, 0.06, 6, 18), m.brickVo, M(-42, y + 0.05 + r * 0.08, 1.4, 0, Math.PI / 2), 3);
      b.add(new THREE.CircleGeometry(0.26, 18), m.glassDark, M(-42, y + 0.02, 1.4, 0, -Math.PI / 2), 1);
      // culvert section on the south face
      b.add(new THREE.CircleGeometry(0.3, 18, 0, Math.PI), m.felt, M(x0 - 0.012, y - 0.75, 0, -Math.PI / 2), false);
      b.add(new THREE.TorusGeometry(0.34, 0.06, 6, 18, Math.PI), m.brickVo, M(x0 - 0.02, y - 0.75, 0, -Math.PI / 2), 3);
      // phoenix/dragon tile fragments
      for (let n = 0; n < 16; n++) b.boxB(rng() < 0.5 ? m.tileGreen : m.tileOld, 0.2, 0.05, 0.14, x0 + 3.8 + rng() * (x1 - x0 - 7.6), y, z0 + 3.8 + rng() * (z1 - z0 - 7.6), rng() * 3, 2);
    }
    const grp = b.build();
    const ex = new THREE.Vector3(0, (4 - k) * 1.25, 0);
    ctx.part(grp, 0, 0, 0, { zone: 'khaoco', layer: 0, explode: ex, name: L.key });
    const ay = (L.top + L.bot) / 2;
    ctx.anchor('kc_' + L.key, grp, x0, ay, -6 + k * 3);
    if (L.key === 'tran') ctx.anchor('kc_well', grp, wellPos.x, wellPos.y, wellPos.z);
    if (L.key === 'ly') {
      ctx.anchor('kc_drain', grp, x0 + 20.5, L.top + 0.1, 0);
      ctx.anchor('kc_bases', grp, -37 + 3.25, L.top + 0.2, 6 + 2.1);
    }
  });

  /* brass cut-frame posts at the exposed corner (museum section frame) */
  const fb = new Builder();
  for (const z of [z0, z1]) fb.boxB(m.brass, 0.14, 4.3, 0.14, x0 - 0.02, -4.25, z, 0, 1);
  fb.boxB(m.brass, 0.12, 0.12, z1 - z0, x0 - 0.02, -0.06, (z0 + z1) / 2, 0, 1);
  const frame = fb.build();
  ctx.root.add(frame);

  /* past: Lý-dynasty halls resurrected over their excavated footings */
  lyCols.filter((g) => g.rebuild).forEach((g, i) => {
    const h = makeHall(m, { nx: g.nx, nz: g.nz, bx: g.bx, bz: g.bz, colH: 2.0, colR: 0.15, baseH: 0.05, baseMargin: 0.3, roofH: 1.3, overhang: 0.75, tile: 'green', ornament: 'imperial', lanterns: i === 0, bare: true });
    const y = STRATA[3].top + 0.05;
    const exCol = new THREE.Vector3(0, 1.25 + 2.2, 0), exRoof = new THREE.Vector3(0, 1.25 + 4.4, 0);
    // rammed-earth platform (nền đất đầm) – layer 0
    const pb = new Builder();
    const W = g.nx * g.bx + 0.6, D = g.nz * g.bz + 0.6;
    for (const s of [-1, 1]) {
      pb.boxB(m.earth, W, 0.12, 0.3, 0, 0, s * (D / 2 - 0.15), 0, 1);
      pb.boxB(m.earth, 0.3, 0.12, D, s * (W / 2 - 0.15), 0, 0, 0, 1);
    }
    pb.boxB(m.brickRed, W - 0.6, 0.02, D - 0.6, 0, 0, 0, 0, 1.5);
    const plat = pb.build();
    ctx.part(plat, g.cx, y - 0.05, g.cz, { zone: 'khaoco', layer: 0, era: 'past', from: new THREE.Vector3(0, -1.5, 0), explode: new THREE.Vector3(0, 1.25, 0) });
    const fr = new THREE.Group(); fr.add(h.columns, h.beams, h.walls);
    ctx.part(fr, g.cx, y - 0.05, g.cz, { zone: 'khaoco', layer: 1, era: 'past', explode: exCol });
    ctx.part(h.roofLow, g.cx, y - 0.05 + h.eaveY, g.cz, { zone: 'khaoco', layer: 2, era: 'past', explode: exRoof });
    if (h.lanterns) ctx.part(h.lanterns, g.cx, y - 0.05, g.cz, { zone: 'khaoco', layer: 2, era: 'past', explode: exCol, delay: 1 });
    if (i === 0) {
      ctx.anchor('kc_hall', fr, h.W / 2, 1.2, h.D / 2);
      ctx.anchor('kc_roof', h.roofLow, h.W / 2 + 0.4, 0.3, h.D / 2 + 0.4);
    }
  });
}
