import * as THREE from 'three';
import { mulberry32 } from './kit';

/* All textures are painted procedurally with Canvas2D — no external assets. */

type Ctx = CanvasRenderingContext2D;

function canvas(w: number, h = w): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  return [c, ctx];
}

function tex(c: HTMLCanvasElement, color = true, repeat = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/* tileable value noise */
function makeNoise(seed: number, period: number) {
  const r = mulberry32(seed);
  const g = new Float32Array(period * period);
  for (let i = 0; i < g.length; i++) g[i] = r();
  const at = (x: number, y: number) => g[((y % period + period) % period) * period + ((x % period + period) % period)];
  return (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

function fbmField(size: number, seed: number, base: number, oct = 4): Float32Array {
  const out = new Float32Array(size * size);
  const ns: ((x: number, y: number) => number)[] = [];
  for (let o = 0; o < oct; o++) ns.push(makeNoise(seed + o * 101, base << o));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let v = 0, amp = 0.5, tot = 0;
    for (let o = 0; o < oct; o++) {
      const f = (base << o) / size;
      v += ns[o](x * f, y * f) * amp; tot += amp; amp *= 0.5;
    }
    out[y * size + x] = v / tot;
  }
  return out;
}

/** multiply/overlay an fbm grime layer on existing pixels */
function grime(ctx: Ctx, size: number, seed: number, strength: number, base = 4, tint: [number, number, number] = [0, 0, 0]) {
  const img = ctx.getImageData(0, 0, size, size);
  const f = fbmField(size, seed, base, 5);
  const d = img.data;
  const r = mulberry32(seed + 7);
  for (let i = 0; i < size * size; i++) {
    const n = (f[i] - 0.5) * 2 * strength + (r() - 0.5) * 0.06;
    const k = 1 + n;
    d[i * 4] = Math.max(0, Math.min(255, d[i * 4] * k + tint[0] * Math.max(0, -n)));
    d[i * 4 + 1] = Math.max(0, Math.min(255, d[i * 4 + 1] * k + tint[1] * Math.max(0, -n)));
    d[i * 4 + 2] = Math.max(0, Math.min(255, d[i * 4 + 2] * k + tint[2] * Math.max(0, -n)));
  }
  ctx.putImageData(img, 0, 0);
}

function hsl(h: number, s: number, l: number) { return `hsl(${h},${s}%,${l}%)`; }

export interface TexSet { map: THREE.Texture; bump?: THREE.Texture; rough?: THREE.Texture }

/* ---------- Gạch vồ: large weathered baked-clay bricks ---------- */
function brickTex(seed: number, opts: { hue: number; sat: number; light: number; bw: number; bh: number; mortar: string; moss?: boolean; size?: number }): TexSet {
  const S = opts.size ?? 512;
  const [c, ctx] = canvas(S); const [cb, bx] = canvas(S);
  const r = mulberry32(seed);
  ctx.fillStyle = opts.mortar; ctx.fillRect(0, 0, S, S);
  bx.fillStyle = '#202020'; bx.fillRect(0, 0, S, S);
  const rows = Math.round(S / opts.bh);
  const bh = S / rows;
  const cols = Math.round(S / opts.bw);
  const bw = S / cols;
  for (let row = 0; row < rows; row++) {
    const off = (row % 2) * bw * 0.5;
    for (let col = -1; col <= cols; col++) {
      const x = col * bw + off, y = row * bh;
      const l = opts.light + (r() - 0.5) * 12;
      const h = opts.hue + (r() - 0.5) * 10;
      ctx.fillStyle = hsl(h, opts.sat + (r() - 0.5) * 10, l);
      const g = 2.2;
      ctx.fillRect(x + g, y + g, bw - g * 2, bh - g * 2);
      // chipped edges & burn marks
      for (let k = 0; k < 6; k++) {
        ctx.fillStyle = `rgba(30,15,10,${r() * 0.18})`;
        ctx.fillRect(x + g + r() * (bw - 8), y + g + r() * (bh - 6), 2 + r() * 10, 1 + r() * 4);
      }
      const bl = 150 + Math.floor(r() * 60);
      bx.fillStyle = `rgb(${bl},${bl},${bl})`;
      bx.fillRect(x + g, y + g, bw - g * 2, bh - g * 2);
    }
  }
  grime(ctx, S, seed + 3, 0.28, 3, [10, 30, 10]);
  if (opts.moss) {
    const f = fbmField(S, seed + 11, 3, 4);
    const img = ctx.getImageData(0, 0, S, S); const d = img.data;
    for (let i = 0; i < S * S; i++) {
      const m = Math.max(0, f[i] - 0.62) * 3;
      d[i * 4] = d[i * 4] * (1 - m) + 70 * m; d[i * 4 + 1] = d[i * 4 + 1] * (1 - m) + 82 * m; d[i * 4 + 2] = d[i * 4 + 2] * (1 - m) + 48 * m;
    }
    ctx.putImageData(img, 0, 0);
  }
  grime(bx, S, seed + 5, 0.25, 6);
  return { map: tex(c), bump: tex(cb, false) };
}

/* ---------- Bluestone (đá xanh) ---------- */
function stoneTex(seed: number, base: [number, number, number], blocks = 2, scales = false): TexSet {
  const S = 512;
  const [c, ctx] = canvas(S); const [cb, bx] = canvas(S);
  const f = fbmField(S, seed, 4, 5);
  const f2 = fbmField(S, seed + 9, 16, 3);
  const img = ctx.createImageData(S, S); const bimg = bx.createImageData(S, S);
  const r = mulberry32(seed);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x;
    let v = 0.75 + (f[i] - 0.5) * 0.5 + (f2[i] - 0.5) * 0.25 + (r() - 0.5) * 0.08;
    let b = 0.6 + (f2[i] - 0.5) * 0.6;
    if (scales) {
      // carved dragon scales: overlapping arcs
      const sx = 24, sy = 18;
      const row = Math.floor(y / sy);
      const ox = (row % 2) * sx * 0.5;
      const lx = ((x + ox) % sx) - sx / 2, ly = (y % sy);
      const d = Math.sqrt(lx * lx + (ly - 2) * (ly - 2)) / (sx * 0.55);
      const rim = Math.max(0, 1 - Math.abs(d - 0.9) * 6);
      v -= rim * 0.18; b = 0.35 + d * 0.5 - rim * 0.3;
    }
    const jx = (x % (S / blocks)) < 2 || (y % (S / blocks)) < 2;
    if (!scales && jx) { v *= 0.55; b = 0.1; }
    img.data[i * 4] = base[0] * v; img.data[i * 4 + 1] = base[1] * v; img.data[i * 4 + 2] = base[2] * v; img.data[i * 4 + 3] = 255;
    const bb = Math.max(0, Math.min(255, b * 255));
    bimg.data[i * 4] = bimg.data[i * 4 + 1] = bimg.data[i * 4 + 2] = bb; bimg.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0); bx.putImageData(bimg, 0, 0);
  return { map: tex(c), bump: tex(cb, false) };
}

/* ---------- wood grain ---------- */
function woodTex(seed: number, c1: [number, number, number], c2: [number, number, number], streak = 60, S = 512): TexSet {
  const [c, ctx] = canvas(S); const [cb, bx] = canvas(S);
  const f = fbmField(S, seed, 4, 4);
  const img = ctx.createImageData(S, S); const bimg = bx.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x;
    const w = Math.sin((x / S) * streak + f[i] * 9) * 0.5 + 0.5;
    const t = Math.pow(w, 2.2) * 0.65 + f[i] * 0.35;
    img.data[i * 4] = c1[0] + (c2[0] - c1[0]) * t;
    img.data[i * 4 + 1] = c1[1] + (c2[1] - c1[1]) * t;
    img.data[i * 4 + 2] = c1[2] + (c2[2] - c1[2]) * t;
    img.data[i * 4 + 3] = 255;
    const b = 120 + w * 100;
    bimg.data[i * 4] = bimg.data[i * 4 + 1] = bimg.data[i * 4 + 2] = b; bimg.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0); bx.putImageData(bimg, 0, 0);
  return { map: tex(c), bump: tex(cb, false) };
}

