import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* ---------- deterministic RNG ---------- */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const smoother = (t: number) => {
  t = clamp(t);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
export const easeInOutCubic = (t: number) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
export function M(
  x = 0, y = 0, z = 0,
  ry = 0, rx = 0, rz = 0,
  sx = 1, sy = 1, sz = 1,
): THREE.Matrix4 {
  _e.set(rx, ry, rz, 'YXZ');
  _q.setFromEuler(_e);
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.clone(), new THREE.Vector3(sx, sy, sz));
}

/** project world-space UVs (box projection) so textures stay at a consistent physical scale */
export function worldUV(g: THREE.BufferGeometry, s: number) {
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const n = g.getAttribute('normal') as THREE.BufferAttribute;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (ny >= nx && ny >= nz) { uv[i * 2] = x * s; uv[i * 2 + 1] = z * s; }
    else if (nx >= nz) { uv[i * 2] = z * s; uv[i * 2 + 1] = y * s; }
    else { uv[i * 2] = x * s; uv[i * 2 + 1] = y * s; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

function normalizeGeom(src: THREE.BufferGeometry): THREE.BufferGeometry {
  let g = src.index ? src.toNonIndexed() : src.clone();
  for (const k of Object.keys(g.attributes)) {
    if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
  }
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  if (!g.getAttribute('uv')) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count * 2), 2));
  g.clearGroups();
  return g;
}

/**
 * Builder: accumulates many small primitives per material and merges them into
 * one mesh per material -> keeps draw calls low while allowing rich detail.
 */
export class Builder {
  private buckets = new Map<THREE.Material, THREE.BufferGeometry[]>();
  count = 0;

  add(geom: THREE.BufferGeometry, mat: THREE.Material, m: THREE.Matrix4 | null = null, uvScale: number | false = 1) {
    const g = normalizeGeom(geom);
    if (m) g.applyMatrix4(m);
    if (uvScale !== false) worldUV(g, uvScale);
    let arr = this.buckets.get(mat);
    if (!arr) { arr = []; this.buckets.set(mat, arr); }
    arr.push(g);
    this.count++;
    return this;
  }
  box(mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, uv: number | false = 1) {
    return this.add(new THREE.BoxGeometry(w, h, d), mat, M(x, y, z, ry), uv);
  }
  /** box sitting on y (bottom at y) */
  boxB(mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, uv: number | false = 1) {
    return this.box(mat, w, h, d, x, y + h / 2, z, ry, uv);
  }
  cyl(mat: THREE.Material, rt: number, rb: number, h: number, x: number, y: number, z: number, seg = 12, uv: number | false = 1) {
    return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), mat, M(x, y + h / 2, z), uv);
  }
  build(cast = true, receive = true): THREE.Group {
    const grp = new THREE.Group();
    for (const [mat, list] of this.buckets) {
      if (!list.length) continue;
      const merged = mergeGeometries(list, false);
      if (!merged) continue;
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
      grp.add(mesh);
    }
    return grp;
  }
}

/** sweep a circular cross-section with variable radius along a curve */
export function sweep(curve: THREE.Curve<THREE.Vector3>, radius: (t: number) => number, segs = 48, radial = 10, squashY = 1): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(segs, false);
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPointAt(t);
    const N = frames.normals[i], B = frames.binormals[i];
    const r = radius(t);
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const s = Math.sin(a), c = -Math.cos(a);
      const nx = c * N.x + s * B.x, ny = c * N.y + s * B.y, nz = c * N.z + s * B.z;
      pos.push(p.x + r * nx, p.y + r * ny * squashY, p.z + r * nz);
      nor.push(nx, ny, nz);
      uv.push(t * 4, j / radial);
    }
  }
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j, b = a + radial + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

export function curve(pts: [number, number, number][], closed = false) {
  return new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), closed, 'centripetal');
}

/** lotus column base (chân tảng hoa sen) profile */
export function lotusBase(r: number, h: number): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const N = 14;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const bulge = Math.sin(t * Math.PI) * 0.35 + (1 - t) * 0.2;
    pts.push(new THREE.Vector2(r * (0.62 + bulge * 0.9) * (1 - t * 0.25), t * h));
  }
  pts.unshift(new THREE.Vector2(0.001, 0));
  pts.push(new THREE.Vector2(0.001, h));
  return new THREE.LatheGeometry(pts, 16);
}

/** lantern profile (đèn lồng) */
export function lanternGeom(r: number, h: number): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [new THREE.Vector2(0.001, 0), new THREE.Vector2(r * 0.45, 0)];
  for (let i = 1; i < 10; i++) {
    const t = i / 10;
    pts.push(new THREE.Vector2(r * (0.45 + Math.sin(t * Math.PI) * 0.55), t * h));
  }
  pts.push(new THREE.Vector2(r * 0.45, h), new THREE.Vector2(0.001, h));
  return new THREE.LatheGeometry(pts, 12);
}

export function arch2D(shape: THREE.Path, cx: number, y0: number, w: number, hSpring: number, flip = false) {
  // rectangle + semicircular top, counter-clockwise (holes clockwise via flip)
  const r = w / 2;
  const seg = 14;
  const pts: THREE.Vector2[] = [];
  pts.push(new THREE.Vector2(cx - r, y0));
  pts.push(new THREE.Vector2(cx + r, y0));
  pts.push(new THREE.Vector2(cx + r, y0 + hSpring));
  for (let i = 1; i < seg; i++) {
    const a = (i / seg) * Math.PI;
    pts.push(new THREE.Vector2(cx + Math.cos(a) * r, y0 + hSpring + Math.sin(a) * r));
  }
  pts.push(new THREE.Vector2(cx - r, y0 + hSpring));
  if (flip) pts.reverse();
  shape.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i].x, pts[i].y);
  shape.closePath();
}
