// The cards of my tools: the one under the mouse turns into water. Its edge becomes the round
// edge of a drop and breathes a little, the light lies on it, and rings run where the mouse
// goes. What is written on it stands still. Two that are wet at the same time flow together.
//
// One canvas (WebGL 2) behind all cards. It draws their grounds only while one of them is
// wet; a dry card looks as in the style sheet, so nothing jumps. makePool gives null where
// that is not possible.

const ROUND = 40;               // how far the canvas reaches beyond the cards (css px)
const CELL = 2.5;               // the rings are worked out in squares of this size
const STEP = 1 / 120;           // and in steps of this length (s)
const MOST = 6;                 // so many cards at most
const VERT = `#version 300 es
in vec2 p; out vec2 uv; void main() { uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
// the rings: x is the height of the water, y what it was a step before
const RINGS = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 uv; out vec4 color; uniform sampler2D water; uniform vec2 cell, size, from, to; uniform float push;
void main() {
  vec4 c = texture(water, uv);
  float round_ = texture(water, uv + vec2(cell.x, 0.)).x + texture(water, uv - vec2(cell.x, 0.)).x + texture(water, uv + vec2(0., cell.y)).x + texture(water, uv - vec2(0., cell.y)).x;
  float h = c.x + (c.x - c.y) * .988 + (round_ - 4. * c.x) * .17;
  vec2 q = uv * size - from, way = to - from; float d = length(q - way * clamp(dot(q, way) / max(dot(way, way), 1e-4), 0., 1.));
  h -= push * exp(-d * d / 130.);
  color = vec4(h * .9975, c.x, 0., 1.);
}`;
const LOOK = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 uv; out vec4 color; uniform sampler2D water; uniform vec2 size, cell; uniform float time, dark, dot_; uniform vec4 cards[${MOST}]; uniform float wet[${MOST}];
float swell(vec2 p) { return (sin(dot(p, vec2(.021, .013)) + time * .9) + sin(dot(p, vec2(-.017, .029)) - time * .7 + 1.7) + sin(dot(p, vec2(.037, -.019)) + time * .6 + 4.2)) / 3.; }
float card(vec2 p, vec4 f, float a) { vec2 h = f.zw * .5 + a * 1.2, c = abs(p - f.xy - f.zw * .5) - h + 22. + a * 8.; return length(max(c, 0.)) + min(max(c.x, c.y), 0.) - 22. - a * 8. + a * swell(p * 1.7) * 2.6; }
// how far it is to the edge, and how wet it is there
vec2 body(vec2 p) {
  vec2 r = vec2(1e3, 0.);
  for (int i = 0; i < ${MOST}; i++) {
    if (cards[i].z < 1.) continue;
    float d = card(p, cards[i], wet[i]), k = 20. * min(wet[i], r.y) + .001, m = clamp(.5 + .5 * (r.x - d) / k, 0., 1.);
    r = vec2(mix(r.x, d, m) - k * m * (1. - m), mix(r.y, wet[i], m));
  }
  return r;
}
void main() {
  vec2 p = vec2(uv.x, 1. - uv.y) * size; vec2 b = body(p); float d = b.x, a = smoothstep(dot_ * .6, -dot_ * .6, d), w = b.y;
  float shade = 0.;
  for (int i = 0; i < 6; i++) if (cards[i].z > 1.) shade = max(shade, smoothstep(20., -10., card(p - vec2(2., 9.), cards[i], wet[i])) * wet[i]);
  shade *= mix(.15, .4, dark) * (1. - a);
  if (a + shade < .002) { color = vec4(0.); return; }
  float e = 1.; vec2 g = vec2(body(p + vec2(e, 0.)).x - body(p - vec2(e, 0.)).x, body(p + vec2(0., e)).x - body(p - vec2(0., e)).x) / (2. * e);
  float s = 1. - clamp(-d / 13., 0., 1.), steep = s * s * (1.7 - .74 * s);
  // (the rings, and under them a long, slow swell)
  vec2 r = vec2(texture(water, uv + vec2(cell.x, 0.)).x - texture(water, uv - vec2(cell.x, 0.)).x, texture(water, uv - vec2(0., cell.y)).x - texture(water, uv + vec2(0., cell.y)).x);
  vec2 l = vec2(swell(p * 1.3 + vec2(2., 0.)) - swell(p * 1.3 - vec2(2., 0.)), swell(p * 1.3 + vec2(0., 2.)) - swell(p * 1.3 - vec2(0., 2.)));
  vec2 t = g * steep - (r * 1.9 + l * .4) * (1. - s * .6);
  vec3 n = normalize(vec3(t, sqrt(max(.03, 1. - min(.97, dot(t, t))))));
  float over = dot(n, normalize(vec3(-.45, -.75, .5))), low = dot(n, normalize(vec3(.4, .8, .35))), slope = dot(t, vec2(-.5, -.86));
  float dry = mix(1., .1176, dark), c = mix(.925, .125, dark);
  c += slope * mix(.16, .17, dark) - pow(s, 6.) * mix(.34, -.2, dark);
  // (the crests of the rings gather the light into fine lines)
  float crest = 4. * texture(water, uv).x - texture(water, uv + vec2(cell.x, 0.) * 2.).x - texture(water, uv - vec2(cell.x, 0.) * 2.).x - texture(water, uv + vec2(0., cell.y) * 2.).x - texture(water, uv - vec2(0., cell.y) * 2.).x;
  c += clamp(crest * 1.5, -.16, .3) * mix(.8, .7, dark);
  c = mix(c, 1., clamp(smoothstep(.9, .985, over) * .95 + smoothstep(.62, 1., low) * mix(.75, .34, dark), 0., 1.));
  c = mix(dry, clamp(c, 0., 1.), w);
  color = vec4(vec3(c) * a, a + shade);
}`;

export function makePool(canvas, box, { isDark, there }) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  if (!gl) return null;
  let rings = null, look = null, now_ = null, next = null, W = 0, H = 0, k = 1, on = -1, running = false, last = 0, time = 0, owed = 0;
  const cards = new Float32Array(MOST * 4), wet = new Float32Array(MOST), mouse = { x: 0, y: 0, wasX: 0, wasY: 0, drop: 0 };
  function program(text) {
    const p = gl.createProgram(), at = {};
    for (const [kind, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, text]]) { const s = gl.createShader(kind); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(p, s); }
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name; at[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
    return { p, at };
  }
  function setup() {
    rings = look = now_ = next = null;
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return;
    const a = program(RINGS), b = program(LOOK);
    if (!a || !b) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    rings = a; look = b;
  }
  function field(w, h) {
    const tex = gl.createTexture(), buffer = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, e, gl.CLAMP_TO_EDGE);
    for (const e of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, e, gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, buffer, w, h };
  }
  function still() { gl.clearColor(0, 0, 0, 0); for (const f of [now_, next, null]) { gl.bindFramebuffer(gl.FRAMEBUFFER, f ? f.buffer : null); gl.clear(gl.COLOR_BUFFER_BIT); } }
  function dry() {
    on = -1; running = false; wet.fill(0);
    box.classList.remove('is-water');
    [...box.children].forEach((el) => el.classList.remove('is-wet'));
    if (now_) still();
  }
  // where the cards lie (measured whenever the page is laid out anew)
  function set() {
    if (!rings || gl.isContextLost()) return;
    if (now_) dry();
    for (const f of [now_, next]) if (f) { gl.deleteTexture(f.tex); gl.deleteFramebuffer(f.buffer); }
    k = Math.min(2, devicePixelRatio || 1);
    W = box.offsetWidth + 2 * ROUND; H = box.offsetHeight + 2 * ROUND;
    canvas.width = Math.round(W * k); canvas.height = Math.round(H * k);
    const home = box.getBoundingClientRect(), around = canvas.parentElement.getBoundingClientRect();
    canvas.style.cssText = `left:${home.left - around.left - ROUND}px;top:${home.top - around.top - ROUND}px;width:${W}px;height:${H}px`;
    // (their places to a fraction of a pixel, without what moves them as they come in)
    cards.fill(0);
    [...box.children].slice(0, MOST).forEach((el, i) => { const r = el.getBoundingClientRect(), moved = new DOMMatrix(getComputedStyle(el).transform).f; cards.set([r.left - home.left + ROUND, r.top - moved - home.top + ROUND, r.width, r.height], i * 4); });
    now_ = field(Math.round(W / CELL), Math.round(H / CELL)); next = field(now_.w, now_.h);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { rings = null; return; }
    still();
  }
  function ripple(push) {
    gl.useProgram(rings.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, next.buffer); gl.viewport(0, 0, next.w, next.h);
    gl.bindTexture(gl.TEXTURE_2D, now_.tex);
    gl.uniform2f(rings.at.cell, 1 / now_.w, 1 / now_.h); gl.uniform2f(rings.at.size, W, H);
    gl.uniform2f(rings.at.from, mouse.wasX, H - mouse.wasY); gl.uniform2f(rings.at.to, mouse.x, H - mouse.y); gl.uniform1f(rings.at.push, push);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    [now_, next] = [next, now_];
  }
  function frame(now) {
    if (!running) return;
    if (!rings || !now_ || gl.isContextLost()) { box.classList.remove('is-water'); running = false; return; }
    const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000));
    last = now; time += dt; owed += dt;
    if (on >= 0 && !there()) turn(-1);
    let any = on >= 0;
    // (it turns to water in half a second, and dries a little more slowly)
    for (let i = 0; i < MOST; i++) { wet[i] += ((i === on ? 1 : 0) - wet[i]) * (1 - Math.exp(-dt * (i === on ? 6.5 : 5))); if (wet[i] < 0.004 && i !== on) wet[i] = 0; if (wet[i]) any = true; }
    if (!any) { dry(); return; }
    while (owed >= STEP) {
      const far = Math.hypot(mouse.x - mouse.wasX, mouse.y - mouse.wasY);
      ripple(mouse.drop + 0.03 * Math.tanh(far / 7)); mouse.drop = 0; mouse.wasX = mouse.x; mouse.wasY = mouse.y; owed -= STEP;
    }
    gl.useProgram(look.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    gl.bindTexture(gl.TEXTURE_2D, now_.tex);
    gl.uniform2f(look.at.size, W, H); gl.uniform2f(look.at.cell, 1 / now_.w, 1 / now_.h); gl.uniform1f(look.at.time, time); gl.uniform1f(look.at.dark, isDark() ? 1 : 0); gl.uniform1f(look.at.dot_, 1 / k);
    gl.uniform4fv(look.at.cards, cards); gl.uniform1fv(look.at.wet, wet);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    box.classList.add('is-water');
    requestAnimationFrame(frame);
  }
  function turn(to) {
    if (to === on || !now_) return;
    on = to;
    [...box.children].forEach((el, i) => el.classList.toggle('is-wet', i === on));
    if (on >= 0) mouse.drop = 0.36;
    if (on >= 0 && !running) { running = true; last = performance.now(); owed = 0; requestAnimationFrame(frame); }
  }
  const place = (e, anew) => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; if (anew) { mouse.wasX = mouse.x; mouse.wasY = mouse.y; } };
  const which = (e) => [...box.children].findIndex((el) => el.contains(e.target));
  setup();
  if (!rings) return null;
  box.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || !there()) return; const i = which(e); place(e, i >= 0 && i !== on); if (i >= 0) turn(i); }, { passive: true });
  box.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') turn(-1); });
  // (with a finger: a tap makes it wet, another one dry)
  box.addEventListener('click', (e) => { if (e.pointerType === 'mouse' || !there()) return; const i = which(e); place(e, true); turn(i === on ? -1 : i); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); now_ = null; dry(); rings = null; });
  canvas.addEventListener('webglcontextrestored', () => { setup(); set(); });
  return { set };
}
