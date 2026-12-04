import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { clamp, easeInOutCubic, smooth } from './kit';
import { makeTextures } from './textures';
import { applyWet, makeMaterials } from './materials';
import { makeWaterMaterial } from './water';
import { makeCtx } from './context';
import { EXPLODE_SPACING, ZONE_IDS, type ZoneId } from './parts';
import { buildEnvironment } from './env';
import { buildDoanMon } from './zones/doanmon';
import { buildKinhThien } from './zones/kinhthien';
import { buildSanChau } from './zones/sanchau';
import { buildHauLau } from './zones/haulau';
import { buildCotCo } from './zones/cotco';
import { buildKhaoCo, STRATA } from './zones/khaoco';
import { OVERVIEW_CALLOUTS, OVERVIEW_CAM, OVERVIEW_EXPLODE_CAM, ZONES, ZONE_BY_ID, type CamPose } from './zones/meta';
import { WEATHER_LABEL, WeatherSystem, type WeatherId } from './weather';
import { Hud } from './hud';
import { Soundscape } from './audio';
import { isTouch } from './device';

type View = 'overview' | 'detail' | 'explode';

/* ---------------- renderer / scene ---------------- */
const app = document.createElement('div');
app.id = 'app';
document.body.appendChild(app);
const loading = document.createElement('div');
loading.id = 'loading';
loading.textContent = 'Hoàng Thành Thăng Long · đang dựng sa bàn…';
document.body.appendChild(loading);

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isTouch ? 1.25 : 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.info.autoReset = false;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.5, 1200);
camera.position.set(...OVERVIEW_CAM.pos);
/** narrow screens: widen the vertical fov so the diorama is not cropped at the sides */
function fitFov() {
  camera.aspect = window.innerWidth / window.innerHeight;
  const half = Math.tan(THREE.MathUtils.degToRad(15)) * Math.max(1, 1.4 / camera.aspect);
  camera.fov = Math.min(68, THREE.MathUtils.radToDeg(Math.atan(half)) * 2);
  camera.updateProjectionMatrix();
}
fitFov();

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(...OVERVIEW_CAM.target);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 5;
controls.maxDistance = 320;
controls.maxPolarAngle = 1.42;
controls.autoRotateSpeed = 0.35;
controls.update();

/* MSAA HalfFloat composer — no transmission materials are used anywhere */
const rt = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.setPixelRatio(renderer.getPixelRatio());
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth / 2, window.innerHeight / 2), 0.22, 0.42, 0.92);
composer.addPass(bloom);
composer.addPass(new OutputPass());

/* ---------------- build the diorama ---------------- */
const T = makeTextures();
const { M: m, wet } = makeMaterials(T);
const water = makeWaterMaterial();
const ctx = makeCtx(scene, m, T, water);
const uTime = { value: 0 };
const trees = buildEnvironment(ctx, uTime);
ctx.withXform({ ox: 4, oz: 17, tx: 0, tz: 77, s: 1 }, () => buildCotCo(ctx));
ctx.withXform({ ox: 4, oz: 7.5, tx: 0, tz: 33, s: 0.62 }, () => buildDoanMon(ctx));
ctx.withXform(null, () => buildSanChau(ctx));
ctx.withXform({ ox: 4, oz: -8, tx: 0, tz: 0, s: 0.57 }, () => buildKinhThien(ctx));
ctx.withXform({ ox: 4, oz: -17.5, tx: 0, tz: -30, s: 0.5 }, () => buildHauLau(ctx));
ctx.withXform(null, () => buildKhaoCo(ctx));

const weather = new WeatherSystem(scene, renderer, T.mist, ctx.lanternLights);
weather.set('autumn', true);

