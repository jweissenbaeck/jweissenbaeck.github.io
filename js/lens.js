// The drop beside the pointer: the glass of the first screen (js/drop.js), smaller, held by
// the mouse. It bends the pictures it lies on, and a word stands in its middle, on a part of
// the glass that is a little clouded; the word is in the water too, and sways with it.
// Between the pictures one sees through it. Over words it is clear, and enlarges them.
//
// One shader (WebGL 2) on a small canvas that goes along with the drop. makeLens gives null
// without it; the page then has a plain round.

const SIZE = 440, UNIT = 520;   // the canvas, and the width the drops are measured in (css px)
const WORD = [180, 60];         // the place of the word
const VERT = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
uniform float size, time, dark, milk, clear, stir, there; uniform vec2 place; uniform sampler2D word; uniform vec3 drops[6]; uniform vec2 pull[6]; uniform vec4 frames[4], shots[4]; uniform float corners[4]; uniform sampler2D pic0, pic1, pic2, pic3;
out vec4 color;
float wave(vec2 p) { return (sin(dot(p, vec2(2.3, 1.1)) + time * .9) + sin(dot(p, vec2(-1.4, 2.5)) - time * .7 + 1.7) + sin(dot(p, vec2(3.1, -1.9)) + time * .6 + 4.2) + sin(dot(p, vec2(.8, 3.4)) + time * .8 + 2.6)) * .125; }
// (the same liquid as in js/drop.js)
float liquid(vec2 p) {
  float e[6], m = 9., sum = 0.;
  for (int i = 0; i < 6; i++) {
    float r = drops[i].z, c = abs(r) * .22; vec2 v = p - drops[i].xy;
    float a = length(pull[i]); if (a > .001) { vec2 n = pull[i] / a; float w = dot(v, n); v = (v - n * w) * (1. + a * .45) + n * w / (1. + a); }
    e[i] = sqrt(dot(v, v) + c * c + 1e-6) - sqrt(r * r + c * c) * sign(r); m = min(m, e[i]);
  }
  for (int i = 0; i < 6; i++) sum += exp((m - e[i]) / .034);
  return m - .034 * log(sum) + wave(p * 5.5) * .026;
}
vec4 look(sampler2D t, vec4 f, vec4 s, float r, vec2 q, float soft) {
  vec2 h = f.zw * .5, c = abs(q - f.xy - h) - h + r; float d = length(max(c, 0.)) + min(max(c.x, c.y), 0.) - r;
  return vec4(textureLod(t, clamp((q - s.xy) / s.zw, 0., 1.), soft).rgb, smoothstep(.002, -.002, d) * step(.0001, f.z));
}
void main() {
  vec2 p = (vec2(gl_FragCoord.x, size - gl_FragCoord.y) / size - .5) * ${(SIZE / UNIT).toFixed(5)}; float one = 1.3 / size, e = .004;
  float d = liquid(p), a = smoothstep(one, -one, d), shade = smoothstep(.07, -.05, liquid(p - vec2(.008, .024))) * mix(.2, .45, dark) * (1. - a);
  if (a + shade < .003) { color = vec4(0.); return; }
  vec2 g = vec2(liquid(p + vec2(e, 0.)) - liquid(p - vec2(e, 0.)), liquid(p + vec2(0., e)) - liquid(p - vec2(0., e))) / (2. * e);
  float s = 1. - clamp(-d / .062, 0., 1.), steep = s * s * (1.6 - .6 * s);
  vec3 n = vec3(g * steep, sqrt(max(.02, 1. - steep * steep)));
  float calm = 1. - smoothstep(.0, .75, s), soft = calm * 4. * (1. - clear);
  vec2 q = (p - g * steep * .046) * (1. - .2 * clear * calm);
  vec4 c = vec4(0.);
  vec4 l = look(pic0, frames[0], shots[0], corners[0], q, soft); c = mix(c, vec4(l.rgb, 1.), l.a);
  l = look(pic1, frames[1], shots[1], corners[1], q, soft); c = mix(c, vec4(l.rgb, 1.), l.a);
  l = look(pic2, frames[2], shots[2], corners[2], q, soft); c = mix(c, vec4(l.rgb, 1.), l.a);
  l = look(pic3, frames[3], shots[3], corners[3], q, soft); c = mix(c, vec4(l.rgb, 1.), l.a);
  // (where no picture lies under it the page itself is seen, and only the light is drawn)
  c.rgb *= c.a;
  float over = dot(n, normalize(vec3(-.45, -.75, .5))), under = dot(n, normalize(vec3(.4, .8, .35)));
  float shine = smoothstep(.93, .985, over), glow = smoothstep(.55, 1., under), rim = pow(s, 7.);
  float k = calm * mix(.88, .52, c.a) * (1. - clear); c = c * (1. - k) + vec4(vec3(milk), 1.) * k;
  // the word: long, low waves run through it, higher ones while the drop is on its way
  vec2 w = p - place; w += vec2(sin(w.y * 46. + time * 2.1) * .5, sin(w.x * 34. - time * 2.6) + .4 * sin(w.x * 61. + time * 1.7)) * stir; w *= 1. - .1 * smoothstep(.09, .0, length(w));
  w = w * ${(UNIT / WORD[0]).toFixed(4)} * vec2(1., ${(WORD[0] / WORD[1]).toFixed(4)}) + .5;
  k = texture(word, w).a * there * step(abs(w.x - .5), .5) * step(abs(w.y - .5), .5); c = c * (1. - k) + vec4(vec3(mix(1., .08, smoothstep(.3, .7, milk))), 1.) * k;
  k = s * s * .1 + rim * .3; c = c * (1. - k) + vec4(vec3(mix(.1, .75, dark * max(1. - c.a, clear))), 1.) * k;
  k = clamp(shine * .95 + glow * .42, 0., 1.); c = c * (1. - k) + vec4(k);
  color = c * a + vec4(0., 0., 0., shade);
}`;
// [radius, how eagerly it follows, its own way round the others: how far, how fast, where it starts]
const DROPS = [[0.112, 150, 0, 0, 0], [0.066, 62, 0.092, 0.62, 1.9], [0.052, 44, 0.12, -0.47, 4.1], [0.036, 32, 0.15, 0.71, 3.1], [0.024, 24, 0.175, -0.58, 0.6], [0.016, 18, 0.19, 0.83, 5.2]];

// (isDark: the colours of the page; pictures: gives the frames that may lie under it, each
// with an img in it, or a canvas of its own as _sheet; word: the element with the word)
export function makeLens(canvas, word, { isDark, pictures }) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const k = Math.min(2, devicePixelRatio || 1);
  canvas.width = canvas.height = Math.round(SIZE * k);
  canvas.style.cssText = `position:absolute;left:${-SIZE / 2}px;top:${-SIZE / 2}px;width:${SIZE}px;height:${SIZE}px;max-width:none`;
  let set = null, on = false, running = false, last = 0, time = 0, grown = 0, speed = 0, milk = 1, light = true, empty = null, seen = new Map(), clear = 0, wantClear = 0, stir = 0, inkTex = null, written = null;
  const all = DROPS.map(([r, eager, far, fast, from]) => ({ r, eager, far, fast, from, x: 0, y: 0, vx: 0, vy: 0 })), data = new Float32Array(18), pull = new Float32Array(12), frames = new Float32Array(16), shots = new Float32Array(16), corners = new Float32Array(4), mouse = { x: 0, y: 0 }, lag = { x: 0, y: 0, vx: 0, vy: 0 }, ink = document.createElement('canvas');
  ink.width = WORD[0] * 4; ink.height = WORD[1] * 4;
  word.style.opacity = 0;   // (it is drawn into the glass)
  function setup() {
    const program = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
    gl.linkProgram(program);
    set = null; seen = new Map(); written = null;
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    set = Object.fromEntries(['size', 'time', 'dark', 'milk', 'clear', 'stir', 'there', 'place', 'word', 'drops', 'pull', 'frames', 'shots', 'corners', 'pic0', 'pic1', 'pic2', 'pic3'].map((n) => [n, gl.getUniformLocation(program, n)]));
    [0, 1, 2, 3].forEach((i) => gl.uniform1i(set[`pic${i}`], i));
    gl.uniform1i(set.word, 4);
    inkTex = gl.createTexture();
    empty = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, empty);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  }
  setup();
  if (!set) return null;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); set = null; });
  canvas.addEventListener('webglcontextrestored', setup);
  // the word, as a picture
  function write() {
    if (written === word.textContent) return;
    written = word.textContent;
    const x = ink.getContext('2d');
    x.clearRect(0, 0, ink.width, ink.height);
    x.font = '680 72px Archivo, sans-serif'; x.letterSpacing = '-1.4px'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(written, ink.width / 2, ink.height / 2 + 3);
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, inkTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ink); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, e, gl.CLAMP_TO_EDGE);
  }
  // a picture as the glass needs it, made beside the page's own work; and how light it is where
  function know(img) {
    let q = seen.get(img.currentSrc || img.src);
    if (q || !img.complete || !img.naturalWidth) return q;
    q = { tex: null, tones: null };
    seen.set(img.currentSrc || img.src, q);
    const w = Math.min(1100, img.naturalWidth), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    c.width = c.height = 12; x.drawImage(img, 0, 0, 12, 12);
    const d = x.getImageData(0, 0, 12, 12).data;
    q.tones = Array.from({ length: 144 }, (_, i) => (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255);
    createImageBitmap(img, { resizeWidth: w, resizeHeight: Math.round(w * img.naturalHeight / img.naturalWidth), resizeQuality: 'medium' }).then((map) => {
      if (!set) return;
      gl.activeTexture(gl.TEXTURE0); q.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, q.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, map); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, e, gl.CLAMP_TO_EDGE);
      map.close();
    }).catch(() => {});
    return q;
  }
  // (words as a picture: there is only ever one, and the one before it goes)
  function knowSheet(sheet) {
    let q = seen.get('sheet');
    if (q?.of === sheet) return q;
    if (q) gl.deleteTexture(q.tex);
    q = { of: sheet, tex: gl.createTexture() };
    seen.set('sheet', q);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, q.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, e, gl.CLAMP_TO_EDGE);
    return q;
  }
  // the pictures under it, and where they lie, measured from its middle
  function lay() {
    const { x, y } = all[0], half = SIZE / 2;
    let n = 0, tone = null;
    frames.fill(0);
    for (const frame of pictures()) {
      const f = frame.getBoundingClientRect();
      if (!f.width || f.right < x - half || f.left > x + half || f.bottom < y - half || f.top > y + half) continue;
      if (frame._sheet) {
        const own = knowSheet(frame._sheet), o = frame._over;
        if (n > 3) continue;
        const box = [(f.left - o - x) / UNIT, (f.top - o - y) / UNIT, (f.width + 2 * o) / UNIT, (f.height + 2 * o) / UNIT];
        frames.set(box, n * 4); shots.set(box, n * 4); corners[n] = 0;
        gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, own.tex);
        n++;
        continue;
      }
      const img = frame.querySelector('img'), q = img && know(img), r = img?.getBoundingClientRect(), inside = x > f.left && x < f.right && y > f.top && y < f.bottom;
      if (inside && !img) tone = isDark() ? 0 : 1;
      if (!q) continue;
      // (it fills its frame from the middle: object-fit: cover)
      const fill = Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight), w = img.naturalWidth * fill, h = img.naturalHeight * fill, sx = r.left + (r.width - w) / 2, sy = r.top + (r.height - h) / 2;
      if (inside) {
        const u = Math.floor((x - sx) / w * 12), v = Math.floor((y - sy) / h * 12), at = (a, b) => q.tones[Math.max(0, Math.min(11, b)) * 12 + Math.max(0, Math.min(11, a))];
        tone = (at(u, v) * 2 + at(u - 1, v) + at(u + 1, v) + at(u, v - 1) + at(u, v + 1)) / 6;
      }
      if (!q.tex || n > 3) continue;
      frames.set([(f.left - x) / UNIT, (f.top - y) / UNIT, f.width / UNIT, f.height / UNIT], n * 4);
      shots.set([(sx - x) / UNIT, (sy - y) / UNIT, w / UNIT, h / UNIT], n * 4);
      corners[n] = (frame._round ??= parseFloat(getComputedStyle(frame).borderTopLeftRadius) || 0) / UNIT;
      gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, q.tex);
      n++;
    }
    for (let i = n; i < 4; i++) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, empty); }
    // (the word is dark on light pictures and light on dark ones, and does not flicker between)
    if (tone !== null) { if (tone > 0.52) light = true; else if (tone < 0.42) light = false; }
  }
  function draw() {
    const m = all[0];
    canvas.parentElement.style.transform = `translate3d(${m.x.toFixed(1)}px,${m.y.toFixed(1)}px,0)`;
    if (!set || gl.isContextLost()) return;
    all.forEach((b, i) => { data[i * 3] = (b.x - m.x) / UNIT; data[i * 3 + 1] = (b.y - m.y) / UNIT; data[i * 3 + 2] = b.r * grown * (1 + clear * (i ? 0.1 : 0.42)) - (1 - Math.min(1, grown)) * 0.13; const vx = b.vx / UNIT, vy = b.vy / UNIT, v = Math.hypot(vx, vy) || 1, a = (i ? 0.75 : 0.34) * Math.tanh(v * 0.3) / v; pull[i * 2] = vx * a; pull[i * 2 + 1] = vy * a; });
    write();
    lay();
    gl.uniform1f(set.clear, clear); gl.uniform1f(set.stir, stir); gl.uniform2f(set.place, lag.x / UNIT, lag.y / UNIT);
    gl.uniform1f(set.there, Math.max(0, Math.min(1, (grown - 0.5) / 0.4)) * (1 - clear));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(set.size, canvas.width); gl.uniform1f(set.time, time); gl.uniform1f(set.dark, isDark() ? 1 : 0); gl.uniform1f(set.milk, milk);
    gl.uniform3fv(set.drops, data); gl.uniform2fv(set.pull, pull); gl.uniform4fv(set.frames, frames); gl.uniform4fv(set.shots, shots); gl.uniform1fv(set.corners, corners);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function frame(now) {
    const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000));
    last = now; time += dt;
    // (it swells out of the pointer and runs back into it, a little beyond at first)
    speed += (((on ? 1 : 0) - grown) * (on ? 120 : 190) - speed * (on ? 15 : 26)) * dt; grown = Math.max(0, grown + speed * dt);
    milk += ((light ? 1 : 0.06) - milk) * (1 - Math.exp(-dt * 9));
    clear += (wantClear - clear) * (1 - Math.exp(-dt * 10));
    // (the word hangs a little behind, never far, and comes to rest with the water)
    const fast = Math.min(1, Math.hypot(all[0].vx, all[0].vy) / 1100), high = 0.0011 + fast * 0.0042 + Math.max(0, 1 - grown) * 0.012;
    stir += (high - stir) * (1 - Math.exp(-dt * (high > stir ? 9 : 2.6)));
    for (const [a, v] of [['x', 'vx'], ['y', 'vy']]) { const to = -9 * Math.tanh(all[0][v] / 900); lag[v] += ((to - lag[a]) * 95 - lag[v] * 9) * dt; lag[a] += lag[v] * dt; }
    // (the small ones run round the large one, and can be left behind only so far)
    all.forEach((b, i) => {
      const a = b.from + time * b.fast * 1.3, to = i ? all[0] : mouse, x = to.x + Math.cos(a) * b.far * UNIT, y = to.y + Math.sin(a) * b.far * UNIT * 0.86, c = (i ? 1.05 : 1.5) * Math.sqrt(b.eager);
      b.vx += ((x - b.x) * b.eager - b.vx * c) * dt; b.vy += ((y - b.y) * b.eager - b.vy * c) * dt;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (i) { const dx = b.x - to.x, dy = b.y - to.y, far = Math.hypot(dx, dy), most = SIZE * 0.36; if (far > most) { b.x = to.x + dx / far * most; b.y = to.y + dy / far * most; } }
    });
    draw();
    if (!on && grown < 0.01) { running = false; grown = speed = 0; canvas.parentElement.classList.remove('is-seen'); return; }
    requestAnimationFrame(frame);
  }
  return {
    move(x, y) { mouse.x = x; mouse.y = y; },
    // (glass: clear, without a word)
    show(to, glass = false) {
      if (to) { wantClear = glass ? 1 : 0; if (!running) clear = wantClear; }
      if (to === on) return;
      on = to;
      if (!on || running) return;
      lag.x = lag.y = lag.vx = lag.vy = 0; stir = 0.012;
      for (const b of all) { b.x = mouse.x; b.y = mouse.y; b.vx = b.vy = 0; }
      running = true; last = performance.now();
      canvas.parentElement.classList.add('is-seen');
      requestAnimationFrame(frame);
    },
  };
}
