// A small chamber in the rock. Daylight falls through a crack in the ceiling,
// everything else is darkness and stone.
import { THREE, makeRenderer, tracker, pbr, parts, scatter, motes, loop, fbm, dotSprite, smooth } from './kit.js';
import { t, onLang } from './i18n.js';

// the rock is wrapped onto the shell from three sides, so it has no seams
function triplanar(mat, scale) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTri = { value: scale };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWP; varying vec3 vWN; uniform float uTri;
        // (a side that counts for next to nothing here is not looked up at all:
        // most of the rock faces mainly one way, and needs one side of three)
        vec3 triAt, triBy, triDx, triDy;
        void triSet() {
          vec3 w = pow(abs(normalize(vWN)), vec3(4.0));
          triBy = w / (w.x + w.y + w.z);
          triBy *= step(vec3(0.008), triBy);
          triBy /= triBy.x + triBy.y + triBy.z;
          triAt = vWP * uTri; triDx = dFdx(triAt); triDy = dFdy(triAt);
        }
        vec4 triX(sampler2D t) { return textureGrad(t, triAt.zy, triDx.zy, triDy.zy); }
        vec4 triY(sampler2D t) { return textureGrad(t, triAt.xz, triDx.xz, triDy.xz); }
        vec4 triZ(sampler2D t) { return textureGrad(t, triAt.xy, triDx.xy, triDy.xy); }
        vec4 tri(sampler2D t) {
          vec4 c = vec4(0.0);
          if (triBy.x > 0.0) c += triX(t) * triBy.x;
          if (triBy.y > 0.0) c += triY(t) * triBy.y;
          if (triBy.z > 0.0) c += triZ(t) * triBy.z;
          return c;
        }`)
      .replace('#include <map_fragment>', 'triSet();\ndiffuseColor *= tri(map);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * tri(roughnessMap).g;')
      .replace('#include <aomap_fragment>', '')
      .replace('#include <normal_fragment_maps>', `{
          // whiteout blend, one tangent frame per projection
          vec3 n = normalize(vWN), wn = vec3(0.0);
          if (triBy.x > 0.0) {
            vec3 tx = triX(normalMap).xyz * 2.0 - 1.0; tx.xy *= normalScale;
            wn += normalize(vec3(tx.xy + n.zy, abs(tx.z) * n.x)).zyx * triBy.x;
          }
          if (triBy.y > 0.0) {
            vec3 ty = triY(normalMap).xyz * 2.0 - 1.0; ty.xy *= normalScale;
            wn += normalize(vec3(ty.xy + n.xz, abs(ty.z) * n.y)).xzy * triBy.y;
          }
          if (triBy.z > 0.0) {
            vec3 tz = triZ(normalMap).xyz * 2.0 - 1.0; tz.xy *= normalScale;
            wn += normalize(vec3(tz.xy + n.xy, abs(tz.z) * n.z)) * triBy.z;
          }
          wn = normalize(wn);
          normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);
          // the shell is seen from inside
          normal *= faceDirection;
        }`);
  };
  mat.customProgramCacheKey = () => 'triplanar' + scale;
}


export function createCave(canvas, { onReady } = {}) {
  const renderer = makeRenderer(canvas, { exposure: 1.05 });
  if (!renderer) return null;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030303);
  scene.fog = new THREE.FogExp2(0x030303, 0.035);
  const camera = new THREE.PerspectiveCamera(48, 1, 0.05, 60);

  const track = tracker(ready);

  // the chamber: a sphere pushed in and out by noise, low and wide, flat underfoot
  const FLOOR = -1.5;
  const geo = new THREE.SphereGeometry(1, 220, 140);
  const pos = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const r = 1 + 0.26 * fbm(v.x * 1.4 + 3, v.y * 1.4, v.z * 1.4, 4) + 0.06 * fbm(v.x * 7, v.y * 7, v.z * 7, 3);
    v.multiplyScalar(r);
    v.set(v.x * 6, v.y * 3.6, v.z * 5.4);
    if (v.y < FLOOR) v.y = FLOOR + (v.y - FLOOR) * 0.04;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const rock = pbr(renderer, 'rock', 1, track, { color: 0xa09e99, side: THREE.BackSide, normalScale: new THREE.Vector2(1.6, 1.6) });
  triplanar(rock, 0.32);
  const shell = new THREE.Mesh(geo, rock);
  shell.receiveShadow = shell.castShadow = true;
  // (the wall last, the floor before it: what the stones hide is not worked out)
  shell.renderOrder = 0.5;
  scene.add(shell);

  const floorMat = pbr(renderer, 'cavefloor', 3, track, { color: 0x77756f });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 64), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = FLOOR + 0.02;
  floor.receiveShadow = true;
  floor.renderOrder = 0.4;
  scene.add(floor);

  // boulders and heaps of rocks along the walls
  const add = (name, t, tint, after) => {
    const done = track.add();
    parts(name).then((list) => {
      const n = scene.children.length;
      scatter(scene, list, t, { tint });
      after && after(scene.children.slice(n));
      done();
    }).catch(done);
  };
  // what stands in front of the list: drawn after it, so it covers it
  const inFront = (o) => {
    o.renderOrder = 2;
    const m = o.material;
    if (m) { m.transparent = true; m.opacity = 1; }
  };
  // seeded, so the rocks lie the same way on every visit
  let seed = 9;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const range = (a, b) => a + rnd() * (b - a);
  // a heap: big stones at the back against the wall, smaller ones rolled forward
  const heap = (cx, cz, n, size, towards) => Array.from({ length: n }, (_, k) => {
    const f = k / Math.max(1, n - 1);
    return {
      x: cx + range(-0.9, 0.9) + towards[0] * f * 1.4,
      z: cz + range(-0.6, 0.6) + towards[1] * f * 1.4,
      // (sunk well into the ground: the scans have no underside, and a stone
      // lying a little askew would otherwise show its open hollow from below)
      y: FLOOR - range(0.24, 0.38),
      s: size * (1.25 - f * 0.65) * range(0.95, 1.2),
      ry: rnd() * Math.PI * 2,
    };
  });

  // two great stones against the walls, whole all round (a scanned rock face,
  // which has a front only, showed as a flat sheet from the side)
  add('boulder', [
    { x: -4.5, y: FLOOR - 0.42, z: -1.7, s: 1.35, ry: 1.1 },
    { x: 4.0, y: FLOOR - 0.42, z: -3.8, s: 1.25, ry: -0.7 },
  ], 0x6a6864);
  // one boulder stands in the light, the rest keep to the walls
  add('boulder', [{ x: 0.35, y: FLOOR - 0.22, z: -2.15, s: 0.62, ry: 2.4 }], 0x8a8884, (list) => { list.forEach(inFront); seat(list); });
  // the figure set down on that stone: the seat of it just touching the top
  // of the stone under it, as much as flesh gives
  function seat(stones) {
    const down = new THREE.Raycaster(new THREE.Vector3(person.position.x, 5, person.position.z), new THREE.Vector3(0, -1, 0));
    scene.updateMatrixWorld(true);
    const hit = down.intersectObjects(stones, true)[0];
    // (the lowest point of the pelvis lies 0.01 above the figure's origin)
    if (hit) person.position.y = hit.point.y - 0.025;
    if (tall) setTall(true);
  }
  add('rocks', [...heap(-3.4, -2.6, 5, 0.85, [0.6, 0.5]), ...heap(2.9, -4.4, 4, 0.8, [-0.4, 0.6])], 0x7a7874);
  add('rocks2', [...heap(-1.2, -4.6, 4, 0.75, [0.2, 0.7]), ...heap(3.9, -0.6, 4, 0.7, [-0.7, 0.4]), ...heap(-3.9, 1.2, 3, 0.6, [0.6, -0.2])], 0x76746f);

  // light through the crack: a hard shaft onto the floor, a little bounce, nothing else
  const crack = new THREE.Vector3(-0.8, 3.6, -2.4);
  const spot = new THREE.Vector3(0.6, FLOOR, -1.6);
  const shaft = new THREE.SpotLight(0xffffff, 90, 0, 0.26, 0.5, 1.5);
  shaft.position.copy(crack);
  shaft.target.position.copy(spot);
  shaft.castShadow = true;
  shaft.shadow.mapSize.set(1024, 1024);
  shaft.shadow.bias = -0.0005;
  shaft.shadow.normalBias = 0.03;
  scene.add(shaft, shaft.target);
  const bounce = new THREE.PointLight(0xffffff, 26, 16, 1.2);
  bounce.position.copy(spot).add(new THREE.Vector3(0, 0.9, 0.4));
  scene.add(bounce);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x333333, 0.9));

  // the visible shaft: an open cone, brightest at the crack
  const len = crack.distanceTo(spot);
  const cone = new THREE.CylinderGeometry(0.16, len * Math.tan(0.24), len, 48, 1, true);
  cone.translate(0, -len / 2, 0);
  const along = new Float32Array(cone.attributes.position.count);
  for (let i = 0; i < along.length; i++) along[i] = -cone.attributes.position.getY(i) / len;
  cone.setAttribute('along', new THREE.BufferAttribute(along, 1));
  const beamMat = new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 0.16 } },
    vertexShader: `
      attribute float along; varying float vA; varying vec3 vN; varying vec3 vV;
      void main() {
        vA = along;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform float uOpacity; varying float vA; varying vec3 vN; varying vec3 vV;
      void main() {
        float edge = pow(abs(dot(vN, vV)), 1.5);
        gl_FragColor = vec4(vec3(1.0), uOpacity * edge * (1.0 - vA * 0.75) * smoothstep(0.0, 0.08, vA));
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const beam = new THREE.Mesh(cone, beamMat);
  beam.position.copy(crack);
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), spot.clone().sub(crack).normalize());
  scene.add(beam);

  // the crack itself glows
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotSprite(), color: 0xffffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.position.copy(crack).add(new THREE.Vector3(0, 0.15, 0));
  glow.scale.set(1.4, 0.9, 1);
  scene.add(glow);

  const dust = motes(220, new THREE.Box3(new THREE.Vector3(-1.4, FLOOR, -3.4), new THREE.Vector3(1.6, 3.2, -0.6)), { size: 4, opacity: 0.8, drift: 0.015 });
  scene.add(dust);
  // the light and the dust in it pass in front of the list
  beam.renderOrder = glow.renderOrder = dust.renderOrder = 3;

  // what I do, in two columns standing in the dark behind the figure. They hang
  // in the room, so they move against the figure as the eye moves; the figure,
  // its stone and the light are in front of them, the walls behind. The columns
  // are not a table: the left one leans in towards the figure, the right one
  // starts half a line lower, and every line sits a little off the one before.
  const COLUMNS = [
    { items: ['skill.0', 'skill.1', 'skill.2', 'skill.3'], indent: [0, 1.6, 0.5, 2.3] },
    { items: ['skill.4', 'skill.5', 'skill.6', 'skill.7'], indent: [0.9, 0, 1.9, 0.4] },
  ];
  const skillsMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
  // (two halves of the one picture of the list, a column each, so that the
  // space between them can be kept as wide as the figure on any screen)
  const halves = [0, 1].map(() => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), skillsMat);
    m.renderOrder = 1;
    return m;
  });
  const skills = new THREE.Group();
  skills.add(...halves);
  skills.visible = false;
  scene.add(skills);
  // (the picture's size in pixels, and where in it, 0..1, the columns part)
  let skillsAspect = 0, skillsW = 0, skillsH = 0, skillsSplit = 0.5;
  const skillsDone = track.add();
  const px = 130;
  const font = `500 ${px}px "Plex Mono", ui-monospace, monospace`;
  // (drawn again in the other language when it changes)
  const drawSkills = () => {
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    ctx.font = font;
    // (the columns are drawn close; placeSkills sets them apart, round the figure)
    const tracking = -0.03 * px, lead = 1.34 * px, gap = 0.3 * px;
    const lineW = (l) => [...l].reduce((a, ch) => a + ctx.measureText(ch).width, 0) + tracking * (l.length - 1);
    const colW = COLUMNS.map((col) => Math.max(...col.items.map((it, k) => lineW(t(it).toUpperCase()) + col.indent[k] * px)));
    const asc = ctx.measureText('H').actualBoundingBoxAscent;
    const pad = Math.round(px * 0.2);
    const rows = Math.max(...COLUMNS.map((col) => col.items.length));
    c.width = Math.ceil(colW[0] + gap + colW[1] + pad * 2);
    c.height = Math.ceil(asc + lead * (rows - 0.5) + px * 0.25 + pad * 2);
    ctx.font = font;   // (sizing the canvas resets it)
    const mid = pad + colW[0];
    const at = (col, k) => {
      const word = t(COLUMNS[col].items[k]).toUpperCase();
      const x = col ? mid + gap + COLUMNS[1].indent[k] * px : mid - lineW(word) - COLUMNS[0].indent[k] * px;
      return { word, x, y: pad + asc + lead * (k + col * 0.5) };
    };
    const write = (word, x, y) => { for (const ch of word) { ctx.fillText(ch, x, y); x += ctx.measureText(ch).width + tracking; } };
    COLUMNS.forEach((col, ci) => col.items.forEach((_, k) => {
      const { word, x, y } = at(ci, k);
      // lit from above: full at the top, sinking into the dark towards the floor
      const lit = 1 - 0.68 * ((y - pad) / (c.height - pad * 2));
      ctx.fillStyle = `rgba(238,237,233,${lit.toFixed(3)})`;
      write(word, x, y);
    }));
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    skillsMat.map?.dispose();
    skillsMat.map = tex;
    skillsMat.needsUpdate = true;
    skillsAspect = c.height / c.width;
    skillsW = c.width; skillsH = c.height; skillsSplit = (mid + gap / 2) / c.width;
    // each half shows its own part of the picture
    halves.forEach((m, i) => {
      const uv = m.geometry.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setX(k, i ? skillsSplit + (k % 2) * (1 - skillsSplit) : (k % 2) * skillsSplit);
      uv.needsUpdate = true;
    });
    skills.visible = !tall;
    placeSkills();
  };
  (document.fonts ? document.fonts.load(font) : Promise.resolve()).catch(() => {}).then(() => {
    drawSkills();
    skillsDone();
    onLang(drawSkills);
  });

  // someone sits on the boulder in the light, their back to us ----------------
  // A jointed figure, like an artist's wooden model: capsules for the limbs, balls
  // for the joints, all of it built here, so nothing of anyone else's is used.
  // It faces +z; every limb hangs along -y from its joint, the trunk rises along +y.
  const skin = new THREE.MeshStandardMaterial({ color: 0x0d0d0c, roughness: 0.9, metalness: 0 });
  const knuckle = new THREE.MeshStandardMaterial({ color: 0x080808, roughness: 0.85, metalness: 0 });
  const part = (parent, { len = 0, r = 0, at = [0, 0, 0], rx = 0, ry = 0, rz = 0, sx = 1, sz = 1, ball = 0, up = false }) => {
    const g = new THREE.Group();
    g.position.set(...at);
    g.rotation.set(rx, ry, rz);
    parent.add(g);
    if (len) {
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, len - 2 * r), 6, 16), skin);
      m.position.y = up ? len / 2 : -len / 2;
      m.scale.set(sx, 1, sz);
      g.add(m);
    }
    if (ball) g.add(new THREE.Mesh(new THREE.SphereGeometry(ball, 18, 12), knuckle));
    return g;
  };
  // a trunk turned like a wooden model's: a profile spun round, then flattened
  const trunk = (profile, sx, sz) => {
    const m = new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 32), skin);
    m.scale.set(sx, 1, sz);
    return m;
  };
  const hips = new THREE.Group();
  hips.position.set(0, 0.11, 0.06);
  // pelvis into the waist
  hips.add(trunk([[0, -0.1], [0.09, -0.095], [0.14, -0.06], [0.155, 0], [0.14, 0.07], [0.115, 0.14], [0.104, 0.19], [0, 0.2]], 1.18, 0.86));
  // the trunk, bent forward, leaning a little onto the propped hand; the head
  // lifted towards the light
  const chest = part(hips, { at: [0, 0.17, -0.01], rx: 0.44, ry: -0.05, rz: 0.1 });
  // ribs, chest and the round of the shoulders
  chest.add(trunk([[0, -0.02], [0.105, 0], [0.125, 0.06], [0.15, 0.14], [0.158, 0.22], [0.148, 0.28], [0.12, 0.33], [0.065, 0.36], [0, 0.37]], 1.32, 0.76));
  const neck = part(chest, { len: 0.1, r: 0.044, at: [0, 0.34, 0], rx: -0.12, up: true });
  const head = part(neck, { at: [0, 0.08, 0], rx: -0.3, ry: -0.14, rz: -0.07 });
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.104, 28, 20), skin);
  skull.scale.set(0.9, 1.16, 1.0);
  skull.position.set(0, 0.1, 0.01);
  head.add(skull);
  // Sitting as one sits on a rock about as high as a chair: on its edge, the
  // feet on the ground out in front, leaning forward; the right forearm laid
  // on the thigh, the left hand propped on the stone beside the hip.
  // (A limb hangs along -y from its joint; a negative rx swings it forward,
  // a positive rz swings it out towards +x.)
  const pose = {
    [1]: { thigh: { rx: -1.27, rz: 0.1 }, shin: { rx: 0.92 }, foot: { rx: -1.12, rz: 0.1 },
      upper: { rx: -0.3, rz: -0.06 }, fore: { rx: -0.95, rz: -0.2 }, hand: { rx: 0.4 } },
    [-1]: { thigh: { rx: -1.2, rz: -0.12 }, shin: { rx: 0.72 }, foot: { rx: -1.05, rz: -0.12 },
      upper: { rx: 0.39, rz: -0.43 }, fore: { rx: -1.36, rz: 0.21 }, hand: { rx: -0.6 } },
  };
  const SHIN = 0.47;
  // turned a little out of our line of sight, so the way they sit shows
  const TURN = 0.3;
  for (const side of [-1, 1]) {
    const q = pose[side];
    const upper = part(chest, { len: 0.27, r: 0.046, at: [side * 0.21, 0.29, 0], ...q.upper, ball: 0.056 });
    const fore = part(upper, { len: 0.25, r: 0.04, at: [0, -0.27, 0], ...q.fore, ball: 0.046 });
    part(fore, { len: 0.1, r: 0.036, at: [0, -0.25, 0], ...q.hand, ball: 0.036 });
    const thigh = part(hips, { len: 0.42, r: 0.075, at: [side * 0.1, 0, 0], ...q.thigh, ball: 0.072 });
    const shin = part(thigh, { len: SHIN, r: 0.055, at: [0, -0.42, 0], ...q.shin, ball: 0.062 });
    part(shin, { len: 0.2, r: 0.045, at: [0, -SHIN, 0], ...q.foot, ball: 0.046 });
  }
  hips.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    inFront(o);
  });
  const person = new THREE.Group();
  person.add(hips);
  // on the far edge of the stone, so the legs come down clear of it
  // (its height is taken from the stone itself, once that is there: seat)
  person.position.copy(new THREE.Vector3(0.232, FLOOR - 0.22 + 0.86, -2.316));
  scene.add(person);
  person.userData = { spine: chest, head, rest: [chest.quaternion.clone(), head.quaternion.clone()] };
  const breath = new THREE.Quaternion(), bx = new THREE.Vector3(1, 0, 0), by = new THREE.Vector3(0, 1, 0);

  // camera: standing near the entrance, the eye drifts as you read
  const look = new THREE.Vector3();
  // a little above the stone, so we see the figure sitting on it; closer as we read.
  // We come in from above, through the rock, and settle at the figure's height
  const eyeAt = (p, sx, sy, pos, at) => {
    const drop = 1 - smooth(0.04, 0.34, p);
    pos.set(THREE.MathUtils.lerp(2.3, 1.1, p) + sx * 0.3, 0.3 + sy * 0.12 + drop * 2.6, THREE.MathUtils.lerp(4.2, 2.6, p));
    at.set(-0.2 + sx * 0.6, 0.05 + sy * 0.25 - p * 0.3 - drop * 1.6, -3.5);
  };
  // the list is set for the eye at the moment the about is read in full (its
  // progress when the section's end reaches the bottom of the screen)
  const READ = 0.7, SKILLS_DIST = 6.2;
  const probe = new THREE.PerspectiveCamera();
  const pv = new THREE.Vector3(), lv = new THREE.Vector3(), up = new THREE.Vector3(), side = new THREE.Vector3();
  function placeSkills() {
    if (!skillsAspect) return;
    eyeAt(READ, 0, 0, pv, lv);
    probe.position.copy(pv);
    probe.lookAt(lv);
    const hgt = 2 * SKILLS_DIST * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const wid = hgt * camera.aspect;
    up.set(0, 1, 0).applyQuaternion(probe.quaternion);
    side.set(1, 0, 0).applyQuaternion(probe.quaternion);
    // straight ahead, a little above the middle, a column either side of the
    // figure: between them a space kept clear, as wide as the figure on its
    // stone and a little more (its middle a touch right of the screen's, where
    // the figure sits). The words as large as the height allows, or smaller,
    // so that each column still fits between the space and the screen's edge.
    const clear = hgt * 0.46, mid = hgt * 0.03;
    const widest = Math.max(skillsSplit, 1 - skillsSplit) * skillsW;
    const u = Math.min((hgt * 0.4) / skillsH, (wid * 0.47 - clear / 2 - mid) / widest);
    const at = pv.clone().addScaledVector(lv.sub(pv).normalize(), SKILLS_DIST)
      .addScaledVector(up, hgt * 0.035).addScaledVector(side, mid);
    halves.forEach((m, i) => {
      const cw = (i ? 1 - skillsSplit : skillsSplit) * skillsW * u;
      m.scale.set(cw, skillsH * u, 1);
      m.position.copy(at).addScaledVector(side, (i ? 1 : -1) * (clear / 2 + cw / 2));
      m.quaternion.copy(probe.quaternion);
    });
  }

  // On a tall screen the figure is small, and the list drawn into the room
  // would be small and soft there. So on a tall screen the words are set as
  // type over the picture instead, in two columns: the moving pictures on
  // the right, against the right edge; the design on the left, against the
  // left edge, half a line lower; in each the lines evenly apart, the last
  // of them beside the figure. They are set where its head is seen when the
  // about is read in full, and go with it as the eye moves.
  // (beside the head on the right only a short word: the propped arm is there)
  const STEP = 0.115, TOP = -0.35;   // in screen heights, from the head
  const WORDS = [
    ['skill.0', -1], ['skill.1', -1], ['skill.2', -1], ['skill.3', -1],
    ['skill.4', 1], ['skill.5', 1], ['skill.7', 1], ['skill.6', 1],
  ].map(([key, sideOf], i) => [key, sideOf, TOP + STEP * ((i % 4) + (sideOf < 0 ? 0.5 : 0))]);
  const wordsEl = document.createElement('div');
  wordsEl.className = 'cave-words';
  wordsEl.setAttribute('aria-hidden', 'true');
  const wordEls = WORDS.map(([, sideOf, dy]) => {
    const el = document.createElement('span');
    el.style[sideOf < 0 ? 'left' : 'right'] = 'var(--gut)';
    // lit from above: full at the top, sinking into the dark towards the floor
    el.style.opacity = (1 - 0.45 * (dy - TOP) / (STEP * 3.5)).toFixed(2);
    wordsEl.append(el);
    return el;
  });
  const writeWords = () => wordEls.forEach((el, i) => { el.textContent = t(WORDS[i][0]); });
  writeWords();
  onLang(writeWords);
  canvas.after(wordsEl);
  let tall = false;
  const headAt = new THREE.Vector3(), headRead = { x: 0, y: 0 }, wordsCss = [];
  let wordsOpacity = '';
  // where the head is on the screen, seen from a camera (in pixels of the canvas)
  const headOn = (cam, out) => {
    headAt.copy(person.position).y += 0.72;
    headAt.project(cam);
    out.x = (headAt.x + 1) / 2 * canvas.clientWidth;
    out.y = (1 - headAt.y) / 2 * canvas.clientHeight;
    return out;
  };
  const headNow = { x: 0, y: 0 };
  function setTall(on) {
    tall = on;
    wordsEl.hidden = !on;
    skills.visible = !on && skillsAspect > 0;
    if (!on) return;
    eyeAt(READ, 0, 0, pv, lv);
    probe.position.copy(pv);
    probe.lookAt(lv);
    probe.fov = camera.fov; probe.aspect = camera.aspect;
    probe.updateProjectionMatrix();
    probe.updateMatrixWorld();
    headOn(probe, headRead);
    wordsCss.length = 0;
  }
  function moveWords(p) {
    const o = (0.94 * smooth(0.3, 0.62, p)).toFixed(3);
    if (o !== wordsOpacity) { wordsOpacity = o; wordsEl.style.opacity = o; }
    if (o === '0.000') return;
    headOn(camera, headNow);
    const dx = headNow.x - headRead.x, dy = headNow.y - headRead.y, h = canvas.clientHeight;
    WORDS.forEach(([, , at], i) => {
      const css = `translate3d(${(dx * 0.9).toFixed(1)}px, ${(headRead.y + at * h + dy * 0.9).toFixed(1)}px, 0) translateY(-50%)`;
      if (css !== wordsCss[i]) { wordsCss[i] = css; wordEls[i].style.transform = css; }
    });
  }
  const L = loop(renderer, scene, camera, canvas, {
    name: 'cave',
    onResize(w, h) {
      camera.fov = w < h ? 66 : 48;
      dust.material.uniforms.uScale.value = h * renderer.getPixelRatio() / 900;
      placeSkills();
      setTall(w < h);
    },
    update(s, t) {
      dust.material.uniforms.uTime.value = t;
      // facing away from us, into the cave, a little turned aside
      person.rotation.y = Math.atan2(look.x - camera.position.x, look.z - camera.position.z) + TURN;
      const u = person.userData;
      // breathing, and now and then a slow turn of the head
      u.spine.quaternion.copy(u.rest[0]).multiply(breath.setFromAxisAngle(bx, Math.sin(t * 1.3) * 0.012));
      u.head.quaternion.copy(u.rest[1]).multiply(breath.setFromAxisAngle(by, Math.sin(t * 0.21) * 0.18));
      const p = s.p;
      eyeAt(p, s.sx, s.sy, camera.position, look);
      camera.lookAt(look);
      // the list comes out of the dark as we settle
      if (tall) moveWords(p);
      else skillsMat.opacity = 0.94 * smooth(0.3, 0.62, p);
    },
  });

  function ready() {
    renderer.shadowMap.needsUpdate = true;
    L.renderOnce();
    onReady && onReady();
  }
  track.close();
  return L;
}