/* ---------------- hitboxes + highlight rims ---------------- */
const hitboxes: THREE.Mesh[] = [];
const rims = new Map<ZoneId, { group: THREE.Group; mats: THREE.MeshBasicMaterial[]; o: number }>();
const curtainTex = (() => {
  const c = document.createElement('canvas'); c.width = 4; c.height = 64;
  const g = c.getContext('2d')!;
  const gr = g.createLinearGradient(0, 0, 0, 64);
  gr.addColorStop(0, '#000'); gr.addColorStop(0.7, '#333'); gr.addColorStop(1, '#fff');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 64);
  return new THREE.CanvasTexture(c);
})();
for (const z of ZONES) {
  const [a, b] = [z.hit.min, z.hit.max];
  const box = new THREE.Mesh(new THREE.BoxGeometry(b[0] - a[0], b[1] - a[1], b[2] - a[2]), new THREE.MeshBasicMaterial());
  box.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  box.userData.zone = z.id;
  box.updateMatrixWorld();
  hitboxes.push(box);

  const [x0, x1, z0, z1] = z.ring;
  const grp = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(x0, z0); shape.lineTo(x1, z0); shape.lineTo(x1, z1); shape.lineTo(x0, z1); shape.closePath();
  const bw = 0.16;
  const hole = new THREE.Path();
  hole.moveTo(x0 + bw, z0 + bw); hole.lineTo(x0 + bw, z1 - bw); hole.lineTo(x1 - bw, z1 - bw); hole.lineTo(x1 - bw, z0 + bw); hole.closePath();
  shape.holes.push(hole);
  const band = new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2);
  const mats: THREE.MeshBasicMaterial[] = [];
  const bandMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 0.72, 0.36), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false });
  mats.push(bandMat);
  const bandMesh = new THREE.Mesh(band, bandMat);
  bandMesh.position.y = 0.06;
  grp.add(bandMesh);
  const curMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.85, 0.62, 0.3), alphaMap: curtainTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false });
  mats.push(curMat);
  const ch = 1.3;
  for (const [cx, cz, w, ry] of [[(x0 + x1) / 2, z0, x1 - x0, 0], [(x0 + x1) / 2, z1, x1 - x0, 0], [x0, (z0 + z1) / 2, z1 - z0, Math.PI / 2], [x1, (z0 + z1) / 2, z1 - z0, Math.PI / 2]] as [number, number, number, number][]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, ch), curMat);
    p.position.set(cx, ch / 2 + 0.04, cz); p.rotation.y = ry;
    grp.add(p);
  }
  grp.renderOrder = 5;
  grp.visible = false;
  scene.add(grp);
  rims.set(z.id, { group: grp, mats, o: 0 });
}

/* ---------------- explode guides: warm gold technical axes ---------------- */
const guideMat = new THREE.LineDashedMaterial({ color: 0xe7bf6e, dashSize: 0.35, gapSize: 0.22, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false });
const datumMat = new THREE.LineBasicMaterial({ color: 0xe7bf6e, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false });
const guides = new Map<ZoneId, { group: THREE.Group; datums: THREE.LineLoop[] }>();
for (const z of ZONES) {
  const g = new THREE.Group();
  const c = ctx.zoneCenters[z.id];
  const vg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(c.x, z.id === 'khaoco' ? -4.2 : 0, c.z), new THREE.Vector3(c.x, z.id === 'khaoco' ? 9 : 14, c.z)]);
  const vl = new THREE.Line(vg, guideMat); vl.computeLineDistances(); g.add(vl);
  const [x0, x1, z0, z1] = z.ring;
  const datums: THREE.LineLoop[] = [];
  for (let i = 0; i < z.levels; i++) {
    const sq = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x0, 0, z0), new THREE.Vector3(x1, 0, z0), new THREE.Vector3(x1, 0, z1), new THREE.Vector3(x0, 0, z1)]);
    const ll = new THREE.LineLoop(sq, datumMat);
    g.add(ll); datums.push(ll);
  }
  g.visible = false;
  g.renderOrder = 6;
  scene.add(g);
  guides.set(z.id, { group: g, datums });
}

/* ---------------- state ---------------- */
const S = {
  era: 'present' as 'present' | 'past',
  eraProgress: 0, eraTarget: 0,
  view: 'overview' as View,
  activeZone: null as ZoneId | null,
  hoveredZone: null as ZoneId | null,
  forcedHover: undefined as ZoneId | null | undefined,
  focusZone: 'kinhthien' as ZoneId,
  weather: 'autumn' as WeatherId,
  exploded: false, explodeProgress: 0, explodeTarget: 0,
  ceremony: false, ceremonyP: 0,
  time: 0,
  manual: false,
  scrubbing: false,
  fps: 60,
};
const zoneW: Record<ZoneId, number> = { cotco: 1, doanmon: 1, sanchau: 1, kinhthien: 1, haulau: 1, khaoco: 1 };

