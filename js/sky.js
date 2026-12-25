// Beyond the window: open sky. Volumetric clouds, ray marched at reduced
// resolution. The camera flies out over the clouds and dives into one, until
// nothing is left but the mist. The mist is one exact colour, MIST, which the
// page then takes over as its background, so the hand-over can't be seen.
// The words in the clouds are laid in at full resolution, so they stay sharp:
// the clouds are marched in two parts, what lies in front of the words and
// what lies behind them, and a second, cheap pass puts the words between.
import { THREE, url, task, smooth, scalable, costOf, show, beat, ease } from './kit.js';
import { t, getLang, onLang } from './i18n.js';

const vertexShader = `
  in vec3 position; in vec2 uv;
  out vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// what the march and the words share: where the eye looks, the sky behind
const common = `
  uniform float uTime, uTan, uAspect, uWhite, uDark;
  uniform float uTextZ, uTextA;
  uniform vec4 uTextRect;   // the words: x0, y0, width, height
  uniform vec3 uCam, uRight, uUp, uFwd, uSun;
  // where the tower stands before the sky: left, right, top (0..1 across the
  // screen, y up). Nothing is worked out behind it
  uniform vec3 uTower;
  bool behindTower(vec2 at, float inset) { return at.x > uTower.x + inset && at.x < uTower.y - inset && at.y < uTower.z - inset; }
  const vec3 MIST = vec3(176.0, 175.0, 172.0) / 255.0;
  vec3 sky(vec3 dir) {
    float y = dir.y;
    vec3 zenith = vec3(0.13), horizon = vec3(0.74), below = vec3(0.5);
    vec3 c = y > 0.0 ? mix(horizon, zenith, pow(y, 0.55)) : mix(horizon, below, pow(-y, 0.6));
    float s = max(dot(dir, uSun), 0.0);
    c += vec3(0.32) * pow(s, 14.0) + vec3(0.25) * pow(s, 120.0) + vec3(2.0) * smoothstep(0.99965, 0.9998, s);
    return c;
  }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 rayDir(vec2 vUv) {
    vec2 q = vUv * 2.0 - 1.0;
    return normalize(uFwd + uRight * q.x * uTan * uAspect + uUp * q.y * uTan);
  }`;

const fragmentShader = `
  precision highp float;
  precision highp sampler3D;
  ${common}
  uniform sampler3D uNoise;
  uniform sampler2D uTops;   // one layer of it: how high the tops stand
  in vec2 vUv;
  // what lies in front of the words (and how much of them shows through), and
  // what lies behind them
  layout(location = 0) out vec4 oFront;
  layout(location = 1) out vec4 oBehind;

  #ifndef STEPS
  #define STEPS 72
  #endif

  float remap(float v, float a, float b, float c, float d) { return c + (v - a) / (b - a) * (d - c); }

  // clouds live between y = -10 and y = 12; their tops rise and fall over the sea
  float density(vec3 p, bool cheap) {
    vec3 wind = vec3(uTime * 0.35, 0.0, uTime * 0.12);
    float tops = textureLod(uTops, (p.xz + wind.xz * 0.3) * 0.0035, 0.0).r;
    float top = mix(-2.0, 11.0, smoothstep(0.25, 0.85, tops));
    // around the words the sea of cloud sinks, so they rise out of it
    float cx = uTextRect.x + uTextRect.z * 0.5;
    float clear = (1.0 - smoothstep(14.0, 34.0, abs(p.z - uTextZ))) * (1.0 - smoothstep(uTextRect.z * 0.55, uTextRect.z * 0.55 + 22.0, abs(p.x - cx)));
    top = mix(top, min(top, uTextRect.y + 2.3), clear);
    float shape = smoothstep(-10.0, -6.0, p.y) * (1.0 - smoothstep(top - 5.0, top, p.y));
    if (shape <= 0.0) return 0.0;
    float base = textureLod(uNoise, (p + wind) * 0.017, 0.0).r;
    float d = remap(base, 1.0 - 0.66 * shape, 1.0, 0.0, 1.0);
    if (d <= 0.0 || cheap) return max(d, 0.0) * 1.6;
    float detail = textureLod(uNoise, (p + wind * 1.6) * 0.07, 0.0).r * 0.65;
    // (eaten away already: the finer grain can only take more)
    if (d <= detail * 0.55) return 0.0;
    detail += textureLod(uNoise, (p + wind * 2.2) * 0.19, 0.0).r * 0.35;
    d = remap(d, detail * 0.55, 1.0, 0.0, 1.0);
    return clamp(d, 0.0, 1.0) * 1.6;
  }

  float light(vec3 p) {
    float s = 0.0;
    for (int i = 1; i <= 4; i++) {
      vec3 q = p + uSun * float(i * i) * 0.9;
      // (above the clouds, or no light left: the rest changes nothing)
      if (q.y > 11.0 || s > 5.5) break;
      s += density(q, true);
    }
    return exp(-s * 1.05);
  }

  void main() {
    if (behindTower(vUv, 0.006)) { oFront = vec4(0.0); oBehind = vec4(0.0, 0.0, 0.0, 1.0); return; }
    vec3 dir = rayDir(vUv);
    vec3 bg = mix(sky(dir), MIST, uWhite);
    // (how much of a cloud's own colour the mist leaves)
    float own = 1.0 - sqrt(uWhite);
    // inside a cloud the air thickens: fog grows quickly as the dive goes on
    float fogK = 0.011 + uWhite * uWhite * 0.45;
    // forward scattering: clouds glow at the edges when you look towards the sun
    float cosA = dot(dir, uSun);
    float phase = 0.7 + 1.1 * pow(max(cosA, 0.0), 6.0);

    vec3 col = vec3(0.0);
    float T = 1.0;
    // (each pixel starts its march a little further on than its neighbours, so
    // the steps do not show as bands. On a phone, with fewer and longer steps,
    // a start that changed every frame made the clouds shimmer: there it stays
    // put, in a fine even pattern that the drawing at half size smooths away)
    #ifdef STILL
    float t = 0.4 + fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 0.9;
    #else
    float t = 0.4 + hash(gl_FragCoord.xy + fract(uTime)) * 0.9;
    #endif
    // where the ray passes the plane of the words: from there on it gathers
    // what lies behind them, afresh
    float tP = dir.z < -1e-4 ? (uTextZ - uCam.z) / dir.z : -1.0;
    vec3 front = vec3(0.0);
    float Tf = 0.0;
    bool met = false;
    // the clouds lie between y = -10 and y = 11, and there is nothing outside
    // that layer. A ray from outside it skips the empty air up to it, landing
    // on the very step it would have reached step by step (each step 3% longer
    // than the last, and half a unit), and it stops once through: the same
    // picture, without the work of marching through nothing
    float tIn = 0.0, tOut = 1e9;
    if (abs(dir.y) > 1e-5) {
      float ta = (-10.0 - uCam.y) / dir.y, tb = (11.0 - uCam.y) / dir.y;
      tIn = max(0.0, min(ta, tb));
      tOut = max(ta, tb);
    } else if (uCam.y < -10.0 || uCam.y > 11.0) tOut = -1.0;
    int i0 = 0;
    if (tIn > t) {
      const float C = 0.5 / 0.03;
      i0 = int(ceil(log((tIn + C) / (t + C)) / log(1.03)));
      t = (t + C) * pow(1.03, float(i0)) - C;
    }
    for (int i = i0; i < STEPS; i++) {
      if (T < 0.03 || t > 220.0 || t > tOut) break;
      if (!met && t >= tP && tP > 0.0) { front = col; Tf = T; col = vec3(0.0); T = 1.0; met = true; }
      vec3 p = uCam + dir * t;
      float dt = 0.5 + t * 0.03;
      // (so deep in the haze that all from here on has its colour: done)
      float haze = exp(-t * fogK);
      if (haze * T < 0.003) break;
      float d = density(p, false);
      if (d > 0.002) {
        float a = 1.0 - exp(-d * dt * 1.3);
        // (the way to the sun is walked only where its light can be seen)
        float L = T * a * haze * own > 0.004 ? light(p) : 0.5;
        float powder = 1.0 - exp(-d * 2.0);
        float h = smoothstep(-10.0, 12.0, p.y);
        vec3 c = vec3(0.13 + 0.3 * h) + vec3(1.1) * L * mix(0.5, 1.0, powder) * phase;
        c = mix(c, bg, 1.0 - haze);
        // in the dive the cloud is lit from all sides: no dark underside, only mist
        c = mix(c, MIST, 1.0 - own);
        col += T * a * c;
        T *= 1.0 - a;
      }
      t += dt;
    }
    if (met) {
      oFront = vec4(front, Tf);
      oBehind = vec4(col + T * bg, 1.0);
    } else if (tP > 0.0) {
      // (the march ended before the words: they lie behind all of it)
      oFront = vec4(col, T);
      oBehind = vec4(bg, 1.0);
    } else {
      oFront = vec4(col + T * bg, 0.0);
      oBehind = vec4(0.0, 0.0, 0.0, 1.0);
    }
  }`;

// the second pass, at full resolution: the words between what lies in front of
// them and what lies behind, lit like the tops of the clouds and sunk in the
// same haze; then the last touches of the whole picture
const wordsVertex = `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const wordsFragment = `
  precision highp float;
  ${common}
  uniform sampler2D uText, uFront, uBehind;
  uniform vec2 uTexel;   // one pixel of the march
  varying vec2 vUv;
  void main() {
    if (behindTower(vUv, 0.0)) { gl_FragColor = vec4(MIST, 1.0); return; }
    vec3 dir = rayDir(vUv);
    vec3 bg = mix(sky(dir), MIST, uWhite);
    float fogK = 0.011 + uWhite * uWhite * 0.45;
    #ifdef STILL
    // (on a phone the march starts in a still pattern, see above: taken here
    // a few of its pixels at once, so the pattern melts into the cloud)
    vec2 o = uTexel * 0.75, q = vec2(o.x, -o.y);
    vec4 front = 0.25 * (texture2D(uFront, vUv + o) + texture2D(uFront, vUv - o) + texture2D(uFront, vUv + q) + texture2D(uFront, vUv - q));
    vec3 behind = 0.25 * (texture2D(uBehind, vUv + o) + texture2D(uBehind, vUv - o) + texture2D(uBehind, vUv + q) + texture2D(uBehind, vUv - q)).rgb;
    #else
    vec4 front = texture2D(uFront, vUv);
    vec3 behind = texture2D(uBehind, vUv).rgb;
    #endif
    float w = 0.0;
    float tP = dir.z < -1e-4 ? (uTextZ - uCam.z) / dir.z : -1.0;
    if (tP > 0.0 && uTextA > 0.0) {
      vec2 uv = ((uCam + dir * tP).xy - uTextRect.xy) / uTextRect.zw;
      if (uv.x >= 0.0 && uv.x <= 1.0 && uv.y >= 0.0 && uv.y <= 1.0) w = texture2D(uText, uv).a * uTextA;
    }
    vec3 wc = mix(vec3(0.93, 0.925, 0.91), bg, 1.0 - exp(-tP * fogK * 0.8));
    wc = mix(wc, MIST, sqrt(uWhite));
    vec3 col = front.rgb + front.a * mix(behind, wc, w);
    // the last step lands exactly on the page colour
    col = mix(col, MIST, smoothstep(0.55, 1.0, uWhite));
    // a little grain against banding, gone by the time we hand over
    col += (hash(gl_FragCoord.xy * 1.7 + uTime) - 0.5) / 255.0 * 2.0 * (1.0 - uWhite);
    // at the foot of the tower the light goes, towards the band below
    col = mix(col, vec3(14.0, 14.0, 13.0) / 255.0, uDark);
    gl_FragColor = vec4(col, 1.0);
  }`;

