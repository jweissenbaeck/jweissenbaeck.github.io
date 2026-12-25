// Paint thrown at the words at the foot of the page. A click or a tap throws a
// splash of colour, a new one each time. It is the words' own colour that is
// painted (clipped to their letters), so the dark between them takes none.
const COLOURS = ['#e63a2e', '#f39a1f', '#f7d11e', '#2f6ee5', '#20a86c', '#e0408f', '#7b45e0', '#19a9c9'];
const coarse = matchMedia('(pointer: coarse)').matches;

// a splash, around 0,0 and some r across: a wobbling blot, a few tongues of
// paint thrown out from it each ending in a drop, and loose drops further off
function splash(r) {
  const p = new Path2D(), rnd = (a, b) => a + Math.random() * (b - a), n = 26;
  const ph = [rnd(0, 6.3), rnd(0, 6.3), rnd(0, 6.3)];
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 0.78 + 0.12 * Math.sin(a * 3 + ph[0]) + 0.08 * Math.sin(a * 5 + ph[1]) + 0.06 * Math.sin(a * 8 + ph[2]) + rnd(-0.06, 0.06);
    pts.push([Math.cos(a) * r * k, Math.sin(a) * r * k]);
  }
  const mid = (i) => { const a = pts[i % n], b = pts[(i + 1) % n]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  p.moveTo(...mid(0));
  for (let i = 1; i <= n; i++) p.quadraticCurveTo(...pts[i % n], ...mid(i));
  p.closePath();
  for (let i = 0, m = 3 + Math.floor(rnd(0, 4)); i < m; i++) {
    const a = rnd(0, Math.PI * 2), len = r * rnd(1.05, 1.6), w = r * rnd(0.1, 0.2);
    const cx = Math.cos(a), sy = Math.sin(a), nx = -sy, ny = cx, b = r * 0.5, h = (b + len) / 2;
    const tip = [cx * len, sy * len], dw = w * rnd(0.55, 0.9);
    p.moveTo(cx * b + nx * w, sy * b + ny * w);
    p.quadraticCurveTo(cx * h + nx * w * 0.25, sy * h + ny * w * 0.25, tip[0] + nx * dw * 0.3, tip[1] + ny * dw * 0.3);
    p.lineTo(tip[0] - nx * dw * 0.3, tip[1] - ny * dw * 0.3);
    p.quadraticCurveTo(cx * h - nx * w * 0.25, sy * h - ny * w * 0.25, cx * b - nx * w, sy * b - ny * w);
    p.closePath();
    p.moveTo(tip[0] + dw, tip[1]);
    p.arc(tip[0], tip[1], dw, 0, Math.PI * 2);
  }
  for (let i = 0, m = 4 + Math.floor(rnd(0, 6)); i < m; i++) {
    const a = rnd(0, Math.PI * 2), d = r * rnd(1.15, 1.9), s = r * rnd(0.03, 0.1);
    p.moveTo(Math.cos(a) * d + s, Math.sin(a) * d);
    p.arc(Math.cos(a) * d, Math.sin(a) * d, s, 0, Math.PI * 2);
  }
  return p;
}