const audio = new Soundscape();
ctx.parts.onSettle = (p) => audio.settle(p.layer);

/* ---------------- camera glide ---------------- */
const glide = { active: false, t: 0, dur: 1.6, fp: new THREE.Vector3(), ft: new THREE.Vector3(), tp: new THREE.Vector3(), tt: new THREE.Vector3() };
function glideTo(pose: CamPose, dur = 1.7) {
  glide.fp.copy(camera.position); glide.ft.copy(controls.target);
  glide.tp.set(...pose.pos); glide.tt.set(...pose.target);
  glide.t = 0; glide.dur = dur; glide.active = true;
  controls.enabled = false;
  audio.glide();
}
function stepGlide(dt: number) {
  if (!glide.active) return;
  glide.t += dt;
  const k = easeInOutCubic(glide.t / glide.dur);
  camera.position.lerpVectors(glide.fp, glide.tp, k);
  const lift = Math.sin(Math.PI * k) * glide.fp.distanceTo(glide.tp) * 0.06;
  camera.position.y += lift;
  controls.target.lerpVectors(glide.ft, glide.tt, k);
  camera.lookAt(controls.target);
  if (glide.t >= glide.dur) {
    glide.active = false;
    camera.position.copy(glide.tp);
    controls.target.copy(glide.tt);
    controls.enabled = true;
  }
}
function scopePose(): CamPose {
  if (S.view === 'explode') return S.activeZone ? ZONE_BY_ID[S.activeZone].explodeCam : OVERVIEW_EXPLODE_CAM;
  if (S.view === 'detail' && S.activeZone) return ZONE_BY_ID[S.activeZone].cam;
  return OVERVIEW_CAM;
}

/* ---------------- actions ---------------- */
function setView(v: View, zone?: ZoneId | null, animate = true) {
  if (v === 'overview') {
    S.activeZone = null; S.explodeTarget = 0;
  } else if (v === 'detail') {
    const z = zone ?? S.activeZone ?? S.hoveredZone ?? S.focusZone;
    S.activeZone = z; S.focusZone = z; S.explodeTarget = 0;
  } else {
    if (zone !== undefined) S.activeZone = zone;
    S.explodeTarget = 1;
  }
  S.view = v;
  S.exploded = S.explodeTarget > 0.5;
  if (animate) glideTo(scopePose());
}
function toggleExplode() {
  if (S.view === 'explode') setView(S.activeZone ? 'detail' : 'overview', S.activeZone);
  else setView('explode', S.activeZone);
}
function setEra(e: 'present' | 'past') {
  S.era = e; S.eraTarget = e === 'past' ? 1 : 0;
  hud.showToast(e === 'past' ? 'Quá khứ · Phục dựng — hồi sinh từng lớp: Gạch đất đá → Khung gỗ & đấu củng → Mái ngói' : 'Hiện tại — hiện trạng di tích & địa tầng khảo cổ');
}
function toggleEra() { setEra(S.eraTarget > 0.5 ? 'present' : 'past'); }
function setWeather(w: WeatherId) {
  S.weather = w; weather.set(w); audio.setWeather(w);
  hud.showToast(WEATHER_LABEL[w]);
}
function setCeremony(on: boolean) {
  S.ceremony = on;
  if (on) { audio.bell(undefined, 0.1); hud.showToast('Đại lễ thiết triều — bá quan chầu trên sân rồng'); }
}
async function toggleSound() {
  const on = await audio.toggle();
  if (on) audio.setWeather(S.weather);
  hud.showToast(on ? 'Âm Thanh Thăng Long · bật' : 'Âm thanh · tắt');
}

