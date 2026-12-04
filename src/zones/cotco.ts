import * as THREE from 'three';
import { Builder, M } from '../kit';
import { makeHall, makeRoof, tileMats } from '../roof';
import type { BuildCtx } from '../context';

/** square frustum (truncated pyramid) */
function frustum(wTop: number, wBot: number, h: number) {
  return new THREE.CylinderGeometry(wTop / Math.SQRT2, wBot / Math.SQRT2, h, 4, 1).rotateY(Math.PI / 4);
}

/* Cột Cờ Hà Nội — three stepped square tiers, octagonal tower, lookout and flagpole */
export function buildCotCo(ctx: BuildCtx) {
  const { m } = ctx;
  const X = 4, Z = 17;
  const tiers = [
    { wb: 8.5, wt: 8.1, h: 0.62 },   // 42.5 m · h 3.1 m
    { wb: 5.4, wt: 5.1, h: 0.74 },   // 27 m · h 3.7 m
    { wb: 2.56, wt: 2.4, h: 1.02 },  // 12.8 m · h 5.1 m
  ];
  let y = 0;
  tiers.forEach((t, i) => {
    const b = new Builder();
    b.add(frustum(t.wt, t.wb, t.h), m.brickDark, M(0, t.h / 2, 0), 1.3);
    b.boxB(m.stoneWarm, t.wt + 0.1, 0.08, t.wt + 0.1, 0, t.h - 0.04, 0, 0, 1);
    // parapet posts on the terrace edge
    const e = t.wt / 2 - 0.06;
    for (let k = -4; k <= 4; k++) {
      const p = (k / 4) * e;
      for (const [x, z] of [[p, e], [p, -e], [e, p], [-e, p]] as [number, number][]) b.boxB(m.brickDark, 0.08, 0.22, 0.08, x, t.h, z, 0, 2);
    }
    if (i === 0) {
      // two flights of stairs on the east and west of tier 1
      for (const s of [-1, 1]) for (let k = 0; k < 6; k++) b.boxB(m.stone, 0.32, t.h * (1 - k / 6), 1.1, s * (t.wb / 2 + 0.2 + k * 0.28), 0, 0, 0, 1);
    }
    if (i === 1) {
      // arched doorways on all four faces
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        const dx = Math.sin(a) * (t.wb / 2 - 0.02), dz = Math.cos(a) * (t.wb / 2 - 0.02);
        b.boxB(m.woodDark, 0.5, 0.5, 0.06, dx, 0.05, dz, a, 1);
        b.add(new THREE.CylinderGeometry(0.25, 0.25, 0.06, 12, 1, false, 0, Math.PI), m.woodDark, M(dx, 0.55, dz, a, Math.PI / 2, Math.PI / 2), 1);
      }
      for (let k = 0; k < 5; k++) b.boxB(m.stone, 0.9, t.h * (1 - k / 5), 0.26, 0, 0, t.wb / 2 + 0.13 + k * 0.24, 0, 1);
    }
    if (i === 2) {
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        const dx = Math.sin(a) * (t.wb / 2 - 0.05), dz = Math.cos(a) * (t.wb / 2 - 0.05);
        b.add(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 14), m.woodDark, M(dx, 0.55, dz, a, Math.PI / 2), 1);
        b.add(new THREE.TorusGeometry(0.24, 0.035, 6, 16), m.stoneWarm, M(dx * 1.01, 0.55, dz * 1.01, a), 1);
      }
    }
    const tier = b.build();
    ctx.part(tier, X, y, Z, { zone: 'cotco', layer: 0, explode: new THREE.Vector3(0, i * 1.0, 0) });
    if (i === 0) ctx.anchor('cc_tier1', tier, -t.wt / 2, 0.4, t.wt / 2);
    if (i === 1) ctx.anchor('cc_door', tier, 0, 0.5, t.wb / 2);
    if (i === 2) ctx.anchor('cc_tier3', tier, t.wt / 2, 0.6, 0);
    y += t.h;
  });

  /* octagonal tower with spiral of fan-shaped windows */
  const tb = new Builder();
  const TH = 3.64; // 18.2 m octagonal shaft
  tb.add(new THREE.CylinderGeometry(0.46, 0.55, TH, 8, 1), m.brickDark, M(0, TH / 2, 0, Math.PI / 8), 1.5);
  for (let k = 0; k < 6; k++) tb.add(new THREE.CylinderGeometry(0.57 - k * 0.018, 0.57 - k * 0.018, 0.05, 8), m.stoneWarm, M(0, 0.6 + k * 0.6, 0, Math.PI / 8), 1);
  for (let k = 0; k < 26; k++) {
    const a = k * 0.95, yy = 0.25 + k * 0.13;
    const r = 0.55 - (yy / TH) * 0.09 + 0.005;
    tb.add(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 10, 1, false, 0, Math.PI), m.felt, M(Math.sin(a) * r, yy, Math.cos(a) * r, a, Math.PI / 2, Math.PI / 2), false);
  }
  const tower = tb.build();
  ctx.part(tower, X, y, Z, { zone: 'cotco', layer: 0, explode: new THREE.Vector3(0, 3.0, 0) });
  ctx.anchor('cc_tower', tower, 0.55, 1.8, 0.2);
  y += TH;

  /* lookout drum + flagpole + flags */
  const lb = new Builder();
  lb.add(new THREE.CylinderGeometry(0.78, 0.6, 0.18, 16), m.stoneWarm, M(0, 0.09, 0), 1);
  lb.add(new THREE.CylinderGeometry(0.66, 0.66, 0.5, 16, 1, true), m.brickDark, M(0, 0.43, 0), 1.5);
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    lb.boxB(m.felt, 0.14, 0.22, 0.02, Math.sin(a) * 0.665, 0.3, Math.cos(a) * 0.665, a, false);
  }
  lb.add(new THREE.CylinderGeometry(0.72, 0.72, 0.08, 16), m.stoneWarm, M(0, 0.72, 0), 1);
  lb.cyl(m.iron, 0.03, 0.045, 1.7, 0, 0.72, 0, 8, false); // flagpole → ≈ 41 m total
  lb.add(new THREE.SphereGeometry(0.05, 10, 8), m.gold, M(0, 2.45, 0), false);
  const look = lb.build();
  ctx.part(look, X, y, Z, { zone: 'cotco', layer: 0, explode: new THREE.Vector3(0, 4.0, 0) });
  ctx.anchor('cc_flag', look, 0, 1.9, 0);

  const flagGeo = new THREE.PlaneGeometry(1.2, 0.8, 20, 12);
  flagGeo.translate(0.6, 0, 0);
  const fp = new THREE.Mesh(flagGeo, m.flagPresent);
  fp.position.set(0.04, 2.0, 0);
  fp.castShadow = true;
  look.add(fp);
  const fpast = new THREE.Mesh(flagGeo.clone(), m.flagPast);
  fpast.position.set(0.04, 2.0, 0);
  fpast.castShadow = true;
  fpast.visible = false;
  look.add(fpast);
  ctx.flags.present.push(fp);
  ctx.flags.past.push(fpast);

  /* past: four timber guard kiosks (chòi canh) on the first terrace */
  const gm = tileMats(m, 'green');
  const t0 = tiers[0];
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as [number, number][]) {
    const kx = X + sx * (t0.wt / 2 - 0.6), kz = Z + sz * (t0.wt / 2 - 0.6);
    const h = makeHall(m, { nx: 1, nz: 1, bx: 0.8, bz: 0.8, colH: 0.8, colR: 0.06, baseH: 0.08, baseMargin: 0.08, roofH: 0.55, overhang: 0.3, tile: 'green', ornament: 'simple', steps: false });
    void gm;
    const fr = new THREE.Group(); fr.add(h.columns, h.beams);
    ctx.part(h.base, kx, t0.h, kz, { zone: 'cotco', layer: 0, era: 'past', from: new THREE.Vector3(0, 3, 0) });
    ctx.part(fr, kx, t0.h, kz, { zone: 'cotco', layer: 1, era: 'past', explode: new THREE.Vector3(sx * 1.2, 1.6, sz * 1.2) });
    ctx.part(h.roofLow, kx, t0.h + h.eaveY, kz, { zone: 'cotco', layer: 2, era: 'past', explode: new THREE.Vector3(sx * 1.2, 3.0, sz * 1.2) });
    if (sx === 1 && sz === 1) { ctx.anchor('cc_kiosk', fr, 0.4, 0.6, 0.4); }
  }

  /* past: Nguyễn-era Vauban-style citadel rampart along the south edge with Cửa Nam gate */
  const wb = new Builder();
  const WZ = Z + 6.6;
  const segs: [number, number][] = [[-13.5, 10.5], [17.5, 29.4]];
  for (const [x0, x1] of segs) {
    wb.boxB(m.brickVo, x1 - x0, 1.1, 0.7, (x0 + x1) / 2, 0, WZ, 0, 1.2);
    for (let x = x0 + 0.2; x < x1; x += 0.55) wb.boxB(m.brickVo, 0.3, 0.25, 0.7, x, 1.1, WZ, 0, 1.2);
  }
  // bastion (pháo đài) at the east end
  const bs = new THREE.Shape();
  bs.moveTo(-1.6, 0); bs.lineTo(1.6, 0); bs.lineTo(0, 1.6); bs.closePath();
  wb.add(new THREE.ExtrudeGeometry(bs, { depth: 1.3, bevelEnabled: false }), m.brickVo, M(26, 0, WZ + 0.35, 0, -Math.PI / 2), 1.2);
  const walls = wb.build();
  ctx.part(walls, 0, 0, 0, { zone: 'cotco', layer: 0, era: 'past', from: new THREE.Vector3(0, -2.5, 0) });
  ctx.anchor('cc_rampart', walls, -6, 0.9, WZ + 0.35);

  const gb = new Builder();
  gb.boxB(m.brickVo, 7, 1.8, 1.4, 14, 0, WZ, 0, 1.2);
  gb.boxB(m.felt, 1.4, 1.2, 1.5, 14, 0, WZ, 0, false);
  gb.boxB(m.stoneWarm, 7.1, 0.1, 1.5, 14, 1.8, WZ, 0, 1);
  const gate = gb.build();
  ctx.part(gate, 0, 0, 0, { zone: 'cotco', layer: 0, era: 'past', from: new THREE.Vector3(0, -3, 0) });
  const gh = makeHall(m, { nx: 3, nz: 1, bx: 1.3, bz: 1.0, colH: 0.9, colR: 0.07, baseH: 0.1, baseMargin: 0.1, roofH: 0.7, overhang: 0.4, tile: 'gold', ornament: 'simple', steps: false, lanterns: true });
  const gfr = new THREE.Group(); gfr.add(gh.columns, gh.beams, gh.walls);
  ctx.part(gh.base, 14, 1.9, WZ, { zone: 'cotco', layer: 0, era: 'past', from: new THREE.Vector3(0, 3, 0) });
  ctx.part(gfr, 14, 1.9, WZ, { zone: 'cotco', layer: 1, era: 'past' });
  ctx.part(gh.roofLow, 14, 1.9 + gh.eaveY, WZ, { zone: 'cotco', layer: 2, era: 'past' });
  if (gh.lanterns) ctx.part(gh.lanterns, 14, 1.9, WZ, { zone: 'cotco', layer: 2, era: 'past', delay: 1 });
  ctx.anchor('cc_gate', gh.roofLow, 0, 0.3, 0.7);
  void makeRoof;
}
