// The work as a round tower of board-formed concrete. The windows are set into
// its wall along a spiral; scrolling turns the tower about its axis and lifts
// it, so one window after the other comes round to the middle. Everything is
// real geometry: the curve of the wall gives the perspective of every window.
import { THREE, url, task, warmUp, clamp, smooth, rect, scalable, costOf, cubeEnv, show, beat } from './kit.js';
import { lancet } from './hero.js';
import { RoomEnvironment } from '../lib/RoomEnvironment.js';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';

const V2 = THREE.Vector2;
const TAU = Math.PI * 2;
const H = 4 / 3;               // a window is 1 wide and H high
const R = 2.4;                 // radius of the tower
const STEP_A = THREE.MathUtils.degToRad(52);   // turn between two windows
const STEP_Y = 0.92;           // drop between two windows
const HAZE = [150, 150, 148];  // the air below the clouds, around the tower (sRGB)

// window: three stepped orders around a lancet, a lintel and a sill -----------
const W = 0.46, HS = 0.02;
// the picture the hand rests on: the glass before it clears, the room behind
// it is lit (its tone, linear, at rest and lit), and the picture draws a little
// nearer, shifting with the hand as a view through a window does
const TONE = { rest: new THREE.Color(0xb0b0b0).r, lit: new THREE.Color(0xf4f4f4).r };
const NEARER = 0.07;
const STILL = matchMedia('(prefers-reduced-motion: reduce)');
const TOUCH = matchMedia('(hover: none), (pointer: coarse)');

// a picture blurred: drawn very small, then large again, softly (and blurred
// once more where the browser can, to take out the last of the grain)
function soften(img) {
  const ia = img.naturalWidth / img.naturalHeight;
  const tiny = document.createElement('canvas');
  tiny.width = 22; tiny.height = Math.max(1, Math.round(22 / ia));
  const t = tiny.getContext('2d');
  t.imageSmoothingQuality = 'high';
  t.drawImage(img, 0, 0, tiny.width, tiny.height);
  const out = document.createElement('canvas');
  out.width = 256; out.height = Math.round(256 / ia);
  const o = out.getContext('2d');
  o.imageSmoothingQuality = 'high';
  if ('filter' in o) o.filter = 'blur(6px)';
  // (drawn a little past the edges, so the blur does not darken them)
  o.drawImage(tiny, -6, -6, out.width + 12, out.height + 12);
  return out;
}
// a picture that lies blurred and without its colours until its sharpness
// (userData.sharp, 0..1) is raised: then both come back together
function softly(mat, soft) {
  mat.userData.soft = { value: soft };
  mat.userData.sharp = { value: 0 };
  mat.onBeforeCompile = softShader;
  return mat;
}
function softShader(shader) {
  shader.uniforms.softMap = this.userData.soft;
  shader.uniforms.sharp = this.userData.sharp;
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\nuniform sampler2D softMap;\nuniform float sharp;')
    .replace('#include <map_fragment>', [
      '#ifdef USE_MAP',
      'vec4 seen = mix( texture2D( softMap, vMapUv ), texture2D( map, vMapUv ), sharp );',
      'seen.rgb = mix( vec3( dot( seen.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) ), seen.rgb, sharp );',
      'diffuseColor *= seen;',
      '#endif',
    ].join('\n'));
}
const ORDERS = [{ s: 0.13, sill: -0.56, d: 0.12 }, { s: 0.065, sill: -0.54, d: 0.07 }, { s: 0, sill: -0.52, d: 0.07 }];

function windowGeometry() {
  const orders = [];
  let z = 0;
  for (const o of ORDERS) {
    const shape = new THREE.Shape(rect(-0.5, -H / 2, 0.5, H / 2));
    shape.holes.push(new THREE.Path(lancet(W, HS, o.s, o.sill)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: o.d, bevelEnabled: false, curveSegments: 1 });
    g.translate(0, 0, z - o.d);
    orders.push(g);
    z -= o.d;
  }
  // the picture, a little larger than the opening so no light leaks past its edge
  const pic = new THREE.ShapeGeometry(new THREE.Shape(lancet(W, HS, 0.03, ORDERS[2].sill - 0.03)));
  pic.computeBoundingBox();
  const bb = pic.boundingBox, uv = pic.attributes.uv, pos = pic.attributes.position;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (pos.getY(i) - bb.min.y) / (bb.max.y - bb.min.y));
  pic.translate(0, 0, z - 0.005);
  const lintel = new THREE.BoxGeometry(1.08, 0.07, 0.2);
  lintel.translate(0, H / 2 + 0.035, -0.06);
  const sill = new THREE.BoxGeometry(1.04, 0.06, 0.22);
  sill.translate(0, -H / 2 - 0.03, -0.07);
  return { orders, pic, lintel, sill, picAspect: (bb.max.x - bb.min.x) / (bb.max.y - bb.min.y) };
}

