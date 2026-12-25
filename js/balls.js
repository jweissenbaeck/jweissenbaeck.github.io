// The things in the first screen of the version for phones: the tools of what I do.
// They fall in, pile up on the dock, and can be pushed and thrown; tapped, each does
// what it is there for (the movements are in phone.css). Scrolling makes them hop,
// and a phone that tells how it is held tips them over. For the physics each is a few
// lines with a thickness (capsules); a few impulses a step are all there is. They like
// to stand the right way up, and cost nothing as soon as nothing moves them.
//
// White and black only: they are laid over the page as its opposite, so white is ink
// and black is a hole.
const W_ = 'fill="#fff"', K_ = 'fill="#000"', OPEN = 'fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"';
const frame4 = (x0, y0, x1, y1, r) => [[x0, y0, x1, y0, r], [x1, y0, x1, y1, r], [x1, y1, x0, y1, r], [x0, y1, x0, y0, r]];
const THINGS = [
  // name, width, height (its middle is 0 0), lines [x, y, x, y, thickness / 2], drawing
  ['phone', 80, 152, frame4(-26, -62, 26, 62, 14),
    `<rect x="-37" y="-73" width="74" height="146" rx="17" ${OPEN}/><path d="M-8 -61H8" ${OPEN} stroke-width="4.500"/><g class="o-page"><rect x="-25" y="-49" width="50" height="42" rx="7" ${W_}/><path d="M-22 6H20M-22 18H6" ${OPEN} stroke-width="5"/></g><rect class="o-key" x="-25" y="36" width="50" height="20" rx="10" ${W_}/>`],
  ['clap', 130, 134, [...frame4(-51, -6, 51, 43, 11), [-51, -28, 47, -45, 11]],
    `<rect x="-62" y="-17" width="124" height="71" rx="10" ${W_}/><text y="9" text-anchor="middle" font-size="18.500" ${K_} data-i18n="tag.cut"></text><path d="M-50 21H50" stroke="#000" stroke-width="2.500"/><g ${K_}><rect x="-50" y="30" width="34" height="13" rx="3"/><rect x="-12" y="30" width="20" height="13" rx="3"/><rect x="12" y="30" width="38" height="13" rx="3"/></g><path class="o-head" d="M-46 25V48" stroke="#000" stroke-width="3.500" stroke-linecap="round"/><g class="o-arm"><rect x="-62" y="-44" width="124" height="23" rx="6" ${W_}/><path d="M-46 -44h15l-11 23h-15zM-15 -44h15l-11 23h-15zM16 -44h15l-11 23h-15zM47 -44h11l-11 23h-11z" ${K_}/></g>`],
  ['switch', 156, 78, [[-39, 0, 39, 0, 39]],
    `<rect x="-78" y="-39" width="156" height="78" rx="39" ${W_}/><g font-size="38"><text class="o-ui" x="-31" y="13.500" text-anchor="middle" ${K_}>UI</text><text class="o-ux" x="31" y="13.500" text-anchor="middle" ${K_}>UX</text></g><circle class="o-knob" cx="39" r="30" ${K_}/>`],
  ['camera', 128, 104, [...frame4(-49, -21, 49, 37, 13), [-15, -34, 15, -34, 13]],
    `<path class="o-body" d="M-53 -32H-30L-19 -46H19L30 -32H53A6 6 0 0 1 59 -26V41A6 6 0 0 1 53 47H-53A6 6 0 0 1 -59 41V-26A6 6 0 0 1 -53 -32Z" ${OPEN}/><circle class="o-ring" cy="8" r="26" ${OPEN}/><circle class="o-lens" cy="8" r="13" ${W_}/><circle cx="43" cy="-16" r="5" ${W_}/>`],
  ['horn', 136, 108, [[-54, -7, 42, -40, 10], [42, -40, 42, 40, 10], [42, 40, -54, 7, 10], [-54, 7, -54, -7, 10], [-28, 22, -22, 38, 9]],
    `<path d="M-34 18L-27 44H-13L-17 22" ${OPEN}/><path d="M-60 -13L44 -46V46L-60 13Z" fill="#fff" stroke="#fff" stroke-width="8" stroke-linejoin="round"/><text x="11" y="11.500" text-anchor="middle" font-size="32" ${K_}>Ads</text><path class="o-loud" d="M62 -26L78 -36M66 0H86M62 26L78 36" ${OPEN}/>`],
  ['cursor', 168, 120, [[-22, 18, 44, 18, 23], [-68, -46, -48, -26, 10]],
    `<g class="o-tip"><path d="M-78 -56L-22 -36L-46 -25L-57 0Z" fill="#fff" stroke="#fff" stroke-width="7" stroke-linejoin="round"/></g><path class="o-click" d="M-82 -76V-90M-98 -60H-112M-94 -72L-104 -82" ${OPEN}/><rect x="-45" y="-5" width="112" height="46" rx="23" ${W_}/><text x="11" y="26.500" text-anchor="middle" font-size="26" ${K_}>Jacob</text>`],
];
const G = 2300;

