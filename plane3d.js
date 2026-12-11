/* =========================================================
   AIR INDIA (concept) — the key visual as a live, real-time 3D scene.
   Scroll drives the take-off: the roll down runway 23, rotation and lift-off, gear up,
   then the climb into the golden hour (the same view as the Blender render).
   Drag (or the left and right arrow keys) to look around.
   Loaded on demand by script.js: mount() returns a function that tears it all down.
   three.js 0.170 through the import map in index.html. Model and textures: assets/work/plane/.
   ========================================================= */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";

const ASSETS = new URL("assets/work/plane/", import.meta.url).href;
const DRACO = "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/gltf/";

const D2R = Math.PI / 180;
const SUN_AZ = 40, SUN_EL = 7; // degrees: from the nose towards the port wing; above the horizon (matches sky_rgbm.png)
const SUN_DIR = new THREE.Vector3(
  Math.cos(SUN_EL * D2R) * Math.cos(SUN_AZ * D2R), Math.sin(SUN_EL * D2R), -Math.cos(SUN_EL * D2R) * Math.sin(SUN_AZ * D2R));
const GROUND_Y = -5.6;                              // the runway under the tyres (the aircraft's centre is the origin)
const PIVOT = new THREE.Vector3(-1.0, GROUND_Y, 0); // main-gear contact patch: the aircraft rotates about it
const PERIOD = 6000;                                // every repeating ground pattern divides this (metres)
const THRESHOLD_AT = -96;                           // where the runway starts, relative to the parked aircraft (m)

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ss = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const damp = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));

// the take-off, as a function of scroll progress p (0..1)
function flight(p) {
  return {
    speed: 80 * ss(0.03, 0.5, p) + 14 * ss(0.5, 1, p),                                // m/s
    pitch: 7.2 * ss(0.42, 0.52, p) + 1.8 * ss(0.52, 0.64, p) - 2.4 * ss(0.84, 1, p), // nose up, degrees
    alt: 0.3 * ss(0.44, 0.5, p) + 240 * Math.pow(ss(0.5, 1, p), 1.7),                // metres above the runway
    gear: ss(0.6, 0.73, p),                                                           // 0 down .. 1 up
    flex: ss(0.45, 0.6, p),                                                           // wings bend as they take the weight
    bank: -10 * ss(0.8, 1, p),                                                        // port wing down, towards the camera
    thrust: ss(0, 0.05, p),
  };
}

// the camera path: [p, azimuth° (0 = nose, 90 = port side), elevation°, distance m, focal mm, look-at x, y]
const CAM_KEYS = [
  [0.00, 24, -0.6, 60, 28, 4, -2.0],
  [0.16, 40, -1.4, 66, 34, 1, -1.4],
  [0.34, 62, -1.6, 84, 42, -1, -1.0],
  [0.50, 82, -2.2, 94, 50, -1, -0.4],
  [0.64, 88, -3.5, 104, 58, -1, 0.2],
  [0.80, 78, -6.5, 140, 72, -1, 0.6],
  [1.00, 68, -8.5, 178, 85, -1, 1.0],
];

// monotone cubic interpolation (Fritsch–Carlson), flat at both ends
function makeTrack(keys) {
  const n = keys.length, xs = keys.map((k) => k[0]);
  const tracks = [];
  for (let c = 1; c < keys[0].length; c++) {
    const ys = keys.map((k) => k[c]), d = [], m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
      const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
    }
    tracks.push({ ys, m });
  }
  return (x) => {
    x = clamp01(x);
    let i = 0;
    while (i < n - 2 && x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
    return tracks.map(({ ys, m }) => h00 * ys[i] + h10 * h * m[i] + h01 * ys[i + 1] + h11 * h * m[i + 1]);
  };
}
const camAt = makeTrack(CAM_KEYS);

/* ---------------------------------------------------------------- shaders */

// the golden-hour sky: a float panorama rendered in Blender (sky_rgbm.png), sampled bicubically
const SKY_GLSL = /* glsl */ `
uniform sampler2D uSky;
uniform float uHaze;
vec4 cubicW(float v) {
  vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v;
  vec4 s = n * n * n;
  float x = s.x, y = s.y - 4.0 * s.x, z = s.z - 4.0 * s.y + 6.0 * s.x;
  return vec4(x, y, z, 6.0 - x - y - z) * (1.0 / 6.0);
}
vec3 skyTex(vec2 uv) {
  vec2 size = vec2(512.0, 144.0), inv = 1.0 / size;
  uv = uv * size - 0.5;
  vec2 f = fract(uv);
  uv -= f;
  vec4 xc = cubicW(f.x), yc = cubicW(f.y);
  vec4 c = uv.xxyy + vec2(-0.5, 1.5).xyxy;
  vec4 s = vec4(xc.xz + xc.yw, yc.xz + yc.yw);
  vec4 o = (c + vec4(xc.yw, yc.yw) / s) * inv.xxyy;
  vec3 s0 = texture2D(uSky, o.xz).rgb, s1 = texture2D(uSky, o.yz).rgb, s2 = texture2D(uSky, o.xw).rgb, s3 = texture2D(uSky, o.yw).rgb;
  float sx = s.x / (s.x + s.y), sy = s.z / (s.z + s.w);
  return mix(mix(s3, s2, sx), mix(s1, s0, sx), sy);
}
vec2 skyUV(vec3 d) {
  vec2 h = d.xz;
  if (dot(h, h) < 1e-10) h = vec2(1.0, 0.0);
  float u = fract(0.75 - atan(-h.y, h.x) / 6.28318531);
  float v = (0.5 - asin(clamp(d.y, -1.0, 1.0)) / 3.14159265) * (256.0 / 144.0);
  return vec2(u, clamp(v, 0.004, 0.996));
}
vec3 skyBase(vec3 d) { return skyTex(skyUV(d)); }
// what distant ground fades into: the sky just above the horizon, in that direction
vec3 hazeColor(vec3 d) { return skyTex(skyUV(normalize(vec3(d.x, 0.006, d.z)))) * uHaze; }
`;

const NOISE_GLSL = /* glsl */ `
vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy) * 2.0 - 1.0;
}
float gnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(dot(hash22(i), f), dot(hash22(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x),
             mix(dot(hash22(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)), dot(hash22(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), u.x), u.y);
}
// fractal noise in 0..1 (mean 0.5), like Blender's Noise Texture "Factor"
float fbm(vec2 p, int oct, float rough) {
  float a = 1.0, t = 0.0, s = 0.0;
  for (int i = 0; i < 10; i++) {
    if (i >= oct) break;
    s += a * gnoise(p);
    t += a;
    a *= rough;
    p = p * 2.0 + vec2(17.13, 5.71);
  }
  return 0.5 + 0.72 * s / t;
}
`;

