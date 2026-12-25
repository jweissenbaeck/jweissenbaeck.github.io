// Behind the windows of the tower: a room inside its stone. Walls of coursed
// stone on a base of dressed blocks, pilasters between the paintings, a cornice
// under the wooden ceiling. Flying in through a window, the visitor comes up to
// the long wall, where the pictures of that work hang in gilt frames, each in
// a bay between two pilasters, and walks along them. All of it is real
// geometry; the textures are scanned (Poly Haven, CC0).
import { THREE, url, motes, dotSprite, warmUp, clamp, smooth, rect, fbm, scalable, costOf, cubeEnv, show, beat } from './kit.js';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';
import { RoomEnvironment } from '../lib/RoomEnvironment.js';

const V2 = THREE.Vector2, V3 = THREE.Vector3;
const CEIL = 4.1;            // the height of the room
const EYE = 1.62;            // the eye
const VIEW = 4.7;            // how far from the wall the visitor walks (on a tall screen further back)
const DEEP = 12;             // the depth of the room
const LEFT = -8, RIGHT = 30; // the long wall, built once, longer than any hanging
const PLINTH = 0.52;         // the base of dressed stone at the foot of the walls
const PLATE = CEIL - 0.32;   // the underside of the cornice under the ceiling
const POST = 0.34;           // the pilasters between the paintings
const SLOTS = 7;             // paintings at most
// the hanging: the height of each painting (the first is the one from the window),
// how much higher than the line it hangs, the space to the next
const SIZES = [1.5, 0.84, 1.2, 0.7, 1.32, 0.9, 1.12];
const LIFT = [0, 0.12, 0.02, 0.14, -0.04, 0.1, 0];
const GAP = 0.78;
const LINE = 1.84;           // the middle of the line of paintings
const LAMPS = Math.ceil(SLOTS / 2);   // iron chandeliers, over every other space between the paintings
const RING_Y = 2.62;         // how low they hang (the arms)


// a texture laid on by the face it is on, in metres: every piece gets it at
// its true scale, from a place of its own, its grain along its length
function grain(g, tile, along = 'x') {
  const p = g.attributes.position, n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  const ou = Math.random() * 9, ov = Math.random() * 9;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let u, v;
    if (az >= ax && az >= ay) { u = x; v = y; } else if (ax >= ay) { u = z; v = y; } else { u = x; v = z; }
    if (along === 'y' && ay < 0.5) [u, v] = [v, u];
    uv[i * 2] = u / tile + ou; uv[i * 2 + 1] = v / tile + ov;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
const merge = (list) => mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)));
const box = (w, h, d, x, y, z, tile, along) => { const b = new THREE.BoxGeometry(w, h, d); b.translate(x, y, z); return grain(b, tile, along); };

// a picture frame: an old gilt moulding of a real profile, swept round the
// picture and mitred at the corners, its hollows darker with the dirt of years;
// inside it a slip of linen gone yellow. The profile, from the sight edge out (across, up, both
// as parts of the moulding's width): a bead, a hollow, a rising cove, the
// rounded crown, a step, a small bead, the outer edge down to the wall.
const PROFILE = [[0, 0], [0, 0.18], [0.03, 0.3], [0.07, 0.33], [0.11, 0.27], [0.16, 0.22], [0.3, 0.27], [0.44, 0.4],
  [0.55, 0.5], [0.64, 0.53], [0.73, 0.5], [0.8, 0.42], [0.85, 0.38], [0.89, 0.41], [0.94, 0.4], [0.98, 0.33], [1, 0.24], [1, 0]];