export function makeBalls(stage, box, { reduced, floor, seen, t }) {
  box.innerHTML = THINGS.map(([name, w, h, , drawing]) => `<svg class="o-${name}" viewBox="${-w / 2} ${-h / 2} ${w} ${h}">${drawing}</svg>`).join('');
  box.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  // w2, h2: half its size, far: how far it reaches; m and I: how hard to push and to turn
  const bodies = [...box.children].map((el, i) => ({ el, of: THINGS[i], x: 0, y: 0, a: 0, vx: 0, vy: 0, w: 0, w2: 1, h2: 1, far: 1, m: 1, I: 1, late: 0, lines: [], on: [] }));
  let W = 1, base = 1, gx = 0, gy = 1, running = false, last = 0, still = 0, held = null, started = false, was = '';
  function size() {
    W = stage.clientWidth; base = floor();
    const k = Math.min(1.25, W / 390, innerHeight / 700);
    for (const b of bodies) {
      const [, w, h, lines] = b.of;
      b.w2 = w * k / 2; b.h2 = h * k / 2; b.far = Math.hypot(b.w2, b.h2);
      b.lines = lines.map((l) => l.map((n) => n * k));
      b.m = 4 * b.w2 * b.h2 / 1e4; b.I = b.m * (b.w2 * b.w2 + b.h2 * b.h2) / 3;
      b.el.style.width = `${(b.w2 * 2).toFixed(2)}px`; b.el.style.height = `${(b.h2 * 2).toFixed(2)}px`;
    }
  }
  const draw = () => bodies.forEach((b) => { b.el.style.transform = `translate3d(${(b.x - b.w2).toFixed(1)}px,${(b.y - b.h2).toFixed(1)}px,0) rotate(${b.a.toFixed(4)}rad)`; });
  // its lines where they are now
  const place = (b) => { const c = Math.cos(b.a), s = Math.sin(b.a); b.on = b.lines.map(([x0, y0, x1, y1, r]) => [b.x + c * x0 - s * y0, b.y + s * x0 + c * y0, b.x + c * x1 - s * y1, b.y + s * x1 + c * y1, r]); };
  // the point of a line nearest to (x, y)
  const nearest = ([x0, y0, x1, y1], x, y) => { const dx = x1 - x0, dy = y1 - y0, f = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1))); return [x0 + dx * f, y0 + dy * f]; };
  const inside = (b, x, y) => { const c = Math.cos(b.a), s = Math.sin(b.a), dx = x - b.x, dy = y - b.y; return Math.abs(c * dx + s * dy) < b.w2 && Math.abs(c * dy - s * dx) < b.h2; };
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
    on.forEach(place);
    on.forEach((p, i) => {
      for (const [x0, y0, x1, y1, r] of p.on) for (const [x, y] of [[x0, y0], [x1, y1]]) {
        if (y + r > base) add(p, null, 0, 1, y + r - base, x, y + r);
        if (x - r < 0) add(p, null, -1, 0, r - x, x - r, y);
        if (x + r > W) add(p, null, 1, 0, x + r - W, x + r, y);
      }
      for (let j = i + 1; j < on.length; j++) {
        const q = on[j];
        if (Math.hypot(q.x - p.x, q.y - p.y) > p.far + q.far) continue;
        for (const l of p.on) for (const k of q.on) {
          const both = l[4] + k[4];
          if (Math.max(l[0], l[2]) + both < Math.min(k[0], k[2]) || Math.max(k[0], k[2]) + both < Math.min(l[0], l[2]) || Math.max(l[1], l[3]) + both < Math.min(k[1], k[3]) || Math.max(k[1], k[3]) + both < Math.min(l[1], l[3])) continue;
          const pair = (ax, ay, bx, by) => {
            const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy);
            // (pushed apart, never further into one another)
            if (d < both && d > 0.01) add(p, q, dx / d, dy / d, both - d, (ax + bx) / 2, (ay + by) / 2);
          };
          pair(l[0], l[1], ...nearest(k, l[0], l[1])); pair(l[2], l[3], ...nearest(k, l[2], l[3]));
          pair(...nearest(l, k[0], k[1]), k[0], k[1]); pair(...nearest(l, k[2], k[3]), k[2], k[3]);
        }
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
      b.w = Math.max(-7, Math.min(7, (b.w - Math.sin(b.a) * 62 * dt) * (1 - 2.6 * dt)));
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
    const fast = bodies.some((b) => b.late > 0 || Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.w) * b.far > 16);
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
    bodies.forEach((b, i) => { b.x = b.w2 + [0.06, 0.97, 0.3, 0.95, 0.04, 0.62][i] * Math.max(0, W - 2 * b.w2); b.y = -b.far - 10; b.vx = 0; b.vy = 150; b.w = (i % 2 ? 1 : -1) * 1.2; b.a = (i % 2 ? -1 : 1) * (0.3 + 0.07 * i); b.late = 0.2 + i * 0.19; });
    // (calm: they lie there from the beginning)
    if (reduced) for (let i = 0; i < 700; i++) step(0.008);
    draw();
  }
  function start() { size(); started = true; drop(); wake(); }
  // a push from a point: strong near it, nothing far from it
  function push(x, y, force = 620, reach = 90) {
    for (const b of bodies) {
      const f = inside(b, x, y) ? 1 : Math.max(0, 1 - (Math.hypot(b.x - x, b.y - y) - b.far * 0.6) / reach) * 0.6;
      if (f > 0) { b.vy -= force * Math.min(1, f); b.w += Math.max(-1, Math.min(1, (b.x - x) / b.w2)) * 3 * f; }
    }
    wake();
  }
  // what it is there for: the switch stays as it is put, the others do it once
  function act({ el, of: [name] }) {
    if (name === 'switch') { el.classList.toggle('is-on'); return; }
    el.classList.remove('is-on'); void el.getBoundingClientRect(); el.classList.add('is-on');
    clearTimeout(el._off); el._off = setTimeout(() => el.classList.remove('is-on'), 750);
  }
  const at = (e) => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  if (!reduced) {
    stage.addEventListener('pointerdown', (e) => {
      const [x, y] = at(e), b = bodies.find((q) => inside(q, x, y));
      // (held where it is touched, not in its middle)
      if (b) { held = { b, x: b.x, y: b.y, dx: b.x - x, dy: b.y - y, x0: x, y0: y, far: 0 }; wake(); }
    });
    addEventListener('pointermove', (e) => { if (!held) return; const [x, y] = at(e); held.x = x + held.dx; held.y = y + held.dy; held.far = Math.max(held.far, Math.hypot(x - held.x0, y - held.y0)); }, { passive: true });
    addEventListener('pointerup', () => { if (!held) return; const h = held; held = null; if (h.far < 8) { act(h.b); push(h.x0, h.y0); } });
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
      bodies.forEach((b, i) => { if (b.y > base - 300 && b.vy > -260) { b.vy -= f * (0.5 + (i * 0.37) % 0.6); b.w += (i % 2 ? 1 : -1) * f * 0.0035; } });
      wake();
    },
    resize() {
      if (!started) return;
      size();
      const is = [W, base, innerHeight].join();
      if (is === was) return;
      was = is;
      if (reduced) drop(); else { draw(); wake(); }
    },
  };
}