const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0);
  gl_Position = p.xyww;
}`;

const SKY_FRAG = /* glsl */ `
uniform vec3 uSunDir, uSunCol, uGroundCol;
uniform float uSunDisc, uCloud, uGround, uSkySat;
varying vec3 vDir;
${SKY_GLSL}
${NOISE_GLSL}
// a thin high cloud layer, projected like the one in the Blender world shader
float clouds(vec3 d) {
  vec3 b = vec3(d.x, -d.z, d.y);                 // Blender axes: x forward, y port, z up
  float zc = max(b.z, 0.015);
  vec2 comb = b.xy / zc;
  vec2 warp = vec2(fbm(comb * 0.35, 2, 0.5), fbm(comb * 0.35 + 31.7, 2, 0.5));
  vec2 w = warp * 1.6 + comb;
  vec2 s = w * vec2(0.9, 1.45);
  float cr = 0.9510565, sr = 0.3090170;           // 18 degrees
  vec2 mp = vec2(cr * s.x - sr * s.y, sr * s.x + cr * s.y) * 0.9;
  mp += 0.35 * vec2(gnoise(mp * 0.7 + 3.1), gnoise(mp * 0.7 + 9.4));
  float n1 = fbm(mp, CLOUD_OCT, 0.62);
  float n2 = fbm(comb * 0.22, 3, 0.5);
  float cov = n2 * 0.55 + n1;
  float c = smoothstep(0.70, 1.0, cov);
  float fade = clamp((b.z - 0.012) / 0.148, 0.0, 1.0);
  return c * fade * uCloud;
}
void main() {
  vec3 d = normalize(vDir);
  vec3 haze = hazeColor(d);
  vec3 col = haze;
  if (d.y > -0.002) {
    vec3 sky = skyBase(d);
    sky = mix(vec3(dot(sky, vec3(0.2126, 0.7152, 0.0722))), sky, uSkySat);
    float c = clouds(d);
    vec3 s = mix(sky, sky * vec3(1.9, 1.55, 1.45), c);
    float disc = smoothstep(0.999984, 0.999990, dot(d, uSunDir));
    s += uSunCol * disc * uSunDisc * (1.0 - 0.85 * c);
    col = mix(haze, s, smoothstep(-0.002, 0.012, d.y));
  }
  if (uGround > 0.5) col = mix(col, uGroundCol, smoothstep(0.0, 0.18, -d.y));
  gl_FragColor = vec4(col, 1.0);
}`;

// the ground: grass, runway 23 (threshold, blast pad, markings), a parallel taxiway, haze and the aircraft's soft shadow
const GROUND_PARS = /* glsl */ `
uniform sampler2D uRunway, uThr, uGrass, uMacro, uDetail;
uniform float uD, uThrX, uSpeed, uShutter, uAO, uFogDensity, uFogFar;
varying vec3 vGW;
${SKY_GLSL}
float ell(vec2 p, vec2 c, vec2 r, float ang) {
  vec2 d = p - c;
  float s = sin(ang), co = cos(ang);
  d = vec2(co * d.x + s * d.y, -s * d.x + co * d.y);
  return 1.0 - smoothstep(0.1, 1.0, length(d / r));
}
float groundAO(vec2 p) {
  float o = 0.5 * ell(p, vec2(-0.5, 0.0), vec2(30.0, 4.6), 0.0);
  o += 0.3 * ell(p, vec2(-4.5, -15.5), vec2(7.0, 14.5), -0.507);
  o += 0.3 * ell(p, vec2(-4.5, 15.5), vec2(7.0, 14.5), 0.507);
  o += 0.55 * ell(p, vec2(2.8, -10.0), vec2(4.2, 2.5), 0.0);
  o += 0.55 * ell(p, vec2(2.8, 10.0), vec2(4.2, 2.5), 0.0);
  o += 0.9 * ell(p, vec2(-1.0, -4.9), vec2(2.0, 1.4), 0.0);
  o += 0.9 * ell(p, vec2(-1.0, 4.9), vec2(2.0, 1.4), 0.0);
  o += 0.8 * ell(p, vec2(21.6, 0.0), vec2(1.3, 0.9), 0.0);
  return 1.0 - clamp(o, 0.0, 0.9) * uAO;
}
`;

const GROUND_MAP = /* glsl */ `
  vec2 gp = vec2(vGW.x + uD, vGW.z);      // ground coordinates: x along the runway (wraps every PERIOD), z across
  float thrX = vGW.x - uThrX;              // metres past the runway threshold
  float az = abs(gp.y);
  vec2 gdx = dFdx(gp), gdy = dFdy(gp);
  vec2 bl = vec2(uSpeed * uShutter, 0.0);  // motion blur along the runway
  vec2 rs = vec2(250.0, 60.0);
  // runway (the tile holds the centre dashes, edge lines, rubber and patches)
  vec2 ruv = vec2(gp.x / 250.0, 0.5 + gp.y / 60.0);
  if (thrX < 75.0 && az < 0.8) ruv.y += 2.2 / 60.0;            // no centre line through the threshold markings
  vec3 rw = textureGrad(uRunway, ruv, (gdx + bl) / rs, gdy / rs).rgb;
  float det = textureGrad(uDetail, gp / 4.0, (gdx + bl) / 4.0, gdy / 4.0).r * 2.0;
  float nearF = 1.0 - smoothstep(60.0, 420.0, length(vGW - cameraPosition));
  rw *= mix(1.0, det, 0.5 * nearF + 0.15);
  if (thrX >= 0.0 && thrX <= 70.0) {
    vec4 tm = texture2D(uThr, vec2(thrX / 70.0, 0.5 - gp.y / 60.0));
    rw = mix(rw, tm.rgb * 0.9, tm.a);
  }
  // blast pad before the threshold: plain asphalt, yellow chevrons pointing at the runway
  vec3 plain = textureGrad(uRunway, vec2(gp.x / 250.0, 0.5 + 9.0 / 60.0), (gdx + bl) / rs, gdy / rs).rgb * mix(1.0, det, 0.5);
  if (thrX < 0.0) {
    float ch = step(fract((-thrX - az * 0.75) / 18.0), 0.16) * step(az, 21.0) * step(-58.0, thrX);
    rw = mix(plain * 1.05, vec3(0.62, 0.47, 0.12), ch * 0.8);
  }
  // grass with mowing stripes and big patches
  vec3 gr = textureGrad(uGrass, gp / 6.0, (gdx + bl) / 6.0, gdy / 6.0).rgb;
  float mac = texture2D(uMacro, gp / 1200.0).r * 2.0;
  float mac2 = texture2D(uMacro, gp / 3000.0 + 0.37).r * 2.0;
  gr *= mac * mix(1.0, mac2, 0.7) * vec3(1.4, 1.36, 1.2);
  float edgeN = texture2D(uMacro, gp / 37.5).r - 0.5;
  float onRw = (1.0 - smoothstep(29.5, 32.5, az + edgeN * 4.0)) * smoothstep(-64.0, -60.0, thrX);
  // a parallel taxiway on the far side, with its yellow centre line
  float tz = abs(gp.y - 190.0);
  float onTw = 1.0 - smoothstep(11.0, 13.0, tz + edgeN * 3.0);
  vec3 tw = mix(plain, vec3(0.62, 0.48, 0.13), (1.0 - smoothstep(0.12, 0.2, tz)) * 0.85);
  vec3 gcol = mix(gr, tw, onTw);
  gcol = mix(gcol, rw, onRw);
  diffuseColor.rgb *= gcol;
  float gRough = mix(0.97, 0.8, max(onRw, onTw));