function moulding(hw, hh, B, H) {
  const pts = PROFILE.map(([d, z]) => [d * B, z * H]);
  // each segment's normal in (across, up); a vertex shares it with the next
  // segment only where the profile bends gently, so the edges stay crisp
  const segN = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const dd = pts[i + 1][0] - pts[i][0], dz = pts[i + 1][1] - pts[i][1], l = Math.hypot(dd, dz) || 1;
    segN.push([-dz / l, dd / l]);
  }
  const normalAt = (seg, end) => {
    const n = segN[seg], other = segN[seg + (end ? 1 : -1)];
    if (!other || n[0] * other[0] + n[1] * other[1] < 0.7) return n;
    const a = n[0] + other[0], b = n[1] + other[1], l = Math.hypot(a, b);
    return [a / l, b / l];
  };
  const top = Math.max(...pts.map((q) => q[1]));
  const pos = [], nor = [], col = [], uv = [];
  // each side: which way is out, which way it runs, its half length, how far out it lies
  const sides = [[[0, 1], [1, 0], hw, hh], [[0, -1], [-1, 0], hw, hh], [[1, 0], [0, -1], hh, hw], [[-1, 0], [0, 1], hh, hw]];
  for (const [o, a, half, at] of sides) {
    for (let i = 0; i < pts.length - 1; i++) {
      const v = [];
      for (const [k, end] of [[i, 0], [i + 1, 1]]) {
        const [d, z] = pts[k], e = half + d, n = normalAt(i, end);
        const cx = o[0] * (at + d), cy = o[1] * (at + d);
        // (worn darker in the hollows and at the foot, brightest on the crown)
        const c = 0.55 + 0.45 * Math.pow(z / top, 0.8);
        for (const sgn of [-1, 1]) v.push({ p: [cx + sgn * a[0] * e, cy + sgn * a[1] * e, z], n: [o[0] * n[0], o[1] * n[0], n[1]], c, u: sgn * e, d });
      }
      // v: start and end of the side at this point of the profile, then at the next
      for (const q of [v[0], v[1], v[3], v[0], v[3], v[2]]) {
        pos.push(...q.p); nor.push(...q.n); col.push(q.c, q.c, q.c); uv.push(q.u / 0.5, q.d / 0.5);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
function frameParts(w, h) {
  const slip = 0.04 + h * 0.02, B = 0.085 + h * 0.05;
  const gold = moulding(w / 2 + slip, h / 2 + slip, B, B * 0.55);
  // the slip: a flat band of linen, a little bevelled towards the picture
  const s = new THREE.Shape(rect(-w / 2 - slip - 0.01, -h / 2 - slip - 0.01, w / 2 + slip + 0.01, h / 2 + slip + 0.01));
  s.holes.push(new THREE.Path(rect(-w / 2, -h / 2, w / 2, h / 2)));
  const linen = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1, curveSegments: 1 });
  linen.translate(0, 0, 0.008);
  grain(linen, 0.3);
  return { gold, linen, border: slip + B, top: h / 2 + slip + B };
}

// a chain of forged links, from its start straight up the given length
function chain(length, link = 0.04) {
  const out = [];
  const n = Math.max(1, Math.round(length / link));
  for (let i = 0; i < n; i++) {
    const t = new THREE.TorusGeometry(0.012, 0.003, 4, 10);
    t.scale(1, 1.55, 1);
    if (i % 2) t.rotateY(Math.PI / 2);
    t.translate(0, (i + 0.5) * (length / n), 0);
    out.push(grain(t, 0.5));
  }
  return out;
}

// a chandelier of forged iron, gothic: a turned shaft ending below in a knob,
// six arms curling out from it and up to their candles, each with a scroll
// under it, a crown of small points round the shaft above; hung on a chain
function chandelier(drop) {
  const iron = [], wax = [], wicks = [];
  const ARMS = 6, R = 0.42, TOP = 0.12;
  const V = (x, y) => new V3(x, y, 0);
  // (below it ends in a small round knob, no point)
  const shaft = new THREE.LatheGeometry([[0, -0.162], [0.016, -0.158], [0.028, -0.148], [0.033, -0.136], [0.028, -0.124], [0.05, -0.07],
    [0.072, -0.025], [0.072, 0.012], [0.042, 0.035], [0.022, 0.08], [0.017, 0.27], [0.034, 0.3], [0.034, 0.32], [0.017, 0.35], [0.015, 0.52], [0, 0.52]]
    .map(([r, y]) => new V2(r, y)), 18);
  iron.push(grain(shaft, 0.4));
  const tube = (pts, r, seg = 28) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 6);
  for (let k = 0; k < ARMS; k++) {
    const a = (k / ARMS) * Math.PI * 2 + 0.3;
    const parts = [
      // the arm: out and a little down from the shaft, then up to the candle
      tube([V(0.05, 0), V(0.16, -0.07), V(0.3, -0.05), V(0.39, 0.03), V(R, TOP)], 0.009),
      // the scroll under it
      tube([V(0.13, -0.055), V(0.17, -0.12), V(0.13, -0.17), V(0.095, -0.135), V(0.115, -0.105), V(0.135, -0.12)], 0.0055, 22),
      // a small curl where it rises
      tube([V(0.36, 0.0), V(0.33, -0.05), V(0.29, -0.04), V(0.3, -0.015)], 0.005, 14),
    ];
    const pan = new THREE.CylinderGeometry(0.046, 0.03, 0.01, 16);
    pan.translate(R, TOP + 0.005, 0);
    const socket = new THREE.CylinderGeometry(0.019, 0.024, 0.05, 12);
    socket.translate(R, TOP + 0.035, 0);
    parts.push(pan, socket);
    for (const g of parts) { g.rotateY(a); iron.push(grain(g, 0.4)); }
    const ch = 0.13 + ((k * 5) % 4) * 0.022, cr = 0.017 + (k % 2) * 0.002;
    const c = new THREE.CylinderGeometry(cr, cr * 1.05, ch, 14);
    c.translate(R, TOP + 0.06 + ch / 2, 0);
    c.rotateY(a);
    wax.push(grain(c, 0.3));
    wicks.push(new V3(R, TOP + 0.06 + ch + 0.008, 0).applyAxisAngle(new V3(0, 1, 0), a));
  }
  // the crown: a ring round the shaft, small points rising from it
  const ring = new THREE.TorusGeometry(0.1, 0.007, 6, 40);
  ring.rotateX(Math.PI / 2);
  ring.translate(0, 0.3, 0);
  iron.push(grain(ring, 0.4));
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const spike = new THREE.ConeGeometry(0.012, 0.07, 4);
    spike.translate(Math.cos(a) * 0.1, 0.335, Math.sin(a) * 0.1);
    iron.push(grain(spike.toNonIndexed(), 0.4));
    const bar = new THREE.CylinderGeometry(0.004, 0.004, 0.08, 4);
    bar.rotateZ(Math.PI / 2);
    bar.translate(0.06, 0.3, 0);
    bar.rotateY(-a);
    iron.push(grain(bar, 0.4));
  }
  for (const l of chain(drop - 0.52)) { l.translate(0, 0.52, 0); iron.push(l); }
  return { iron: merge(iron), wax: merge(wax), wicks };
}

