// The sentence about me is written in ink, and the page is water: where the mouse goes
// through it, ink comes off the letters, drifts away in fine threads and is gone. The letters
// themselves stand still and stay sharp; the canvas lies behind them.
//
// A small flow, worked out on the graphics card (WebGL 2): the water moves itself along,
// is stirred by the mouse, curls, and is kept from piling up (after Jos Stam, "Stable
// Fluids"). It only runs while something moves. makeInk gives null where that is not possible.

const CELL = 7;                 // the water is worked out in squares of this size (css px)
const ROUNDS = 18;              // how often the pressure is evened out for each picture
const LASTS = 7;              // seconds until the water is still again
const VERT = `#version 300 es
in vec2 p; out vec2 uv; void main() { uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 uv; out vec4 color; uniform vec2 size, cell; uniform float dt;`;
const STEPS = {
  // the water takes its own movement along, and the mouse pulls at it
  move: `uniform sampler2D flow; uniform vec2 from, to, pull; uniform float wide;
void main() {
  vec2 v = texture(flow, uv - texture(flow, uv).xy * dt / size).xy * exp(-dt * .45), q = uv * size - from, way = to - from;
  float along = clamp(dot(q, way) / max(dot(way, way), 1e-4), 0., 1.), d = length(q - way * along);
  v = mix(v, pull, exp(-d * d / (wide * wide)) * min(1., length(pull) / 60.) * .5);
  vec2 edge = smoothstep(vec2(0.), vec2(24.), uv * size) * smoothstep(vec2(0.), vec2(24.), (1. - uv) * size);
  color = vec4(v * edge.x * edge.y, 0., 1.);
}`,
  turn: `uniform sampler2D flow;
void main() { color = vec4(texture(flow, uv + vec2(cell.x, 0.)).y - texture(flow, uv - vec2(cell.x, 0.)).y - texture(flow, uv + vec2(0., cell.y)).x + texture(flow, uv - vec2(0., cell.y)).x, 0., 0., 1.); }`,
  curl: `uniform sampler2D flow, turns;
void main() {
  float l = texture(turns, uv - vec2(cell.x, 0.)).x, r = texture(turns, uv + vec2(cell.x, 0.)).x, b = texture(turns, uv - vec2(0., cell.y)).x, t = texture(turns, uv + vec2(0., cell.y)).x, c = texture(turns, uv).x;
  vec2 f = vec2(abs(t) - abs(b), abs(l) - abs(r)); f /= length(f) + .5;
  color = vec4(clamp(texture(flow, uv).xy + f * c * 1.6 * dt, -420., 420.), 0., 1.);
}`,
  piles: `uniform sampler2D flow;
void main() { color = vec4(.5 * (texture(flow, uv + vec2(cell.x, 0.)).x - texture(flow, uv - vec2(cell.x, 0.)).x + texture(flow, uv + vec2(0., cell.y)).y - texture(flow, uv - vec2(0., cell.y)).y), 0., 0., 1.); }`,
  press: `uniform sampler2D pressure, pile;
void main() { color = vec4(.25 * (texture(pressure, uv + vec2(cell.x, 0.)).x + texture(pressure, uv - vec2(cell.x, 0.)).x + texture(pressure, uv + vec2(0., cell.y)).x + texture(pressure, uv - vec2(0., cell.y)).x - texture(pile, uv).x), 0., 0., 1.); }`,
  even: `uniform sampler2D flow, pressure;
void main() { color = vec4(texture(flow, uv).xy - .5 * vec2(texture(pressure, uv + vec2(cell.x, 0.)).x - texture(pressure, uv - vec2(cell.x, 0.)).x, texture(pressure, uv + vec2(0., cell.y)).x - texture(pressure, uv - vec2(0., cell.y)).x), 0., 1.); }`,
  // the ink goes with the water, and comes off the letters only where the water moves
  bleed: `uniform sampler2D flow, ink, letters;
void main() {
  vec2 v = texture(flow, uv).xy; float c = texture(ink, uv - v * dt / size).x * exp(-dt * .5);
  c += textureLod(letters, uv, 3.6).a * smoothstep(10., 130., length(v)) * dt * 6. * (1. - min(1., c));
  color = vec4(c, 0., 0., 1.);
}`,
  show: `uniform sampler2D ink, letters; uniform float tone, there;
void main() {
  // (a thin wash, and in it threads along the heights of the ink, as on marbled paper)
  vec2 e = 1.8 / size;
  float c = texture(ink, uv).x * .4 + .15 * (texture(ink, uv + vec2(e.x, 0.)).x + texture(ink, uv - vec2(e.x, 0.)).x + texture(ink, uv + vec2(0., e.y)).x + texture(ink, uv - vec2(0., e.y)).x);
  float h = log(max(c, 1e-4)) * 2.8, far = abs(fract(h) - .5) / max(fwidth(h), 1e-4), thread = smoothstep(1.5, .3, far) * smoothstep(.42, .16, fwidth(h));
  float a = ((1. - exp(-c * .75)) * .55 + thread * .75 * smoothstep(.03, .22, c)) * there * smoothstep(0., 60., (1. - uv.x) * size.x);
  // (round the letters a narrow edge stays free, so that they can be read at any time)
  a *= 1. - smoothstep(.04, .5, textureLod(letters, uv, 1.8).a);
  color = vec4(vec3(tone) * a, a);
}`,
};

