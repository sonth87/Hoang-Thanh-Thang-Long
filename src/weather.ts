import { isTouch } from './device';
import * as THREE from 'three';
import { mulberry32 } from './kit';

export type WeatherId = 'autumn' | 'night' | 'drizzle';
export const WEATHER_LABEL: Record<WeatherId, string> = {
  autumn: 'Thu Vàng Thăng Long',
  night: 'Đêm Trăng Cổ Thành',
  drizzle: 'Mưa Phùn Hà Nội',
};

interface Climate {
  sunColor: THREE.Color; sunIntensity: number; sunPos: THREE.Vector3;
  hemiSky: THREE.Color; hemiGround: THREE.Color; hemiIntensity: number;
  fogColor: THREE.Color; fogDensity: number;
  skyTop: THREE.Color; skyMid: THREE.Color; skyHorizon: THREE.Color;
  stars: number; disc: number; discColor: THREE.Color; discSize: number;
  exposure: number; lantern: number; lampLight: number;
  mist: number; mistColor: THREE.Color; rain: number; wet: number;
  waterDeep: THREE.Color; waterShallow: THREE.Color; waterSky: THREE.Color;
  bloom: number; env: number; interior: number;
}

const C = (h: number) => new THREE.Color(h);
const PRESETS: Record<WeatherId, Climate> = {
  autumn: {
    sunColor: C(0xffb877), sunIntensity: 3.2, sunPos: new THREE.Vector3(-48, 24, -14),
    hemiSky: C(0xffd7a8), hemiGround: C(0x5a4030), hemiIntensity: 0.8,
    fogColor: C(0x6e5040), fogDensity: 0.0021,
    skyTop: C(0x2c3a5c), skyMid: C(0xc77d4a), skyHorizon: C(0xf0b072),
    stars: 0, disc: 0.85, discColor: C(0xffc27a), discSize: 0.035,
    exposure: 1.12, lantern: 0.9, lampLight: 0.6,
    mist: 0.08, mistColor: C(0xffd2a0), rain: 0, wet: 0,
    waterDeep: C(0x16302c), waterShallow: C(0x4b6c55), waterSky: C(0xd39a64),
    bloom: 0.22, env: 0.55, interior: 0.25,
  },
  night: {
    sunColor: C(0xa9c0ff), sunIntensity: 1.7, sunPos: new THREE.Vector3(-34, 44, -6),
    hemiSky: C(0x5266a8), hemiGround: C(0x1c1824), hemiIntensity: 0.75,
    fogColor: C(0x141a34), fogDensity: 0.0029,
    skyTop: C(0x050818), skyMid: C(0x101a3c), skyHorizon: C(0x26305a),
    stars: 1, disc: 0.8, discColor: C(0xdfe8ff), discSize: 0.022,
    exposure: 1.3, lantern: 3.4, lampLight: 7.5,
    mist: 0.34, mistColor: C(0x8ea0d0), rain: 0, wet: 0.15,
    waterDeep: C(0x060a18), waterShallow: C(0x17223e), waterSky: C(0x3a4a7a),
    bloom: 0.42, env: 0.35, interior: 1.6,
  },
  drizzle: {
    sunColor: C(0xd9dde6), sunIntensity: 1.1, sunPos: new THREE.Vector3(-18, 50, 22),
    hemiSky: C(0xa9b2ba), hemiGround: C(0x3a3630), hemiIntensity: 0.85,
    fogColor: C(0x6c7378), fogDensity: 0.0036,
    skyTop: C(0x5d656e), skyMid: C(0x8a9096), skyHorizon: C(0xa4a8aa),
    stars: 0, disc: 0, discColor: C(0xffffff), discSize: 0.03,
    exposure: 1.0, lantern: 2.2, lampLight: 3.2,
    mist: 0.3, mistColor: C(0xd8dde2), rain: 1, wet: 1,
    waterDeep: C(0x1d2a2c), waterShallow: C(0x47585a), waterSky: C(0x9aa2a8),
    bloom: 0.26, env: 0.75, interior: 1.0,
  },
};

function cloneClimate(c: Climate): Climate {
  const o: any = {};
  for (const [k, v] of Object.entries(c)) o[k] = (v as any).clone ? (v as any).clone() : v;
  return o;
}
function lerpClimate(cur: Climate, tgt: Climate, k: number) {
  for (const key of Object.keys(cur) as (keyof Climate)[]) {
    const a = cur[key] as any, b = tgt[key] as any;
    if (typeof a === 'number') (cur as any)[key] = a + (b - a) * k;
    else if (a.isColor) a.lerp(b, k);
    else if (a.isVector3) a.lerp(b, k);
  }
}