// a candle flame, a soft drop of light
function flameTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 96, 1, 32, 84, 58);
  grd.addColorStop(0, 'rgba(255,252,240,1)');
  grd.addColorStop(0.22, 'rgba(255,222,150,.95)');
  grd.addColorStop(0.55, 'rgba(255,150,50,.45)');
  grd.addColorStop(1, 'rgba(255,110,20,0)');
  g.fillStyle = grd;
  g.beginPath();
  g.moveTo(32, 6);
  g.bezierCurveTo(44, 46, 56, 86, 32, 122);
  g.bezierCurveTo(8, 86, 20, 46, 32, 6);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// old gilding: the gold rubbed through in patches to the wood under it,
// dulled and darkened with grime, finely scratched. One picture for its colour,
// one for how rough and how metallic each spot is (green and blue, as three.js
// reads them); mirrored where it repeats, so no seam shows
function agedGilt(size = 256) {
  const col = new Uint8Array(size * size * 4), arm = new Uint8Array(size * size * 4);
  const linen = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size, v = y / size, i = (y * size + x) * 4;
      const big = fbm(u * 5, v * 5, 1.3), fine = fbm(u * 22, v * 22, 7.1), streak = fbm(u * 2.5, v * 34, 3.7);
      // (rubbed through in wide patches, down to the wood)
      const worn = smooth(0.03, 0.2, big + fine * 0.4);
      const grime = smooth(0.05, 0.35, fbm(u * 9, v * 9, 9.2) + streak * 0.3);
      const k = 0.78 + fine * 0.5;
      // the wood under it: brown, its grain running along the moulding
      // (u runs along it, v across)
      const wg = 0.72 + 0.5 * (0.5 + fbm(u * 1.6, v * 70, 5.3)) + 0.18 * fbm(u * 6, v * 180, 2.2);
      // gold, the wood where it is worn through, the dirt over both
      let r = 152 * k, g = 126 * k, b = 82 * k;
      r += (88 * wg - r) * worn; g += (58 * wg - g) * worn; b += (36 * wg - b) * worn;
      r += (46 - r) * grime * 0.7; g += (38 - g) * grime * 0.7; b += (28 - b) * grime * 0.7;
      col.set([r, g, b, 255], i);
      const metal = (1 - worn) * (1 - grime * 0.75);
      arm.set([255, 255 * (0.42 + fine * 0.3 + (1 - metal) * 0.45), 255 * metal, 255], i);
      // linen: yellowed, with stains
      const st = smooth(0.1, 0.4, fbm(u * 4, v * 4, 4.4) + fine * 0.3);
      const l = 0.9 + fine * 0.25 - st * 0.22;
      linen.set([176 * l, 160 * l, 128 * l, 255], i);
    }
  }
  const tex = (data, srgb) => {
    const t = new THREE.DataTexture(data, size, size);
    t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };
  return { map: tex(col, true), arm: tex(arm, false), linen: tex(linen, true) };
}