// Out here, at the surface of the world, two lines stand in the clouds. We fly
// towards them and over them, and they go down into the mist with us.
const TEXT_Z = -118, TEXT_W = 30;   // passed over a little after the dive begins
// (in the chosen language: i18n.js has the words)
const LINES = () => {
  const [a, b] = t('words');
  return [{ text: a, weight: 500, size: 1 }, { text: b, weight: 600, size: 2.1 }];
};
// on a tall screen the same words in three lines, so they fit its narrow view;
// the last one larger, but never wider than the two above it
const LINES_TALL = () => {
  const [a, b, c] = t('wordsTall');
  const big = Math.min(1.75, Math.max(1, Math.max(a.length, b.length) / c.length));
  return [{ text: a, weight: 500, size: 1 }, { text: b, weight: 500, size: 1 }, { text: c, weight: 600, size: big }];
};
// how wide they stand on a tall screen, as a share of the wide line: the whole
// of every line is seen as we fly over, in either language
const TALL_FIT = 0.34;
const PX = 150;
const fontOf = (l) => `${l.weight} ${Math.round(PX * l.size)}px "Plex Mono", ui-monospace, monospace`;
function words(lines) {
  const load = document.fonts ? Promise.all(lines.map((l) => document.fonts.load(fontOf(l)))).catch(() => {}) : Promise.resolve();
  return load.then(() => {
    const c = document.createElement('canvas');
    const g = c.getContext('2d');
    const px = PX;
    // as wide as the longest line, each line under the one before
    const widths = lines.map((l) => { g.font = fontOf(l); return g.measureText(l.text.toUpperCase()).width; });
    const W = Math.ceil(Math.max(...widths) + px * 0.4);
    const lh = lines.map((l) => px * l.size);
    const H = Math.ceil(lh.reduce((s, v) => s + v * 0.95, 0) + lh[lh.length - 1] * 0.05 + px * 0.5);
    c.width = W; c.height = H;
    // lit from above like the cloud tops, greyer where the cloud closes round them
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.6, 'rgba(255,255,255,.92)');
    grad.addColorStop(1, 'rgba(255,255,255,.7)');
    g.fillStyle = grad;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    let top = px * 0.2;
    lines.forEach((l, i) => {
      g.font = fontOf(l);
      g.fillText(l.text.toUpperCase(), W / 2, top + lh[i] * 0.75);
      top += lh[i] * 0.95;
    });
    const tex = new THREE.CanvasTexture(c);
    tex.flipY = true;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    return tex;
  });
}