const hud = new Hud({
  overview: () => setView('overview'),
  detail: (z) => setView(S.view === 'explode' && z ? 'explode' : 'detail', z),
  explode: () => toggleExplode(),
  toggleEra, setEra,
  scrub: (p) => { S.scrubbing = true; S.eraProgress = p; S.eraTarget = p; S.era = p >= 0.5 ? 'past' : 'present'; },
  scrubEnd: () => { S.scrubbing = false; },
  weather: (w) => setWeather(w),
  sound: () => { void toggleSound(); },
  ceremony: () => setCeremony(!S.ceremony),
});

/* ---------------- input ---------------- */
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let mouse: { x: number; y: number } | null = null;
let down: { id: number; x: number; y: number; t: number } | null = null;
let soundUnlocked = false;
const touches = new Set<number>();
function unlockSound() {
  if (soundUnlocked) return;
  soundUnlocked = true;
  void audio.toggle(true).then(() => audio.setWeather(S.weather));
}
function zoneAt(x: number, y: number): ZoneId | null {
  ndc.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(hitboxes, false)[0];
  return hit ? (hit.object.userData.zone as ZoneId) : null;
}
const el = renderer.domElement;
el.addEventListener('pointermove', (e) => {
  S.forcedHover = undefined;
  if (e.pointerType !== 'touch') mouse = { x: e.clientX, y: e.clientY }; // touch has no hover
});
el.addEventListener('pointerleave', () => { mouse = null; });
el.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') { touches.add(e.pointerId); mouse = null; S.forcedHover = undefined; }
  else unlockSound();
  // a second finger means pinch / pan, never a tap
  down = touches.size > 1 ? null : { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
  if (glide.active) { glide.active = false; controls.enabled = true; }
});
el.addEventListener('pointerup', (e) => {
  touches.delete(e.pointerId);
  // mobile browsers only allow audio to start from the release of a touch
  if (e.pointerType === 'touch') unlockSound();
  if (!down || down.id !== e.pointerId) return;
  const slop = e.pointerType === 'touch' ? 12 : 5;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
  const z = moved < slop && performance.now() - down.t < 450 ? zoneAt(e.clientX, e.clientY) : null;
  if (z) {
    audio.click();
    setView(S.view === 'explode' ? 'explode' : 'detail', z);
  }
  down = null;
});
el.addEventListener('pointercancel', (e) => { touches.delete(e.pointerId); down = null; });
window.addEventListener('keydown', (e) => {
  if ((e.target as HTMLElement)?.tagName === 'INPUT' && e.code !== 'Space') return;
  switch (e.code) {
    case 'Digit1': setView('overview'); break;
    case 'Digit2': setView('detail'); break;
    case 'Digit3': { const ws: WeatherId[] = ['autumn', 'night', 'drizzle']; setWeather(ws[(ws.indexOf(S.weather) + 1) % 3]); break; }
    case 'Digit4': toggleExplode(); break;
    case 'Space': e.preventDefault(); toggleEra(); break;
    case 'KeyM': void toggleSound(); soundUnlocked = true; break;
    case 'KeyC': setCeremony(!S.ceremony); break;
    case 'Escape': setView('overview'); break;
    case 'ArrowRight': case 'ArrowLeft': {
      const i = ZONE_IDS.indexOf(S.activeZone ?? S.focusZone);
      const n = ZONE_IDS[(i + (e.code === 'ArrowRight' ? 1 : ZONE_IDS.length - 1)) % ZONE_IDS.length];
      setView(S.view === 'explode' ? 'explode' : 'detail', n);
      break;
    }
  }
});
window.addEventListener('resize', () => {
  const w = window.innerWidth, h = window.innerHeight;
  fitFov();
  renderer.setSize(w, h); composer.setSize(w, h); bloom.setSize(w / 2, h / 2);
});

function pickZone(): ZoneId | null {
  if (S.forcedHover !== undefined) return S.forcedHover;
  if (!mouse) return null;
  if (down) return S.hoveredZone;
  return zoneAt(mouse.x, mouse.y);
}

/* ---------------- per-frame simulation ---------------- */
const tmpV = new THREE.Vector3();
const flagBase = new Map<THREE.Mesh, Float32Array>();
for (const f of [...ctx.flags.present, ...ctx.flags.past]) flagBase.set(f, (f.geometry.getAttribute('position').array as Float32Array).slice());