`;

const GROUND_AO = /* glsl */ `
  float ambientOcclusion = groundAO(vGW.xz);
  reflectedLight.indirectDiffuse *= ambientOcclusion;
  reflectedLight.indirectSpecular *= ambientOcclusion;
  reflectedLight.directDiffuse *= mix(1.0, ambientOcclusion, 0.35);
`;

const FOG_GLSL = /* glsl */ `
  {
    vec3 fv = vGW - cameraPosition;
    float fd = length(fv);
    float fogF = 1.0 - exp(-fd * uFogDensity);
    fogF = max(fogF, smoothstep(uFogFar * 0.5, uFogFar, fd));
    gl_FragColor.rgb = mix(gl_FragColor.rgb, hazeColor(fv / max(fd, 0.001)), fogF);
  }
`;

// distant tree lines (flat strips with a cut-out silhouette)
const TREE_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vGW;
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vGW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const TREE_FRAG = /* glsl */ `
uniform sampler2D uTree;
uniform vec3 uTreeCol;
uniform float uD, uLen, uFogDensity, uFogFar;
varying vec2 vUv;
varying vec3 vGW;
${SKY_GLSL}
void main() {
  vec4 t = texture2D(uTree, vec2((vGW.x + uD) / uLen, vUv.y));
  if (t.a < 0.5) discard;
  vec3 col = uTreeCol * (0.75 + 0.5 * t.g / max(0.001, t.r + t.g + t.b));
  col *= 0.75 + 0.25 * vUv.y;
  ${FOG_GLSL.replace(/gl_FragColor\.rgb/g, "col")}
  gl_FragColor = vec4(col, 1.0);
}`;

// lights as glowing points: sized in metres, never smaller than a couple of pixels
const LAMP_VERT = /* glsl */ `
attribute vec3 aColor;
attribute float aSize;
uniform float uScale, uMinPx, uThrX;
varying vec3 vCol;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vec4 mv = viewMatrix * wp;
  float d = max(-mv.z, 0.1);
  mv.xyz += normalize(-mv.xyz) * min(1.2, d * 0.05);   // nudge towards the camera so the surface it sits on does not cut it
  gl_Position = projectionMatrix * mv;
  float px = aSize * uScale / d;
  float s = clamp(px, uMinPx, 180.0);
  gl_PointSize = (aSize <= 0.0 || wp.x < uThrX) ? 0.0 : s;
  vCol = aColor * clamp(px / s, 0.2, 1.0);
}`;
const LAMP_FRAG = /* glsl */ `
varying vec3 vCol;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(c, c);
  if (r2 > 1.0) discard;
  float a = exp(-r2 * 9.0) + 0.22 * exp(-r2 * 2.5) * (1.0 - r2);
  gl_FragColor = vec4(vCol * a, 1.0);
}`;

// last pass: Blender-style AgX with a contrast look (three.js's own AgX has no look and reads flatter),
// lateral chromatic aberration, vignette (in light, before the curve), sRGB, film grain
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 },
    uExposure: { value: 1.05 }, uPower: { value: 1.3 }, uSat: { value: 1.25 },
    uCA: { value: 0.003 }, uVig: { value: 0.32 }, uGrain: { value: 0.03 },
  },
  vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uRes;
    uniform float uTime, uExposure, uPower, uSat, uCA, uVig, uGrain;
    varying vec2 vUv;
    const mat3 R2020_TO_SRGB = mat3(vec3(1.6605, -0.1246, -0.0182), vec3(-0.5876, 1.1329, -0.1006), vec3(-0.0728, -0.0083, 1.1187));
    const mat3 SRGB_TO_R2020 = mat3(vec3(0.6274, 0.0691, 0.0164), vec3(0.3293, 0.9195, 0.0880), vec3(0.0433, 0.0113, 0.8956));
    const mat3 INSET = mat3(vec3(0.856627153315983, 0.137318972929847, 0.11189821299995), vec3(0.0951212405381588, 0.761241990602591, 0.0767994186031903), vec3(0.0482516061458583, 0.101439036467562, 0.811302368396859));
    const mat3 OUTSET = mat3(vec3(1.1271005818144368, -0.1413297634984383, -0.14132976349843826), vec3(-0.11060664309660323, 1.157823702216272, -0.11060664309660294), vec3(-0.016493938717834573, -0.016493938717834257, 1.2519364065950405));
    vec3 sigmoid(vec3 x) {
      vec3 x2 = x * x, x4 = x2 * x2;
      return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
    }
    vec3 agx(vec3 c) {
      c = INSET * (SRGB_TO_R2020 * c);
      c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0.0, 1.0);
      c = sigmoid(c);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = pow(max(c, 0.0), vec3(uPower));
      c = l + uSat * (c - l);
      c = OUTSET * c;
      c = pow(max(c, 0.0), vec3(2.2));
      return clamp(R2020_TO_SRGB * c, 0.0, 1.0);
    }
    vec3 encode(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(0.41666)) - 0.055, step(0.0031308, c)); }
    float hash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    void main() {
      vec2 d = vUv - 0.5;
      vec2 da = d * vec2(uRes.x / uRes.y, 1.0);
      float r2 = dot(da, da);
      vec2 off = d * r2 * uCA;
      float ex = uExposure * (1.0 - uVig * smoothstep(0.12, 1.05, r2));
      vec3 c = vec3(agx(texture2D(tDiffuse, vUv - off).rgb * ex).r, 0.0, 0.0);
      vec3 mid = agx(texture2D(tDiffuse, vUv).rgb * ex);
      c.g = mid.g;
      c.b = agx(texture2D(tDiffuse, vUv + off).rgb * ex).b;
      c = encode(c);
      float g = hash(vUv * uRes + fract(uTime * 13.7) * 431.0) - 0.5;
      c += g * uGrain * (1.0 - 0.6 * dot(c, vec3(0.2126, 0.7152, 0.0722)));
      gl_FragColor = vec4(c, 1.0);
    }`,
};