// `coming` is told the colour the next splash will have, `thrown` that one has
// been thrown, and how large (against the words). Gives back what wipes it off.
export function createPaint(claim, { reduced, coming, thrown } = {}) {
  const words = [...claim.querySelectorAll('.foot-in > span')];
  let lastW = innerWidth;
  const sheets = words.map(() => document.createElement('canvas'));
  let colour = Math.floor(Math.random() * COLOURS.length), sized = false, landing = 0;
  const nextColour = () => coming?.(COLOURS[colour]);
  nextColour();
  const clearPaint = () => {
    sized = false;
    landing++;
    claim.classList.remove('is-painted');
    words.forEach((w) => { URL.revokeObjectURL(w._paint); w._paint = ''; w.style.backgroundImage = ''; });
  };
  const sizePaint = () => {
    sized = true;
    const d = Math.min(devicePixelRatio || 1, 2);
    words.forEach((w, i) => {
      const r = w.getBoundingClientRect();
      sheets[i].width = Math.round(r.width * d);
      sheets[i].height = Math.round(r.height * d);
      w.style.backgroundSize = `${r.width}px ${r.height}px`;
    });
  };
  // (thrown on a click or a tap only: a finger passing over the words on its
  // way up or down the page throws nothing)
  claim.addEventListener('click', (e) => {
    // (on the letters only, not the empty line beside them)
    if (e.button !== 0 || !e.target.closest('.foot-in > span')) return;
    if (!sized) sizePaint();
    const fill = COLOURS[colour];
    colour = (colour + 1 + Math.floor(Math.random() * (COLOURS.length - 1))) % COLOURS.length;
    nextColour();
    const size = parseFloat(getComputedStyle(claim).fontSize) * 0.42 * (0.85 + Math.random() * 0.3);
    const shape = splash(size);
    const turn = Math.random() * Math.PI * 2;
    thrown?.(size / parseFloat(getComputedStyle(claim).fontSize));
    words.forEach((w, i) => {
      const c = sheets[i], r = w.getBoundingClientRect(), d = c.width / (r.width || 1), g = c.getContext('2d');
      g.setTransform(d, 0, 0, d, (e.clientX - r.left) * d, (e.clientY - r.top) * d);
      g.rotate(turn);
      g.fillStyle = fill;
      g.fill(shape);
      commit(i);
    });
    // and a little of it runs on down the letters, slowly, now and then into the line below
    if (!reduced) drip(e.clientX, e.clientY + scrollY, size, fill);
  });
  // the painted sheet laid over its word, once it is ready, so the word never
  // stands bare for a moment in between; one at a time for each word, the
  // latest always last
  function commit(i) {
    const w = words[i], c = sheets[i], at = landing;
    if (w._busy) { w._again = true; return; }
    w._busy = true;
    c.toBlob((blob) => {
      const url = blob && URL.createObjectURL(blob), img = new Image();
      if (url) img.src = url;
      (url ? img.decode().catch(() => {}) : Promise.resolve()).then(() => {
        w._busy = false;
        if (url && at === landing) {
          URL.revokeObjectURL(w._paint);
          w._paint = url;
          w.style.backgroundImage = `url(${url})`;
          claim.classList.add('is-painted');
        } else if (url) URL.revokeObjectURL(url);
        if (w._again) { w._again = false; if (at === landing) commit(i); }
      });
    });
  }
  // Runs of paint from the lower edge of a splash: each grows down at a slowing
  // pace, a bead at its end, and is drawn in steps a little apart (each step is
  // a new picture of the words). Kept in page coordinates, so a scroll meanwhile
  // does not move them.
  function drip(x, y, r, fill) {
    const at = landing, rnd = (a, b) => a + Math.random() * (b - a);
    const runs = Array.from({ length: 1 + Math.floor(Math.random() * 3) }, () => ({
      x: x + rnd(-0.55, 0.55) * r, y0: y + r * rnd(0.35, 0.6),
      w: r * rnd(0.07, 0.13), len: r * rnd(1.2, 3.6), dur: rnd(1600, 2800), was: 0,
    }));
    const t0 = performance.now();
    const step = () => {
      if (at !== landing) return;
      const now = performance.now();
      let going = false;
      const touched = new Set();
      for (const run of runs) {
        const k = Math.min(1, (now - t0) / run.dur), l = run.len * (1 - Math.pow(1 - k, 3));
        if (k < 1) going = true;
        // (the last step always drawn: it sets the full bead)
        if (run.done || (l - run.was < 0.5 && k < 1)) continue;
        if (k >= 1) run.done = true;
        words.forEach((w, i) => {
          const b = w.getBoundingClientRect(), top = run.y0 + run.was - scrollY, end = run.y0 + l - scrollY;
          if (end < b.top - run.w || top > b.bottom + run.w) return;
          const g = sheets[i].getContext('2d'), d = sheets[i].width / (b.width || 1);
          g.setTransform(d, 0, 0, d, -b.left * d, -b.top * d);
          g.fillStyle = fill;
          // (the run narrows a little as it goes, its bead at the end)
          // (on the way, hardly wider than the run, so it leaves no beads behind)
          const wd = run.w * (1 - 0.25 * (l / run.len));
          g.fillRect(run.x - wd / 2, top - 1, wd, end - top + 1);
          g.beginPath();
          g.arc(run.x, end, wd * (run.done ? 0.85 : 0.56), 0, Math.PI * 2);
          g.fill();
          touched.add(i);
        });
        run.was = l;
      }
      touched.forEach(commit);
      if (going) setTimeout(step, 90);
    };
    setTimeout(step, 260);
  }
  // (the words laid out anew or in another language: a clean page again)
  const clean = () => { if (sized) clearPaint(); };
  addEventListener('resize', () => { if (!(coarse && innerWidth === lastW)) { lastW = innerWidth; clean(); } });
  return clean;
}