function project(v: THREE.Vector3) {
  tmpV.copy(v).project(camera);
  return { x: (tmpV.x * 0.5 + 0.5) * window.innerWidth, y: (-tmpV.y * 0.5 + 0.5) * window.innerHeight, onScreen: tmpV.z < 1 && Math.abs(tmpV.x) < 1.05 && Math.abs(tmpV.y) < 1.05 };
}

function step(dt: number) {
  dt = Math.min(dt, 0.25);
  S.time += dt;
  uTime.value = S.time;

  // era progression (staged resurrection ~7s)
  if (!S.scrubbing) {
    const rate = dt / 7;
    if (S.eraProgress < S.eraTarget) S.eraProgress = Math.min(S.eraTarget, S.eraProgress + rate);
    else if (S.eraProgress > S.eraTarget) S.eraProgress = Math.max(S.eraTarget, S.eraProgress - rate * 1.3);
  }
  // explode progression
  const er = dt / 1.3;
  if (S.explodeProgress < S.explodeTarget) S.explodeProgress = Math.min(S.explodeTarget, S.explodeProgress + er);
  else if (S.explodeProgress > S.explodeTarget) S.explodeProgress = Math.max(S.explodeTarget, S.explodeProgress - er);
  S.exploded = S.explodeTarget > 0.5;
  const kz = 1 - Math.exp(-dt * 4);
  for (const z of ZONE_IDS) {
    const tgt = S.activeZone === null || S.activeZone === z ? 1 : 0;
    zoneW[z] += (tgt - zoneW[z]) * kz;
    if (Math.abs(tgt - zoneW[z]) < 1e-3) zoneW[z] = tgt;
  }
  const exE = smooth(S.explodeProgress);
  const exMap = {} as Record<ZoneId, number>;
  for (const z of ZONE_IDS) exMap[z] = exE * zoneW[z];
  ctx.parts.update(S.eraProgress, exMap);

  // ceremony
  S.ceremonyP += ((S.ceremony ? 1 : 0) - S.ceremonyP) * (1 - Math.exp(-dt * 2));
  for (const c of ctx.ceremony) { c.visible = S.ceremonyP > 0.02; c.scale.set(1, Math.max(0.001, S.ceremonyP), 1); }

  // climate
  const cl = weather.update(dt, S.time, camera, controls.target);
  renderer.toneMappingExposure = cl.exposure;
  bloom.strength = cl.bloom;
  bloom.threshold = 0.92;
  applyWet(wet, cl.wet);
  const flick = 0.92 + 0.08 * Math.sin(S.time * 7.3) * Math.sin(S.time * 3.1 + 1.3);
  m.lantern.emissiveIntensity = cl.lantern * (1 + 0.35 * S.ceremonyP) * flick;
  m.lattice.emissiveIntensity = cl.interior * (0.35 + 0.65 * S.eraProgress);
  weather.lamps.forEach((L, i) => { L.intensity = cl.lampLight * (0.45 + 0.55 * S.eraProgress) * (1 + 0.3 * S.ceremonyP) * (0.94 + 0.06 * Math.sin(S.time * 5 + i)); });
  const wu = water.uniforms;
  wu.uTime.value = S.time;
  wu.uDeep.value.copy(cl.waterDeep); wu.uShallow.value.copy(cl.waterShallow); wu.uSky.value.copy(cl.waterSky);
  wu.uSunDir.value.copy(cl.sunPos).normalize(); wu.uSunCol.value.copy(cl.sunColor).multiplyScalar(Math.min(1, cl.sunIntensity / 3));
  wu.uRain.value = cl.rain; wu.uLantern.value = cl.lantern * 0.3;
  const fog = scene.fog as THREE.FogExp2; wu.uFogColor.value.copy(fog.color); wu.uFogDensity.value = fog.density;

  // flags: wave + era swap
  const past = S.eraProgress >= 0.5;
  for (const f of ctx.flags.present) f.visible = !past;
  for (const f of ctx.flags.past) f.visible = past;
  for (const [f, base] of flagBase) {
    if (!f.visible) continue;
    const pa = f.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = pa.array as Float32Array;
    const wind = S.weather === 'drizzle' ? 0.6 : 1;
    for (let i = 0; i < pa.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1];
      arr[i * 3 + 2] = Math.sin(x * 4.2 - S.time * 4.5 * wind + y * 0.8) * 0.07 * x + Math.sin(x * 9 - S.time * 7) * 0.012 * x;
      arr[i * 3 + 1] = y - x * x * 0.03;
    }
    pa.needsUpdate = true;
    f.geometry.computeVertexNormals();
  }

  // camera
  stepGlide(dt);
  if (!glide.active) controls.update(dt);

  // hover
  const hz = pickZone();
  if (hz !== S.hoveredZone) {
    S.hoveredZone = hz;
    if (hz) audio.hover();
    renderer.domElement.classList.toggle('hovering', !!hz);
  }
  for (const [z, r] of rims) {
    const tgt = z === S.hoveredZone ? 1 : z === S.activeZone && S.view !== 'overview' ? 0.3 : 0;
    r.o += (tgt - r.o) * (1 - Math.exp(-dt * 8));
    const pulse = 0.85 + 0.15 * Math.sin(S.time * 3);
    r.mats[0].opacity = r.o * 0.55 * pulse;
    r.mats[1].opacity = r.o * 0.22 * pulse;
    r.group.visible = r.o > 0.01;
    r.group.position.y = z === 'khaoco' ? 0 : 0;
  }
  if (S.hoveredZone) {
    if (mouse && S.forcedHover === undefined) hud.showTag(S.hoveredZone, mouse.x, mouse.y, S.hoveredZone === S.activeZone);
    else {
      const c = ctx.zoneCenters[S.hoveredZone];
      const p = project(tmpV.set(c.x, 3, c.z).clone());
      hud.showTag(S.hoveredZone, p.x, p.y, S.hoveredZone === S.activeZone);
    }
  } else hud.showTag(null, 0, 0, false);

  // explode guides
  for (const z of ZONES) {
    const g = guides.get(z.id)!;
    const w = exE * zoneW[z.id];
    g.group.visible = w > 0.01;
    if (!g.group.visible) continue;
    g.datums.forEach((d, i) => {
      if (z.id === 'khaoco') d.position.y = STRATA[i].top + (4 - i) * 1.25 * w + 0.02;
      else d.position.y = 0.06 + i * (EXPLODE_SPACING[z.id] * w + 1.6 * w);
    });
  }
  guideMat.opacity = 0.85 * exE; datumMat.opacity = 0.55 * exE;

  // callouts
  const defs = S.explodeProgress > 0.05 ? (S.activeZone ? ZONE_BY_ID[S.activeZone].callouts : OVERVIEW_CALLOUTS) : null;
  if (defs) {
    scene.updateMatrixWorld();
    const anchors = defs.map((d) => {
      const a = ctx.anchors.get(d.anchor);
      if (!a) return null;
      a.getWorldPosition(tmpV);
      const p = project(tmpV);
      return { ...p, visible: true };
    });
    hud.layoutCallouts(defs, anchors, smooth((S.explodeProgress - 0.35) / 0.5), S.eraProgress);
  } else hud.layoutCallouts(null, [], 0, S.eraProgress);

  audio.update();
}