export function makeSkyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uDisc: { value: 0 }, uDiscCol: { value: new THREE.Color() }, uDiscSize: { value: 0.03 },
      uStars: { value: 0 }, uTime: { value: 0 },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
    fragmentShader: `
      uniform vec3 uTop, uMid, uHor, uSunDir, uDiscCol; uniform float uDisc, uDiscSize, uStars, uTime;
      varying vec3 vDir;
      float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = mix(uHor, uMid, smoothstep(-0.05, 0.22, h));
        col = mix(col, uTop, smoothstep(0.2, 0.85, h));
        col *= mix(0.55, 1.0, smoothstep(-0.35, 0.0, h)); // darken below horizon toward museum floor
        vec3 sd = normalize(uSunDir);
        float c = max(dot(d, sd), 0.0);
        float glow = pow(max(c, 1e-5), 24.0) * 0.35 + pow(max(c, 1e-5), 4.0) * 0.08;
        float disc = smoothstep(1.0 - uDiscSize * 0.06, 1.0 - uDiscSize * 0.04, c);
        col += uDiscCol * (glow * uDisc + disc * uDisc * 0.55);
        if (uStars > 0.01 && h > 0.0) {
          vec3 g = floor(d * 260.0);
          float s = hash(g);
          float tw = 0.6 + 0.4 * sin(uTime * 2.0 + s * 40.0);
          col += vec3(0.75, 0.8, 1.0) * step(0.9975, s) * tw * uStars * smoothstep(0.02, 0.3, h) * 0.6;
        }
        gl_FragColor = vec4(min(col, vec3(0.86)), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

export class WeatherSystem {
  current: WeatherId = 'autumn';
  cur: Climate = cloneClimate(PRESETS.autumn);
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  sky: THREE.Mesh;
  skyMat: THREE.ShaderMaterial;
  rain: THREE.LineSegments;
  rainMat: THREE.ShaderMaterial;
  mist: THREE.Sprite[] = [];
  lamps: THREE.PointLight[] = [];
  envMaps: Partial<Record<WeatherId, THREE.Texture>> = {};

  constructor(private scene: THREE.Scene, private renderer: THREE.WebGLRenderer, mistTex: THREE.Texture, lampPts: THREE.Vector3[]) {
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.6);
    scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    const shadowSize = isTouch ? 2048 : 4096;
    this.sun.shadow.mapSize.set(shadowSize, shadowSize);
    const sc = this.sun.shadow.camera;
    sc.left = -40; sc.right = 40; sc.top = 40; sc.bottom = -40; sc.near = 5; sc.far = 400;
    this.sun.shadow.bias = -0.00025;
    this.sun.shadow.normalBias = 0.035;
    this.sun.shadow.radius = 2.5;
    scene.add(this.sun, this.sun.target);
    this.sun.target.position.set(0, 0, 0);

    this.skyMat = makeSkyMaterial();
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), this.skyMat);
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -1;
    scene.add(this.sky);

    /* rain: GPU-animated silver streaks */
    const N = 7000;
    const pos = new Float32Array(N * 2 * 3), seed = new Float32Array(N * 2 * 2);
    const r = mulberry32(99);
    for (let i = 0; i < N; i++) {
      const x = (r() - 0.5) * 90, y = r() * 32, z = (r() - 0.5) * 90, sp = 0.7 + r() * 0.6;
      for (let e = 0; e < 2; e++) {
        pos.set([x, y, z], (i * 2 + e) * 3);
        seed.set([e, sp], (i * 2 + e) * 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 2));
    this.rainMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uAmt: { value: 0 }, uCol: { value: new THREE.Color(0xb8c4d0) } },
      vertexShader: `attribute vec2 aSeed; uniform float uTime; varying float vA; varying float vE;
        void main(){
          vec3 p = position;
          float H = 32.0;
          float y = mod(p.y - uTime * 11.0 * aSeed.y, H) - 4.0;
          p.y = y + aSeed.x * 0.32;
          p.x += aSeed.x * 0.08 + y * 0.02;
          vA = smoothstep(-4.0, 0.5, y) * (1.0 - smoothstep(22.0, 28.0, y));
          vE = aSeed.x;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `uniform float uAmt; uniform vec3 uCol; varying float vA; varying float vE;
        void main(){ gl_FragColor = vec4(uCol * 0.15 * uAmt * vA * (0.35 + 0.65 * vE), 1.0); }`,
    });
    this.rain = new THREE.LineSegments(g, this.rainMat);
    this.rain.frustumCulled = false;
    scene.add(this.rain);

    /* mist wisps */
    for (let i = 0; i < 40; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, transparent: true, depthWrite: false, opacity: 0, color: 0xffffff, fog: true }));
      s.position.set(-14 + (r() - 0.5) * 84, 0.6 + r() * 3.2, 24 + (r() - 0.5) * 136);
      s.scale.set(18 + r() * 14, 3 + r() * 2.5, 1);
      s.userData.speed = 0.15 + r() * 0.25;
      s.userData.base = s.position.clone();
      s.userData.k = 0.6 + r() * 0.4;
      this.mist.push(s);
      scene.add(s);
    }

    /* warm lantern point lights (limited count) */
    for (const p of lampPts.slice(0, 8)) {
      const L = new THREE.PointLight(0xff9a4a, 0, 9, 1.8);
      L.position.copy(p);
      this.lamps.push(L);
      scene.add(L);
    }
    scene.fog = new THREE.FogExp2(0x000000, 0.004);
    this.buildEnvMaps();
  }

  private buildEnvMaps() {
    const pm = new THREE.PMREMGenerator(this.renderer);
    const sc = new THREE.Scene();
    const mat = makeSkyMaterial();
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), mat);
    sc.add(mesh);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(48, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1a140f }));
    floor.position.y = -2; sc.add(floor);
    for (const id of Object.keys(PRESETS) as WeatherId[]) {
      const c = PRESETS[id];
      this.applySky(mat, c);
      this.envMaps[id] = pm.fromScene(sc, 0.03, 0.1, 200).texture;
    }
    pm.dispose();
    mat.dispose();
  }

  private applySky(mat: THREE.ShaderMaterial, c: Climate) {
    const u = mat.uniforms;
    u.uTop.value.copy(c.skyTop); u.uMid.value.copy(c.skyMid); u.uHor.value.copy(c.skyHorizon);
    u.uSunDir.value.copy(c.sunPos).normalize();
    u.uDisc.value = c.disc; u.uDiscCol.value.copy(c.discColor); u.uDiscSize.value = c.discSize;
    u.uStars.value = c.stars;
  }

  set(id: WeatherId, instant = false) {
    this.current = id;
    this.scene.environment = this.envMaps[id] ?? null;
    if (instant) this.cur = cloneClimate(PRESETS[id]);
  }

  /** advance climate blend; returns the live climate */
  private focus = new THREE.Vector3();
  private sunDir = new THREE.Vector3();
  update(dt: number, time: number, cam: THREE.Camera, focus?: THREE.Vector3) {
    const k = 1 - Math.exp(-dt * 2.2);
    lerpClimate(this.cur, PRESETS[this.current], k);
    const c = this.cur;
    this.sun.color.copy(c.sunColor);
    this.sun.intensity = c.sunIntensity;
    // shadow frustum follows the viewed area; its size tracks the viewing distance
    if (focus) this.focus.copy(focus);
    const dist = cam.position.distanceTo(this.focus);
    const half = Math.min(95, Math.max(16, dist * 0.62));
    const sc = this.sun.shadow.camera;
    if (Math.abs(sc.right - half) > 0.5) { sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.updateProjectionMatrix(); }
    this.sunDir.copy(c.sunPos).normalize();
    this.sun.position.copy(this.focus).addScaledVector(this.sunDir, 180);
    this.sun.target.position.copy(this.focus);
    this.sun.target.updateMatrixWorld();
    this.rain.position.set(this.focus.x, 0, this.focus.z);
    this.hemi.color.copy(c.hemiSky); this.hemi.groundColor.copy(c.hemiGround); this.hemi.intensity = c.hemiIntensity;
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.copy(c.fogColor); fog.density = c.fogDensity;
    this.applySky(this.skyMat, c);
    this.skyMat.uniforms.uTime.value = time;
    this.sky.position.copy(cam.position);
    this.scene.environmentIntensity = c.env;
    this.rainMat.uniforms.uTime.value = time;
    this.rainMat.uniforms.uAmt.value = c.rain;
    this.rain.visible = c.rain > 0.01;
    for (const s of this.mist) {
      const b = s.userData.base as THREE.Vector3;
      s.position.x = b.x + Math.sin(time * 0.05 * s.userData.speed * 6 + b.z) * 3 + ((time * s.userData.speed) % 20) - 10;
      const mat = s.material as THREE.SpriteMaterial;
      mat.opacity = c.mist * 0.55 * s.userData.k;
      mat.color.copy(c.mistColor);
      s.visible = mat.opacity > 0.005;
    }
    return c;
  }
}
export type { Climate };
