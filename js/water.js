// The end of the page: a calm sea. The page stands in it, the small print
// floats just under its surface. Three rows of small waves, the farther the paler and
// the slower, each made of a few long swells of different speed, so that it never
// repeats. Nothing stirs it, and it rests as soon as it is out of sight.
const OUT = 24, LEVEL = 30, UNDER = 33;
// [how high, how fast, how much above the front one, where it begins]
const ROWS = [[1, 1, 0, 0], [1.25, -0.72, 6, 2.4], [1.45, 0.5, 13, 5.1]];

export function makeWater(hill, { reduced, seen, high: tall = 1, level = LEVEL }) {
  const svg = hill.querySelector('svg'), rows = [...svg.querySelectorAll('.w-row')].reverse(), line = svg.querySelector('#c-arc, #h-arc');
  let N = 40, W = 390, H = 160, gap = 9, time = 3, last = 0, running = false;
  const at = (i) => i * gap - OUT;
  const long = (x, t) => 2.7 * Math.sin(x * 0.0150 + t * 0.85) + 1.5 * Math.sin(x * 0.0263 - t * 0.62 + 1.3);
  const short = (x, t) => 0.8 * Math.sin(x * 0.0520 + t * 1.35 + 0.6);
  // a soft line through all points
  function curve(high) {
    let d = `M${at(0).toFixed(1)} ${high(at(0)).toFixed(2)}`;
    for (let i = 1; i < N - 1; i++) { const h = high(at(i)); d += `Q${at(i).toFixed(1)} ${h.toFixed(2)} ${(at(i) + gap / 2).toFixed(1)} ${((h + high(at(i + 1))) / 2).toFixed(2)}`; }
    return `${d}L${at(N - 1).toFixed(1)} ${high(at(N - 1)).toFixed(2)}`;
  }
  function draw() {
    ROWS.forEach(([high, fast, up, from], k) => rows[k].setAttribute('d', `${curve((x) => level - up * tall + tall * high * (long(x + from * 90, time * fast) + short(x + from * 90, time * fast)))}V${H + 40}H${-OUT}Z`));
    // (what is written goes with the long swells only)
    line.setAttribute('d', curve((x) => level + UNDER * (1 + (tall - 1) * 0.5) + long(x, time) * 0.8 * tall));
  }
  function frame(now) {
    if (!running) return;
    if (!seen()) { running = false; return; }
    time += Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
    draw();
    requestAnimationFrame(frame);
  }
  function wake() {
    if (reduced || running || !seen()) return;
    running = true; last = performance.now();
    requestAnimationFrame(frame);
  }
  return {
    wake,
    resize() { W = hill.clientWidth; H = hill.clientHeight; N = Math.max(40, Math.round(W / 24)); gap = (W + 2 * OUT) / (N - 1); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); draw(); wake(); },
  };
}
