// How a sheet of paper is eaten up from the middle, as outlines for clip-path: the
// front runs ahead here and lags there, and leaves pieces standing for a while.
// Every point gets the time at which it is reached (its way from the middle, made
// uneven by noise); a frame is everything reached by then, drawn round (marching
// squares). Two sets: what is there already, and what is still left of the old,
// with an edge of changing width between them.

function noise(size) {
  const n = 64, v = Float32Array.from({ length: n * n }, Math.random), soft = (f) => f * f * (3 - 2 * f);
  return (x, y) => {
    x = x / size + 9; y = y / size + 9;
    const i = Math.floor(x), j = Math.floor(y), u = soft(x - i), w = soft(y - j), at = (a, b) => v[(b % n) * n + (a % n)];
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - w) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * w - 0.5;
  };
}

// the outlines of {field < level}, one path for each level (levels going up)
function outlines(field, W, H, levels, CELL) {
  const next = levels.map(() => new Map());
  // (sides of the cells: 2k from point k to the right, 2k + 1 from point k down)
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) {
    const k = j * W + i, c = [field[k], field[k + 1], field[k + W + 1], field[k + W]], side = [2 * k, 2 * (k + 1) + 1, 2 * (k + W), 2 * k + 1];
    const lo = Math.min(...c), hi = Math.max(...c);
    for (let f = 0; f < levels.length; f++) {
      const l = levels[f];
      if (l <= lo) continue;
      if (l > hi) break;
      // round the cell: from where the inside ends back to where it began
      for (let s = 0; s < 4; s++) {
        if (!(c[s] < l) || c[(s + 1) % 4] < l) continue;
        let b = s;
        while (c[(b + 3) % 4] < l) b = (b + 3) % 4;
        next[f].set(side[s], side[(b + 3) % 4]);
      }
    }
  }
  const point = (id, l) => {
    const k = id >> 1, m = id & 1 ? k + W : k + 1, f = (l - field[k]) / (field[m] - field[k]);
    const x = (k % W) + (id & 1 ? 0 : f), y = Math.floor(k / W) + (id & 1 ? f : 0);
    return `${((x - 2) * CELL).toFixed(1)} ${((y - 2) * CELL).toFixed(1)}`;
  };
  return next.map((map, f) => {
    let d = '';
    while (map.size) {
      let id = map.keys().next().value, first = true;
      while (map.has(id)) { const to = map.get(id); map.delete(id); d += (first ? 'M' : 'L') + point(id, levels[f]); first = false; id = to; }
      d += 'Z';
    }
    return d || 'M0 0Z';
  });
}

// (CELL: how fine it is; a large screen gets along with less)
export function burn(width, height, frames, CELL = 8) {
  // (a little more than the screen: the picture of the page may reach under the bars)
  const W = Math.ceil(width / CELL) + 5, H = Math.ceil((height + 220) / CELL) + 5, R = Math.hypot(width, height) / 2;
  const wide = noise(150), mid = noise(52), fine = noise(17), edge = noise(44);
  const now = new Float32Array(W * H), ahead = new Float32Array(W * H);
  let min = 9, max = 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i;
    if (!i || !j || i === W - 1 || j === H - 1) { now[k] = ahead[k] = 99; continue; }
    const x = (i - 2) * CELL, y = (j - 2) * CELL, d = Math.hypot(x - width / 2, y - height / 2) / R;
    const v = d + Math.min(1, d * 2.2) * (0.62 * wide(x, y) + 0.24 * mid(x, y)) + 0.075 * fine(x, y);
    now[k] = v; ahead[k] = v - Math.max(0, 5 + 22 * edge(x, y)) / R;
    min = Math.min(min, ahead[k]); max = Math.max(max, v);
  }
  // (it catches slowly, then runs)
  const levels = Array.from({ length: frames }, (_, f) => min + (max - min + 0.01) * ((f + 1) / frames) ** 1.55);
  const all = `M-50 -50H${width + 50}V${height + 400}H-50Z`;
  return {
    fresh: outlines(now, W, H, levels, CELL).map((d) => `path("${d}")`),
    left: outlines(ahead, W, H, levels, CELL).map((d) => `path(evenodd, "${all}${d}")`),
  };
}