/* ---------- glazed / old roof tiles: rows of overlapping lips ---------- */
function tileTex(seed: number, top: string, mid: string, low: string, aged: number): TexSet {
  const S = 512;
  const [c, ctx] = canvas(S); const [cb, bx] = canvas(S);
  const r = mulberry32(seed);
  const rows = 16, cols = 16;
  const rh = S / rows, cw = S / cols;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = col * cw, y = row * rh;
      const g = ctx.createLinearGradient(0, y, 0, y + rh);
      g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, low);
      ctx.fillStyle = g; ctx.fillRect(x, y, cw, rh);
      // rounded lip (ngói mũi hài)
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(x + cw / 2, y + rh - 1, cw * 0.48, rh * 0.22, 0, 0, Math.PI); ctx.fill();
      ctx.fillStyle = `rgba(255,240,200,${0.08 + r() * 0.1})`;
      ctx.fillRect(x + cw * 0.2, y + 2, cw * 0.15, rh * 0.5);
      const bg = bx.createLinearGradient(0, y, 0, y + rh);
      bg.addColorStop(0, '#555'); bg.addColorStop(0.8, '#ddd'); bg.addColorStop(1, '#222');
      bx.fillStyle = bg; bx.fillRect(x, y, cw, rh);
      bx.fillStyle = '#111'; bx.fillRect(x, y, 1.5, rh);
    }
  }
  if (aged > 0) grime(ctx, S, seed + 1, aged, 4, [20, 28, 12]);
  else grime(ctx, S, seed + 1, 0.08, 4);
  return { map: tex(c), bump: tex(cb, false) };
}

