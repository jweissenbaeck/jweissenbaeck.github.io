// The first screen on a large screen: still water, and the name lying in it. The water is
// real as far as that goes: a grid of heights, every one drawn towards those beside it
// (two steps a frame), so waves run out, cross one another and come to rest. The mouse
// draws a wake, a click lets a drop fall, and now and then one falls by itself. What is
// seen of it is only what it does to the letters, and a little light on its slopes.
//
// WebGL 2 with half-float targets; without them makeSurface gives back null, and the name
// is there as it stands in the page.
import { NAME } from './drop.js';

const VERT = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;
// r: height, g: how fast it goes up
const STEP = `#version 300 es
precision highp float;
uniform sampler2D was; uniform vec4 falls[4]; uniform vec4 pull; uniform float force; uniform vec2 grid;
out vec4 o;
void main() {
  ivec2 i = ivec2(gl_FragCoord.xy), m = ivec2(grid) - 1; vec2 c = texelFetch(was, i, 0).rg;
  #define H(x, y) texelFetch(was, clamp(i + ivec2(x, y), ivec2(0), m), 0).r
  float near = (H(1, 0) + H(-1, 0) + H(0, 1) + H(0, -1)) * .2 + (H(1, 1) + H(-1, 1) + H(1, -1) + H(-1, -1)) * .05;
  float up = (c.g + (near - c.r) * 1.35) * .9885, h = (c.r + up) * .9992;
  vec2 q = gl_FragCoord.xy / grid.y;
  for (int k = 0; k < 4; k++) { vec2 v = q - falls[k].xy; h -= falls[k].w * exp(-dot(v, v) / (falls[k].z * falls[k].z)); }
  // (along the way the pointer has gone)
  vec2 a = pull.xy, b = pull.zw - a; float t = clamp(dot(q - a, b) / max(dot(b, b), 1e-7), 0., 1.); vec2 v = q - a - b * t;
  h -= force * exp(-dot(v, v) / .00062);
  o = vec4(h, up, 0., 1.);
}`;
const SHOW = `#version 300 es
precision highp float;
uniform sampler2D water, word; uniform vec2 size, grid; uniform vec4 first, second; uniform float time, dark, cut;
out vec4 o;
float H(vec2 u) { return texture(water, u).r; }
// one of the two lines: its place on the screen, and its part of the picture of the name
float line(vec2 p, vec4 at, float from, float to) { vec2 u = (p - at.xy) / at.zw; vec2 in_ = step(vec2(0.), u) * step(u, vec2(1.)); return texture(word, vec2(u.x, mix(from, to, u.y))).r * in_.x * in_.y; }
void main() {
  vec2 u = gl_FragCoord.xy / size, p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size.x, e = 1.25 / grid;
  vec2 g = vec2(H(u + vec2(e.x, 0.)) - H(u - vec2(e.x, 0.)), H(u - vec2(0., e.y)) - H(u + vec2(0., e.y)));
  // the slow swell that is always there
  vec2 s = p * 6.; float t = time * .5;
  g += .010 * vec2(cos(s.x * 1.3 + s.y * .7 + t) + cos(s.x * .6 - s.y * 1.7 - t * .8) * .7, cos(s.y * 1.6 + s.x * .5 - t * .9) + cos(s.y * .8 - s.x * 1.2 + t * 1.1) * .7);
  vec2 q = p - g * .085;
  float ink = max(line(q, first, 0., cut), line(q, second, cut, 1.));
  float slope = dot(g, vec2(-.55, -.83)), steep = length(g);
  float glint = pow(clamp(slope * 2.6, 0., 1.), 3.);
  float day = mix(.949, .082, ink); day += slope * mix(.30, .42, ink); day = mix(day, 1., glint * .85); day -= smoothstep(.0, .5, steep) * .05 * (1. - ink);
  float night = mix(.078, .949, ink); night += slope * mix(.34, .16, ink) + smoothstep(.02, .4, steep) * .05 * (1. - ink); night = mix(night, 1., glint * .5);
  o = vec4(vec3(clamp(mix(day, night, dark), 0., 1.)), 1.);
}`;
export const CUT = 0.565;   // where in the picture of the name its second line begins