/* ---------------------------------------------------------------- helpers */

// sky_rgbm.png: top half RGB, bottom half the shared multiplier (RGBM, range 32) -> a half-float texture
async function loadSky(url) {
  const img = await new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = url;
  });
  const w = img.naturalWidth, h2 = img.naturalHeight, h = h2 >> 1;
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h2;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  cx.drawImage(img, 0, 0);
  const px = cx.getImageData(0, 0, w, h2).data;
  const out = new Uint16Array(w * h * 4), one = THREE.DataUtils.toHalfFloat(1);
  for (let i = 0; i < w * h; i++) {
    const m = (px[(i + w * h) * 4] / 255) * 32 / 255;
    out[i * 4] = THREE.DataUtils.toHalfFloat(px[i * 4] * m);
    out[i * 4 + 1] = THREE.DataUtils.toHalfFloat(px[i * 4 + 1] * m);
    out[i * 4 + 2] = THREE.DataUtils.toHalfFloat(px[i * 4 + 2] * m);
    out[i * 4 + 3] = one;
  }
  const tex = new THREE.DataTexture(out, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function lampPoints(n) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n);
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 800 }, uMinPx: { value: 2.2 }, uThrX: { value: -1e9 } },
    vertexShader: LAMP_VERT, fragmentShader: LAMP_FRAG,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  const set = (i, x, y, z, r, g, b, s) => {
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    col[i * 3] = r; col[i * 3 + 1] = g; col[i * 3 + 2] = b;
    size[i] = s;
  };
  const touch = () => { geo.attributes.position.needsUpdate = true; geo.attributes.aColor.needsUpdate = true; geo.attributes.aSize.needsUpdate = true; };
  return { points, set, touch, mat };
}

/* ---------------------------------------------------------------- mount */