// the wall: a cylinder built as a grid in (arc length, height), whose lines run
// along every window edge, so each opening is cut exactly ---------------------
function wallGeometry(spots, top, bottom, tile) {
  const C = TAU * R;
  const us = new Set(), vs = new Set([top, bottom]);
  for (let k = 0; k <= 180; k++) us.add(+(k * C / 180).toFixed(5));
  const wrap = (u) => ((u % C) + C) % C;
  for (const s of spots) {
    us.add(+wrap(s.u - 0.5).toFixed(5)); us.add(+wrap(s.u + 0.5).toFixed(5));
    vs.add(s.y - H / 2); vs.add(s.y + H / 2);
  }
  const U = [...us].sort((a, b) => a - b), V = [...vs].filter((v) => v <= top && v >= bottom).sort((a, b) => a - b);
  const pos = [], nor = [], uv = [];
  const hole = (u, v) => spots.some((s) => {
    let du = Math.abs(u - s.u) % C; du = Math.min(du, C - du);
    return du < 0.5 && Math.abs(v - s.y) < H / 2;
  });
  const P = (u, v) => { const a = u / R; return [Math.sin(a) * R, v, Math.cos(a) * R]; };
  const N = (u) => { const a = u / R; return [Math.sin(a), 0, Math.cos(a)]; };
  for (let i = 0; i < U.length - 1; i++) {
    for (let j = 0; j < V.length - 1; j++) {
      const u0 = U[i], u1 = U[i + 1], v0 = V[j], v1 = V[j + 1];
      if (hole((u0 + u1) / 2, (v0 + v1) / 2)) continue;
      const q = [[u0, v0], [u1, v0], [u1, v1], [u0, v0], [u1, v1], [u0, v1]];
      for (const [u, v] of q) { pos.push(...P(u, v)); nor.push(...N(u)); uv.push(u / tile, v / tile); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

export function createWorks(canvas, images, { onReady } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    return null;
  }
  // (beyond one and a half the extra pixels cannot be seen in this soft, misty light)
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // the shadows only change when the tower moves, not when the eye does
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  // the far side of the tower and the ground sink into the haze around it
  scene.fog = new THREE.Fog(new THREE.Color().setRGB(HAZE[0] / 255, HAZE[1] / 255, HAZE[2] / 255, THREE.SRGBColorSpace), 9, 30);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.3;
  pm.dispose();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

  // materials -----------------------------------------------------------------
  const loader = new THREE.TextureLoader();
  let pending = 3;
  const texDone = task(3), warmDone = task(3);
  const done = () => { if (--pending === 0) { texDone(); requestAnimationFrame(warm); } };
  const tex = (name, srgb) => {
    const t = loader.load(url(`tex/${name}.jpg`), done, undefined, done);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const maps = [tex('wall_diff', true), tex('wall_nor', false), tex('wall_arm', false)];
  // one concrete for all of the tower. What sets one part apart from another,
  // its tone and how the formwork lies on it, is written into its geometry, so
  // the parts can be joined and drawn in one go, with one material
  const concrete = new THREE.MeshStandardMaterial({
    vertexColors: true, map: maps[0], normalMap: maps[1], normalScale: new V2(1.3, 1.3),
    aoMap: maps[2], roughnessMap: maps[2], roughness: 1, metalness: 0,
  });
  concrete.onBeforeCompile = cubeEnv(renderer, scene.environment);
  const cast = (geometry, tone, repeat = [1, 1], offset = [0, 0]) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    const uv = g.attributes.uv, c = new THREE.Color(tone), col = new Float32Array(uv.count * 3);
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * repeat[0] + offset[0], uv.getY(i) * repeat[1] + offset[1]);
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  };
  // (the parts joined, each already where it stands)
  const build = (parts) => {
    const m = new THREE.Mesh(mergeGeometries(parts), concrete);
    m.castShadow = m.receiveShadow = true;
    return m;
  };

  // the tower -----------------------------------------------------------------
  const N = images.length;
  const spots = images.map((_, i) => ({ a: i * STEP_A, u: i * STEP_A * R, y: -i * STEP_Y }));
  const top = H / 2 + 0.55;
  const bottom = spots[N - 1].y - 40;   // the foot is never seen: the earth comes up over it
  const tower = new THREE.Group();
  scene.add(tower);

  tower.add(build([cast(wallGeometry(spots, top, bottom, 2.6), 0xc2c0bb)]));

  // the crown: cornice on corbels, a parapet, battlements, the flat roof inside
  // (all of it one piece: its parts are gathered here)
  const crown = [];
  const lay = (g, y, ...look) => crown.push(cast(g, ...look).translate(0, y, 0));
  lay(new THREE.CylinderGeometry(R + 0.08, R + 0.08, 0.15, 128), top + 0.075, 0xd0cec9, [9, 0.18]);
  // the parapet: a solid ring of wall as thick as the battlements on it, so they
  // stand on stone all the way through, seen from outside or from the roof
  const ringParts = [];
  for (let k = 0; k < 24; k++) ringParts.push(segment(R - 0.17, R + 0.03, (k / 24) * TAU, ((k + 1) / 24) * TAU + 0.002, 0.27, 0.004));
  lay(mergeGeometries(ringParts), top + 0.145, 0xc2c0bb, [0.5, 0.5], [0.13, 0.41]);
  // under the paving, the dark of its joints
  const roof = new THREE.Mesh(new THREE.CircleGeometry(R + 0.03, 96), new THREE.MeshStandardMaterial({ color: 0x3c3b38, roughness: 1 }));
  roof.rotation.x = -Math.PI / 2;
  roof.position.y = top + 0.2;
  tower.add(roof);
  // battlements and corbels: segments of the ring, with chamfered edges and
  // the formwork at its true scale
  const stone = [0xcfcdc8, [0.5, 0.5], [0.21, 0.63]];
  function segment(r0, r1, a0, a1, h, bevel) {
    const sh = new THREE.Shape();
    const n = 10;
    // drawn as (x, -z): after laying the shape flat it lands at (x, z) on the ring
    // (begun with a move: a shape that begins with a line starts from its origin,
    // the middle of the tower, and every block would reach in to it)
    for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * k / n; sh[k ? 'lineTo' : 'moveTo'](Math.sin(a) * r1, -Math.cos(a) * r1); }
    for (let k = n; k >= 0; k--) { const a = a0 + (a1 - a0) * k / n; sh.lineTo(Math.sin(a) * r0, -Math.cos(a) * r0); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: h - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 4 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, bevel, 0);
    return g;
  }
  const nM = 22, gapM = 0.42;      // merlons, and the share of each bay left open
  for (let k = 0; k < nM; k++) {
    const a0 = (k / nM) * TAU, a1 = ((k + 1 - gapM) / nM) * TAU;
    lay(segment(R - 0.17, R + 0.03, a0, a1, 0.27, 0.012), top + 0.41, ...stone);
  }
  const nC = 44;
  for (let k = 0; k < nC; k++) {
    const a0 = (k / nC) * TAU, a1 = ((k + 0.42) / nC) * TAU;
    lay(segment(R - 0.02, R + 0.085, a0, a1, 0.12, 0.008), top - 0.12, ...stone);
  }
  // the roof, seen from above as we come down: slabs of stone laid in rings
  // round one round stone in the middle, each slab a little different in height
  const HUB = 0.3;
  const slabs = [];
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const rings = [HUB, 0.64, 0.98, 1.34, 1.7, 2.06, R + 0.03];
  for (let r = 0; r < rings.length - 1; r++) {
    const r0 = rings[r] + 0.012, r1 = rings[r + 1] - 0.012, n = Math.round((TAU * (r0 + r1) / 2) / 0.52);
    const turn = rnd() * TAU;
    for (let k = 0; k < n; k++) {
      const a0 = turn + (k / n) * TAU + 0.012 / r0, a1 = turn + ((k + 1) / n) * TAU - 0.012 / r0;
      const g = segment(r0, r1, a0, a1, 0.03 + rnd() * 0.012, 0.006);
      g.translate(0, top + 0.2, 0);
      slabs.push(g);
    }
  }
  const pave = [0xb3b1ac, [0.45, 0.45], [0.37, 0.11]];
  lay(mergeGeometries(slabs), 0, ...pave);
  lay(new THREE.CylinderGeometry(HUB - 0.012, HUB - 0.012, 0.038, 40), top + 0.2 + 0.019, ...pave);
  tower.add(build(crown));

  // the windows, set into the wall along the spiral
  const geo = windowGeometry();
  const tones = [0xcac8c3, 0xaeaca7, 0x9a9893];
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, roughness: 0.08, envMapIntensity: 1.6, depthWrite: false });
  const glow = [], views = [];
  const windows = images.map((img, i) => {
    const g = new THREE.Group();
    const s = spots[i];
    g.position.set(Math.sin(s.a) * (R + 0.004), s.y, Math.cos(s.a) * (R + 0.004));
    g.rotation.y = s.a;
    g.add(build([
      ...geo.orders.map((og, k) => cast(og, tones[k], [0.62, 0.62], [(i * 0.37 + k * 0.2) % 1, (i * 0.61) % 1])),
      ...[geo.lintel, geo.sill].map((lg) => cast(lg, 0xd2d0cb, [0.62, 0.62], [(i * 0.53) % 1, 0.3])),
    ]));
    const picTex = new THREE.Texture();
    picTex.colorSpace = THREE.SRGBColorSpace;
    const softTex = new THREE.Texture();
    softTex.colorSpace = THREE.SRGBColorSpace;
    const fit = () => {
      if (!img.naturalWidth) return;
      picTex.image = img;
      picTex.needsUpdate = true;
      softTex.image = soften(img);
      softTex.needsUpdate = true;
      const ia = img.naturalWidth / img.naturalHeight;
      const sx = Math.min(1, geo.picAspect / ia), sy = Math.min(1, ia / geo.picAspect);
      picTex.repeat.set(sx, sy);
      picTex.offset.set((1 - sx) / 2, (1 - sy) / 2);
      // (on the graphics card at once, not when the window first comes round)
      renderer.initTexture(picTex);
      renderer.initTexture(softTex);
      view.sx = sx; view.sy = sy;
    };
    const view = { tex: picTex, soft: softTex, sx: 0, sy: 0, k: 0, s: 0 };
    if (img.complete) fit(); else img.addEventListener('load', fit, { once: true });
    const pic = new THREE.Mesh(geo.pic, softly(new THREE.MeshBasicMaterial({ map: picTex, color: 0xb0b0b0 }), softTex));
    pic.receiveShadow = true;
    g.add(pic);
    // (each its own glass: the one coming round to the front lights up, as if a
    // lamp came on behind it)
    const glass = new THREE.Mesh(geo.pic, glassMat.clone());
    glass.material.emissive.setHex(0xfff2e2);
    glass.material.emissiveIntensity = 0;
    glow.push({ k: 0 });
    views.push(Object.assign(view, { pic: pic.material, glass: glass.material, panes: [pic, glass] }));
    glass.position.z = 0.012;
    g.add(glass);
    tower.add(g);
    return g;
  });

  // light: a low sun from the left, so the round wall turns from light into shade
  const sun = new THREE.DirectionalLight(0xffffff, 3.2);
  sun.position.set(-7, 6, 6);
  sun.target.position.set(0, 0, 0);
  sun.castShadow = true;
  // (the map covers just the tower, as wide as it is and as high as is ever in
  // view: it is drawn anew in every frame the tower turns)
  const TEXEL = 9 / 2048, SW = 616, SH = 820;
  sun.shadow.mapSize.set(2 * SW, 2 * SH);
  Object.assign(sun.shadow.camera, { left: -SW * TEXEL, right: SW * TEXEL, top: SH * TEXEL, bottom: -SH * TEXEL, near: 1, far: 30 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const sky = new THREE.HemisphereLight(0xffffff, 0x666666, 0.45);
  scene.add(sky);

  // camera --------------------------------------------------------------------
  let dist = 5, cw = 1, ch = 1;   // (cw, ch: the canvas on the page, css pixels)
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    cw = w; ch = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 44 : 30;
    // the window in front takes a little under half the height of the screen
    dist = (H / 0.46) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  const state = { p: 0, sp: 0, mx: 0.5, my: 0.5, sx: 0.5, sy: 0.5, d: 0, sd: 0, a: 0, sa: 0, hover: false, target: -1 };
  const look = new THREE.Vector3();
  // flying into a window: 0 where the scroll has us, 1 so close that its
  // picture is all there is to see
  const zoom = { i: 0, k: 0 };
  const zc = new THREE.Vector3(), zn = new THREE.Vector3();
  const PIC_Y = (ORDERS[2].sill + HS) / 2, PIC_Z = -ORDERS.reduce((s, o) => s + o.d, 0);
  // (the window's own corners; and how far a window may have turned from the
  // front, in windows, and still be pointed at)
  const OPENING = [[-0.5, H / 2], [0.5, H / 2], [0.5, -H / 2], [-0.5, -H / 2]], REACH = 0.85;
  const QUAD = [[-0.6, H / 2 + 0.11], [0.6, H / 2 + 0.11], [0.6, -H / 2 - 0.1], [-0.6, -H / 2 - 0.1]], quadV = new THREE.Vector3();
  let last = beat.now;
  function place() {
    // a soft follow, the same at any frame rate: the tower has weight
    const now = beat.now, dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const k = 1 - Math.exp(-dt * 4.2), km = 1 - Math.exp(-dt * 3);
    state.sp += (state.p - state.sp) * k;
    state.sd += (state.d - state.sd) * k;
    state.sa += (state.a - state.sa) * k;
    state.sx += (state.mx - state.sx) * km;
    state.sy += (state.my - state.sy) * km;
    // turns freely with the scroll, no stops at the windows
    const f = state.sp * (N - 1), d = state.sd;
    tower.rotation.y = -f * STEP_A;
    // lift it so the window in front sits at eye level; at the end it keeps
    // rising a little, as if we went on sinking while the earth comes up
    tower.position.y = f * STEP_Y + smooth(0, 1, d) * 1.6;
    // flying in: we come down from above the crown, the tower rising into view
    const a = state.sa, high = 9 * (1 - a) * (1 - a) * (3 - 2 * (1 - a)) / 1;
    const ox = (state.sx - 0.5) * 0.6 * (1 - d), oy = (state.sy - 0.5) * -0.35 * (1 - d);
    camera.position.set(ox, 0.12 + oy + high, R + dist);
    look.set(ox * 0.2, -0.1 + high - (1 - a) * 1.2, 0);
    if (zoom.k > 0) {
      // straight at the middle of its picture, down the line it faces, until the
      // straight part of the picture fills the screen
      const g = windows[zoom.i];
      g.updateWorldMatrix(true, false);
      zc.set(0, PIC_Y, PIC_Z).applyMatrix4(g.matrixWorld);
      zn.set(0, 0, 1).transformDirection(g.matrixWorld);
      const fill = Math.min(W * 0.92 / camera.aspect, -ORDERS[2].sill * 0.9) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
      look.lerp(zc, zoom.k);
      camera.position.lerp(zc.addScaledVector(zn, fill), zoom.k);
    }
    camera.lookAt(look);
    // the window coming round to the front lights up behind its glass as it
    // arrives, while still scrolling, brightest when it faces you square, and
    // dims again as it turns away
    const turnAt = tower.rotation.y / -STEP_A, front = clamp(Math.round(turnAt), 0, N - 1), kg = 1 - Math.exp(-dt * 8);
    const facing = 1 - smooth(0.06, 0.45, Math.abs(turnAt - front));
    const arrived = state.a > 0.85 && state.d < 0.1 ? 1 : 0;
    glow.forEach((g, i) => {
      const to = state.hover && i === state.target ? 0.75 : i !== front ? 0 : 0.75 * facing * arrived;
      if (Math.abs(to - g.k) < 0.001) return;
      g.k += (to - g.k) * kg;
    });
    // the one the cursor has settled on is looked into: its picture comes clear
    // out of the blur, its glass clears, its room is lit, its picture draws a
    // little nearer and shifts a little with the hand, inside the window; all
    // of it eased in and, as the cursor lets go, out again. (Without a cursor,
    // on a touch screen, the one in front comes clear as it faces you; and
    // the one flown into is always clear.)
    const kv = 1 - Math.exp(-dt * 3.2), ks = 1 - Math.exp(-dt * 4), move = STILL.matches ? 0 : 1;
    views.forEach((v, i) => {
      // (round the back of the tower its pane is not drawn)
      const seen = Math.cos((turnAt - i) * STEP_A) > -0.15;
      for (const m of v.panes) m.visible = seen;
      const to = state.hover && i === state.target ? 1 : 0;
      v.k = Math.abs(to - v.k) < 0.0005 ? to : v.k + (to - v.k) * kv;
      const clear = Math.max(to, i === zoom.i && zoom.k > 0 ? 1 : 0, TOUCH.matches && i === front ? facing * arrived : 0);
      v.s = Math.abs(clear - v.s) < 0.0005 ? clear : v.s + (clear - v.s) * ks;
      v.pic.userData.sharp.value = v.s * v.s * (3 - 2 * v.s);
      const e = v.k * v.k * (3 - 2 * v.k), gk = glow[i].k;
      v.glass.opacity = (0.16 + 0.2 * gk) * (1 - 0.8 * e);
      v.glass.emissiveIntensity = 0.85 * gk * (1 - 0.85 * e);
      v.pic.color.setScalar(TONE.rest + (TONE.lit - TONE.rest) * e);
      if (!v.sx) return;
      const near = 1 + NEARER * e * move, rx = v.sx / near, ry = v.sy / near;
      v.tex.repeat.set(rx, ry);
      // (the hand across the window moves the picture a little within its margin)
      const hx = clamp((state.sx - 0.5) * 1.6, -0.5, 0.5), hy = clamp((state.sy - 0.5) * 0.9, -0.5, 0.5);
      v.tex.offset.set((1 - rx) / 2 - hx * (v.sx - rx), (1 - ry) / 2 + hy * (v.sy - ry));
    });
  }

  const turn = show('works', 1, frame);
  // (drawn a step smaller when the machine cannot keep up: kit.js)
  const scale = scalable(renderer, renderer.getPixelRatio(), resize);
  scale.running = () => turn.on;
  // warm up while the page is still loading: the tower once at the first window,
  // once halfway round and once at the last, each a picture of its own, so every
  // texture, every material and the shadows are ready before it is ever seen
  function warm() {
    const stops = [0, 0.5, 1];
    const next = (first) => {
      const p = stops.shift();
      Object.assign(state, { p, sp: p, a: 1, sa: 1, d: 0, sd: 0 });
      place();
      renderer.shadowMap.needsUpdate = true;
      if (first) warmUp(renderer, scene, camera); else renderer.render(scene, camera);
      if (stops.length) { requestAnimationFrame(() => next(false)); return; }
      Object.assign(state, { p: 0, sp: 0, a: 0, sa: 0 });
      shadowAt = '';
      warmDone();
      onReady && onReady();
    };
    next(true);
  }

  let shadowAt = '';
  // as the earth comes up over the tower, only what is still above it is drawn
  // (css pixels from the top of the canvas)
  let seen = Infinity;
  function frame() {
    const h = ch;
    if (seen < h) {
      if (seen <= 0) return;
      renderer.setScissor(0, h - seen, cw, seen);
      renderer.setScissorTest(true);
    } else renderer.setScissorTest(false);
    place();
    const at = tower.rotation.y.toFixed(4) + tower.position.y.toFixed(4);
    if (at !== shadowAt) { shadowAt = at; renderer.shadowMap.needsUpdate = true; }
    renderer.render(scene, camera);
  }

  return {
    count: N,
    // drawn as large as fits this share of a frame (ms), measured at the first window
    calibrate(budget) {
      const was = { ...state };
      Object.assign(state, { p: 0, sp: 0, a: 1, sa: 1, d: 0, sd: 0 });
      place();
      scale.fit(costOf(renderer, scene, camera), budget);
      Object.assign(state, was);
    },
    start() {
      if (turn.on) return;
      // (seen again, it stands where the scroll has it at once: the soft follow
      // is for the scroll, and would otherwise make up all the way it missed
      // while unseen, as after a reload further down, turning through every window)
      state.sp = state.p; state.sd = state.d; state.sa = state.a;
      last = beat.now;
      turn.start();
    },
    stop() { turn.stop(); },
    setProgress(p) { state.p = p; },
    setDescent(d) { state.d = d; },
    setSeen(px) { seen = px; },
    // 0 high above the tower, 1 at the first window
    setArrive(a) { state.a = a; },
    setPointer(x, y) { state.mx = x; state.my = y; },
    // the hand on window i (or on none, -1), the one that is looked into
    setHover(on, i = -1) { state.hover = on; state.target = i; },
    setZoom(i, k) { zoom.i = i; zoom.k = k; },
    // which window is in front
    get active() { return clamp(Math.round(tower.rotation.y / -STEP_A), 0, N - 1); },
    // what of the screen the tower's wall is sure to cover: [left, right, top]
    // (0..1 across it, y up), or null while it cannot be said simply
    cover() {
      if (!turn.on || zoom.k > 0 || state.sa < 0.3) return null;
      const D = Math.hypot(camera.position.x, camera.position.z), at = Math.atan2(camera.position.x, camera.position.z), edge = Math.acos(R / D);
      const y1 = tower.position.y + top, y0 = Math.min(camera.position.y - 4, y1 - 1);
      let l = -1, r = 1, t = 1;
      for (const y of [y0, y1]) {
        for (const s of [-1, 0, 1]) {
          quadV.set(Math.sin(at + s * edge) * R, y, Math.cos(at + s * edge) * R).project(camera);
          if (s < 0) l = Math.max(l, quadV.x); else if (s > 0) r = Math.min(r, quadV.x);
          if (y === y1) t = Math.min(t, quadV.y);
        }
      }
      // (a little within, for the smoothed edge)
      l = (l + 1) / 2 + 0.006; r = (r + 1) / 2 - 0.006; t = (t + 1) / 2 - 0.015;
      return r > l && t > 0 ? [l, r, t] : null;
    },
    // the window under the hand (css pixels), or -1: not only the one in front,
    // but the ones beside it too, until they have turned well away
    aim(x, y) {
      const turnAt = tower.rotation.y / -STEP_A, front = this.active;
      for (const i of [front, front - 1, front + 1]) {
        if (i < 0 || i >= N || Math.abs(turnAt - i) > REACH) continue;
        if (inside(this.quadOf(i, OPENING), x, y)) return i;
      }
      return -1;
    },
    // where window i is on the screen, the box round it (css pixels)
    rectOf(i) {
      const q = this.quadOf(i, OPENING), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
      const x0 = Math.min(...xs), y0 = Math.min(...ys);
      return { x: x0, y: y0, w: Math.max(...xs) - x0, h: Math.max(...ys) - y0 };
    },
    // the four corners of window i as they are seen (css pixels: top left, top
    // right, bottom right, bottom left): of the window itself, or (by default)
    // with lintel and sill and a little air, for the cursor that settles round it
    quadOf(i, corners = QUAD) {
      const g = windows[i];
      g.updateWorldMatrix(true, false);
      const w = cw, h = ch;
      return corners.map(([x, y]) => {
        quadV.set(x, y, 0.02).applyMatrix4(g.matrixWorld).project(camera);
        return [(quadV.x + 1) / 2 * w, (1 - quadV.y) / 2 * h];
      });
    },
  };
}

// (a point inside a four-cornered shape that bulges nowhere inwards)
function inside(q, x, y) {
  let sign = 0;
  for (let k = 0; k < 4; k++) {
    const [ax, ay] = q[k], [bx, by] = q[(k + 1) % 4];
    const s = Math.sign((bx - ax) * (y - ay) - (by - ay) * (x - ax));
    if (s && sign && s !== sign) return false;
    if (s) sign = s;
  }
  return true;
}