export function makeSurface(canvas, { reduced, isDark, seen, where }) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
  let step, show, a, b, GW = 1, GH = 1, W = 1, H = 1, running = false, started = false, last = 0, rest = 0, time = 0, next = 1.2, mouse = null, sized = '', word;
  const falls = new Float32Array(16), pull = new Float32Array(4);
  let force = 0, waiting = [];
  function program(text) {
    const p = gl.createProgram();
    for (const [kind, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, text]]) { const s = gl.createShader(kind); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    const set = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); set[n] = gl.getUniformLocation(p, n); }
    return { p, set };
  }
  function setup() {
    step = program(STEP); show = program(SHOW);
    if (!step || !show) return false;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE)); c.height = Math.round(c.width * NAME.h / NAME.w);
    x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#fff';
    x.scale(c.width / NAME.w, c.height / NAME.h); x.fill(new Path2D(NAME.d));
    word = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, word);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, e, gl.CLAMP_TO_EDGE);
    a = b = null; sized = '';
    return true;
  }
  function target() {
    const tex = gl.createTexture(), f = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, GW, GH, 0, gl.RGBA, gl.HALF_FLOAT, null);
    for (const e of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, e, gl.LINEAR);
    for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, e, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const fine = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { tex, f, fine };
  }
  function size() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    // (a very large screen gets no more points than can be drawn sixty times a second)
    const k = Math.min(2, devicePixelRatio || 1, Math.sqrt(6e6 / (W * H))), is = [W, H, k].join();
    if (is === sized || !W || !H) return true;
    sized = is; canvas.width = Math.round(W * k); canvas.height = Math.round(H * k);
    GH = 210; GW = Math.round(GH * W / H);
    for (const t of [a, b]) if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.f); }
    a = target(); b = target();
    return a.fine && b.fine;
  }
  function flow() {
    gl.useProgram(step.p); gl.viewport(0, 0, GW, GH); gl.uniform2f(step.set.grid, GW, GH);
    gl.uniform4fv(step.set.falls, falls); gl.uniform4fv(step.set.pull, pull); gl.uniform1f(step.set.force, force);
    gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.tex); gl.uniform1i(step.set.was, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    [a, b] = [b, a];
    falls.fill(0); for (let i = 2; i < 16; i += 4) falls[i] = 1;
    force = 0;
  }
  function draw() {
    if (gl.isContextLost() || !a) return;
    const { first, second } = where();
    gl.useProgram(show.p); gl.viewport(0, 0, canvas.width, canvas.height);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.tex); gl.uniform1i(show.set.water, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, word); gl.uniform1i(show.set.word, 1);
    gl.uniform2f(show.set.size, canvas.width, canvas.height); gl.uniform2f(show.set.grid, GW, GH);
    gl.uniform4f(show.set.first, ...first.map((v) => v / W)); gl.uniform4f(show.set.second, ...second.map((v) => v / W));
    gl.uniform1f(show.set.time, time); gl.uniform1f(show.set.dark, isDark() ? 1 : 0); gl.uniform1f(show.set.cut, CUT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0);
  }
  function frame(now) {
    if (!running) return;
    if (!seen()) { running = false; mouse = null; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt; rest += dt;
    next -= dt;
    // (by itself: one drop, somewhere, and quiet again)
    if (next < 0) { drop(W * (0.15 + 0.7 * Math.random()), H * (0.2 + 0.6 * Math.random()), 0.55 + 0.3 * Math.random()); next = 4.5 + 4 * Math.random(); }
    // (always as fast, whatever the screen's own rate)
    let n = 0;
    while (rest >= 1 / 120 && n < 5) {
      if (waiting.length && !n) { waiting.slice(0, 4).forEach((w, i) => falls.set(w, i * 4)); waiting = waiting.slice(4); }
      flow(); rest -= 1 / 120; n++;
    }
    if (n === 5) rest = 0;
    draw();
    requestAnimationFrame(frame);
  }
  function wake() {
    if (!started) return;
    if (reduced) { draw(); return; }
    if (running || !seen()) return;
    running = true; last = performance.now();
    requestAnimationFrame(frame);
  }
  function drop(x, y, strong = 1) { waiting.push([x / H, 1 - y / H, 0.02 + 0.012 * strong, 0.95 * strong]); wake(); }
  if (!setup() || !size()) return null;
  falls.fill(0); for (let i = 2; i < 16; i += 4) falls[i] = 1;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); running = false; });
  canvas.addEventListener('webglcontextrestored', () => { setup(); size(); wake(); });
  return {
    wake, drop,
    paint: draw,
    start() { started = true; draw(); wake(); },
    resize() { size(); if (started) draw(); },
    // (the pointer goes over it: the faster, the higher the wake)
    move(x, y) {
      const q = [x / H, 1 - y / H];
      if (mouse) { const d = Math.hypot(q[0] - mouse[0], q[1] - mouse[1]); if (d < 0.002) return; pull.set(mouse); pull.set(q, 2); force = Math.min(0.16, 0.02 + d * 1.5); }
      mouse = q;
      wake();
    },
    leave() { mouse = null; },
  };
}