/* ---------- archaeological strata ---------- */
function strataTex(seed: number, base: [number, number, number], shards: [number, number, number], density: number, laminate: number): TexSet {
  const S = 512;
  const [c, ctx] = canvas(S); const [cb, bx] = canvas(S);
  const f = fbmField(S, seed, 3, 5);
  const fl = makeNoise(seed + 4, 32);
  const img = ctx.createImageData(S, S); const bimg = bx.createImageData(S, S);
  const r = mulberry32(seed);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x;
    const lam = (Math.sin((y / S) * Math.PI * 2 * 7 + fl(x / 24, y / 24) * 6) * 0.6 + (fl(x / 6, y / 40) - 0.5)) * laminate;
    const v = 0.82 + (f[i] - 0.5) * 0.45 + lam * 0.12 + (r() - 0.5) * 0.1;
    img.data[i * 4] = base[0] * v; img.data[i * 4 + 1] = base[1] * v; img.data[i * 4 + 2] = base[2] * v; img.data[i * 4 + 3] = 255;
    const b = 110 + (f[i] - 0.5) * 120 + (r() - 0.5) * 50;
    bimg.data[i * 4] = bimg.data[i * 4 + 1] = bimg.data[i * 4 + 2] = b; bimg.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0); bx.putImageData(bimg, 0, 0);
  // brick/tile/ceramic fragments & charcoal
  const n = Math.floor(160 * density);
  for (let k = 0; k < n; k++) {
    const x = r() * S, y = r() * S, w = 3 + r() * 14, h = 2 + r() * 6, a = (r() - 0.5) * 0.8;
    const t = r();
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    if (t < 0.6) ctx.fillStyle = `rgb(${shards[0] * (0.8 + r() * 0.4)},${shards[1] * (0.8 + r() * 0.4)},${shards[2] * (0.8 + r() * 0.4)})`;
    else if (t < 0.8) ctx.fillStyle = `rgba(25,20,18,${0.6 + r() * 0.4})`;
    else ctx.fillStyle = `rgb(${190 + r() * 40},${185 + r() * 40},${160 + r() * 30})`;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
    bx.fillStyle = '#e8e8e8'; bx.fillRect(x - w / 2, y - h / 2, w, h);
  }
  return { map: tex(c), bump: tex(cb, false) };
}

