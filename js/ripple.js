// The picture under the mouse is water: where the pointer goes, rings run out over it
// and bend it, and it comes to rest by itself. One canvas (WebGL 2) for the whole page,
// put into the picture that is touched and taken out again once it is calm; without it
// there is simply the picture.
const VERT = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
uniform vec2 size; uniform vec4 at; uniform vec3 rings[12]; uniform sampler2D pic;
out vec4 color;
void main() {
  // (in heights of the frame, y downwards)
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size.y, bend = vec2(0.);
  for (int i = 0; i < 12; i++) {
    float age = rings[i].z; if (age > 2.6) continue;
    vec2 v = p - rings[i].xy; float d = length(v) + 1e-4, r = d - age * .42, wide = .045 + age * .03;
    bend += v / d * sin(r / wide * 2.2) * exp(-r * r / (wide * wide)) * exp(-age * 1.7) * smoothstep(0., .12, age);
  }
  vec3 c = texture(pic, (p - bend * .026 - at.xy) / at.zw).rgb;
  c += dot(bend, vec2(-.5, -.85)) * .13;
  color = vec4(c, 1.);
}`;

export function makeRipple() {
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  if (!gl) return null;
  canvas.className = 'ripple';
  canvas.setAttribute('aria-hidden', 'true');
  const program = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  const set = Object.fromEntries(['size', 'at', 'rings'].map((n) => [n, gl.getUniformLocation(program, n)]));
  const rings = new Float32Array(36).fill(9), kept = new Map();
  let box = null, img = null, next = 0, last = 0, running = false, from = null, lost = false;
  canvas.addEventListener('webglcontextlost', () => { lost = true; canvas.remove(); });
  // (drawn once now, so that the first touch does not have to wait for it)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(3));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  // (the pictures used last stay with the graphics card)
  function take(el) {
    let tex = kept.get(el);
    if (tex) { kept.delete(el); kept.set(el, tex); gl.bindTexture(gl.TEXTURE_2D, tex); return; }
    tex = gl.createTexture(); kept.set(el, tex);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, el); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, e, gl.MIRRORED_REPEAT);
    if (kept.size > 8) { const [old, t] = kept.entries().next().value; kept.delete(old); gl.deleteTexture(t); }
  }
  function draw() {
    // where the picture lies in its frame: filling its own box (object-fit: cover)
    const b = box.getBoundingClientRect(), q = img.getBoundingClientRect(), fill = Math.max(q.width / img.naturalWidth, q.height / img.naturalHeight), w = img.naturalWidth * fill, h = img.naturalHeight * fill;
    gl.uniform4f(set.at, (q.left - b.left + (q.width - w) / 2) / b.height, (q.top - b.top + (q.height - h) / 2) / b.height, w / b.height, h / b.height);
    gl.uniform3fv(set.rings, rings);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function rest() { running = false; canvas.remove(); box = img = null; rings.fill(9); }
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    let calm = true;
    for (let i = 2; i < 36; i += 3) { rings[i] += dt; if (rings[i] < 2.6) calm = false; }
    if (calm || lost || !box.isConnected) { rest(); return; }
    draw();
    requestAnimationFrame(frame);
  }
  function ring(e) {
    const b = box.getBoundingClientRect();
    rings.set([(e.clientX - b.left) / b.height, (e.clientY - b.top) / b.height, 0], next * 3);
    next = (next + 1) % 12; from = [e.clientX, e.clientY];
  }
  // (to: the frame of a picture, with the picture as its first child)
  return function touch(to, e) {
    const el = to.firstElementChild;
    if (lost || el?.tagName !== 'IMG' || !el.complete || !el.naturalWidth) return;
    if (box !== to) {
      if (box) rest();
      box = to; img = el;
      const k = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(to.clientWidth * k); canvas.height = Math.round(to.clientHeight * k);
      gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(set.size, canvas.width, canvas.height);
      take(el); ring(e); draw(); el.after(canvas);
    } else if (Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 46) ring(e);
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
  };
}