let lastCalls = 0, lastTris = 0;
function render() {
  renderer.info.reset();
  composer.render();
  lastCalls = renderer.info.render.calls;
  lastTris = renderer.info.render.triangles;
  hud.setTelemetry({ view: S.view, zone: S.activeZone, era: S.era, eraP: S.eraProgress, weather: S.weather, fps: S.fps, tris: lastTris, calls: lastCalls, sound: audio.enabled, explode: S.explodeProgress, ceremony: S.ceremony });
}

/* ---------------- main loop ---------------- */
let last = performance.now();
let fpsAcc = 0, fpsN = 0;
function loop(now: number) {
  requestAnimationFrame(loop);
  const dt = (now - last) / 1000;
  last = now;
  fpsAcc += dt; fpsN++;
  if (fpsAcc >= 0.5) { S.fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; }
  if (S.manual) return;
  step(dt);
  render();
}

/* ---------------- deterministic automation hooks ---------------- */
interface StateOpts {
  era?: 'present' | 'past'; eraProgress?: number; view?: View; activeZone?: string | null; hoveredZone?: string | null;
  weather?: WeatherId; exploded?: boolean; explodeProgress?: number; ceremony?: boolean; time?: number; autoOrbit?: boolean;
}
const isZone = (z: unknown): z is ZoneId => typeof z === 'string' && (ZONE_IDS as string[]).includes(z);
function metrics() {
  return {
    fps: Math.round(S.fps * 10) / 10,
    triangles: lastTris, drawCalls: lastCalls,
    era: S.era, eraProgress: Math.round(S.eraProgress * 1000) / 1000,
    view: S.view, activeZone: S.activeZone, hoveredZone: S.hoveredZone,
    weather: S.weather, exploded: S.exploded, explodeProgress: Math.round(S.explodeProgress * 1000) / 1000,
    calloutCount: hud.layout.count, calloutOverlaps: hud.layout.overlaps, calloutOutOfBounds: hud.layout.outOfBounds,
    calloutHudOverlaps: hud.layout.hudOverlaps,
    assemblies: ctx.parts.count(), leafCards: trees.leafCount, ceremony: S.ceremony,
    audio: { enabled: audio.enabled, rms: Math.round(audio.rms * 1000) / 1000, peak: Math.round(audio.peak * 1000) / 1000 },
  };
}
const W = window as any;
W.__setDioramaState = (o: StateOpts = {}) => {
  if (o.time !== undefined) S.time = o.time;
  if (o.weather) setWeather(o.weather);
  if (o.era) setEra(o.era);
  if (o.eraProgress !== undefined) {
    S.eraProgress = clamp(o.eraProgress);
    if (!o.era) { S.eraTarget = S.eraProgress; S.era = S.eraProgress >= 0.5 ? 'past' : 'present'; }
  }
  if (o.activeZone !== undefined) S.activeZone = isZone(o.activeZone) ? o.activeZone : null;
  if (o.view) setView(o.view, o.view === 'overview' ? null : S.activeZone);
  if (o.exploded !== undefined) { S.explodeTarget = o.exploded ? 1 : 0; S.exploded = o.exploded; }
  if (o.explodeProgress !== undefined) {
    S.explodeProgress = clamp(o.explodeProgress);
    if (o.exploded === undefined && !o.view) S.explodeTarget = S.explodeProgress;
  }
  if (o.hoveredZone !== undefined) S.forcedHover = isZone(o.hoveredZone) ? o.hoveredZone : null;
  if (o.ceremony !== undefined) setCeremony(o.ceremony);
  if (o.autoOrbit !== undefined) controls.autoRotate = o.autoOrbit;
  return metrics();
};
W.__advanceSimulation = (dt: number) => {
  S.manual = true;
  let left = Math.max(0, dt);
  while (left > 1e-6) { const h = Math.min(1 / 30, left); step(h); left -= h; }
  if (dt <= 0) step(0);
  render();
  return metrics();
};
W.__setCameraPose = (pos: [number, number, number], target: [number, number, number]) => {
  glide.active = false; controls.enabled = true;
  camera.position.set(...pos); controls.target.set(...target);
  camera.lookAt(controls.target);
  controls.update();
  render();
  return metrics();
};
W.__getDioramaMetrics = () => metrics();
W.__releaseManual = () => { S.manual = false; last = performance.now(); };
W.__zoneBounds = () => {
  scene.updateMatrixWorld();
  const out: Record<string, number[]> = {};
  for (const z of ZONES) {
    const b = new THREE.Box3();
    for (const p of ctx.parts.parts) if (p.zone === z.id) b.expandByObject(p.obj);
    out[z.id] = [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].map((v) => Math.round(v * 10) / 10);
  }
  return out;
};

/* ---------------- start ---------------- */
step(0);
render();
requestAnimationFrame((t) => { last = t; loop(t); });
loading.style.opacity = '0';
setTimeout(() => loading.remove(), 700);
W.__dioramaReady = true;
