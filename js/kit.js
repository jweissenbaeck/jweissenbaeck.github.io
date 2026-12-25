// Shared pieces for the 3D scenes: renderer, textures, models, dust,
// and a small render loop that only runs while its section can be seen.
import * as THREE from '../lib/three.module.min.js';
import { GLTFLoader } from '../lib/GLTFLoader.js';

export { THREE };

const base = new URL('../', import.meta.url).href;

// small helpers every scene uses
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// 0 before a, 1 after b, an eased step between
export const smooth = (a, b, t) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
// the corners of a rectangle, for shapes
export const rect = (x0, y0, x1, y1) => [new THREE.Vector2(x0, y0), new THREE.Vector2(x1, y0), new THREE.Vector2(x1, y1), new THREE.Vector2(x0, y1)];
export const url = (p) => base + p;
// a follow by so much a frame, at sixty frames a second, the same at any pace
export const ease = (r, dt) => 1 - (1 - r) ** (dt * 60);

// The same light, worked out with less. These change how every stone surface of
// the site is computed, not how it looks:
// - a surface turned away from a lamp gets nothing from it, so whether it also
//   lies in shadow need not be asked;
// - nor need its light on that surface be reckoned, or that of a lamp too far off
//   to reach it;
// - the soft edge of a shadow is made of sixteen looks into the shadow map. If
//   the four outermost agree, all of them do (the middle of a shadow, or of the
//   light), and the other twelve are saved.
const chunk = THREE.ShaderChunk;
const swap = (name, from, to) => {
  if (!chunk[name].includes(from)) console.warn(`kit: ${name} is not as expected`);
  chunk[name] = chunk[name].replaceAll(from, to);
};
swap('lights_fragment_begin', '( directLight.visible && receiveShadow )', '( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0.0 )');
swap('lights_fragment_begin', 'RE_Direct( directLight,', 'if ( directLight.visible && dot( geometryNormal, directLight.direction ) > 0.0 ) RE_Direct( directLight,');
swap('shadowmap_pars_fragment', 'unpackRGBAToDepth( texture2D( depths, uv ) )', 'unpackRGBAToDepth( textureLod( depths, uv, 0.0 ) )');
swap('shadowmap_pars_fragment', `uv -= f * texelSize;
			shadow = (`, `uv -= f * texelSize;
			float corners = texture2DCompare( shadowMap, uv - texelSize, shadowCoord.z )
				+ texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, - dy ), shadowCoord.z )
				+ texture2DCompare( shadowMap, uv + vec2( - dx, 2.0 * dy ), shadowCoord.z )
				+ texture2DCompare( shadowMap, uv + 2.0 * texelSize, shadowCoord.z );
			if ( corners < 0.5 ) shadow = 0.0;
			else if ( corners < 3.5 ) shadow = (`);