export function createGallery(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    return null;
  }
  const lite = Math.min(innerWidth, innerHeight) < 700 || matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.25 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;   // nothing that throws a shadow moves

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0806);
  scene.fog = new THREE.Fog(0x0a0806, 10, 26);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.12;
  pm.dispose();
  const camera = new THREE.PerspectiveCamera(46, 1, 0.03, 60);

  // materials ----------------------------------------------------------------
  const loader = new THREE.TextureLoader();
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const waits = [];
  const tex = (file, srgb) => {
    let t;
    waits.push(new Promise((res) => { t = loader.load(url(`tex/${file}.jpg`), res, undefined, res); }));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = aniso;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const maps = (name) => { const arm = tex(`${name}_arm`); return { map: tex(`${name}_diff`, true), normalMap: tex(`${name}_nor`), aoMap: arm, roughnessMap: arm }; };
  const beam = maps('beam');
  // the stone of the tower: coursed walling, and dressed blocks for the base,
  // the pilasters and the cornice
  const stoneMat = new THREE.MeshStandardMaterial({ ...maps('masonry'), color: 0x9c968e, roughness: 1, metalness: 0 });
  const ashlarMat = new THREE.MeshStandardMaterial({ ...maps('ashlar'), color: 0x9a948c, roughness: 1, metalness: 0 });
  // the wooden ceiling and its beams
  const ceilMat = new THREE.MeshStandardMaterial({ ...maps('timber_wall'), color: 0x6a5a4c, roughness: 1, metalness: 0 });
  const beamMat = new THREE.MeshStandardMaterial({ ...beam, color: 0x8a7462, roughness: 1, metalness: 0, normalScale: new V2(1.4, 1.4) });
  // blackened iron for the chandeliers
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e1c1a, metalness: 0.85, roughness: 0.5, roughnessMap: beam.roughnessMap, envMapIntensity: 1.6 });
  // old gold, worn and dirty; and the linen of the slips, gone yellow
  const aged = agedGilt();
  const goldMat = new THREE.MeshStandardMaterial({
    map: aged.map, roughnessMap: aged.arm, metalnessMap: aged.arm, roughness: 1, metalness: 1,
    normalMap: beam.normalMap, normalScale: new V2(0.5, 0.5), vertexColors: true, envMapIntensity: 1.8,
  });
  const linenMat = new THREE.MeshStandardMaterial({ map: aged.linen, roughness: 1, metalness: 0, normalMap: beam.normalMap, normalScale: new V2(0.3, 0.3) });
  const floorMat = new THREE.MeshStandardMaterial({ ...maps('floorboards'), color: 0xa08c7c, roughness: 1, metalness: 0 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0d0907, roughness: 0.9 });
  const waxMat = new THREE.MeshStandardMaterial({ color: 0xeee2c8, roughness: 0.55, emissive: 0x4a2a0c, emissiveIntensity: 0.4 });

  const room = new THREE.Group();
  scene.add(room);
  const mesh = (geo, mat, parent = room, cast = true) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = cast; m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // a wall of the room along local x, from 0 to len, facing +z: a base of
  // dressed stone with a sloped cap, the coursed stone over it, a cornice in
  // two steps under the ceiling
  function wall(len) {
    const g = new THREE.Group();
    const stone = new THREE.PlaneGeometry(len, PLATE - PLINTH + 0.1);
    stone.translate(len / 2, (PLATE + PLINTH) / 2, 0);
    mesh(grain(stone, 2.5), stoneMat, g, false);
    const cap = new THREE.BoxGeometry(len, 0.07, 0.2);
    cap.translate(len / 2, PLINTH + 0.035, 0.1);
    const dressed = [
      box(len, PLINTH, 0.16, len / 2, PLINTH / 2, 0.08, 3),
      grain(cap, 3),
      box(len, CEIL - PLATE, 0.2, len / 2, (PLATE + CEIL) / 2, 0.1, 3),
      box(len, 0.09, 0.27, len / 2, PLATE + 0.045, 0.135, 3),
    ];
    mesh(merge(dressed), ashlarMat, g);
    return g;
  }

  // the room: floor, ceiling and its beams, the long wall ---------------------
  const floor = new THREE.PlaneGeometry(RIGHT - LEFT, DEEP);
  floor.rotateX(-Math.PI / 2);
  floor.translate((LEFT + RIGHT) / 2, 0, DEEP / 2);
  mesh(grain(floor, 2), floorMat, room, false);
  const ceil = new THREE.PlaneGeometry(RIGHT - LEFT, DEEP);
  ceil.rotateX(Math.PI / 2);
  ceil.translate((LEFT + RIGHT) / 2, CEIL, DEEP / 2);
  mesh(grain(ceil, 2), ceilMat, room, false);
  const joists = [];
  for (let x = LEFT + 0.6; x < RIGHT; x += 1.8) joists.push(box(0.2, 0.24, DEEP, x, CEIL - 0.12, DEEP / 2, 0.5));
  mesh(merge(joists), beamMat, room, false);
  const back = new THREE.PlaneGeometry(RIGHT - LEFT, CEIL);
  back.translate((LEFT + RIGHT) / 2, CEIL / 2, -0.01);
  mesh(back, darkMat, room, false);
  const long = wall(RIGHT - LEFT);
  long.position.x = LEFT;
  room.add(long);

  // the end walls, moved to the ends of each hanging, a pilaster in each corner
  const endL = wall(DEEP), endR = wall(DEEP);
  endL.rotation.y = Math.PI / 2;
  endR.rotation.y = -Math.PI / 2;
  room.add(endL, endR);
  const postGeo = box(POST, PLATE - PLINTH, 0.13, 0, (PLATE + PLINTH) / 2, 0.065, 3, 'y');
  const posts = new THREE.InstancedMesh(postGeo, ashlarMat, SLOTS + 3);
  posts.castShadow = posts.receiveShadow = true;
  room.add(posts);

  // the warmth of the room itself, and from behind the visitor a warm glow
  // over the floor and the foot of the wall, never quite still
  scene.add(new THREE.HemisphereLight(0x8a7462, 0x2a1f16, 0.55));
  const fire = new THREE.PointLight(0xff8a3a, 0, 14, 2);
  scene.add(fire);

  // the paintings: no lamp of their own, only what the candles give them -------
  const slots = Array.from({ length: SLOTS }, () => {
    const g = new THREE.Group();
    room.add(g);
    return { g, used: false, x: 0, y: 0, w: 1, h: 1, fw: 1 };
  });
  // (the light of the surroundings on all that is rough, worked out with less: kit.js)
  const around = cubeEnv(renderer, scene.environment);
  for (const m of [stoneMat, ashlarMat, ceilMat, beamMat, linenMat, floorMat, darkMat, waxMat]) m.onBeforeCompile = around;
  const paintMat = (map) => {
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0, envMapIntensity: 0.4 });
    m.onBeforeCompile = around;
    return m;
  };

  // candles on iron chandeliers, hung between the paintings -----------------
  const flameMap = flameTexture(), haloMap = dotSprite();
  const flames = [];
  const flame = (parent, p, s = 1) => {
    const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameMap, color: 0xffe2b0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    f.center.set(0.5, 0.12);
    f.position.copy(p);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloMap, color: 0xff9a40, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    halo.position.set(p.x, p.y + 0.02 * s, p.z);
    halo.scale.setScalar(0.26 * s);
    parent.add(f, halo);
    flames.push({ f, halo, s, seed: Math.random() * 100 });
  };
  const lustre = chandelier(CEIL - 0.24 - RING_Y);
  const lamps = Array.from({ length: LAMPS }, () => {
    const g = new THREE.Group();
    room.add(g);
    mesh(lustre.iron, ironMat, g, false);
    mesh(lustre.wax, waxMat, g, false);
    for (const w of lustre.wicks) flame(g, w, 1.25);
    // (the light hangs in the room itself, not on the wheel: a wheel that is not
    // needed is hidden, and a hidden light would change how many lights there
    // are, which makes the card build every material anew, a long stall. An
    // unneeded light is only turned down)
    const light = new THREE.PointLight(0xffaa5c, 0, 10, 2);
    room.add(light);
    return { g, light };
  });

  // the dust in the light
  const dust = motes(lite ? 300 : 650, new THREE.Box3(new V3(LEFT + 4, 0.4, 0.3), new V3(RIGHT - 6, 3.6, 4.2)), { size: 3.2, opacity: 0.4, drift: 0.02 });
  scene.add(dust);

  // the hanging --------------------------------------------------------------
  const textures = new Map();
  const picture = (src) => {
    if (!textures.has(src)) {
      textures.set(src, new Promise((res) => {
        const t = loader.load(src, () => res(t), undefined, () => res(null));
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = aniso;
      }));
    }
    return textures.get(src);
  };
  let hung = [];          // the slots in use, left to right
  let span = [0, 0];      // where the visitor can walk
  const m4 = new THREE.Matrix4();
  // how large a picture hangs in its place
  const sizeOf = (k, map) => {
    const ia = map && map.image ? map.image.width / map.image.height : 0.8;
    let h = SIZES[k], w = h * ia;
    if (w > 2.1) { w = 2.1; h = w / ia; }
    return [w, h];
  };
  // the frames, cut once for each size and kept: cutting one takes a moment,
  // and the same sizes come round again
  const frames = new Map();
  const frameOf = (w, h) => {
    const key = `${w.toFixed(3)}:${h.toFixed(3)}`;
    if (!frames.has(key)) frames.set(key, frameParts(w, h));
    return frames.get(key);
  };
  function hang(maps) {
    const n = Math.min(SLOTS, maps.length);
    hung = [];
    let x = 0;
    for (let k = 0; k < SLOTS; k++) {
      const s = slots[k];
      for (const c of [...s.g.children]) { s.g.remove(c); if (c.userData.own) { c.geometry.dispose(); c.material.dispose(); } }
      s.used = k < n;
      if (!s.used) continue;
      const map = maps[k];
      const [w, h] = sizeOf(k, map);
      const f = frameOf(w, h);
      const fw = w + 2 * f.border;
      const cx = k === 0 ? 0 : x + fw / 2;
      x = cx + fw / 2 + GAP;
      // (and stays under the cornice)
      const cy = Math.min(LINE + LIFT[k], PLATE - 0.35 - f.top);
      Object.assign(s, { x: cx, y: cy, w, h, fw, b: f.border });
      s.g.position.set(cx, cy, 0.06);
      mesh(f.gold, goldMat, s.g);
      mesh(f.linen, linenMat, s.g);
      const pic = mesh(new THREE.PlaneGeometry(w, h), paintMat(map), s.g, false);
      s.pic = pic;
      pic.position.z = 0.016;
      pic.userData.own = true;
      hung.push(s);
    }
    const first = hung[0], last = hung[hung.length - 1];
    span = [first.x, last.x];
    // a pilaster before each painting and after the last, the walls a little way off
    const xs = [first.x - first.fw / 2 - GAP / 2];
    for (const s of hung) xs.push(s.x + s.fw / 2 + GAP / 2);
    // (as far from the first painting to the wall on the left as from the last to the right)
    const xl = xs[0] - 1.5, xr = xs[xs.length - 1] + 1.5;
    // (the corner pilasters a hair off the end walls, the end walls a hair lower
    // than the long one: two faces in one plane flicker, the card cannot tell
    // which is in front)
    xs.push(xl + POST / 2 + 0.006, xr - POST / 2 - 0.006);
    posts.count = xs.length;
    xs.forEach((px, i) => posts.setMatrixAt(i, m4.makeTranslation(px, 0, 0)));
    posts.instanceMatrix.needsUpdate = true;
    posts.computeBoundingSphere();
    endL.position.set(xl, -0.004, DEEP);
    endR.position.set(xr, -0.004, 0);
    // a candle wheel over every other space between the paintings: each
    // painting has one beside it
    const at = xs.slice(0, hung.length + 1).filter((_, i) => i % 2 === 1);
    lamps.forEach((l, k) => {
      l.g.visible = k < at.length;
      l.g.position.set(k < at.length ? at[k] : -100, RING_Y, 1.45);
      l.light.position.set(l.g.position.x, RING_Y + 0.2, 1.45);
    });
    renderer.shadowMap.needsUpdate = true;
  }

  // the eye ----------------------------------------------------------------
  const st = { x: 0, sx: 0, v: 0, walked: 0, mx: 0, my: 0, smx: 0, smy: 0, intro: 1, view: VIEW, focus: -1, zoom: 0, snap: true };
  const look = new V3(), pos = new V3(), near = new V3(), nearLook = new V3();
  // looking closer at one painting: where the eye goes, eased on its way there
  // (so from one painting to the next it glides, never jumps)
  const fTo = new V3(), fAt = new V3(), fPos = new V3(), fLook = new V3();
  const ray = new THREE.Raycaster(), ndc = new V2();
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 60 : 46;
    st.view = w < h ? 6.2 : VIEW;
    camera.updateProjectionMatrix();
    dust.material.uniforms.uScale.value = h * renderer.getPixelRatio() / 900;
  }
  addEventListener('resize', resize);

  let last = beat.now, time = 0;
  function place() {
    const now = beat.now, dt = Math.min(0.05, (now - last) / 1000);
    last = now; time += dt;
    // a soft follow: the visitor has weight, and leans a little into the walk;
    // always facing the wall, to the very end
    const prev = st.sx;
    st.sx += (st.x - st.sx) * (1 - Math.exp(-dt * 2.6));
    const v = dt > 0 ? (st.sx - prev) / dt : 0;
    st.v += (v - st.v) * (1 - Math.exp(-dt * 4));
    st.walked += Math.abs(st.sx - prev);
    st.smx += (st.mx - st.smx) * (1 - Math.exp(-dt * 2.2));
    st.smy += (st.my - st.smy) * (1 - Math.exp(-dt * 2.2));
    const pace = Math.min(1, Math.abs(st.v) / 0.9);
    const bob = Math.sin(st.walked * Math.PI * 2 / 1.5) * 0.012 * pace;
    pos.set(st.sx, EYE + bob + st.smy * 0.05, st.view);
    look.set(st.sx + st.v * 0.12 + st.smx * 0.4, 1.68 + st.smy * 0.18, 0);
    // looking closer: straight in front of the painting, so near that it and its
    // frame fill most of the screen, whichever way round it is
    if (st.zoom > 0 && hung[st.focus]) {
      const s = hung[st.focus];
      const t = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const d = Math.max((s.h + 2 * s.b) / (0.84 * t), s.fw / (0.86 * camera.aspect * t));
      fTo.set(s.x + st.smx * 0.03, s.y + st.smy * 0.02, 0.06 + d);
      fAt.set(s.x, s.y, 0);
      if (st.snap) { fPos.copy(fTo); fLook.copy(fAt); st.snap = false; } else {
        const k = 1 - Math.exp(-dt * 3.4);
        fPos.lerp(fTo, k); fLook.lerp(fAt, k);
      }
      pos.lerp(fPos, st.zoom);
      look.lerp(fLook, st.zoom);
    }
    // coming in: through the window and on, up to the wall, from far back in
    // the room and a little higher; going out the same way back, from wherever
    // the visitor stands, and out through the window again
    const e = st.intro;
    if (e < 1) {
      near.set(st.sx, EYE + 0.3, st.view + 3.4);
      nearLook.set(st.sx, LINE + 0.15, 0);
      pos.lerpVectors(near, pos, e);
      look.lerpVectors(nearLook, look, e);
    }
    camera.position.copy(pos);
    camera.lookAt(look);
    camera.rotateZ(-st.v * 0.004);
    // the flames tremble, and their light with them
    for (const f of flames) {
      const q = Math.sin(time * 9.1 + f.seed) * 0.5 + Math.sin(time * 15.7 + f.seed * 2.1) * 0.3 + Math.sin(time * 23.3 + f.seed * 0.7) * 0.2;
      f.f.scale.set(0.024 * f.s * (1 - q * 0.08), 0.062 * f.s * (1 + q * 0.12), 1);
      f.halo.material.opacity = 0.3 + q * 0.05;
    }
    const blaze = 1 + Math.sin(time * 2.3) * 0.08 + Math.sin(time * 5.7 + 0.6) * 0.06 + Math.sin(time * 11.3 + 1.7) * 0.04;
    fire.position.set(st.sx - 1.2, 0.55, st.view + 2.4);
    fire.intensity = 34 * blaze;
    lamps.forEach((l, k) => { l.light.intensity = l.g.visible ? 15 * (1 + Math.sin(time * 7.3 + k) * 0.05 + Math.sin(time * 12.9 + k * 2) * 0.03) : 0; });
    dust.material.uniforms.uTime.value = time;
  }

  const turn = show('room', 4, frame);
  // (drawn a step smaller when the machine cannot keep up: kit.js)
  const scale = scalable(renderer, renderer.getPixelRatio(), resize);
  scale.running = () => turn.on;
  function frame() {
    place();
    renderer.render(scene, camera);
  }

  // ready once every texture is in, the hanging tried once and every
  // material compiled, off the main thread where the browser can (all of it
  // before anyone comes in, so nothing stalls)
  const ready = Promise.all([...waits, picture(url('img/placeholder.png'))]).then(async (all) => {
    hang(Array(SLOTS).fill(all[all.length - 1]));
    st.intro = 1;
    place();
    if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
    warmUp(renderer, scene, camera);
  });

  const nearest = () => {
    let best = 0, d = Infinity;
    hung.forEach((s, k) => { const dd = Math.abs(s.x - st.sx); if (dd < d) { d = dd; best = k; } });
    return best;
  };

  return {
    ready,
    // drawn as large as fits this share of a frame (ms), measured at the size
    // of the screen it will fill
    calibrate(budget) {
      renderer.setSize(innerWidth, innerHeight, false);
      camera.aspect = innerWidth / innerHeight;
      camera.updateProjectionMatrix();
      scale.fit(costOf(renderer, scene, camera), budget);
    },
    // hang the pictures of one work (the first is the one in the window)
    // ready the pictures of a work before it is entered, in quiet moments one
    // at a time: loaded, sent to the graphics card, their frames cut
    async prepare(srcs) {
      const list = await Promise.all(srcs.slice(0, SLOTS).map(picture));
      for (const [k, map] of list.entries()) {
        if (!map) continue;
        await new Promise((res) => (window.requestIdleCallback ? requestIdleCallback(res, { timeout: 1500 }) : setTimeout(res, 50)));
        renderer.initTexture(map);
        frameOf(...sizeOf(k, map));
      }
    },
    async open(srcs) {
      const list = await Promise.all(srcs.slice(0, SLOTS).map(picture));
      hang(list);
      for (const map of list) if (map) renderer.initTexture(map);
      st.x = st.sx = span[0];
      st.v = 0;
      resize();
    },
    resize,
    start() { if (turn.on) return; last = beat.now; turn.start(); },
    stop() { turn.stop(); },
    // 0 far back in the room (just through the window), 1 standing at the wall
    setIntro(v) { st.intro = v; },
    setPointer(x, y) { st.mx = x; st.my = y; },
    // look closer at a painting (-1: at none), and how far in, 0..1; the
    // visitor walks to it at the same time, to stand there afterwards
    setFocus(i) {
      if (i >= 0 && hung[i]) { if (st.zoom === 0 || st.focus < 0) st.snap = true; st.focus = i; st.x = hung[i].x; } else st.focus = -1;
    },
    setZoom(v) { st.zoom = v; },
    // the painting (or its frame) under a point of the screen, or -1
    pick(cx, cy) {
      const r = canvas.getBoundingClientRect();
      ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      let best = -1, dist = Infinity;
      hung.forEach((s, k) => { const h = ray.intersectObject(s.g, true)[0]; if (h && h.distance < dist) { dist = h.distance; best = k; } });
      return best;
    },
    // walk by so many metres; or on to the next painting, or back
    walk(d) { st.x = clamp(st.x + d, span[0], span[1]); },
    step(dir) { st.x = hung[clamp(nearest() + dir, 0, hung.length - 1)].x; },
    get index() { return nearest(); },
    get count() { return hung.length; },
    get progress() { return span[1] > span[0] ? (st.sx - span[0]) / (span[1] - span[0]) : 0; },
  };
}
