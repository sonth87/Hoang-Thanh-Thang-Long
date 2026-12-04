import * as THREE from 'three';
import { clamp, mulberry32, smooth } from './kit';

export type ZoneId = 'doanmon' | 'kinhthien' | 'khaoco' | 'haulau' | 'cotco' | 'sanchau';
export const ZONE_IDS: ZoneId[] = ['cotco', 'doanmon', 'sanchau', 'kinhthien', 'haulau', 'khaoco'];
export type PartEra = 'past' | 'present' | 'both';
export type Layer = 0 | 1 | 2;

export interface PartOpts {
  zone: ZoneId;
  layer: Layer;
  era?: PartEra;
  from?: THREE.Vector3;
  arc?: number;
  delay?: number;
  explode?: THREE.Vector3;
  name?: string;
  tilt?: number;
}

export interface Part {
  obj: THREE.Object3D;
  zone: ZoneId;
  layer: Layer;
  era: PartEra;
  basePos: THREE.Vector3;
  baseQuat: THREE.Quaternion;
  baseScale: THREE.Vector3;
  from: THREE.Vector3;
  arc: number;
  delay: number;
  explode: THREE.Vector3;
  tiltQ: THREE.Quaternion;
  t: number;
  settled: boolean;
  name: string;
}

/* Stage windows across eraProgress: Gạch đất đá -> Khung gỗ & đấu củng -> Mái ngói & chi tiết */
export const STAGES: [number, number][] = [[0.0, 0.42], [0.3, 0.72], [0.58, 1.0]];

export const EXPLODE_SPACING: Record<ZoneId, number> = {
  doanmon: 3.2, kinhthien: 3.6, khaoco: 2.6, haulau: 3.0, cotco: 3.4, sanchau: 2.4,
};

function easeOutBack(t: number) {
  const c1 = 1.25, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const IDQ = new THREE.Quaternion();

export class PartSystem {
  parts: Part[] = [];
  private rng = mulberry32(4242);
  onSettle: ((p: Part) => void) | null = null;

  add(obj: THREE.Object3D, o: PartOpts): Part {
    const r = this.rng;
    const era = o.era ?? 'both';
    let from = o.from;
    if (!from) {
      if (o.layer === 0) from = new THREE.Vector3((r() - 0.5) * 1.0, -3.2 - r() * 1.5, (r() - 0.5) * 1.0);
      else if (o.layer === 1) {
        const a = r() * Math.PI * 2;
        from = new THREE.Vector3(Math.cos(a) * 3.5, 4.5 + r() * 2.5, Math.sin(a) * 3.5);
      } else from = new THREE.Vector3((r() - 0.5) * 3, 7 + r() * 3, (r() - 0.5) * 3);
    }
    const axis = new THREE.Vector3(r() - 0.5, 0, r() - 0.5).normalize();
    const tilt = o.tilt ?? (o.layer === 0 ? 0.0 : 0.35);
    const p: Part = {
      obj, zone: o.zone, layer: o.layer, era,
      basePos: obj.position.clone(), baseQuat: obj.quaternion.clone(), baseScale: obj.scale.clone(),
      from, arc: o.arc ?? (o.layer === 0 ? 0.2 : o.layer === 1 ? 2.0 : 1.4),
      delay: o.delay ?? r(),
      explode: o.explode ?? new THREE.Vector3(0, o.layer * EXPLODE_SPACING[o.zone], 0),
      tiltQ: new THREE.Quaternion().setFromAxisAngle(axis, tilt),
      t: era === 'past' ? 0 : 1, settled: era !== 'past', name: o.name ?? '',
    };
    this.parts.push(p);
    return p;
  }

  /** compute the local assembly parameter for a past part */
  pastT(p: Part, eraP: number) {
    const [s0, s1] = STAGES[p.layer];
    const win = s1 - s0, pd = win * 0.55;
    const b = s0 + p.delay * (win - pd);
    return clamp((eraP - b) / pd);
  }

  update(eraP: number, explode: Record<ZoneId, number>) {
    for (const p of this.parts) {
      const ex = explode[p.zone] ?? 0;
      const o = p.obj;
      if (p.era === 'both') {
        o.position.copy(p.basePos).addScaledVector(p.explode, ex);
        continue;
      }
      if (p.era === 'present') {
        // surviving modern-era fabric gently lifts away while the past is resurrected
        const s0 = [0.12, 0.06, 0.0][p.layer];
        const e = smooth((eraP - s0) / 0.16);
        if (e >= 0.999) { o.visible = false; o.position.copy(p.basePos).addScaledVector(p.explode, ex); o.scale.copy(p.baseScale); continue; }
        o.visible = true;
        o.position.copy(p.basePos).addScaledVector(p.explode, ex);
        o.position.y += e * 1.2;
        const k = Math.max(0.001, 1 - e);
        o.scale.set(p.baseScale.x * (0.6 + 0.4 * k), p.baseScale.y * k, p.baseScale.z * (0.6 + 0.4 * k));
        continue;
      }
      const t = this.pastT(p, eraP);
      const was = p.t;
      p.t = t;
      if (t <= 0.0005) {
        o.visible = false; p.settled = false;
        o.position.copy(p.basePos).addScaledVector(p.explode, ex); o.quaternion.copy(p.baseQuat);
        continue;
      }
      o.visible = true;
      const e = t >= 1 ? 1 : easeOutBack(t);
      const inv = 1 - e;
      _v.copy(p.from).multiplyScalar(inv);
      o.position.copy(p.basePos).add(_v).addScaledVector(p.explode, ex);
      o.position.y += p.arc * Math.sin(Math.PI * clamp(t)) * (1 - t * 0.3);
      _q.copy(p.tiltQ).slerp(IDQ, clamp(e));
      o.quaternion.copy(p.baseQuat).premultiply(_q);
      if (t >= 1 && was < 1 && !p.settled) {
        p.settled = true;
        this.onSettle?.(p);
      } else if (t < 1) p.settled = false;
    }
  }

  count() { return this.parts.length; }
}