export function mount(root, state = { p: 0 }, opts = {}) {
  const stage = root.querySelector(".p3d__stage");
  const canvas = root.querySelector(".p3d__canvas");
  const q = (s) => root.querySelector(s);
  const ui = { gs: q("[data-p3d-gs]"), alt: q("[data-p3d-alt]"), bar: q(".p3d__bar i"), load: q("[data-p3d-load]") };
  const mobile = matchMedia("(pointer: coarse)").matches || innerWidth < 760;

  let dead = false, failed = false, ready = false, visible = false, running = false, raf = 0;
  let renderer = null, composer = null, envRT = null, draco = null;
  const disposables = [];
  const cleanups = [];

  function destroy() {
    if (dead) return;
    dead = true;
    cancelAnimationFrame(raf);
    cleanups.forEach((f) => { try { f(); } catch (e) { /* already gone */ } });
    try {
      scene?.traverse((o) => {
        o.geometry?.dispose();
        const ms = o.material ? [].concat(o.material) : [];
        ms.forEach((m) => m.dispose());
      });
      disposables.forEach((d) => d?.dispose?.());
      composer?.passes.forEach((ps) => ps.dispose?.());
      envRT?.dispose();
      composer?.renderTarget1?.dispose();
      composer?.renderTarget2?.dispose();
      draco?.dispose();
      renderer?.dispose();
      renderer?.forceContextLoss();
    } catch (e) { /* the page is closing the case anyway */ }
    root.classList.remove("is-ready", "is-loading");
    delete root.p3dInfo;
    delete root.p3dDebug;
  }

  function fail(err) {
    if (failed || dead) return;
    failed = true;
    console.warn("plane3d: showing the still image instead.", err);
    destroy();
    opts.onFail?.(err);
  }

  try {
    // ask for the context ourselves first: no WebGL 2 means a quiet switch to the still image
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, stencil: false, depth: true, powerPreference: "high-performance" });
    if (!gl) throw new Error("WebGL 2 is not available");
    renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false, alpha: false, stencil: false, powerPreference: "high-performance" });
  } catch (e) {
    failed = true;
    opts.onFail?.(e);
    return () => {};
  }
  const maxDpr = mobile ? 1.6 : 2;
  let dpr = Math.min(devicePixelRatio || 1, maxDpr);
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping; // the grade pass does the tone curve
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); fail(new Error("WebGL context lost")); }, { once: true });

  /* ---------- scene ---------- */
  var scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 16 / 10, 0.5, 40000);

  const sunCol = new THREE.Color("#ffc888");
  const sun = new THREE.DirectionalLight(sunCol, 6.5);
  sun.position.copy(SUN_DIR).multiplyScalar(220);
  sun.castShadow = true;
  const sm = mobile ? 2048 : 4096;
  sun.shadow.mapSize.set(sm, sm);
  Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 60, far: 480 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.035;
  scene.add(sun, sun.target);

  // the sky (drawn after the solid things, so the cloud maths only runs where it shows)
  const skyU = {
    uSky: { value: null }, uHaze: { value: 0.5 },
    uSunDir: { value: SUN_DIR.clone() }, uSunCol: { value: sunCol.clone() }, uGroundCol: { value: new THREE.Color(0.07, 0.068, 0.056) },
    uSunDisc: { value: 300 }, uCloud: { value: 0.7 }, uGround: { value: 0 }, uSkySat: { value: 0.88 },
  };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyU, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide,
    depthWrite: false, defines: { CLOUD_OCT: mobile ? 5 : 6 },
  });
  const skyGeo = new THREE.SphereGeometry(1, 48, 24);
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.frustumCulled = false;
  sky.renderOrder = 10;
  scene.add(sky);

  // everything on the ground moves together: down as the aircraft climbs
  const world = new THREE.Group();
  scene.add(world);

  const groundU = {
    uRunway: { value: null }, uThr: { value: null }, uGrass: { value: null }, uMacro: { value: null }, uDetail: { value: null },
    uSky: skyU.uSky, uHaze: skyU.uHaze,
    uD: { value: 0 }, uThrX: { value: THRESHOLD_AT }, uSpeed: { value: 0 }, uShutter: { value: 1 / 90 }, uAO: { value: 1 },
    uFogDensity: { value: 1 / 8500 }, uFogFar: { value: 14500 },
  };
  const groundMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
  groundMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, groundU);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vGW;")
      .replace("#include <fog_vertex>", "#include <fog_vertex>\nvGW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\n" + GROUND_PARS)
      .replace("#include <map_fragment>", GROUND_MAP)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = gRough;")
      .replace("#include <aomap_fragment>", GROUND_AO)
      .replace("#include <fog_fragment>", FOG_GLSL);
  };
  groundMat.customProgramCacheKey = () => "p3d-ground";
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30000, 30000), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = GROUND_Y;
  ground.receiveShadow = true;
  world.add(ground);

  // tree lines: far side, further out, and behind the camera
  const treeU = (col) => ({
    uTree: { value: null }, uTreeCol: { value: new THREE.Color(...col) }, uSky: skyU.uSky, uHaze: skyU.uHaze,
    uD: groundU.uD, uLen: { value: 2000 }, uFogDensity: groundU.uFogDensity, uFogFar: groundU.uFogFar,
  });
  const trees = [[700, 16, [0.055, 0.06, 0.036]], [1900, 34, [0.05, 0.056, 0.04]], [-1300, 24, [0.04, 0.045, 0.034]]].map(([z, h, col]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(24000, h), new THREE.ShaderMaterial({
      uniforms: treeU(col), vertexShader: TREE_VERT, fragmentShader: TREE_FRAG, side: THREE.DoubleSide,
    }));
    m.position.set(0, GROUND_Y + h / 2 - 0.5, z);
    m.frustumCulled = false;
    world.add(m);
    return m;
  });

  // runway edge lights (every 60 m), threshold lights (green) and the approach lights
  const edge = lampPoints(202);
  for (let i = 0, k = 0; i <= 100; i++) for (const s of [-1, 1]) edge.set(k++, (i - 50) * 60, GROUND_Y + 0.35, s * 23.6, 2.6, 2.1, 1.4, 0.5);
  edge.touch();
  world.add(edge.points);
  const thr = new THREE.Group();
  world.add(thr);
  const thrLamps = lampPoints(16 + 25);
  for (let i = 0; i < 16; i++) thrLamps.set(i, 0, GROUND_Y + 0.3, -22.5 + i * 3, 0.15, 3.2, 0.9, 0.45);
  for (let b = 0; b < 5; b++) for (let j = 0; j < 5; j++) thrLamps.set(16 + b * 5 + j, -30 - b * 30, GROUND_Y + 0.9, (j - 2) * 1.1, 3.2, 2.7, 1.9, 0.4);
  thrLamps.touch();
  thr.add(thrLamps.points);

  // the aircraft rig: rotates about the main-gear contact patch
  const rig = new THREE.Group();
  rig.position.copy(PIVOT);
  rig.rotation.order = "YZX";
  scene.add(rig);

  const flexU = { value: 0 };
  const flexY = (z) => { const t = Math.max(Math.abs(z) - 12, 0) / 17.8; return flexU.value * 1.6 * t * t; };
  const addFlex = (mat) => {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uFlex = flexU;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uFlex;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\n{ float ft = max(abs(transformed.z) - 12.0, 0.0) / 17.8; transformed.y += uFlex * 1.6 * ft * ft; }");
    };
    mat.customProgramCacheKey = () => "p3d-flex";
    return mat;
  };

  /* ---------- post ---------- */
  const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: mobile || dpr >= 1.75 ? 2 : 4 });
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.55, 3.2);
  composer.addPass(bloom);
  const finish = new ShaderPass(GradeShader);
  composer.addPass(finish);

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h || dead) return;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(dpr);
    composer.setSize(w, h);
    finish.uniforms.uRes.value.set(w * dpr, h * dpr);
    camera.aspect = w / h;
  }
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  cleanups.push(() => ro.disconnect());
  resize();

  /* ---------- input: hover parallax, drag to orbit, arrow keys ---------- */
  const view = { yaw: 0, pitch: 0, vYaw: 0, hx: 0, hy: 0, sx: 0, sy: 0, drag: null, lastTouch: -1e9, keyYaw: 0 };
  const markTouched = () => { view.lastTouch = performance.now(); root.classList.add("is-touched"); };
  const onDown = (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    view.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), type: e.pointerType };
    view.vYaw = 0;
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* fine */ }
    root.classList.add("is-dragging");
    markTouched();
  };
  const onMove = (e) => {
    const r = stage.getBoundingClientRect();
    if (e.pointerType === "mouse") { view.hx = ((e.clientX - r.left) / r.width) * 2 - 1; view.hy = ((e.clientY - r.top) / r.height) * 2 - 1; }
    const d = view.drag;
    if (!d || e.pointerId !== d.id) return;
    const now = performance.now(), dt = Math.max(1, now - d.t) / 1000;
    const dYaw = (-(e.clientX - d.x) / r.width) * 210;
    view.yaw += dYaw;
    view.vYaw = view.vYaw * 0.5 + (dYaw / dt) * 0.5;
    if (d.type === "mouse") view.pitch = Math.max(-10, Math.min(28, view.pitch + ((e.clientY - d.y) / r.height) * 70));
    d.x = e.clientX; d.y = e.clientY; d.t = now;
    view.lastTouch = now;
  };
  const onUp = (e) => {
    if (!view.drag || e.pointerId !== view.drag.id) return;
    if (performance.now() - view.drag.t > 80) view.vYaw = 0;  // held still before letting go: no fling
    view.drag = null;
    root.classList.remove("is-dragging");
    view.lastTouch = performance.now();
  };
  const onLeave = () => { view.hx = 0; view.hy = 0; };
  const onKey = (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    view.keyYaw += e.key === "ArrowLeft" ? 24 : -24;
    markTouched();
  };
  stage.addEventListener("pointerdown", onDown);
  stage.addEventListener("pointermove", onMove);
  stage.addEventListener("pointerup", onUp);
  stage.addEventListener("pointercancel", onUp);
  stage.addEventListener("pointerleave", onLeave);
  stage.addEventListener("keydown", onKey);
  cleanups.push(() => {
    stage.removeEventListener("pointerdown", onDown);
    stage.removeEventListener("pointermove", onMove);
    stage.removeEventListener("pointerup", onUp);
    stage.removeEventListener("pointercancel", onUp);
    stage.removeEventListener("pointerleave", onLeave);
    stage.removeEventListener("keydown", onKey);
  });

  // render only while the module is on screen
  const io = new IntersectionObserver((entries) => {
    visible = entries.some((en) => en.isIntersecting);
    kick();
  }, { root: opts.scroller || null, rootMargin: "15% 0px" });
  io.observe(root);
  cleanups.push(() => io.disconnect());

  /* ---------- load ---------- */
  root.classList.add("is-loading");
  const manager = new THREE.LoadingManager();
  let loadedN = 0;
  const TOTAL = 14;
  const tick = () => { loadedN++; if (ui.load) ui.load.textContent = String(Math.min(99, Math.round((loadedN / TOTAL) * 100))); };
  const tl = new THREE.TextureLoader(manager);
  const tex = (name, { srgb = false, flip = true, repeat = false } = {}) => tl.loadAsync(ASSETS + name).then((t) => {
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.flipY = flip;
    t.anisotropy = aniso;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.needsUpdate = true;
    disposables.push(t);
    tick();
    return t;
  });
  draco = new DRACOLoader().setDecoderPath(DRACO);
  const gltfLoader = new GLTFLoader(manager).setDRACOLoader(draco);

  const T = {};
  const jobs = [
    gltfLoader.loadAsync(ASSETS + "aircraft.glb").then((g) => { tick(); T.gltf = g; }),
    loadSky(ASSETS + "sky_rgbm.png").then((t) => { tick(); disposables.push(t); T.sky = t; }),
    tex("fus_base.webp", { srgb: true, flip: false }).then((t) => (T.fusBase = t)),
    tex("fus_normal.webp", { flip: false }).then((t) => (T.fusNormal = t)),
    tex("fus_orm.webp", { flip: false }).then((t) => (T.fusOrm = t)),
    tex("fin_base.webp", { srgb: true, flip: false }).then((t) => (T.finBase = t)),
    tex("fin_orm.webp", { flip: false }).then((t) => (T.finOrm = t)),
    tex("wing_normal.webp", { flip: false }).then((t) => (T.wingNormal = t)),
    tex("runway.webp", { srgb: true }).then((t) => { t.wrapS = THREE.RepeatWrapping; T.runway = t; }),
    tex("threshold.webp", { srgb: true }).then((t) => (T.threshold = t)),
    tex("grass.webp", { srgb: true, repeat: true }).then((t) => (T.grass = t)),
    tex("ground_macro.webp", { repeat: true }).then((t) => (T.macro = t)),
    tex("asphalt_detail.webp", { repeat: true }).then((t) => (T.detail = t)),
    tex("treeline.webp", { srgb: true }).then((t) => { t.wrapS = THREE.RepeatWrapping; T.tree = t; }),
  ];

  let model = null, parts = {}, planeLamps = null, lampMeshes = {};
  const taxiCentre = new THREE.Vector3();
  Promise.all(jobs).then(async () => {
    if (dead) return;
    skyU.uSky.value = T.sky;
    groundU.uRunway.value = T.runway; groundU.uThr.value = T.threshold; groundU.uGrass.value = T.grass;
    groundU.uMacro.value = T.macro; groundU.uDetail.value = T.detail;
    trees.forEach((m) => (m.material.uniforms.uTree.value = T.tree));

    // environment light: the same sky (clouds, no sun disc) with warm ground below, prefiltered
    const envScene = new THREE.Scene();
    const envMat = skyMat.clone();
    envMat.uniforms = { ...skyU, uSunDisc: { value: 0 }, uGround: { value: 1 }, uSkySat: { value: 1 } };
    envMat.defines = { CLOUD_OCT: 4 };
    const envSky = new THREE.Mesh(skyGeo, envMat);
    envSky.frustumCulled = false;
    envScene.add(envSky);
    const pm = new THREE.PMREMGenerator(renderer);
    envRT = pm.fromScene(envScene, 0, 0.1, 10);
    pm.dispose();
    envMat.dispose();
    scene.environment = envRT.texture;

    buildAircraft(T.gltf);
    await renderer.compileAsync(scene, camera);
    if (dead) return;
    update(0, performance.now() / 1000, true);
    composer.render(0);
    ready = true;
    root.classList.remove("is-loading");
    root.classList.add("is-ready");
    opts.onReady?.();
    kick();
  }).catch(fail);

  function buildAircraft(gltf) {
    model = gltf.scene;
    const lampCol = {
      LampNavRed: [6, 0.18, 0.08], LampNavGreen: [0.15, 6, 0.9], LampStrobe: [0.5, 0.5, 0.52],
      LampBeacon: [0.5, 0.02, 0.01], LampLanding: [5, 4.6, 3.8],
    };
    const made = new Map();
    const paint = (m, extra = {}) => new THREE.MeshPhysicalMaterial({
      name: m.name, color: m.color, roughness: m.roughness, metalness: m.metalness,
      clearcoat: 0.45, clearcoatRoughness: 0.14, ...extra,
    });
    const convert = (m) => {
      if (made.has(m.name)) return made.get(m.name);
      let out;
      if (lampCol[m.name]) {
        out = new THREE.MeshBasicMaterial({ name: m.name, color: new THREE.Color(...lampCol[m.name]) });
      } else if (m.name === "Fuselage") {
        out = new THREE.MeshPhysicalMaterial({
          name: m.name, map: T.fusBase, normalMap: T.fusNormal, normalScale: new THREE.Vector2(0.85, -0.85),
          aoMap: T.fusOrm, roughnessMap: T.fusOrm, metalnessMap: T.fusOrm, roughness: 1, metalness: 1,
          clearcoat: 0.5, clearcoatRoughness: 0.1,
        });
      } else if (m.name === "Fin") {
        out = new THREE.MeshPhysicalMaterial({
          name: m.name, map: T.finBase, roughnessMap: T.finOrm, metalnessMap: T.finOrm, roughness: 1, metalness: 1,
          clearcoat: 0.5, clearcoatRoughness: 0.1,
        });
      } else if (m.name === "Wing") {
        out = paint(m, { normalMap: T.wingNormal, normalScale: new THREE.Vector2(0.7, -0.7), clearcoat: 0.3 });
      } else if (/^(WhitePaint|GreyPaint|RedPaint|GearDoor)$/.test(m.name)) {
        out = paint(m);
      } else {
        out = m;
      }
      if (!lampCol[m.name]) addFlex(out);
      made.set(m.name, out);
      if (out !== m) m.dispose();
      return out;
    };
    model.traverse((o) => {
      parts[o.name] = o;
      if (!o.isMesh) return;
      o.material = convert(o.material);
      const lamp = !!lampCol[o.material.name];
      o.castShadow = !lamp;
      o.receiveShadow = !lamp;
      if (lamp) lampMeshes[o.name] = o;
    });
    // the wings' shadows bend with them
    const depthFlex = addFlex(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
    ["WingL", "WingR"].forEach((n) => parts[n] && (parts[n].customDepthMaterial = depthFlex));
    disposables.push(depthFlex);
    model.position.copy(PIVOT).negate();
    rig.add(model);

    // glow points for the aircraft's lights, in the model's own frame
    if (parts.TaxiLight?.geometry) { parts.TaxiLight.geometry.computeBoundingBox(); parts.TaxiLight.geometry.boundingBox.getCenter(taxiCentre); }
    planeLamps = lampPoints(10);
    model.add(planeLamps.points);
  }

  // where each aircraft light sits (model frame) and which way the landing lights point
  const LAMPS = {
    navR: [-14.23, 1.69, -29.75], navG: [-14.23, 1.69, 29.75], strL: [-14.73, 1.69, -29.77], strR: [-14.73, 1.69, 29.77],
    strT: [-28.85, 1.51, 0], bcnT: [4.0, 2.98, 0], bcnB: [-2.0, -3.1, 0], landL: [6.02, -1.55, -3.35], landR: [6.02, -1.55, 3.35],
  };
  const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector2(), camDir = new THREE.Vector3(), fwd = new THREE.Vector3();
  const target = new THREE.Vector3();

  /* ---------- per-frame ---------- */
  let ps = clamp01(state.p || 0), D = 0, fanAngle = 0, lastNow = performance.now();
  let lastPhase = -1, lastGs = "", lastAlt = "";
  const sim = { yawDisp: 0 };

  function update(dt, t, first = false) {
    const p = clamp01(state.p || 0);
    ps = first ? p : damp(ps, p, 5, dt);
    const f = flight(ps);

    // the ground moves under the aircraft
    D += f.speed * dt;
    groundU.uD.value = D % PERIOD;
    groundU.uThrX.value = THRESHOLD_AT - D;
    groundU.uSpeed.value = f.speed;
    groundU.uAO.value = 1 - ss(0.2, 14, f.alt);
    world.position.y = -f.alt;
    edge.points.position.x = -(D % 60);
    edge.mat.uniforms.uThrX.value = THRESHOLD_AT - D - 1;
    thr.position.x = THRESHOLD_AT - D;
    thr.visible = THRESHOLD_AT - D > -2500;

    // attitude, with a little runway rumble
    const onGround = 1 - ss(0.2, 3, f.alt);
    const rumble = onGround * (f.speed / 80);
    rig.position.y = PIVOT.y + rumble * 0.012 * (Math.sin(t * 37.1) * 0.6 + Math.sin(t * 23.3 + 1.3) * 0.4);
    rig.rotation.set(
      f.bank * D2R + rumble * 0.0007 * Math.sin(t * 17.9),
      0,
      f.pitch * D2R + rumble * 0.0006 * Math.sin(t * 29.7 + 0.7) + (1 - onGround) * 0.0012 * Math.sin(t * 0.9),
    );
    flexU.value = f.flex;

    if (model) {
      // fans: idle to take-off thrust, never fast enough to strobe
      const spin = (1.2 + 5.2 * f.thrust) * dt;
      fanAngle -= Math.min(spin, 0.12);
      if (parts.FanL) parts.FanL.rotation.x = fanAngle;
      if (parts.FanR) parts.FanR.rotation.x = fanAngle * 1.013;
      // gear: legs fold inwards, nose leg forwards, then the nose doors close
      const g = f.gear, gm = ss(0, 1, g), gn = ss(0.05, 0.85, g), door = ss(0.8, 1, g);
      if (parts.GearMainL) { parts.GearMainL.rotation.x = -Math.PI / 2 * gm; parts.GearMainL.visible = g < 0.98; }
      if (parts.GearMainR) { parts.GearMainR.rotation.x = Math.PI / 2 * gm; parts.GearMainR.visible = g < 0.98; }
      if (parts.GearNose) { parts.GearNose.rotation.z = Math.PI / 2 * gn; parts.GearNose.visible = g < 0.98; }
      if (parts.DoorNoseL) { parts.DoorNoseL.rotation.x = -Math.PI / 2 * 0.92 * door; parts.DoorNoseL.visible = door < 0.98; }
      if (parts.DoorNoseR) { parts.DoorNoseR.rotation.x = Math.PI / 2 * 0.92 * door; parts.DoorNoseR.visible = door < 0.98; }
    }

    // camera
    const [kAz, kEl, kDist, kMm, kTx, kTy] = camAt(ps);
    const now = performance.now();
    if (view.drag) {
      // following the finger
    } else {
      view.yaw += view.vYaw * dt;
      view.vYaw *= Math.exp(-4 * dt);
      view.yaw += view.keyYaw * Math.min(1, dt * 6);
      view.keyYaw -= view.keyYaw * Math.min(1, dt * 6);
      if (now - view.lastTouch > 2400 || Math.abs(p - ps) > 0.002) {
        view.yaw = ((view.yaw % 360) + 540) % 360 - 180;
        view.yaw = damp(view.yaw, 0, 1.1, dt);
        view.pitch = damp(view.pitch, 0, 1.1, dt);
      }
    }
    view.sx = damp(view.sx, view.hx, 2.5, dt);
    view.sy = damp(view.sy, view.hy, 2.5, dt);
    const az = (kAz + view.yaw - view.sx * 5) * D2R;
    const el = Math.max(-18, Math.min(34, kEl + view.pitch + view.sy * 2.2)) * D2R;

    rig.updateMatrixWorld(true);
    target.set(kTx, kTy, 0);
    tmpV.copy(target).sub(PIVOT);
    target.copy(rig.localToWorld(tmpV));

    // focal length -> field of view across the frame (36 mm film); tall screens keep the width and back off
    const hfov = 2 * Math.atan(18 / kMm);
    let vfov = 2 * Math.atan(Math.tan(hfov / 2) / camera.aspect);
    let dist = kDist;
    const VMAX = 62 * D2R;
    if (vfov > VMAX) {
      const hAct = 2 * Math.atan(Math.tan(VMAX / 2) * camera.aspect);
      dist *= Math.pow(Math.tan(hfov / 2) / Math.tan(hAct / 2), 0.72); // a little crop at the ends beats a tiny aircraft
      vfov = VMAX;
    }
    camera.fov = vfov / D2R;
    camera.position.set(
      target.x + dist * Math.cos(el) * Math.cos(az),
      target.y + dist * Math.sin(el),
      target.z - dist * Math.cos(el) * Math.sin(az),
    );
    const floor = GROUND_Y - f.alt + 1.2;
    if (camera.position.y < floor) camera.position.y = floor;
    camera.lookAt(target);
    // handheld: a tracking car on the runway, a chase plane in the air
    const shake = rumble * 0.0011 + (1 - onGround) * 0.00035;
    camera.rotateX(shake * (Math.sin(t * 13.1) * 0.6 + Math.sin(t * 7.7 + 2.1) * 0.4));
    camera.rotateY(shake * (Math.sin(t * 11.3 + 0.4) * 0.6 + Math.sin(t * 5.9) * 0.4));
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    // lights
    const scale = renderer.getDrawingBufferSize(tmpV2).y / (2 * Math.tan(vfov / 2));
    edge.mat.uniforms.uScale.value = scale;
    thrLamps.mat.uniforms.uScale.value = scale;
    if (planeLamps) {
      planeLamps.mat.uniforms.uScale.value = scale;
      const ts = t % 1.1, strobe = ts < 0.05 || (ts > 0.13 && ts < 0.18) ? 1 : 0;
      const tb = t % 1.25, bTop = tb < 0.13 ? 1 : 0, bBot = tb > 0.62 && tb < 0.75 ? 1 : 0;
      // landing lights glare when they point at the camera
      fwd.set(Math.cos(-3 * D2R), Math.sin(-3 * D2R), 0).applyQuaternion(rig.quaternion);
      camDir.copy(camera.position).normalize();
      const glare = Math.pow(Math.max(0, fwd.dot(camDir)), 10);
      const L = LAMPS, P = planeLamps;
      const at = (k) => [L[k][0], L[k][1] + flexY(L[k][2]), L[k][2]];
      P.set(0, ...at("navR"), 7, 0.22, 0.1, 0.32);
      P.set(1, ...at("navG"), 0.2, 7, 1.1, 0.32);
      P.set(2, ...at("strL"), 46 * strobe, 46 * strobe, 50 * strobe, 0.6 * strobe);
      P.set(3, ...at("strR"), 46 * strobe, 46 * strobe, 50 * strobe, 0.6 * strobe);
      P.set(4, ...at("strT"), 40 * strobe, 40 * strobe, 44 * strobe, 0.5 * strobe);
      P.set(5, ...at("bcnT"), 16 * bTop, 0.5 * bTop, 0.2 * bTop, 0.45 * bTop);
      P.set(6, ...at("bcnB"), 16 * bBot, 0.5 * bBot, 0.2 * bBot, 0.45 * bBot);
      const li = 6 + 70 * glare;
      P.set(7, ...at("landL"), li, li * 0.92, li * 0.78, 0.45 + 2.2 * glare);
      P.set(8, ...at("landR"), li, li * 0.92, li * 0.78, 0.45 + 2.2 * glare);
      const taxi = parts.TaxiLight;
      if (taxi && parts.GearNose?.visible) {
        model.worldToLocal(taxi.localToWorld(tmpV.copy(taxiCentre)));
        const ti = 4 + 40 * glare;
        P.set(9, tmpV.x, tmpV.y, tmpV.z, ti, ti * 0.92, ti * 0.8, 0.35 + 1.6 * glare);
      } else P.set(9, 0, 0, 0, 0, 0, 0, 0);
      P.touch();
      const sm2 = lampMeshes;
      const setLamp = (n, r, g, b) => sm2[n] && sm2[n].material.color.setRGB(r, g, b);
      setLamp("StrobePort", 0.5 + 40 * strobe, 0.5 + 40 * strobe, 0.52 + 42 * strobe);
      setLamp("BeaconTop", 0.4 + 14 * bTop, 0.02 + 0.4 * bTop, 0.01);
      setLamp("BeaconBot", 0.4 + 14 * bBot, 0.02 + 0.4 * bBot, 0.01);
    }

    // interface
    const phase = ps < 0.46 ? 0 : ps < 0.76 ? 1 : 2;
    if (phase !== lastPhase) { stage.dataset.phase = String(phase); lastPhase = phase; }
    const gs = String(Math.round(f.speed * 1.94384)).padStart(3, "0");
    if (gs !== lastGs && ui.gs) { ui.gs.textContent = gs; lastGs = gs; }
    const alt = String(Math.round((f.alt * 3.28084) / 10) * 10);
    if (alt !== lastAlt && ui.alt) { ui.alt.textContent = alt; lastAlt = alt; }
    if (ui.bar) ui.bar.style.transform = `scaleX(${ps.toFixed(4)})`;
    if (ps > 0.05) root.classList.add("is-touched");
    finish.uniforms.uTime.value = t;
  }

  // frame pacing: drop resolution if the GPU can't keep up, raise it again when there's room
  // quality ladder: full, then no bloom, then lower resolution in steps down to 1x
  const topDpr = dpr;
  const ladder = [[topDpr, true], [topDpr, false]];
  for (let v = topDpr - 0.25; v > 1.01; v -= 0.25) ladder.push([+v.toFixed(2), false]);
  if (topDpr > 1) ladder.push([1, false]);
  let level = 0, ft = 16, frames = 0, holdDpr = false;
  const setLevel = (l) => {
    level = Math.max(0, Math.min(ladder.length - 1, l));
    bloom.enabled = ladder[level][1];
    if (ladder[level][0] !== dpr) { dpr = ladder[level][0]; resize(); }
  };
  function frame(nowMs) {
    if (dead || !visible || !ready) { running = false; return; }
    raf = requestAnimationFrame(frame);
    const dtMs = Math.max(0, Math.min(100, nowMs - lastNow));
    lastNow = nowMs;
    const dt = Math.min(0.05, dtMs / 1000);
    try {
      update(dt, nowMs / 1000);
      composer.render(dt);
    } catch (err) {
      fail(err);
      return;
    }
    ft = ft * 0.94 + dtMs * 0.06;
    if (!holdDpr && ++frames > 90) {
      if (ft > 24 && level < ladder.length - 1) { setLevel(level + 1); frames = 0; }
      else if (ft < 12.5 && level > 0) { setLevel(level - 1); frames = -300; }
    }
  }
  function kick() {
    if (dead || running || !ready || !visible) return;
    running = true;
    lastNow = performance.now();
    raf = requestAnimationFrame(frame);
  }

  // for tests: what the scene is doing
  root.p3dInfo = () => ({ ready, visible, running, dpr, bloom: bloom.enabled, ft: +ft.toFixed(1), p: +ps.toFixed(3), D: Math.round(D), failed });
  root.p3dDebug = { THREE, scene, renderer, camera, skyU, groundU, finish, bloom, sun, flexU, get parts() { return parts; }, setP: (p) => { state.p = p; ps = p; },
    setDpr: (v) => { holdDpr = true; dpr = v; resize(); }, get ft() { return ft; } };

  return destroy;
}
