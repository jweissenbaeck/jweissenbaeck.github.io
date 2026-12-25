// The tags in the first screen of the version for phones: what I do, each with its
// sign. They fall in, pile up on the dock, and can be pushed, thrown and tapped;
// scrolling makes them hop, and a phone that tells how it is held tips them over.
// Each is a line with a thickness (a capsule); a few impulses a step are all the
// physics there is. They like to lie the right way up, so that they can be read,
// and cost nothing as soon as nothing moves them.
const line = (d) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>`;
const solid = (d) => `<path d="${d}" fill="currentColor" stroke="currentColor" stroke-width="1.600" stroke-linejoin="round"/>`;
const TAGS = [
  // [text, full or open, sign]
  ['tag.ui', 1, line('M7 6.500H17A5.500 5.500 0 0 1 17 17.500H7A5.500 5.500 0 0 1 7 6.500Z') + '<circle cx="16.800" cy="12" r="2.800" fill="currentColor"/>'],
  ['tag.photo', 0, line('M2.500 7.500H7L8.800 4.500H15.200L17 7.500H21.500V19H2.500Z') + '<circle cx="12" cy="13" r="3.200" fill="none" stroke="currentColor" stroke-width="2.200"/>'],
  ['tag.product', 1, line('M12 3L21 8L12 13L3 8ZM3.500 13.500L12 18.500L20.500 13.500')],
  ['tag.cut', 1, solid('M7 4.500L19.500 12L7 19.500Z')],
  ['tag.ads', 0, line('M4 9.500V14.500H8.500L17 20V4L8.500 9.500ZM21 9.500V14.500')],
  ['tag.ux', 0, solid('M6 3.500V18.500L10 15L12.800 21L15.500 19.800L12.800 14L18 13.500Z')],
];
const HIGH = 54, G = 2300;

export function makeBalls(stage, box, { reduced, floor, seen, t }) {
  box.innerHTML = TAGS.map(([key, full, sign]) => `<div class="${full ? 'is-full' : ''}"><svg viewBox="0 0 24 24">${sign}</svg><span data-i18n="${key}">${t(key)}</span></div>`).join('');
  // h: half the line, r: half the thickness; m and I: how hard to push and to turn
  const bodies = [...box.children].map((el) => ({ el, x: 0, y: 0, a: 0, vx: 0, vy: 0, w: 0, h: 1, r: 1, m: 1, I: 1, late: 0 }));
  let W = 1, base = 1, gx = 0, gy = 1, running = false, last = 0, still = 0, held = null, started = false, was = '';
  function size() {
    W = stage.clientWidth; base = floor();
    const k = Math.min(1.25, W / 390, innerHeight / 700);
    box.style.fontSize = `${(23 * k).toFixed(2)}px`;
    for (const b of bodies) {
      const wide = b.el.offsetWidth;
      b.r = HIGH * k / 2; b.h = Math.max(1, wide / 2 - b.r);
      b.m = (b.h * 4 * b.r + Math.PI * b.r * b.r) / 1e4; b.I = b.m * (wide * wide + 4 * b.r * b.r) / 12;
    }
  }
  const draw = () => bodies.forEach((b) => { b.el.style.transform = `translate3d(${(b.x - b.h - b.r).toFixed(1)}px,${(b.y - b.r).toFixed(1)}px,0) rotate(${b.a.toFixed(4)}rad)`; });
  const ends = (b) => { const c = Math.cos(b.a) * b.h, s = Math.sin(b.a) * b.h; return [[b.x - c, b.y - s], [b.x + c, b.y + s]]; };
  // the point of the line of b nearest to (x, y)
  const nearest = (b, x, y) => { const c = Math.cos(b.a), s = Math.sin(b.a), f = Math.max(-b.h, Math.min(b.h, (x - b.x) * c + (y - b.y) * s)); return [b.x + c * f, b.y + s * f]; };
  // where they touch: [p, q or the wall, normal from p to q, how deep, arms]
  function touches() {
    const list = [];
    const add = (p, q, nx, ny, deep, x, y) => {
      const ax = x - p.x, ay = y - p.y, bx = q ? x - q.x : 0, by = q ? y - q.y : 0, an = ax * ny - ay * nx, bn = bx * ny - by * nx, at = ax * nx + ay * ny, bt = bx * nx + by * ny, mass = 1 / p.m + (q ? 1 / q.m : 0);
      const c = { p, q, nx, ny, deep, ax, ay, bx, by, N: 1 / (mass + an * an / p.I + (q ? bn * bn / q.I : 0)), T: 1 / (mass + at * at / p.I + (q ? bt * bt / q.I : 0)), n: 0, t: 0, back: 0 };
      const v = speed(c, nx, ny);
      c.back = v < -160 ? -v * 0.28 : 0;
      list.push(c);
    };
    const on = bodies.filter((b) => b.late <= 0);
    on.forEach((p, i) => {
      const e = ends(p);
      for (const [x, y] of e) {
        if (y + p.r > base) add(p, null, 0, 1, y + p.r - base, x, y + p.r);
        if (x - p.r < 0) add(p, null, -1, 0, p.r - x, x - p.r, y);
        if (x + p.r > W) add(p, null, 1, 0, x + p.r - W, x + p.r, y);
      }
      for (let j = i + 1; j < on.length; j++) {
        const q = on[j], both = p.r + q.r;
        if (Math.hypot(q.x - p.x, q.y - p.y) > both + p.h + q.h) continue;
        const pair = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy); if (d < both && d > 0.01) add(p, q, dx / d, dy / d, both - d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); };
        for (const a of e) pair(a, nearest(q, ...a));
        for (const b of ends(q)) pair(nearest(p, ...b), b);
      }
    });
    return list;
  }
  // how fast they part along (x, y)
  function speed({ p, q, ax, ay, bx, by }, x, y) {
    const px = p.vx - p.w * ay, py = p.vy + p.w * ax, qx = q ? q.vx - q.w * by : 0, qy = q ? q.vy + q.w * bx : 0;
    return (qx - px) * x + (qy - py) * y;
  }
  function kick({ p, q, ax, ay, bx, by }, x, y) {
    p.vx -= x / p.m; p.vy -= y / p.m; p.w -= (ax * y - ay * x) / p.I;
    if (q) { q.vx += x / q.m; q.vy += y / q.m; q.w += (bx * y - by * x) / q.I; }
  }
  function step(dt) {
    for (const b of bodies) {
      if (b.late > 0) { b.late -= dt; continue; }
      if (b === held?.b) {
        // (it follows the finger, and keeps its speed when let go)
        b.vx = Math.max(-1700, Math.min(1700, (held.x - b.x) * 16));
        b.vy = Math.max(-1700, Math.min(1700, (held.y - b.y) * 16));
      } else { b.vx += gx * G * dt; b.vy += gy * G * dt; }
      b.w = Math.max(-7, Math.min(7, (b.w - Math.sin(b.a) * 26 * dt) * (1 - 1.8 * dt)));
      b.vx *= 1 - 0.3 * dt;
    }
    const list = touches();
    for (let n = 0; n < 10; n++) for (const c of list) {
      const along = Math.max(-0.45 * c.n, Math.min(0.45 * c.n, c.t - speed(c, -c.ny, c.nx) * c.T)), dt1 = along - c.t;
      c.t = along; kick(c, -c.ny * dt1, c.nx * dt1);
      const push1 = Math.max(0, c.n + (c.back - speed(c, c.nx, c.ny)) * c.N), dn = push1 - c.n;
      c.n = push1; kick(c, c.nx * dn, c.ny * dn);
    }
    for (const b of bodies) if (b.late <= 0) { b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; }
    // (what is still inside one another is moved apart)
    for (const { p, q, nx, ny, deep } of list) {
      const by = Math.max(0, deep - 0.4) * 0.22, f = q ? q.m / (p.m + q.m) : 1;
      p.x -= nx * by * f; p.y -= ny * by * f;
      if (q) { q.x += nx * by * (1 - f); q.y += ny * by * (1 - f); }
    }
  }
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000));
    last = now;
    for (let i = 0; i < 4; i++) step(dt / 4);
    draw();
    const fast = bodies.some((b) => b.late > 0 || Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.w) * b.h > 16);
    still = fast || held ? 0 : still + dt;
    if (still > 0.4 || !seen()) { running = false; return; }
    requestAnimationFrame(frame);
  }
  function wake() {
    if (!started || reduced) return;
    still = 0;
    if (running || !seen()) return;
    running = true; last = performance.now();
    requestAnimationFrame(frame);
  }
  function drop() {
    bodies.forEach((b, i) => { const half = b.h + b.r, k = [0.1, 0.9, 0.35, 0.8, 0.15, 0.7][i]; b.x = half + k * Math.max(0, W - 2 * half); b.y = -b.r - b.h * 0.5; b.vx = 0; b.vy = 150; b.w = 0; b.a = (i % 2 ? 1 : -1) * (0.25 + 0.06 * i); b.late = 0.2 + i * 0.2; });
    // (calm: they lie there from the beginning)
    if (reduced) for (let i = 0; i < 700; i++) step(0.008);
    draw();
  }
  function start() { size(); started = true; drop(); wake(); }
  // a push from a point: strong near it, nothing far from it
  function push(x, y, force = 780, reach = 130) {
    for (const b of bodies) {
      const [nx, ny] = nearest(b, x, y), f = Math.max(0, 1 - (Math.hypot(nx - x, ny - y) - b.r) / reach);
      if (f > 0) { b.vy -= force * Math.min(1, f); b.w += Math.max(-1, Math.min(1, (b.x - x) / b.h)) * 3 * f; }
    }
    wake();
  }
  const at = (e) => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  if (!reduced) {
    stage.addEventListener('pointerdown', (e) => {
      const [x, y] = at(e), b = bodies.find((q) => { const [nx, ny] = nearest(q, x, y); return Math.hypot(nx - x, ny - y) < q.r; });
      // (held where it is touched, not in its middle)
      if (b) { held = { b, x: b.x, y: b.y, dx: b.x - x, dy: b.y - y, x0: x, y0: y, far: 0 }; wake(); }
    });
    addEventListener('pointermove', (e) => { if (!held) return; const [x, y] = at(e); held.x = x + held.dx; held.y = y + held.dy; held.far = Math.max(held.far, Math.hypot(x - held.x0, y - held.y0)); }, { passive: true });
    addEventListener('pointerup', () => { if (!held) return; const h = held; held = null; if (h.far < 8) push(h.x0, h.y0); });
    addEventListener('pointercancel', () => { held = null; });
    // (only where the phone tells it without being asked)
    addEventListener('deviceorientation', (e) => {
      if (e.gamma === null || innerWidth > innerHeight) return;
      const to = Math.max(-0.6, Math.min(0.6, Math.sin(e.gamma * Math.PI / 180)));
      if (Math.abs(to - gx) > 0.05) { gx = to; gy = Math.sqrt(1 - gx * gx); wake(); }
    });
  }
  return {
    start, wake,
    // (the page is scrolled: they hop, the more the faster)
    stir(by) {
      if (!started || reduced) return;
      const f = Math.min(200, Math.abs(by) * 6);
      bodies.forEach((b, i) => { if (b.y > base - b.r * 9 && b.vy > -260) { b.vy -= f * (0.5 + (i * 0.37) % 0.6); b.w += (i % 2 ? 1 : -1) * f * 0.0035; } });
      wake();
    },
    resize() {
      if (!started) return;
      size();
      const is = [W, base, ...bodies.map((b) => Math.round(b.h))].join();
      if (is === was) return;
      was = is;
      if (reduced) drop(); else { draw(); wake(); }
    },
  };
}
