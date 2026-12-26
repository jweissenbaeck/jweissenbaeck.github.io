// The picture of a project over the whole screen, and it is water too: the next one falls
// into it as a drop does and spreads from there, its edge uneven and bending both pictures.
// Under the mouse rings run out. (One shader, WebGL 2. It draws only while something moves.)
const VERT = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
uniform vec2 size, from; uniform vec4 at; uniform vec3 rings[10]; uniform float t, seed; uniform sampler2D old, pic;
out vec4 color;
void main() {
  vec2 u = gl_FragCoord.xy / size, p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size.y, bend = vec2(0.);
  for (int i = 0; i < 10; i++) {
    float age = rings[i].z; if (age > 3.) continue;
    vec2 v = p - rings[i].xy; float d = length(v) + 1e-4, r = d - age * .30, wide = .03 + age * .02;
    bend += v / d * sin(r / wide * 2.2) * exp(-r * r / (wide * wide)) * exp(-age * 1.5) * smoothstep(0., .12, age) * .5;
  }
  // how far the new one has come: a front that is nowhere quite round
  vec2 v = p - from; float d = length(v) + 1e-4, a = atan(v.y, v.x), far = length(vec2(size.x / size.y, 1.));
  float edge = d * (1. + .10 * sin(a * 3. + seed) + .06 * sin(a * 5. - seed * 2. + t * 3.) + .035 * sin(a * 9. + seed * 3.)), front = t * far * 1.32, r = edge - front;
  float w = .10 + .10 * t, swell = exp(-r * r / (w * w)) * (1. - t * .75) * step(t, .999) * smoothstep(0., .06, t);
  bend += v / d * sin(r / w * 3.4) * swell * 2.6;
  vec3 c = vec3(0.);
  float isNew = t >= 1. ? 1. : smoothstep(.004, -.004, r);
  vec2 q = p - bend * .022;
  if (isNew < 1.) c = texture(old, clamp(u - vec2(bend.x * size.y / size.x, -bend.y) * .03, 0., 1.)).rgb;
  if (isNew > 0.) {
    float z = 1. + (1. - t) * (1. - t) * .16; vec2 m = vec2(size.x / size.y, 1.) * .5;
    vec3 n = texture(pic, ((q - m) / z + m - at.xy) / at.zw).rgb;
    // (darker towards its ends, for what is written there)
    n *= .9; n *= 1. - .62 * smoothstep(.42, .95, q.y); n *= 1. - .52 * smoothstep(.24, 0., q.y); n *= 1. - .40 * smoothstep(.72, 1., u.x) * smoothstep(.2, .6, q.y);
    c = mix(c, n, isNew);
  }
  c += dot(bend, vec2(-.5, -.85)) * .11;
  color = vec4(c, 1.);
}`;

export function makePool(canvas, { reduced, seen }) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  const set = Object.fromEntries(['size', 'from', 'at', 'rings', 't', 'seed', 'old', 'pic'].map((n) => [n, gl.getUniformLocation(program, n)]));
  gl.uniform1i(set.old, 0); gl.uniform1i(set.pic, 1);
  const rings = new Float32Array(30).fill(9), kept = new Map(), old = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, old);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([20, 20, 20, 0]));
  for (const e of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, e, gl.LINEAR);
  for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, e, gl.CLAMP_TO_EDGE);
  let W = 1, H = 1, on = null, wanted = '', t = 1, going = 1, from = [0.8, 0.5], seed = 1, running = false, last = 0, next = 0, was = null, lost = false;
  // (decoded beside the page, so that nothing stops while a picture arrives)
  function get(src) {
    if (!kept.has(src)) kept.set(src, (async () => {
      const blob = await (await fetch(src)).blob(), bitmap = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, e, gl.MIRRORED_REPEAT);
      const got = { tex, w: bitmap.width, h: bitmap.height };
      bitmap.close();
      if (on) gl.bindTexture(gl.TEXTURE_2D, on.tex);
      return got;
    })().catch(() => { kept.delete(src); return null; }));
    return kept.get(src);
  }
  function draw() {
    if (lost || !on) return;
    const wide = W / H, fill = Math.max(wide / on.w, 1 / on.h), w = on.w * fill, h = on.h * fill;
    gl.uniform4f(set.at, (wide - w) / 2, (1 - h) / 2, w, h);
    gl.uniform2f(set.from, from[0], from[1]); gl.uniform1f(set.t, t); gl.uniform1f(set.seed, seed); gl.uniform3fv(set.rings, rings);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    let calm = true;
    for (let i = 2; i < 30; i += 3) { rings[i] += dt; if (rings[i] < 3) calm = false; }
    if (going < 1) { going = Math.min(1, going + dt / 1.5); t = 1 - (1 - going) ** 2.6; calm = false; }
    draw();
    if (calm || !seen()) { if (going < 1) { going = t = 1; draw(); } running = false; return; }
    requestAnimationFrame(frame);
  }
  function wake() { if (running || lost) return; running = true; last = performance.now(); requestAnimationFrame(frame); }
  canvas.addEventListener('webglcontextlost', () => { lost = true; canvas.hidden = true; });
  return {
    get,
    resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight, k = Math.min(2, devicePixelRatio || 1, Math.sqrt(6e6 / (w * h)));
      if (!w || (w === W && h === H)) return;
      W = w; H = h; canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
      gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(set.size, canvas.width, canvas.height);
      going = t = 1; draw();
    },
    // the picture src comes, from the point x, y of the canvas
    async show(src, x, y) {
      if (src === wanted) return;
      wanted = src;
      const got = await get(src);
      if (!got || wanted !== src || lost) return;
      if (on && !reduced && seen()) {
        // (what is to be seen now, as a picture: the next one spreads over that, whatever it is)
        draw();
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, old);
        gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, canvas.width, canvas.height, 0);
        going = t = 0; from = [x / H, y / H]; seed = Math.random() * 6;
      } else going = t = 1;
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, got.tex);
      on = got;
      if (reduced || t === 1) draw(); else { draw(); wake(); }
    },
    touch(x, y) {
      if (reduced || lost || !on || (was && Math.hypot(x - was[0], y - was[1]) < 60)) return;
      was = [x, y];
      rings.set([x / H, y / H, 0], next * 3); next = (next + 1) % 10;
      wake();
    },
  };
}
