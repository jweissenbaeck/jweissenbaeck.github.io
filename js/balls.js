// The rounds in the first screen of the version for phones: each carries a sign of
// something I do or love. They fall in, lie on the dock, and can be pushed, thrown
// and tapped; scrolling makes them hop, and a phone that tells how it is held rolls
// them about. Circles only, so a few lines are all the physics there is. They rest,
// and cost nothing, as soon as nothing moves them.
const line = (d) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
const solid = (d) => `<path d="${d}" fill="currentColor" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/>`;
const SIGNS = [
  // [size, open or full, sign]
  [57, 1, '<circle cx="-15" cy="-10" r="5.500" fill="currentColor"/><circle cx="15" cy="-10" r="5.500" fill="currentColor"/>' + line('M-19 10C-12 23 12 23 19 10')],
  [43, 0, solid('M-13 -19V17L-4 9L3 23L10 20L4 6L17 5Z')],
  [50, 1, line('M-12 -15H12A15 15 0 0 1 12 15H-12A15 15 0 0 1 -12 -15Z') + '<circle cx="12" cy="0" r="7.500" fill="currentColor"/>'],
  [38, 1, solid('M-10 -17L19 0L-10 17Z')],
  [46, 0, line('M-26 -12H-13L-8 -20H8L13 -12H26V18H-26Z') + '<circle cx="0" cy="2" r="8" fill="none" stroke="currentColor" stroke-width="7"/>'],
  [41, 1, line('M-14 0H14M-15 -15V15M15 -15V15M-26 -7V7M26 -7V7')],
  [35, 0, line('M0 -24L24 -10L0 4L-24 -10ZM-24 8L0 22L24 8')],
  [48, 1, '<circle cx="0" cy="-15" r="10" fill="currentColor"/>' + solid('M-6 -4H6C5 8 8 14 14 23H-14C-8 14 -5 8 -6 -4Z')],
  [36, 1, line('M-22 18C6 18 -6 -18 22 -18') + '<path d="M-28 12h12v12h-12zM16 -24h12v12h-12z" fill="currentColor"/>'],
  [42, 0, line('M-22 -6V6H-10L14 19V-19L-10 -6ZM23 -6V6')],
];