/* ---------- red lacquer with gilded motifs (sơn son thếp vàng) ---------- */
function lacquerTex(seed: number, panel: boolean): TexSet {
  const S = 512;
  const [c, ctx] = canvas(S);
  const f = fbmField(S, seed, 4, 4);
  const img = ctx.createImageData(S, S);
  for (let i = 0; i < S * S; i++) {
    const v = 0.85 + (f[i] - 0.5) * 0.3;
    img.data[i * 4] = 128 * v; img.data[i * 4 + 1] = 22 * v; img.data[i * 4 + 2] = 16 * v; img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  if (panel) {
    ctx.strokeStyle = '#c99a3c'; ctx.lineWidth = 6;
    ctx.strokeRect(18, 18, S - 36, S - 36);
    ctx.lineWidth = 2; ctx.strokeRect(34, 34, S - 68, S - 68);
    // stylised cloud scrolls (vân mây)
    ctx.lineWidth = 3;
    for (let k = 0; k < 5; k++) {
      const cx = 110 + (k % 3) * 146, cy = 140 + Math.floor(k / 3) * 220;
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 3.2; a += 0.1) {
        const rr = 6 + a * 7;
        const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr * 0.7;
        if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  }
  return { map: tex(c) };
}

/* ---------- lattice window (song cửa) with emissive interior glow ---------- */
function latticeTex(): { map: THREE.Texture; emissive: THREE.Texture } {
  const S = 256;
  const [c, ctx] = canvas(S); const [ce, ex] = canvas(S);
  ctx.fillStyle = '#3a1a10'; ctx.fillRect(0, 0, S, S);
  ex.fillStyle = '#000'; ex.fillRect(0, 0, S, S);
  const n = 8, cell = S / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = i * cell, y = j * cell;
    ctx.fillStyle = '#d9a35a'; ctx.fillRect(x + 4, y + 4, cell - 8, cell - 8);
    ex.fillStyle = '#ffc785'; ex.fillRect(x + 4, y + 4, cell - 8, cell - 8);
    ctx.fillStyle = '#3a1a10'; ctx.fillRect(x + cell / 2 - 2, y + 4, 4, cell - 8);
    ex.fillStyle = '#000'; ex.fillRect(x + cell / 2 - 2, y + 4, 4, cell - 8);
  }
  ctx.strokeStyle = '#8e1c14'; ctx.lineWidth = 14; ctx.strokeRect(0, 0, S, S);
  ex.strokeStyle = '#000'; ex.lineWidth = 14; ex.strokeRect(0, 0, S, S);
  const t = tex(c, true, false); const te = tex(ce, true, false);
  return { map: t, emissive: te };
}

/* ---------- ground surfaces ---------- */
function grassTex(seed: number): TexSet {
  const S = 512;
  const [c, ctx] = canvas(S);
  const f = fbmField(S, seed, 4, 5);
  const f2 = fbmField(S, seed + 3, 32, 2);
  const img = ctx.createImageData(S, S);
  const r = mulberry32(seed);
  for (let i = 0; i < S * S; i++) {
    const v = f[i], w = f2[i];
    const dry = Math.max(0, v - 0.55) * 2.2;
    const R = 70 + w * 30 + dry * 70 + (r() - 0.5) * 22;
    const G = 88 + w * 34 + dry * 30 + (r() - 0.5) * 22;
    const B = 42 + w * 10 + (r() - 0.5) * 12;
    img.data[i * 4] = R; img.data[i * 4 + 1] = G; img.data[i * 4 + 2] = B; img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  // fallen autumn leaves
  for (let k = 0; k < 500; k++) {
    ctx.fillStyle = `hsla(${25 + r() * 25},${60 + r() * 25}%,${35 + r() * 15}%,0.75)`;
    ctx.beginPath(); ctx.ellipse(r() * S, r() * S, 1.5 + r() * 2.5, 1 + r() * 1.3, r() * 3, 0, Math.PI * 2); ctx.fill();
  }
  return { map: tex(c) };
}

function pavingTex(seed: number, hue: number, light: number, cells: number): TexSet {
  const S = 512;
  const [c, ctx] = canvas(S); const [cb, bx] = canvas(S);
  const r = mulberry32(seed);
  ctx.fillStyle = '#5e5046'; ctx.fillRect(0, 0, S, S);
  bx.fillStyle = '#222'; bx.fillRect(0, 0, S, S);
  const cw = S / cells;
  for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) {
    ctx.fillStyle = hsl(hue + (r() - 0.5) * 8, 28 + r() * 14, light + (r() - 0.5) * 9);
    ctx.fillRect(i * cw + 1.5, j * cw + 1.5, cw - 3, cw - 3);
    const b = 160 + r() * 60; bx.fillStyle = `rgb(${b},${b},${b})`; bx.fillRect(i * cw + 1.5, j * cw + 1.5, cw - 3, cw - 3);
  }
  grime(ctx, S, seed + 2, 0.22, 3, [10, 20, 8]);
  return { map: tex(c), bump: tex(cb, false) };
}

function earthTex(seed: number): TexSet {
  return strataTex(seed, [120, 92, 66], [150, 80, 50], 0.4, 0.2);
}

/* ---------- walnut plinth and brass ---------- */
function brassTex(seed: number): TexSet {
  const S = 512;
  const [c, ctx] = canvas(S);
  const r = mulberry32(seed);
  ctx.fillStyle = '#a98545'; ctx.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y++) {
    const v = (r() - 0.5) * 40;
    ctx.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 230 : 0},${v > 0 ? 170 : 0},${Math.abs(v) / 200})`;
    ctx.fillRect(0, y, S, 1);
  }
  return { map: tex(c) };
}

/* ---------- plaster & colonial ochre ---------- */
function plasterTex(seed: number, col: [number, number, number], stains = 0.3): TexSet {
  const S = 512;
  const [c, ctx] = canvas(S);
  ctx.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`; ctx.fillRect(0, 0, S, S);
  grime(ctx, S, seed, stains, 3, [20, 25, 10]);
  // rain streaks
  const r = mulberry32(seed + 1);
  for (let k = 0; k < 60; k++) {
    const x = r() * S, y = r() * S * 0.4, h = 40 + r() * 160;
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, 'rgba(40,40,30,0.18)'); g.addColorStop(1, 'rgba(40,40,30,0)');
    ctx.fillStyle = g; ctx.fillRect(x, y, 2 + r() * 4, h);
  }
  return { map: tex(c) };
}

