import * as THREE from 'three';
import { Builder, lanternGeom, M } from '../kit';
import { makeRoof, tileMats } from '../roof';
import type { BuildCtx } from '../context';

/* Hậu Lâu (Lầu Công Chúa) — three-tiered pavilion on the northern axis */
export function buildHauLau(ctx: BuildCtx) {
  const { m } = ctx;
  const X = 4, Z = -17.5;
  const floors = [
    { w: 6.4, d: 5.0, h: 2.2, y: 0.35 },
    { w: 4.4, d: 3.4, h: 2.0, y: 0 },
    { w: 3.0, d: 2.4, h: 1.6, y: 0 },
  ];
  let y = 0;

  // stone terrace
  const tb = new Builder();
  tb.boxB(m.stone, 8.4, 0.35, 7.0, 0, 0, 0, 0, 0.8);
  for (let k = 0; k < 3; k++) tb.boxB(m.stone, 2.4, 0.35 - k * 0.11, 0.3, 0, 0, 3.65 + k * 0.3, 0, 0.8);
  const terrace = tb.build();
  ctx.part(terrace, X, 0, Z, { zone: 'haulau', layer: 0, explode: new THREE.Vector3() });
  ctx.anchor('hl_terrace', terrace, -3.8, 0.3, 3.4);

  y = 0.35;
  const old = tileMats(m, 'old');
  const gold = tileMats(m, 'gold');
  floors.forEach((f, i) => {
    // masonry body (both eras) — lime-washed brick with arched openings
    const b = new Builder();
    b.boxB(i === 0 ? m.brickRed : m.lime, f.w, f.h, f.d, 0, 0, 0, 0, i === 0 ? 1.2 : 0.6);
    b.boxB(m.stoneWarm, f.w + 0.12, 0.1, f.d + 0.12, 0, f.h - 0.1, 0, 0, 1);
    const nWin = i === 0 ? 3 : i === 1 ? 2 : 1;
    for (let k = 0; k < nWin; k++) {
      const x = (k - (nWin - 1) / 2) * (f.w / (nWin + 0.4));
      for (const s of [1, -1]) {
        b.boxB(m.woodDark, 0.7, f.h * 0.55, 0.06, x, f.h * 0.15, s * (f.d / 2 + 0.01), 0, 1);
        b.add(new THREE.CylinderGeometry(0.35, 0.35, 0.06, 14, 1, false, 0, Math.PI), m.woodDark, M(x, f.h * 0.7, s * (f.d / 2 + 0.01), 0, Math.PI / 2, Math.PI / 2), 1);
      }
    }
    const body = b.build();
    const ex = new THREE.Vector3(0, i * 2.1, 0);
    ctx.part(body, X, y, Z, { zone: 'haulau', layer: 0, explode: ex });
    if (i === 0) { ctx.anchor('hl_body', body, f.w / 2, 1.2, f.d / 2); ctx.anchor('hl_window', body, -f.w / (nWin + 0.4), f.h * 0.6, f.d / 2); }

    const roofY = y + f.h;
    // present roofs: dark aged tiles
    const rp = makeRoof({ w: f.w + 1.2, d: f.d + 1.2, h: i === 2 ? 1.25 : 0.95, tile: old.tile, rib: old.rib, under: m.woodDark, fascia: m.woodDark, ridge: old.rib, orn: old.orn, ornament: 'simple' });
    ctx.part(rp, X, roofY, Z, { zone: 'haulau', layer: 2, era: 'present', explode: new THREE.Vector3(0, i * 2.1 + 1.6, 0) });

    // past: timber gallery ring (hiên) with lacquered columns and balustrade
    const g = new Builder();
    const gw = f.w + 0.9, gd = f.d + 0.9;
    const nx = Math.max(3, Math.round(gw / 0.9)), nz = Math.max(2, Math.round(gd / 0.9));
    const gh = f.h * 0.92;
    for (let k = 0; k <= nx; k++) for (const s of [1, -1]) {
      const x = -gw / 2 + (k * gw) / nx;
      g.cyl(m.lacquer, 0.07, 0.08, gh, x, 0, s * gd / 2, 10, 1.5);
    }
    for (let k = 1; k < nz; k++) for (const s of [1, -1]) {
      const z = -gd / 2 + (k * gd) / nz;
      g.cyl(m.lacquer, 0.07, 0.08, gh, s * gw / 2, 0, z, 10, 1.5);
    }
    for (const s of [1, -1]) {
      g.boxB(m.woodDark, gw + 0.2, 0.14, 0.12, 0, gh - 0.14, s * gd / 2, 0, 2);
      g.boxB(m.woodDark, 0.12, 0.14, gd + 0.2, s * gw / 2, gh - 0.14, 0, 0, 2);
      if (i > 0) {
        g.boxB(m.lacquer, gw, 0.05, 0.05, 0, 0.55, s * gd / 2, 0, 2);
        g.boxB(m.lacquer, 0.05, 0.05, gd, s * gw / 2, 0.55, 0, 0, 2);
        for (let k = 0; k < nx * 3; k++) g.boxB(m.lacquer, 0.03, 0.55, 0.03, -gw / 2 + (k + 0.5) * gw / (nx * 3), 0, s * gd / 2, 0, 2);
      }
      // bracket blocks
      for (let k = 0; k <= nx; k++) g.boxB(m.gold, 0.16, 0.12, 0.16, -gw / 2 + (k * gw) / nx, gh, s * gd / 2, 0, 2);
    }
    if (i > 0) g.boxB(m.woodRaw, gw, 0.08, gd, 0, -0.08, 0, 0, 1); // balcony floor
    const gallery = g.build();
    ctx.part(gallery, X, y, Z, { zone: 'haulau', layer: 1, era: 'past', delay: i / 3, explode: new THREE.Vector3(0, i * 2.1 + 0.8, 0) });
    if (i === 1) ctx.anchor('hl_gallery', gallery, gw / 2, 0.6, gd / 2);

    // past: glazed gold roofs, larger sweep
    const rr = makeRoof({ w: f.w + 2.0, d: f.d + 2.0, h: i === 2 ? 1.6 : 1.15, lift: (f.d + 2) * 0.13, tile: gold.tile, rib: gold.rib, under: m.woodDark, fascia: m.lacquer, ridge: gold.rib, orn: gold.orn, ornament: i === 2 ? 'imperial' : 'simple' });
    ctx.part(rr, X, roofY + 0.02, Z, { zone: 'haulau', layer: 2, era: 'past', delay: i / 3, explode: new THREE.Vector3(0, i * 2.1 + 1.8, 0) });
    if (i === 0) ctx.anchor('hl_roof', rr, f.w / 2 + 0.8, 0.25, f.d / 2 + 0.8);
    if (i === 2) ctx.anchor('hl_ridge', rr, 0, 1.9, 0);

    // past: hanging lanterns along every eave
    const lb = new Builder();
    const lg = lanternGeom(0.12, 0.28);
    const lw = f.w + 1.5, ld = f.d + 1.5;
    const pts: [number, number][] = [];
    for (let k = 0; k <= 3; k++) { const x = -lw / 2 + (k * lw) / 3; pts.push([x, ld / 2], [x, -ld / 2]); }
    for (const [lx, lz] of pts) {
      lb.add(lg, m.lantern, M(lx, roofY - 0.5 - y, lz), false);
      lb.cyl(m.iron, 0.006, 0.006, 0.32, lx, roofY - 0.22 - y, lz, 4, false);
      lb.cyl(m.lanternCap, 0.045, 0.06, 0.04, lx, roofY - 0.23 - y, lz, 8, false);
    }
    const lan = lb.build(false, false);
    ctx.part(lan, X, y, Z, { zone: 'haulau', layer: 2, era: 'past', delay: 0.9, explode: new THREE.Vector3(0, i * 2.1 + 0.8, 0) });
    if (i === 0) { ctx.lanternLights.push(new THREE.Vector3(X, roofY - 0.35, Z + ld / 2)); ctx.anchor('hl_lantern', lan, lw / 2, roofY - 0.4 - y, ld / 2); }

    y = roofY + (i === 0 ? 0 : 0);
    y = roofY;
  });

  /* both eras: lantern posts lining the northern axis */
  const lp = new Builder();
  const lg = lanternGeom(0.15, 0.34);
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) {
    const x = s * 4.6, z = 4.2 - k * 2.6;
    lp.cyl(m.stone, 0.14, 0.18, 0.25, x, 0, z, 8, 1);
    lp.cyl(m.woodDark, 0.04, 0.04, 1.9, x, 0.25, z, 6, 1);
    lp.boxB(m.woodDark, 0.5, 0.05, 0.05, x - s * 0.2, 2.05, z, 0, 1);
    lp.add(lg, m.lantern, M(x - s * 0.4, 1.55, z), false);
    lp.cyl(m.lanternCap, 0.05, 0.07, 0.04, x - s * 0.4, 1.89, z, 8, false);
  }
  const posts = lp.build();
  ctx.part(posts, X, 0, Z, { zone: 'haulau', layer: 1 });
  ctx.anchor('hl_posts', posts, -4.6, 1.6, 4.2);
  ctx.lanternLights.push(new THREE.Vector3(X - 4.2, 1.7, Z + 4.2));
}