export function makeBalls(stage, box, { reduced, floor, seen }) {
  box.innerHTML = SIGNS.map(([, full, sign]) => `<svg class="${full ? 'is-full' : ''}" viewBox="-50 -50 100 100">${full ? '<circle r="50" fill="#fff"/>' : '<circle r="48" fill="none" stroke="#fff" stroke-width="3.500"/>'}<g>${sign}</g></svg>`).join('');
  const balls = [...box.children].map((el) => ({ el, x: 0, y: 0, vx: 0, vy: 0, a: 0, r: 1, late: 0 }));
  let W = 1, base = 1, gx = 0, gy = 1, running = false, last = 0, still = 0, held = null, started = false;
  function size() {
    W = stage.clientWidth;
    const k = Math.min(W / 390, innerHeight / 700);
    base = floor();
    balls.forEach((b, i) => { b.r = SIGNS[i][0] * k; b.el.style.width = b.el.style.height = `${b.r * 2}px`; b.x = Math.min(W - b.r, Math.max(b.r, b.x)); });
  }
  const draw = () => balls.forEach((b) => { b.el.style.transform = `translate3d(${(b.x - b.r).toFixed(1)}px,${(b.y - b.r).toFixed(1)}px,0) rotate(${b.a.toFixed(3)}rad)`; });
  function step(dt) {
    for (const b of balls) {
      if (b.late > 0) { b.late -= dt; continue; }
      if (b === held?.b) {
        // (it follows the finger, and keeps its speed when let go)
        b.vx = Math.max(-1800, Math.min(1800, (held.x - b.x) * 16));
        b.vy = Math.max(-1800, Math.min(1800, (held.y - b.y) * 16));
      } else { b.vx += gx * 2300 * dt; b.vy += gy * 2300 * dt; }
      b.vx *= 0.998; b.x += b.vx * dt; b.y += b.vy * dt;
    }
    for (let n = 0; n < 5; n++) {
      for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
        const p = balls[i], q = balls[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, over = p.r + q.r - d;
        if (over <= 0 || p.late > 0 || q.late > 0) continue;
        const nx = dx / d, ny = dy / d, mp = p.r * p.r, mq = q.r * q.r, s = mp + mq, v = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
        p.x -= nx * over * mq / s; p.y -= ny * over * mq / s; q.x += nx * over * mp / s; q.y += ny * over * mp / s;
        if (v < 0) { const h = -(1 + (v < -90 ? 0.34 : 0)) * v / s; p.vx -= h * mq * nx; p.vy -= h * mq * ny; q.vx += h * mp * nx; q.vy += h * mp * ny; }
      }
      for (const b of balls) {
        if (b.x < b.r) { b.x = b.r; if (b.vx < 0) b.vx *= -0.45; } else if (b.x > W - b.r) { b.x = W - b.r; if (b.vx > 0) b.vx *= -0.45; }
        if (b.y > base - b.r) { b.y = base - b.r; if (b.vy > 0) b.vy *= b.vy > 90 ? -0.38 : 0; b.vx *= 0.996; }
      }
    }
    // (they turn as far as they roll)
    for (const b of balls) b.a += b.vx * dt / b.r;
  }
  function frame(t) {
    if (!running) return;
    const dt = Math.min(0.032, (t - last) / 1000 || 0.016);
    last = t;
    for (let i = 0; i < 3; i++) step(dt / 3);
    draw();
    const fast = balls.some((b) => b.late > 0 || Math.abs(b.vx) + Math.abs(b.vy) > 14);
    still = fast || held ? 0 : still + dt;
    if (still > 0.5 || !seen()) { running = false; return; }
    requestAnimationFrame(frame);
  }
  function wake() {
    if (!started || reduced || running || !seen()) return;
    running = true; still = 0; last = performance.now();
    requestAnimationFrame(frame);
  }
  function start() {
    size();
    started = true;
    balls.forEach((b, i) => { b.x = b.r + ((i * 0.37 + 0.18) % 1) * (W - 2 * b.r); b.y = -b.r - 20; b.vx = (i % 2 ? 1 : -1) * 90; b.vy = 200; b.late = 0.25 + i * 0.11; b.a = i - 4; });
    // (calm: they lie there from the beginning)
    if (reduced) { for (let i = 0; i < 900; i++) step(0.01); balls.forEach((b) => { b.a = 0; }); }
    draw();
    wake();
  }
  // a push from a point: strong near it, nothing far from it
  function push(x, y, force = 900, reach = 170) {
    for (const b of balls) { const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy) || 1, f = Math.max(0, 1 - (d - b.r) / reach); if (f > 0) { b.vx += dx / d * force * 0.5 * f + (Math.random() - 0.5) * 160 * f; b.vy -= force * f; } }
    wake();
  }
  const at = (e) => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  if (!reduced) {
    stage.addEventListener('pointerdown', (e) => {
      const [x, y] = at(e), b = balls.find((q) => Math.hypot(q.x - x, q.y - y) < q.r);
      if (b) { held = { b, x, y, x0: x, y0: y }; wake(); }
    });
    addEventListener('pointermove', (e) => { if (held) [held.x, held.y] = at(e); }, { passive: true });
    addEventListener('pointerup', () => { if (!held) return; const h = held; held = null; if (Math.hypot(h.x - h.x0, h.y - h.y0) < 8) push(h.x, h.y + h.b.r * 0.6); });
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
    stir(by) { if (!started || reduced) return; const f = Math.min(260, Math.abs(by) * 7); balls.forEach((b, i) => { if (b.y > base - b.r * 5 && b.vy > -300) { b.vy -= f * (0.5 + (i * 0.37) % 0.7); b.vx += (i % 2 ? 1 : -1) * f * 0.16; } }); wake(); },
    resize() { if (!started) return; const was = base; size(); if (reduced) balls.forEach((b) => { b.y += base - was; }); draw(); wake(); },
  };
}