/* ---------- alpha leaf cluster for instanced tree cards ---------- */
function leafClusterTex(seed: number): THREE.Texture {
  const S = 256;
  const [c, ctx] = canvas(S);
  const r = mulberry32(seed);
  ctx.clearRect(0, 0, S, S);
  // twig
  ctx.strokeStyle = 'rgba(70,50,30,1)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(S * 0.5, S * 0.98); ctx.quadraticCurveTo(S * 0.45, S * 0.6, S * 0.52, S * 0.2); ctx.stroke();
  for (let k = 0; k < 46; k++) {
    const t = r();
    const bx = S * (0.5 + (r() - 0.5) * 0.12 * (1 - t)) + (r() - 0.5) * S * 0.62 * Math.sin(t * Math.PI);
    const by = S * (0.95 - t * 0.85);
    const len = 22 + r() * 22, wid = len * (0.34 + r() * 0.12);
    const ang = (r() - 0.5) * 2.6;
    const l = 30 + r() * 30;
    ctx.save(); ctx.translate(bx, by); ctx.rotate(ang);
    const g = ctx.createLinearGradient(-wid, 0, wid, 0);
    g.addColorStop(0, `hsl(90,30%,${l * 0.6}%)`); g.addColorStop(0.5, `hsl(85,35%,${l}%)`); g.addColorStop(1, `hsl(95,30%,${l * 0.7}%)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(wid, -len * 0.45, 0, -len);
    ctx.quadraticCurveTo(-wid, -len * 0.45, 0, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,40,15,0.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -len * 0.9); ctx.stroke();
    ctx.restore();
  }
  const t = tex(c, true, false);
  t.premultiplyAlpha = false;
  return t;
}

/* ---------- soft mist wisp ---------- */
function mistTex(seed: number): THREE.Texture {
  const S = 256;
  const [c, ctx] = canvas(S);
  const f = fbmField(S, seed, 4, 5);
  const img = ctx.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x;
    const dx = (x / S - 0.5) * 2, dy = (y / S - 0.5) * 2;
    const fall = Math.max(0, 1 - Math.sqrt(dx * dx * 0.8 + dy * dy * 1.6));
    const a = Math.max(0, f[i] - 0.35) * 1.8 * fall * fall;
    img.data[i * 4] = 255; img.data[i * 4 + 1] = 255; img.data[i * 4 + 2] = 255; img.data[i * 4 + 3] = Math.min(255, a * 255);
  }
  ctx.putImageData(img, 0, 0);
  return tex(c, true, false);
}

/* ---------- flags ---------- */
function flagTex(kind: 'present' | 'past'): THREE.Texture {
  const W = 256, H = 170;
  const [c, ctx] = canvas(W, H);
  if (kind === 'present') {
    ctx.fillStyle = '#c8191e'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffd52e';
    const cx = W / 2, cy = H / 2, R = H * 0.3, r = R * 0.382;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? R : r;
      const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  } else {
    // plain imperial-yellow banner with a red border (decorative reconstruction)
    ctx.fillStyle = '#d8a62a'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#a8261b'; ctx.lineWidth = 16; ctx.strokeRect(8, 8, W - 16, H - 16);
    ctx.strokeStyle = '#8e1c14'; ctx.lineWidth = 3; ctx.strokeRect(26, 26, W - 52, H - 52);
  }
  return tex(c, true, false);
}

/* ---------- engraved brass plaque ---------- */
function plaqueTex(): THREE.Texture {
  const W = 1024, H = 160;
  const [c, ctx] = canvas(W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#b99552'); g.addColorStop(0.5, '#9d7a3c'); g.addColorStop(1, '#7c5e2c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const r = mulberry32(77);
  for (let x = 0; x < W; x += 1) { ctx.fillStyle = `rgba(255,240,200,${r() * 0.06})`; ctx.fillRect(x, 0, 1, H); }
  ctx.strokeStyle = 'rgba(50,32,10,0.8)'; ctx.lineWidth = 3; ctx.strokeRect(10, 10, W - 20, H - 20);
  ctx.fillStyle = '#3a2a12';
  ctx.textAlign = 'center';
  ctx.font = '600 50px Georgia, "Times New Roman", serif';
  ctx.fillText('HOÀNG THÀNH THĂNG LONG', W / 2, 78);
  ctx.font = 'italic 26px Georgia, "Times New Roman", serif';
  ctx.fillText('Thang Long Imperial Citadel · Sa bàn tỷ lệ 1:100 · Di sản Thế giới UNESCO 2010', W / 2, 124);
  return tex(c, true, false);
}

export function makeTextures() {
  const lat = latticeTex();
  return {
    brickVo: brickTex(11, { hue: 14, sat: 42, light: 36, bw: 72, bh: 30, mortar: '#7a6a5a', moss: true }),
    brickRed: brickTex(12, { hue: 10, sat: 46, light: 38, bw: 56, bh: 22, mortar: '#8c7d6c' }),
    brickDark: brickTex(13, { hue: 22, sat: 14, light: 33, bw: 64, bh: 26, mortar: '#6e675d', moss: true }),
    stone: stoneTex(21, [110, 120, 128], 2),
    stoneScales: stoneTex(22, [112, 122, 126], 1, true),
    stoneWarm: stoneTex(23, [150, 138, 118], 4),
    lacquer: lacquerTex(31, false),
    lacquerPanel: lacquerTex(32, true),
    woodDark: woodTex(41, [62, 36, 22], [104, 64, 38], 70),
    woodRaw: woodTex(42, [118, 82, 50], [160, 118, 74], 50),
    walnut: woodTex(43, [36, 22, 14], [70, 44, 26], 90, 1024),
    tileGold: tileTex(51, '#f0c04a', '#d49a26', '#8f5a14', 0),
    tileGreen: tileTex(52, '#7fa26a', '#4f7a4a', '#25402a', 0),
    tileOld: tileTex(53, '#9a5a40', '#7a4030', '#3d2016', 0.3),
    tileGrey: tileTex(54, '#6d6a66', '#55524f', '#2b2a28', 0.25),
    strata: [
      strataTex(61, [92, 70, 54], [150, 70, 44], 1.0, 0.2),     // Nguyễn
      strataTex(62, [132, 120, 102], [120, 120, 118], 0.8, 0.25), // Lê
      strataTex(63, [146, 78, 54], [40, 32, 28], 0.7, 0.22),     // Trần
      strataTex(64, [178, 144, 86], [160, 76, 50], 0.9, 0.25),   // Lý
      strataTex(65, [98, 106, 108], [90, 90, 86], 0.15, 0.5),    // Đại La / phù sa
    ],
    earth: earthTex(66),
    grass: grassTex(71),
    paving: pavingTex(72, 14, 40, 12),
    pavingStone: pavingTex(73, 40, 46, 8),
    gravel: stoneTex(74, [150, 140, 122], 8),
    brass: brassTex(81),
    plaster: plasterTex(91, [214, 182, 112], 0.3),
    lime: plasterTex(92, [206, 200, 184], 0.25),
    lattice: lat,
    leaves: leafClusterTex(101),
    mist: mistTex(111),
    flagPresent: flagTex('present'),
    flagPast: flagTex('past'),
    plaque: plaqueTex(),
  };
}
export type Textures = ReturnType<typeof makeTextures>;