export function makeInk(canvas, { isDark }) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  if (!gl) return null;
  let steps = null, flow, pressure, ink, turns, piles, letters = null, W = 0, H = 0, page = null, running = false, last = 0, moved = 0;
  const mouse = { x: 0, y: 0, wasX: 0, wasY: 0, vx: 0, vy: 0, in: false };
  function setup() {
    steps = null; letters = null; W = H = 0;
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return;
    const made = {};
    for (const [name, text] of Object.entries(STEPS)) {
      const program = gl.createProgram();
      for (const [kind, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, HEAD + text]]) { const s = gl.createShader(kind); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(program, s); }
      gl.bindAttribLocation(program, 0, 'p');
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
      const at = {};
      for (let i = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const { name: n } = gl.getActiveUniform(program, i); at[n] = gl.getUniformLocation(program, n); }
      made[name] = { program, at };
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    steps = made;
  }
  function field(w, h) {
    const tex = gl.createTexture(), buffer = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    soft();
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, buffer, w, h };
  }
  const soft = () => { for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, e, gl.CLAMP_TO_EDGE); for (const e of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, e, gl.LINEAR); };
  const pair = (w, h) => ({ now: field(w, h), next: field(w, h), swap() { [this.now, this.next] = [this.next, this.now]; } });
  const all = () => (flow ? [flow.now, flow.next, pressure.now, pressure.next, ink.now, ink.next, turns, piles] : []);
  const wipe = () => { gl.clearColor(0, 0, 0, 0); for (const f of [...all().map((q) => q.buffer), null]) { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.clear(gl.COLOR_BUFFER_BIT); } };
  function run(name, to, values) {
    const { program, at } = steps[name];
    gl.useProgram(program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.buffer : null);
    gl.viewport(0, 0, to ? to.w : canvas.width, to ? to.h : canvas.height);
    let unit = 0;
    for (const [n, v] of Object.entries({ size: [W, H], cell: [1 / flow.now.w, 1 / flow.now.h], ...values })) {
      if (!at[n]) continue;
      if (typeof v === 'number') gl.uniform1f(at[n], v); else if (Array.isArray(v)) gl.uniform2f(at[n], ...v); else { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(at[n], unit++); }
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // (box: where the canvas lies; words: each with its place in it; look: how they are written)
  function set(box, words, look) {
    page = [box, words, look];
    if (!steps || gl.isContextLost()) return;
    const k = Math.min(1.5, devicePixelRatio || 1);
    W = Math.max(8, Math.round(box.w)); H = Math.max(8, Math.round(box.h));
    canvas.style.cssText = `left:${box.x}px;top:${box.y}px;width:${W}px;height:${H}px`;
    canvas.width = Math.round(W * k); canvas.height = Math.round(H * k);
    all().forEach((f) => { gl.deleteTexture(f.tex); gl.deleteFramebuffer(f.buffer); });
    const w = Math.round(W / CELL), h = Math.round(H / CELL);
    flow = pair(w, h); pressure = pair(w, h); turns = field(w, h); piles = field(w, h); ink = pair(W, H);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { steps = null; return; }
    const paper = document.createElement('canvas'), x = paper.getContext('2d');
    paper.width = W; paper.height = H;
    x.font = look.font; x.letterSpacing = look.spacing; x.textBaseline = 'alphabetic';
    for (const q of words) { const wide = x.measureText(q.text).width; x.setTransform(wide ? q.w / wide : 1, 0, 0, 1, q.x, q.y); x.fillText(q.text, 0, 0); }
    if (letters) gl.deleteTexture(letters);
    letters = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, letters);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paper);
    soft();
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    wipe();
    mouse.in = false;
  }
  function frame(now) {
    if (!steps || !letters || gl.isContextLost()) { running = false; return; }
    const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000)), rest = (now - moved) / 1000;
    last = now;
    if (rest > LASTS) { wipe(); running = false; return; }
    // (never faster than calm, however quick the hand is)
    const dx = mouse.x - mouse.wasX, dy = mouse.y - mouse.wasY, fast = Math.hypot(dx, dy) / dt, k = 1 - Math.exp(-dt * 16), slow = fast ? 250 * Math.tanh(fast * 0.5 / 250) / fast : 0;
    mouse.vx += (dx / dt * slow - mouse.vx) * k; mouse.vy += (dy / dt * slow - mouse.vy) * k;
    run('move', flow.next, { dt, flow: flow.now.tex, from: [mouse.wasX, H - mouse.wasY], to: [mouse.x, H - mouse.y], pull: [mouse.vx, -mouse.vy], wide: Math.max(34, H * 0.075) }); flow.swap();
    mouse.wasX = mouse.x; mouse.wasY = mouse.y;
    run('turn', turns, { flow: flow.now.tex });
    run('curl', flow.next, { dt, flow: flow.now.tex, turns: turns.tex }); flow.swap();
    run('piles', piles, { flow: flow.now.tex });
    for (let i = 0; i < ROUNDS; i++) { run('press', pressure.next, { pressure: pressure.now.tex, pile: piles.tex }); pressure.swap(); }
    run('even', flow.next, { flow: flow.now.tex, pressure: pressure.now.tex }); flow.swap();
    run('bleed', ink.next, { dt, flow: flow.now.tex, ink: ink.now.tex, letters }); ink.swap();
    run('show', null, { ink: ink.now.tex, letters, tone: isDark() ? 0.66 : 0.32, there: Math.min(1, (LASTS - rest) / 3) });
    requestAnimationFrame(frame);
  }
  setup();
  if (!steps) return null;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); steps = null; flow = null; });
  canvas.addEventListener('webglcontextrestored', () => { flow = null; setup(); if (page) set(...page); });
  return {
    set,
    // (x, y: in the canvas)
    stir(x, y) {
      if (!steps || !letters) return;
      if (!mouse.in) { mouse.wasX = x; mouse.wasY = y; mouse.vx = mouse.vy = 0; mouse.in = true; }
      mouse.x = x; mouse.y = y; moved = performance.now();
      if (!running) { running = true; last = moved; requestAnimationFrame(frame); }
    },
    leave() { mouse.in = false; },
  };
}
