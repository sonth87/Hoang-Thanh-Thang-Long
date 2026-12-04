import * as THREE from 'three';

/* Custom GLSL courtyard water / ancient canal (Mạch nước cổ).
 * All pow() calls guard their base with max(x, 1e-5); highlights are clamped
 * well below the bloom threshold so the surface never whites out. */
export function makeWaterMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(0x0f2a2a) },
      uShallow: { value: new THREE.Color(0x3d6a5e) },
      uSky: { value: new THREE.Color(0xc89a6a) },
      uSunDir: { value: new THREE.Vector3(-0.6, 0.4, 0.5).normalize() },
      uSunCol: { value: new THREE.Color(1, 0.7, 0.4) },
      uRain: { value: 0 },
      uLantern: { value: 0.2 },
      uFogColor: { value: new THREE.Color(0x000000) },
      uFogDensity: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      varying float vFogDepth;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        vec4 mv = viewMatrix * wp;
        vFogDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uSky;
      uniform vec3 uSunDir; uniform vec3 uSunCol; uniform float uRain; uniform float uLantern;
      uniform vec3 uFogColor; uniform float uFogDensity;
      varying vec3 vWorld; varying float vFogDepth;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),u.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x), u.y); }
      float h(vec2 p){
        float t = uTime;
        float v = sin(p.x*2.1 + t*1.1)*0.25 + sin(p.y*2.7 - t*0.9)*0.22 + sin((p.x+p.y)*3.7 + t*1.7)*0.12;
        v += noise(p*3.0 + vec2(t*0.35, -t*0.2))*0.5 + noise(p*7.0 - vec2(t*0.5, t*0.3))*0.22;
        // rain-drop ripples
        if (uRain > 0.01) {
          vec2 cell = floor(p*1.6); vec2 fp = fract(p*1.6) - 0.5;
          float ph = hash(cell);
          float tt = fract(t*0.9 + ph);
          float d = length(fp + (vec2(hash(cell+3.1), hash(cell+7.7))-0.5)*0.5);
          v += uRain * sin(d*40.0 - tt*18.0) * max(0.0, 1.0 - tt) * max(0.0, 0.5 - d) * 0.9;
        }
        return v;
      }
      void main(){
        vec2 p = vWorld.xz;
        float e = 0.04;
        float hx = h(p + vec2(e,0.0)) - h(p - vec2(e,0.0));
        float hz = h(p + vec2(0.0,e)) - h(p - vec2(0.0,e));
        vec3 n = normalize(vec3(-hx*0.45/e*0.1, 1.0, -hz*0.45/e*0.1));
        vec3 V = normalize(cameraPosition - vWorld);
        float ndv = clamp(dot(n, V), 0.0, 1.0);
        float fres = 0.04 + 0.96 * pow(max(1.0 - ndv, 1e-5), 5.0);
        vec3 base = mix(uDeep, uShallow, 0.35 + 0.25*noise(p*0.6));
        vec3 R = reflect(-V, n);
        vec3 refl = uSky * (0.55 + 0.45*clamp(R.y, 0.0, 1.0));
        vec3 Hh = normalize(normalize(uSunDir) + V);
        float spec = pow(max(dot(n, Hh), 1e-5), 160.0);
        vec3 col = mix(base, refl, clamp(fres, 0.0, 1.0));
        col += uSunCol * min(spec * 0.9, 0.55);
        // warm lantern shimmer streaks
        col += vec3(1.0, 0.55, 0.2) * uLantern * 0.06 * (0.5 + 0.5*sin(p.x*6.0 + uTime*2.0 + n.x*30.0));
        float fogF = 1.0 - exp(-uFogDensity*uFogDensity*vFogDepth*vFogDepth);
        col = mix(col, uFogColor, clamp(fogF, 0.0, 1.0));
        gl_FragColor = vec4(min(col, vec3(0.86)), 0.94);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: true,
  });
}
