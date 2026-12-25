// The end of the version for phones: water. The page stands in it, the small print
// floats just under its surface. It sways by itself, is stirred by scrolling, by a
// finger drawn through it and by a phone being tipped; and where one taps above it, a
// drop falls in. (The drops that left the name in the first screen, drop.js, arrive
// here too.)
//
// A row of points, each on a spring and pulled along by its neighbours: that is all a
// wave is. It rests as soon as it is out of sight.
const N = 48, OUT = 24, LEVEL = 30, UNDER = 33;

export function makeWater(foot, hill, { reduced, seen }) {
  const svg = hill.querySelector('svg'), front = svg.querySelector('.w-front'), back = svg.querySelector('.w-back'), line = svg.querySelector('#c-arc');
  const y = new Float32Array(N), v = new Float32Array(N), drops = [];
  let W = 390, H = 160, gap = 9, time = 0, last = 0, running = false, finger = null, tilt = 0, came = false;
  const swell = (x, far) => 3.1 * Math.sin(x * 0.0165 + time * 1.15 + far) + 1.9 * Math.sin(x * 0.029 - time * 0.85 + far * 2.1);
  const at = (i) => i * gap - OUT;
  // the surface as a soft line through all points
  function curve(high) {
    let d = `M${at(0).toFixed(1)} ${high(0).toFixed(2)}`;
    for (let i = 1; i < N - 1; i++) d += `Q${at(i).toFixed(1)} ${high(i).toFixed(2)} ${(at(i) + gap / 2).toFixed(1)} ${((high(i) + high(i + 1)) / 2).toFixed(2)}`;
    return `${d}L${at(N - 1).toFixed(1)} ${high(N - 1).toFixed(2)}`;
  }
  function draw() {
    const all = Array.from({ length: N }, (_, i) => LEVEL + y[i] + swell(at(i), 0)), down = `V${H + 40}H${-OUT}Z`;
    front.setAttribute('d', curve((i) => all[i]) + down);
    back.setAttribute('d', curve((i) => LEVEL - 5 - y[Math.max(0, i - 3)] * 0.55 + swell(at(i), 2.4) * 1.5) + down);
    // (what is written follows more slowly than the surface: only the long waves)
    const calm = all.map((_, i) => { let s = 0, n = 0; for (let k = -7; k <= 7; k++) { const h = all[i + k]; if (h !== undefined) { s += h; n++; } } return s / n; });
    line.setAttribute('d', curve((i) => calm[i] + UNDER));
    for (const q of drops) q.el.setAttribute('transform', `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) scale(${(1 / Math.sqrt(q.long)).toFixed(3)} ${q.long.toFixed(3)})`);
  }
  const index = (x) => Math.max(1, Math.min(N - 2, Math.round((x + OUT) / gap)));
  // something goes into the water at x
  function splash(x, force) {
    const k = index(x);
    for (let i = 0; i < N; i++) { const d = i - k; v[i] += force * (Math.exp(-d * d / 5) - 0.45 * Math.exp(-d * d / 26)); }
  }
  function fall(x, from, r, vy = 0, vx = 0) {
    if (drops.length > 14) return;
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    el.setAttribute('r', r); el.setAttribute('class', 'w-drop');
    svg.append(el); drops.push({ el, x, y: from, r, vx, vy, long: 1 });
  }
  function step(dt) {
    let mean = 0;
    const c = (520 / gap) ** 2;
    for (let i = 0; i < N; i++) {
      const l = y[Math.max(0, i - 1)], r = y[Math.min(N - 1, i + 1)];
      v[i] += (c * (l + r - 2 * y[i]) - 13 * (y[i] - tilt * (at(i) / W - 0.5)) - 1.7 * v[i]) * dt;
    }
    if (finger) { const k = index(finger.x); for (let i = -4; i <= 4; i++) if (v[k + i] !== undefined) v[k + i] += finger.by * Math.exp(-i * i / 6) * dt * 60; finger.by *= 0.8; }
    for (let i = 0; i < N; i++) { y[i] = Math.max(-24, Math.min(24, y[i] + v[i] * dt)); mean += y[i] / N; }
    // (there is always as much of it)
    for (let i = 0; i < N; i++) y[i] -= mean;
    for (let n = drops.length - 1; n >= 0; n--) {
      const q = drops[n], before = q.y;
      q.vy += 1500 * dt; q.y += q.vy * dt; q.x += q.vx * dt;
      q.long = 1 + Math.min(0.55, Math.abs(q.vy) / 1500);
      const top = LEVEL + y[index(q.x)];
      if (q.vy > 0 && before <= top && q.y > top) {
        splash(q.x, Math.min(900, q.vy * q.r * 0.34));
        // (a large one throws small ones up)
        if (q.r > 4) for (let i = 0; i < 3; i++) fall(q.x + (i - 1) * 5, top - 3, 1.6 + Math.random() * 1.5, -170 - Math.random() * 150, (i - 1) * 45 + (Math.random() - 0.5) * 30);
      }
      if (q.y > top + 14) { q.el.remove(); drops.splice(n, 1); }
    }
  }
  function frame(now) {
    if (!running) return;
    if (!seen()) { running = false; came = false; return; }
    const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000));
    last = now; time += dt;
    for (let i = 0; i < 4; i++) step(dt / 4);
    draw();
    requestAnimationFrame(frame);
  }
  function wake() {
    if (reduced || running || !seen()) return;
    running = true; last = performance.now();
    requestAnimationFrame(frame);
  }
  if (!reduced) {
    const place = (e) => { const r = hill.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    let down = null;
    foot.addEventListener('pointerdown', (e) => { if (e.target.closest('a, button')) return; const [x, h] = place(e); down = { x, h, t: e.timeStamp }; if (h > LEVEL - 16) finger = { x, h, by: 0 }; wake(); });
    addEventListener('pointermove', (e) => { if (!finger) return; const [x, h] = place(e); finger.by += Math.min(26, Math.abs(x - finger.x) * 1.1) + (h - finger.h) * 0.6; finger.x = x; finger.h = h; }, { passive: true });
    addEventListener('pointerup', (e) => {
      if (down) { const [x, h] = place(e); if (Math.hypot(x - down.x, h - down.h) < 9 && e.timeStamp - down.t < 450) { if (h > LEVEL - 4) { splash(x, 760); for (let i = 0; i < 3; i++) fall(x + (i - 1) * 6, LEVEL - 4, 1.8 + Math.random() * 1.8, -230 - Math.random() * 150, (i - 1) * 55); } else fall(x, h, 7); } }
      down = finger = null;
    });
    addEventListener('pointercancel', () => { down = finger = null; });
    // (only where the phone tells it without being asked)
    addEventListener('deviceorientation', (e) => { if (e.gamma !== null && innerWidth < innerHeight) tilt = Math.max(-34, Math.min(34, -e.gamma * 0.9)); });
  }
  return {
    wake,
    resize() { W = hill.clientWidth; H = hill.clientHeight; gap = (W + 2 * OUT) / (N - 1); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); draw(); wake(); },
    // (fast: the speed of the page; the water is too heavy to follow at once)
    scroll(fast) {
      if (reduced || !seen()) return;
      const f = Math.max(-45, Math.min(45, fast));
      for (let i = 0; i < N; i++) { const a = at(i) / W; v[i] += f * (1.5 * Math.cos(a * 6.28) + 0.9 * Math.sin(a * 3.14 + 1.57)); }
      // (come to the end of the page: the drops from its beginning arrive)
      if (!came && hill.getBoundingClientRect().top < innerHeight - 60) { came = true; [[0.24, 7, 90], [0.71, 5.5, 200], [0.5, 8, 330]].forEach(([x, r, h]) => fall(W * x, -h - 60, r)); }
      wake();
    },
  };
}