// The light of the surroundings (scene.environment) on rough stone. three.js
// keeps it in a flat picture that takes long sums to look into, twice over for
// every point. Here the same is laid out once as a cube, a level for every
// roughness, which the card looks into by itself. Gives back what a material's
// onBeforeCompile needs. (For rough materials: it begins at a roughness of 0.4.)
const CUBE = 256, ROUGH = [0.4, 0.8 - 2 / 7.5, 0.8 - 1 / 7.5, 0.8, 1];
export function cubeEnv(renderer, env) {
  const target = new THREE.WebGLCubeRenderTarget(CUBE, { type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false });
  const levels = Math.log2(CUBE) + 1;
  target.texture.mipmaps = Array.from({ length: levels }, () => ({}));
  const h = env.image.height, maxMip = Math.log2(h) - 2;
  const mat = new THREE.ShaderMaterial({
    uniforms: { envMap: { value: env }, uFace: { value: 0 }, uRough: { value: 1 } },
    defines: { ENVMAP_TYPE_CUBE_UV: 1, CUBEUV_TEXEL_WIDTH: `${1 / (3 * Math.max(2 ** maxMip, 7 * 16))}`, CUBEUV_TEXEL_HEIGHT: `${1 / h}`, CUBEUV_MAX_MIP: `${maxMip}.0` },
    vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D envMap; uniform int uFace; uniform float uRough; varying vec2 vAt;
      #include <cube_uv_reflection_fragment>
      void main() {
        float s = vAt.x, t = vAt.y;
        vec3 d = uFace == 0 ? vec3(1.0, -t, -s) : uFace == 1 ? vec3(-1.0, -t, s) : uFace == 2 ? vec3(s, 1.0, t)
          : uFace == 3 ? vec3(s, -1.0, -t) : uFace == 4 ? vec3(s, -t, 1.0) : vec3(-s, -t, -1.0);
        gl_FragColor = vec4(textureCubeUV(envMap, normalize(d), uRough).rgb, 1.0);
      }`,
    depthTest: false, depthWrite: false, toneMapped: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), cam = new THREE.Camera();
  quad.frustumCulled = false;
  for (let l = 0; l < levels; l++) {
    const size = CUBE >> l;
    mat.uniforms.uRough.value = ROUGH[Math.min(l, ROUGH.length - 1)];
    for (let f = 0; f < 6; f++) {
      mat.uniforms.uFace.value = f;
      target.viewport.set(0, 0, size, size);
      renderer.setRenderTarget(target, f, l);
      renderer.render(quad, cam);
    }
  }
  renderer.setRenderTarget(null);
  quad.geometry.dispose();
  mat.dispose();
  const uCube = { value: target.texture };
  return (shader) => {
    shader.uniforms.envCube = uCube;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <envmap_physical_pars_fragment>', `
        uniform samplerCube envCube;
        float roughLevel(float r) { return max(r >= 0.8 ? 4.0 - (1.0 - r) * 5.0 : 3.0 - (0.8 - r) * 7.5, 0.0); }
        ${chunk.envmap_physical_pars_fragment
    .replace('textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 )', 'textureLod( envCube, envMapRotation * worldNormal, 4.0 )')
    .replace('textureCubeUV( envMap, envMapRotation * reflectVec, roughness )', 'textureLod( envCube, envMapRotation * reflectVec, roughLevel( roughness ) )')}`);
  };
}

export function makeRenderer(canvas, { exposure = 1 } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    return null;
  }
  const small = Math.min(innerWidth, innerHeight) < 700;
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.25 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // the scenes are still, shadows are drawn once
  return renderer;
}

// One beat for the whole page. Everything that moves asks for its next frame
// here: the scroll and the animations first, then the scenes, in a fixed order,
// each drawn once. So what is seen in one frame belongs together, and all of it
// is reckoned from the moment the screen gives, which is even, and not from
// when the code came round to it, which is not.
// A fast screen (120 or 144 pictures a second) may ask for more than the
// graphics card can draw. It would then miss now one picture, now two, and that
// unevenness is what is seen as a stutter. So the beat takes every second
// picture of the screen there, evenly (never fewer than about sixty a second);
// where there is little to draw, every one again.
const rawFrame = window.requestAnimationFrame.bind(window);
let asked = [], nextId = 1;
window.requestAnimationFrame = (f) => { asked.push([nextId, f]); return nextId++; };
window.cancelAnimationFrame = (id) => { asked = asked.filter((x) => x[0] !== id); };
const shows = [];
// a scene's place in the beat: drawn while it is started, after everything
// that moves it, in the order given
export function show(name, order, draw) {
  const s = { name, order, draw, on: false };
  shows.push(s);
  shows.sort((x, y) => x.order - y.order);
  return { start() { s.on = true; }, stop() { s.on = false; }, get on() { return s.on; } };
}
export const beat = {
  now: performance.now(),
  screen: 1000 / 60,   // how long the screen shows one picture (ms)
  every: 1,            // and how many of them one of ours stays
  // the longest a picture may stay, and so the time there is to draw it
  get most() { return Math.max(1, Math.floor(17.5 / beat.screen)); },
  get room() { return beat.most * beat.screen; },
};
const guard = (f, now) => { try { f(now); } catch (e) { (window.reportError || console.error)(e); } };
let lastRaw = 0, lastBeat = 0;
rawFrame(function pump(now) {
  rawFrame(pump);
  const d = now - lastRaw;
  lastRaw = now;
  if (d > 0 && d < 250) clockScreen(d);
  if (beat.every > 1 && now - lastBeat < (beat.every - 0.4) * beat.screen) return;
  const gap = now - lastBeat;
  lastBeat = beat.now = now;
  const run = asked;
  asked = [];
  for (const [, f] of run) guard(f, now);
  for (const s of shows) if (s.on) guard(s.draw, now);
  watch(gap);
});
// the screen's own pace: the shortest time that comes up again and again
const paces = [];
function clockScreen(d) {
  paces.push(d);
  if (paces.length < 90) return;
  const p = paces.sort((a, b) => a - b)[13];
  paces.length = 0;
  // (quickly down to a faster pace; up only bit by bit, for a page that is
  // moved to a slower screen, not for one that is only busy for a moment)
  beat.screen = Math.max(4, p < beat.screen ? p : Math.min(p, beat.screen * 1.08));
}

// Smooth on any machine. Each scene measures, as the page finishes loading, how
// long the graphics card takes to draw it, and is drawn as large as fits its
// share of a frame (a little softer otherwise, which in the haze and the dark
// is hardly seen). A new size for a scene with smoothed edges takes the card a
// long moment (its buffers are made anew), a stall in the scroll, so those
// keep that size. The sky has no such buffers: while the page is in use, the
// time between frames is watched, and when the page cannot keep up the sky
// goes a step smaller, with time to spare a step larger again (but never back
// to a size that proved too much).
const SCALE = [1, 0.85, 0.72, 0.6];
const scales = new Set();
export function scalable(renderer, base, resize, { steps = SCALE.length, cheap = false } = {}) {
  const s = {
    // (worst: the largest size, as a step, that proved too much; -1 none yet;
    // cost: what it takes at full size, in ms)
    level: 0, worst: -1, cheap, cost: 0, running: () => false,
    setLevel(n) {
      s.level = n;
      renderer.setPixelRatio(base * SCALE[n]);
      resize();
    },
    canDown: () => s.level < steps - 1,
    canUp: () => s.level > 0 && s.level - 1 > s.worst,
    get takes() { return s.cost * SCALE[s.level] ** 2; },
    // the largest size that draws within its share of a frame (ms, of a frame
    // of a sixtieth of a second)
    fit(ms, budget) {
      const share = budget * Math.min(1, beat.room / (1000 / 60));
      let n = 0;
      s.cost = ms / SCALE[s.level] ** 2;
      while (n < steps - 1 && s.cost * SCALE[n] ** 2 > share) n++;
      s.worst = n - 1;
      if (n !== s.level) s.setLevel(n);
    },
  };
  scales.add(s);
  return s;
}
// how long the card takes to draw a scene once, in ms: drawn twice and eight
// times, the clock stopped only when the card is done; the difference leaves
// out what waiting for the card costs in itself
let awake = false;
export function costOf(renderer, scene, camera, draw = () => renderer.render(scene, camera)) {
  const gl = renderer.getContext(), px = new Uint8Array(4);
  const time = (n) => {
    const t0 = performance.now();
    for (let i = 0; i < n; i++) draw();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return performance.now() - t0;
  };
  // (first a short while of drawing, so that the card is awake: idle, it runs
  // slow, and would seem slower than it is)
  const t0 = performance.now(), wake = awake ? 30 : 150;
  awake = true;
  while (performance.now() - t0 < wake) time(2);
  return Math.max(0, (time(8) - time(2)) / 6);
}
// Keeping the beat even. For every set of scenes that are drawn together it is
// kept in mind how many pictures of the screen they need; at first a guess from
// what they were measured to take, put right by what is seen to happen.
let watching = false;
export function watchFrames() { watching = true; }
const known = new Map();
let place = null, seen = 0, late = 0, calm = 0;
function watch(gap) {
  if (!watching) return;
  const live = [...scales].filter((s) => s.running());
  const key = shows.filter((s) => s.on).map((s) => s.name).join();
  if (!place || place.key !== key || place.most !== beat.most) {
    const id = `${key}:${beat.most}`;
    if (!known.has(id)) {
      const ms = live.reduce((sum, s) => sum + s.takes, 0);
      known.set(id, { key, most: beat.most, every: Math.min(beat.most, Math.max(1, Math.ceil((ms + 1) / (beat.screen * 0.9)))), tries: 0 });
    }
    place = known.get(id);
    beat.every = place.every;
    seen = -10; late = calm = 0;
    return;
  }
  // (a hidden tab or a pause tells nothing)
  if (document.hidden || gap > 250) { seen = -10; late = 0; return; }
  if (++seen <= 0) return;
  if (gap > (beat.every + 0.5) * beat.screen) late++;
  if (seen < 36) return;
  const share = late / seen;
  seen = late = 0;
  if (share > 0.2) {
    // not kept: each picture stays longer; if it may not, the sky goes smaller
    calm = 0;
    if (place.every < place.most) { place.every++; seen = -10; }
    else for (const s of live) if (s.cheap && s.canDown()) { s.worst = Math.max(s.worst, s.level); s.setLevel(s.level + 1); seen = -60; }
  } else if (share < 0.03 && ++calm > 12) {
    // kept for a good while: a try at more
    calm = 0;
    const up = live.find((s) => s.cheap && s.canUp());
    if (place.every > 1 && place.tries < 2) { place.tries++; place.every--; } else if (up) up.setLevel(up.level - 1);
  }
  beat.every = place.every;
}

// Everything the page waits for before it lets the visitor in: every file, every
// scene being built and warmed. The loader shows done / total, so its bar tells
// the truth. A task is settled once, however often its callback is called.
export const loading = { total: 0, done: 0 };
export function task(weight = 1) {
  loading.total += weight;
  let settled = false;
  return () => { if (!settled) { settled = true; loading.done += weight; } };
}

// counts everything a scene waits for, then calls back once
export function tracker(onDone) {
  let open = 0, closed = false;
  const settle = () => { if (--open === 0 && closed) onDone(); };
  return {
    add() { open++; const t = task(); return () => { t(); settle(); }; },
    close() { closed = true; if (open === 0) onDone(); },
  };
}

// Warm a scene before it is seen: compile every material, send every texture to
// the graphics card, draw it once. Otherwise all of that happens the first time it
// comes into view, in the middle of a scroll, and the page stutters.
export function warmUp(renderer, scene, camera) {
  renderer.compile(scene, camera);
  const seen = new Set();
  scene.traverse((o) => {
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of mats) {
      for (const v of Object.values(m)) if (v && v.isTexture && !seen.has(v)) { seen.add(v); renderer.initTexture(v); }
      if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u.value && u.value.isTexture && !seen.has(u.value)) { seen.add(u.value); renderer.initTexture(u.value); }
    }
  });
  renderer.render(scene, camera);
}

const texLoader = new THREE.TextureLoader();
export function pbr(renderer, name, repeat, track, extra = {}) {
  const load = (file, srgb) => {
    const done = track.add();
    const t = texLoader.load(url(`tex/${name}_${file}.jpg`), () => done(), undefined, () => done());
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const arm = load('arm', false);
  return new THREE.MeshStandardMaterial({
    map: load('diff', true), normalMap: load('nor', false),
    aoMap: arm, roughnessMap: arm, roughness: 1, metalness: 0, ...extra,
  });
}

const gltf = new GLTFLoader();
const models = new Map();
export function model(name) {
  if (!models.has(name)) {
    models.set(name, new Promise((res, rej) => gltf.load(url(`models/${name}.glb`), (g) => res(g.scene), undefined, rej)));
  }
  return models.get(name);
}

// every mesh of a model is one variant: unpacked, stood on the origin, ready to instance
export async function parts(name) {
  const root = await model(name);
  root.updateMatrixWorld(true);
  const out = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.clone();
    // quantized attributes would clip once moved into world space; unpack them first
    for (const name of Object.keys(g.attributes)) {
      const at = g.attributes[name];
      if (at.array instanceof Float32Array && !at.normalized) continue;
      const out = new Float32Array(at.count * at.itemSize);
      for (let i = 0; i < at.count; i++) for (let k = 0; k < at.itemSize; k++) out[i * at.itemSize + k] = at.getComponent(i, k);
      g.setAttribute(name, new THREE.BufferAttribute(out, at.itemSize));
    }
    g.applyMatrix4(o.matrixWorld);
    g.computeBoundingBox();
    const b = g.boundingBox;
    g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
    out.push({ geometry: g, material: o.material });
  });
  return out;
}

// spreads the transforms over the variants, one instanced mesh per variant
export function scatter(scene, list, transforms, { cast = true, receive = true, tint } = {}) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  for (const [k, p] of list.entries()) {
    const mine = transforms.filter((_, i) => i % list.length === k);
    if (!mine.length) continue;
    if (tint !== undefined) { p.material = p.material.clone(); p.material.color.setHex(tint); }
    const inst = new THREE.InstancedMesh(p.geometry, p.material, mine.length);
    mine.forEach((t, i) => {
      e.set(t.rx || 0, t.ry || 0, t.rz || 0);
      q.setFromEuler(e);
      s.setScalar(t.s);
      if (t.sy) s.y *= t.sy;
      m.compose(v.set(t.x, t.y || 0, t.z), q, s);
      inst.setMatrixAt(i, m);
    });
    inst.castShadow = cast; inst.receiveShadow = receive;
    inst.computeBoundingSphere();
    scene.add(inst);
  }
}

export function dotSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.35)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

// specks of dust or pollen drifting inside a box
export function motes(count, box, { size = 7, opacity = 0.7, drift = 0.04 } = {}) {
  const pos = new Float32Array(count * 3), seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = box.min.x + Math.random() * (box.max.x - box.min.x);
    pos[i * 3 + 1] = box.min.y + Math.random() * (box.max.y - box.min.y);
    pos[i * 3 + 2] = box.min.z + Math.random() * (box.max.z - box.min.z);
    seed[i] = Math.random() * 100;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uMap: { value: dotSprite() }, uScale: { value: 1 }, uSize: { value: size }, uOpacity: { value: opacity }, uDrift: { value: drift } },
    vertexShader: `
      uniform float uTime, uScale, uSize, uDrift;
      attribute float seed;
      varying float vA;
      void main() {
        vec3 p = position + vec3(sin(uTime * 0.21 + seed), sin(uTime * 0.17 + seed * 1.7), cos(uTime * 0.19 + seed * 0.6)) * 0.35;
        p.y += mod(uTime * uDrift + seed, 3.0) - 1.5;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vA = 0.35 + 0.65 * fract(seed * 7.13);
        gl_PointSize = uScale * uSize * (0.5 + fract(seed * 3.7)) / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D uMap; uniform float uOpacity; varying float vA;
      void main() { gl_FragColor = vec4(vec3(1.0), texture2D(uMap, gl_PointCoord).a * vA * uOpacity); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  return new THREE.Points(g, mat);
}

// gradient noise, enough to make rock look like rock
const P = new Uint8Array(512);
(() => {
  const p = [...Array(256).keys()];
  let s = 1337;
  for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
})();
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const grad = (h, x, y, z) => {
  const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z;
  return ((h & 1) ? -u : u) + ((h & 2) ? -v : v);
};
export function noise(x, y, z) {
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255;
  x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
  const u = fade(x), v = fade(y), w = fade(z);
  const A = P[X] + Y, AA = P[A] + Z, AB = P[A + 1] + Z, B = P[X + 1] + Y, BA = P[B] + Z, BB = P[B + 1] + Z;
  const L = (a, b, t) => a + t * (b - a);
  return L(L(L(grad(P[AA] & 15, x, y, z), grad(P[BA] & 15, x - 1, y, z), u),
    L(grad(P[AB] & 15, x, y - 1, z), grad(P[BB] & 15, x - 1, y - 1, z), u), v),
  L(L(grad(P[AA + 1] & 15, x, y, z - 1), grad(P[BA + 1] & 15, x - 1, y, z - 1), u),
    L(grad(P[AB + 1] & 15, x, y - 1, z - 1), grad(P[BB + 1] & 15, x - 1, y - 1, z - 1), u), v), w);
}
export function fbm(x, y, z, oct = 4) {
  let a = 0.5, f = 1, s = 0;
  for (let i = 0; i < oct; i++) { s += a * noise(x * f, y * f, z * f); a *= 0.5; f *= 2.03; }
  return s;
}

// render loop with resize and a gentle eased pointer
export function loop(renderer, scene, camera, canvas, { name, update, onResize } = {}) {
  let last = beat.now, t = 0, cw = 1, ch = 1;
  const state = { p: 0, mx: 0, my: 0, sx: 0, sy: 0 };
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    cw = w; ch = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    onResize && onResize(w, h);
    camera.updateProjectionMatrix();
  }
  // only a band of the canvas may be seen (the rest lies under something):
  // css pixels from its top, [from, to]; null for all of it
  let band = null;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now; t += dt;
    const k = ease(0.04, dt);
    state.sx += (state.mx - state.sx) * k;
    state.sy += (state.my - state.sy) * k;
    update && update(state, t, dt);
    if (band) {
      const h = ch, from = Math.max(0, band[0]), to = Math.min(h, band[1]);
      if (to <= from) return;
      renderer.setScissor(0, h - to, cw, to - from);
      renderer.setScissorTest(true);
    } else renderer.setScissorTest(false);
    renderer.render(scene, camera);
  }
  const turn = show(name, 3, frame);
  addEventListener('resize', resize);
  resize();
  // (drawn a step smaller when the machine cannot keep up)
  const scale = scalable(renderer, renderer.getPixelRatio(), resize);
  scale.running = () => turn.on;
  return {
    state,
    // drawn as large as fits this share of a frame (ms)
    calibrate(budget) { scale.fit(costOf(renderer, scene, camera), budget); },
    resize,
    // the first picture also compiles every material in the scene, seen or not,
    // so nothing has to be compiled later, in the middle of a scroll
    renderOnce() { resize(); update && update(state, t, 0); warmUp(renderer, scene, camera); },
    start() { if (turn.on) return; last = beat.now; turn.start(); },
    stop() { turn.stop(); },
    setProgress(p) { state.p = p; },
    setPointer(x, y) { state.mx = x; state.my = y; },
    setBand(b) { band = b; },
  };
}