export function createSky(canvas, { onReady } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  } catch (e) {
    return null;
  }
  const small = Math.min(innerWidth, innerHeight) < 700;
  // the clouds are soft: marched at about half the pixels (a quarter of the
  // cost), they look the same. The words are drawn at the screen's own.
  const RES = small ? 0.45 : 0.55;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const BASE = renderer.getPixelRatio();
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const target = new THREE.WebGLRenderTarget(1, 1, { count: 2, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });

  const uniforms = {
    uNoise: { value: null }, uTops: { value: null }, uTower: { value: new THREE.Vector3(1, 0, 0) }, uTime: { value: 0 },
    uTan: { value: Math.tan(THREE.MathUtils.degToRad(30)) }, uAspect: { value: 1 },
    uCam: { value: new THREE.Vector3() }, uRight: { value: new THREE.Vector3() },
    uUp: { value: new THREE.Vector3() }, uFwd: { value: new THREE.Vector3() },
    uSun: { value: new THREE.Vector3(-0.45, 0.32, -0.83).normalize() },
    uWhite: { value: 0 }, uDark: { value: 0 },
    uText: { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) },
    uTextZ: { value: TEXT_Z }, uTextA: { value: 0 },
    uTextRect: { value: new THREE.Vector4(0, 0, 1, 1) },
  };
  uniforms.uText.value.needsUpdate = true;
  const wordsDone = task(), cloudsDone = task(2), warmDone = task(2);
  // the words for the shape of the screen: on a tall one in three lines and a
  // little smaller, so the whole of them is seen as we fly over
  let tallNow = null, langNow = null;
  const setWords = () => {
    const tall = innerWidth < innerHeight, lang = getLang();
    if (tall === tallNow && lang === langNow) return Promise.resolve();
    tallNow = tall; langNow = lang;
    return words(tall ? LINES_TALL() : LINES()).then((tex) => {
      const old = uniforms.uText.value;
      uniforms.uText.value = tex;
      old.dispose();
      // centred on the line of flight, its foot sunk in the cloud
      const w = tall ? TEXT_W * TALL_FIT : TEXT_W;
      const h = w * tex.image.height / tex.image.width;
      uniforms.uTextRect.value.set(5.6 - w / 2, -3.0, w, h);
    });
  };
  const wordsReady = setWords().finally(wordsDone);
  onLang(() => setWords());
  const mat = new THREE.RawShaderMaterial({
    uniforms, vertexShader, fragmentShader, glslVersion: THREE.GLSL3,
    defines: small ? { STEPS: 44, STILL: 1 } : { STEPS: 72 },
    depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  const wordsMat = new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uFront: { value: target.textures[0] }, uBehind: { value: target.textures[1] }, uTexel: { value: new THREE.Vector2(1, 1) } },
    vertexShader: wordsVertex, fragmentShader: wordsFragment,
    defines: small ? { STILL: 1 } : {},
    depthTest: false, depthWrite: false,
  });
  const wordsQuad = new THREE.Mesh(quad.geometry, wordsMat);
  wordsQuad.frustumCulled = false;
  const wordsScene = new THREE.Scene();
  wordsScene.add(wordsQuad);
  const camera = new THREE.Camera();
  // while the sky is seen only through the window, only that part of the
  // screen is drawn (css pixels from the top left; null: all of it)
  let clip = null, tower = null, cw = 1, ch = 1;
  const draw = () => {
    if (clip) {
      const y = ch - clip.y - clip.h, r = target.width / cw;
      target.scissor.set(Math.floor(clip.x * r), Math.floor(y * r), Math.ceil(clip.w * r) + 2, Math.ceil(clip.h * r) + 2);
      target.scissorTest = true;
      renderer.setScissor(clip.x, y, clip.w, clip.h);
      renderer.setScissorTest(true);
    } else {
      target.scissorTest = false;
      renderer.setScissorTest(false);
    }
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(wordsScene, camera);
  };

  const state = { p: 0, sp: 0, l: 0, sl: 0, mx: 0, my: 0, sx: 0, sy: 0 };
  const e = new THREE.Euler(0, 0, 0, 'YXZ'), qt = new THREE.Quaternion();

  function place(dt = 1 / 60) {
    const k = ease(0.08, dt), km = ease(0.04, dt);
    // glide with the scroll, but jump along when the page jumps (a link, a reload)
    if (Math.abs(state.p - state.sp) > 0.25) state.sp = state.p;
    state.sp += (state.p - state.sp) * k;
    state.sx += (state.mx - state.sx) * km;
    state.sy += (state.my - state.sy) * km;
    if (Math.abs(state.l - state.sl) > 0.25) state.sl = state.l;
    state.sl += (state.l - state.sl) * k;
    const p = state.sp, l = state.sl;
    // behind the glass until EXIT, a short flight, then from DIVE a dive into a
    // cloud; then (l) on down through it and out below the cloud base, where the
    // tower stands, still sinking slowly as the tower turns
    const EXIT = 0.476, DIVE = 0.67;
    const dive = smooth(DIVE, 1, p);
    const out = smooth(0, 0.55, l);
    const y = 4 + 4 * smooth(EXIT - 0.1, DIVE, p) - 13 * dive - 15 * out - 6 * l;
    const z = -p * 150 - 30 * dive - 22 * l;
    const x = Math.sin(p * 3.2) * 6;
    uniforms.uCam.value.set(x, y, z);
    // the white thins as soon as we sink on: the inside of the cloud shows its shape
    // never quite white: the shape of the cloud stays in view all the way through
    uniforms.uWhite.value = smooth(DIVE - 0.02, 1, p) * 0.9 * (1 - smooth(0, 0.3, l));
    // the words come out of the haze as we leave the window, and go into the mist with us
    uniforms.uTextA.value = smooth(EXIT - 0.06, EXIT + 0.06, p) * (1 - smooth(0.76, 0.88, p));
    e.set(0.04 - 0.08 * smooth(EXIT - 0.1, DIVE, p) - 0.3 * smooth(DIVE, 0.95, p) * (1 - smooth(0.1, 0.55, l)) + 0.1 * smooth(0.3, 0.8, l) + state.sy * 0.05 * (1 - dive) * (1 - out),
      // (below the clouds, round the tower, the sky follows the hand less)
      Math.sin(p * 3.2 + 1.2) * 0.12 - state.sx * 0.08 * (1 - 0.45 * out),
      Math.sin(p * 4.1) * 0.025);
    qt.setFromEuler(e);
    uniforms.uRight.value.set(1, 0, 0).applyQuaternion(qt);
    uniforms.uUp.value.set(0, 1, 0).applyQuaternion(qt);
    uniforms.uFwd.value.set(0, 0, -1).applyQuaternion(qt);
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    cw = w; ch = h;
    renderer.setSize(w, h, false);
    // (the clouds a step smaller with the rest, when the machine cannot keep up)
    const res = RES * renderer.getPixelRatio() / BASE;
    target.setSize(Math.max(1, Math.round(w * res)), Math.max(1, Math.round(h * res)));
    wordsMat.uniforms.uTexel.value.set(1 / target.width, 1 / target.height);
    uniforms.uAspect.value = w / h;
    uniforms.uTan.value = Math.tan(THREE.MathUtils.degToRad(w < h ? 36 : 28));
    // turned from wide to tall or back: the words are set anew
    if (tallNow !== null) setWords();
  }
  addEventListener('resize', resize);
  resize();

  let last = beat.now;
  const turn = show('sky', 2, frame);
  // (drawn a step smaller when the machine cannot keep up: kit.js)
  const scale = scalable(renderer, renderer.getPixelRatio(), resize, { cheap: true });
  scale.running = () => turn.on;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    uniforms.uTime.value += dt;
    last = now;
    place(dt);
    const before = tower && tower();
    if (before) uniforms.uTower.value.set(...before); else uniforms.uTower.value.set(1, 0, 0);
    // fully in the mist there is nothing left to draw
    if (uniforms.uWhite.value < 0.99 || uniforms.uDark.value > 0) draw();
  }

  const cloudsReady = fetch(url('tex/clouds.bin')).then((r) => r.arrayBuffer()).then((buf) => {
    const tex = new THREE.Data3DTexture(new Uint8Array(buf), 64, 64, 64);
    tex.format = THREE.RedFormat;
    tex.minFilter = tex.magFilter = THREE.LinearFilter;
    tex.wrapS = tex.wrapT = tex.wrapR = THREE.RepeatWrapping;
    tex.unpackAlignment = 1;
    tex.needsUpdate = true;
    uniforms.uNoise.value = tex;
    // the layer that says how high the tops stand, by itself: a flat picture,
    // which the card looks into faster
    const N = 64, all = new Uint8Array(buf), at = 0.21 * N - 0.5, z = Math.floor(at), f = at - z, layer = new Float32Array(N * N);
    for (let i = 0; i < N * N; i++) layer[i] = (all[z * N * N + i] * (1 - f) + all[(z + 1) * N * N + i] * f) / 255;
    const tops = new THREE.DataTexture(Uint16Array.from(layer, THREE.DataUtils.toHalfFloat), N, N, THREE.RedFormat, THREE.HalfFloatType);
    tops.minFilter = tops.magFilter = THREE.LinearFilter;
    tops.wrapS = tops.wrapT = THREE.RepeatWrapping;
    tops.needsUpdate = true;
    uniforms.uTops.value = tops;
  }).finally(cloudsDone);
  // warm up while the page is still loading: fly the whole way once, out over the
  // words and into the cloud, one picture at a time, then go back to the window
  Promise.all([cloudsReady, wordsReady.catch(() => {})]).then(() => {
    const stops = [0.5, 0.62, 0.74, 0.86, 0];
    const next = () => {
      const p = stops.shift();
      state.p = state.sp = p;
      place();
      draw();
      if (stops.length) requestAnimationFrame(next);
      else { warmDone(); onReady && onReady(); }
    };
    requestAnimationFrame(next);
  });

  return {
    start() { if (turn.on) return; last = beat.now; turn.start(); },
    stop() { turn.stop(); },
    setProgress(p) { state.p = p; },
    setLower(l) { state.l = l; },
    setDark(d) { uniforms.uDark.value = d; },
    setClip(r) { clip = r; },
    // asked in every frame where the tower stands before it: [left, right,
    // top] (0..1, y up), or null
    setTower(f) { tower = f; },
    // drawn as large as fits this share of a frame (ms), measured out over the
    // clouds, where there is most of them
    calibrate(budget) {
      const was = { ...state }, held = clip;
      Object.assign(state, { p: 0.6, sp: 0.6 });
      clip = null;
      place();
      scale.fit(costOf(renderer, null, null, draw), budget);
      Object.assign(state, was);
      clip = held;
      place();
    },
    get white() { return uniforms.uWhite.value; },
    setPointer(x, y) { state.mx = x; state.my = y; },
  };
}
