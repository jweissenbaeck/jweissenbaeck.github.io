// The first screen of the version for phones: the name, as large as the screen, in
// letters that give way. Every row and every letter has a width it wants; where the
// finger is they want more, and the others make room, so that it is always full.
// Springs in between make it soft. Untouched, it breathes slowly by itself; as the
// page goes on it folds up towards the top.
//
// The letters are Archivo (SIL Open Font License), 800, as outlines in its narrowest
// and in its widest cut: what is drawn lies between the two, as the font itself does
// it, and only beyond them is a letter stretched.
const LETTERS = {
  // letter: [what, points narrow, points wide]
  J: ['MQQQLLLQQQQLLLQQQZ', '191 -12 135 -12 93 7 51 26 28 67 5 109 5 176 5 224 152 224 152 186 152 154 160 137 168 119 193 119 220 119 228 137 237 156 237 191 237 688 389 688 389 183 389 112 363 69 336 26 292 7 247 -12 191 -12', '343 -12 243 -12 172 15 102 42 65 98 28 155 28 245 28 260 222 260 222 241 222 188 252 164 282 139 336 139 397 139 428 169 459 199 459 265 459 688 662 688 662 273 662 173 624 110 585 47 514 18 443 -12 343 -12'],
  A: ['MLLLLLLLZMLLQQQQLQQQZ', '0 0 146 688 354 688 500 0 340 0 316 127 178 127 156 0 197 255 298 255 267 439 266 446 264 459 262 472 260 489 258 505 256 521 253 537 251 551 244 551 242 534 239 513 236 492 234 472 231 452 228 439', '15 0 353 688 580 688 918 0 697 0 645 110 277 110 225 0 345 259 577 259 515 399 511 408 504 426 497 443 489 462 481 482 475 498 469 515 465 523 458 523 451 505 441 481 431 457 423 435 414 413 407 399'],
  C: ['MQQQQQQQQLQQQQQQLQQQQQQLQQQZ', '261 -12 179 -12 128 26 77 64 55 143 32 222 32 345 32 528 90 614 149 700 271 700 339 700 385 672 430 644 454 581 477 518 477 414 331 414 331 464 325 499 320 533 305 551 291 569 263 569 234 569 217 551 201 533 194 496 187 459 187 401 187 285 187 227 194 190 201 154 217 136 234 119 262 119 289 119 305 136 321 153 327 186 334 220 334 270 477 270 477 169 452 107 428 45 380 17 332 -12 261 -12', '487 -12 343 -12 247 28 151 69 103 148 55 227 55 344 55 515 166 607 276 700 488 700 606 700 696 664 786 629 837 564 887 500 887 412 689 412 689 455 663 485 638 516 592 532 546 549 485 549 413 549 364 524 315 500 290 457 264 414 264 357 264 332 264 275 290 232 315 188 363 164 412 139 482 139 548 139 596 155 643 170 669 200 694 230 694 272 888 272 888 187 839 123 790 59 701 23 611 -12 487 -12'],
  O: ['MQQQQQQQQQQQQZMQQQQLQQQQQQQQLQQQQZ', '272 -12 191 -12 138 25 85 61 58 140 32 218 32 344 32 469 58 547 85 626 138 663 191 700 272 700 352 700 406 663 459 626 485 547 511 469 511 344 511 218 485 140 459 61 406 25 352 -12 272 -12 272 119 297 119 313 130 329 141 339 162 348 184 352 215 356 246 356 286 356 402 356 442 352 473 348 504 339 525 329 546 313 558 297 569 272 569 247 569 231 558 214 546 205 525 195 504 191 473 187 442 187 402 187 286 187 246 191 215 195 184 205 162 214 141 231 130 247 119 272 119', '506 -12 368 -12 266 30 165 73 110 152 55 232 55 344 55 456 110 536 165 615 266 658 368 700 506 700 646 700 747 658 848 615 903 536 958 456 958 344 958 232 903 152 848 73 747 30 646 -12 506 -12 506 139 560 139 605 152 649 165 681 190 713 215 731 252 748 288 748 333 748 357 748 401 731 437 713 473 681 498 649 523 605 536 560 549 506 549 452 549 408 536 364 523 331 498 299 473 282 437 265 401 265 357 265 333 265 288 282 252 299 215 331 190 364 165 408 152 452 139 506 139'],
  B: ['MLLQQQQQQLQQQQQQZMLQQQQQLZMLQQQQQLZ', '45 0 45 688 277 688 334 688 374 668 414 649 435 613 456 576 456 523 456 480 443 448 430 416 409 394 387 372 358 359 358 355 389 345 414 327 438 308 453 277 467 245 467 195 467 129 441 86 414 43 365 21 316 0 249 0 195 133 254 133 286 133 301 153 316 173 316 214 316 236 309 253 303 269 290 279 276 288 256 288 195 288 195 409 250 409 269 409 282 419 295 429 301 447 308 465 308 490 308 521 293 540 278 560 250 560 195 560', '85 0 85 688 650 688 706 688 751 666 796 645 822 607 849 569 849 518 849 473 833 441 817 409 790 389 762 369 729 359 729 355 768 347 799 327 830 306 848 271 866 236 866 186 866 127 838 85 809 44 761 22 713 0 653 0 288 145 585 145 617 145 637 162 657 180 657 216 657 235 649 250 640 265 623 274 606 282 582 282 288 282 288 416 568 416 591 416 607 424 623 433 632 448 641 463 641 484 641 513 621 530 601 548 571 548 288 548'],
  W: ['MLLLQQQLQQQQLLLQQQLQQQQLLLLLQQQLQQQLZ', '117 0 7 688 163 688 193 364 198 330 200 304 203 278 204 259 206 241 206 228 214 228 215 238 217 255 219 272 221 293 224 314 227 333 229 352 231 364 276 688 440 688 477 364 479 346 482 323 484 300 486 275 489 251 491 228 498 228 498 236 500 253 502 270 504 290 506 310 508 330 511 349 513 364 552 688 696 688 582 0 412 0 370 324 366 354 363 380 360 407 358 427 356 448 356 459 348 459 347 446 344 420 340 395 337 368 333 341 330 323 286 0', '224 0 8 688 220 688 328 320 334 302 338 282 343 261 348 243 352 224 355 211 361 211 363 223 366 237 370 252 373 267 376 282 379 296 383 310 385 320 486 688 745 688 846 320 850 306 854 286 859 266 863 246 867 226 870 211 876 211 879 223 882 237 886 251 890 266 893 281 897 295 900 309 903 320 1012 688 1204 688 988 0 749 0 632 416 628 431 624 449 619 467 616 483 612 499 610 510 604 510 602 496 597 479 593 461 589 444 585 428 581 416 467 0'],
  E: ['MLLLLLLLLLLLZ', '45 0 45 688 425 688 425 556 198 556 198 415 390 415 390 283 198 283 198 132 429 132 429 0', '85 0 85 688 801 688 801 537 289 537 289 421 737 421 737 275 289 275 289 151 809 151 809 0'],
  I: ['MLLLZ', '45 0 45 688 198 688 198 0', '85 0 85 688 288 688 288 0'],
  S: ['MQQQQQQLQQQQQQQQQQQQQQQQQQQQQQQQQQLLLQQQQQQQQQQQQQQQQQZ', '232 -12 188 -12 151 -3 114 6 85 29 57 53 41 94 25 135 25 200 25 204 25 210 25 216 26 220 172 220 172 215 172 210 172 205 172 200 172 167 178 150 184 132 197 125 209 118 227 118 238 118 247 121 255 123 262 129 269 135 273 143 277 152 279 164 281 175 281 190 281 213 271 229 260 245 243 256 225 268 203 278 181 288 158 300 134 311 112 326 90 341 72 364 55 386 44 417 34 449 34 493 34 549 50 588 66 628 94 652 122 677 158 689 194 700 233 700 274 700 309 690 344 680 369 658 395 636 409 600 424 563 424 510 424 485 280 485 280 498 280 521 276 537 272 553 263 561 253 569 234 569 220 569 209 563 199 556 194 544 188 531 188 510 188 486 199 469 209 452 227 440 245 428 267 418 289 408 312 397 336 386 358 371 379 356 397 334 415 312 426 281 436 250 436 207 436 132 411 84 387 35 341 12 295 -12 232 -12', '452 -12 368 -12 295 -2 222 8 167 33 112 58 81 103 50 148 50 217 50 219 50 222 50 225 51 228 251 228 250 224 250 220 249 216 249 211 249 180 272 163 296 145 338 138 380 131 437 131 460 131 485 132 509 134 532 137 555 141 573 148 592 155 603 165 613 176 613 192 613 213 591 226 568 238 528 246 489 253 441 259 392 265 340 273 288 282 239 296 190 311 151 335 112 359 89 397 66 435 66 489 66 544 94 583 121 623 171 649 221 675 289 687 357 700 437 700 519 700 585 687 652 674 699 649 747 623 773 585 798 546 798 494 798 480 601 480 601 488 601 509 583 525 565 542 530 551 496 561 447 561 388 561 350 554 312 546 294 533 276 521 276 505 276 485 299 473 322 462 361 455 400 448 449 442 497 436 549 428 602 420 650 406 699 392 738 368 777 345 800 308 823 272 823 219 823 136 775 85 727 34 643 11 560 -12 452 -12'],
  N: ['MLLLQQQLQQLLLLLQQLQQLZ', '45 0 45 688 191 688 292 410 295 401 298 390 302 379 306 366 310 353 313 340 318 340 317 359 317 377 317 396 317 410 317 688 463 688 463 0 317 0 217 280 212 296 206 316 200 337 195 358 190 358 191 340 191 319 191 298 191 280 191 0', '85 0 85 688 267 688 623 367 632 359 646 345 661 331 676 316 692 301 703 288 712 288 712 306 711 333 711 360 711 381 711 688 903 688 903 0 724 0 376 314 352 335 326 361 300 387 284 402 276 402 276 389 277 360 277 331 277 298 277 0'],
  Ä: ['MLLLLLLLZMLLQQQQLQQQZMLLLZMLLLZ', '0 0 146 688 354 688 500 0 340 0 316 127 178 127 156 0 197 255 298 255 267 439 266 446 264 459 262 472 260 489 258 505 256 521 253 537 251 551 244 551 242 534 239 513 236 492 234 472 231 452 228 439 141 757 141 881 225 881 225 757 275 757 275 881 359 881 359 757', '15 0 353 688 580 688 918 0 697 0 645 110 277 110 225 0 345 259 577 259 515 399 511 408 504 426 497 443 489 462 481 482 475 498 469 515 465 523 458 523 451 505 441 481 431 457 423 435 414 413 407 399 252 746 252 881 415 881 415 746 517 746 517 881 681 881 681 746'],
  K: ['MLLLLLLLLLLLZ', '45 0 45 688 198 688 198 385 337 688 495 688 353 396 501 0 335 0 253 253 198 175 198 0', '85 0 85 688 288 688 288 354 662 688 919 688 605 404 926 0 674 0 455 282 288 147 288 0'],
};
const parse = (s) => s.split(' ').map(Number);
const box = (p) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); } return [x0, y0, x1, y1]; };
const FONT = Object.fromEntries(Object.entries(LETTERS).map(([c, [what, a, b]]) => { const n = parse(a), w = parse(b); return [c, { what, n, w, bn: box(n), bw: box(w) }]; }));
const UP = ['JACOB', 'WEISSEN', 'BÄCK'], FLAT = ['JACOB', 'WEISSENBÄCK'];
const bell = (d, wide) => Math.exp(-(d * d) / (wide * wide));

export function makeName(stage, canvas, { reduced, top, floor, seen }) {
  const ctx = canvas.getContext('2d');
  let W = 1, H = 1, dpr = 1, rows = [], gap = 6, running = false, last = 0, time = 0, fold = 0, started = false, ink = '#000';
  // where they want more (0 to 1 each way), and how much
  const at = { x: 0.3, y: 0.2, s: 0 };
  let finger = null;
  const spring = (v) => ({ v, to: v, by: 0 });
  function size() {
    const w = canvas.clientWidth, h = Math.max(120, floor() - top()), flat = w > h * 1.15;
    if (w === W && h === H) return;
    W = w; H = h; gap = Math.max(4, Math.min(W, H) * 0.017);
    dpr = Math.min(2.5, devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.height = `${H}px`; canvas.style.top = `${top()}px`;
    const words = flat ? FLAT : UP;
    if (rows.length !== words.length) rows = words.map((word) => ({ ...spring(1), letters: [...word].map((c) => ({ c, f: FONT[c], own: c === 'I' ? 0.5 : c === 'W' ? 1.3 : 1, ...spring(1) })) }));
  }
  // what each wants just now
  function aim() {
    rows.forEach((r, j) => {
      const near = bell((j + 0.5) / rows.length - at.y, 0.3);
      r.to = 1 + 1.9 * at.s * near;
      r.letters.forEach((l, i) => { l.to = l.own * (1 + 2.1 * at.s * (0.25 + 0.75 * near) * bell((i + 0.5) / r.letters.length - at.x, 0.19)); });
    });
  }
  const pull = (q, dt) => { q.by += ((q.to - q.v) * 150 - q.by * 13) * dt; q.v = Math.max(0.02, q.v + q.by * dt); };
  function letter(f, x, y, w, h) {
    // (as wide a cut as the place asks for)
    const rn = (f.bn[2] - f.bn[0]) / (f.bn[3] - f.bn[1]), rw = (f.bw[2] - f.bw[0]) / (f.bw[3] - f.bw[1]), k = Math.max(0, Math.min(1, (w / h - rn) / (rw - rn)));
    const mix = (a, b) => a + (b - a) * k, x0 = mix(f.bn[0], f.bw[0]), x1 = mix(f.bn[2], f.bw[2]), y0 = mix(f.bn[1], f.bw[1]), y1 = mix(f.bn[3], f.bw[3]);
    const sx = w / (x1 - x0), sy = h / (y1 - y0), px = (i) => x + (mix(f.n[i], f.w[i]) - x0) * sx, py = (i) => y + (y1 - mix(f.n[i + 1], f.w[i + 1])) * sy;
    let i = 0;
    for (const c of f.what) {
      if (c === 'M') { ctx.moveTo(px(i), py(i)); i += 2; } else if (c === 'L') { ctx.lineTo(px(i), py(i)); i += 2; } else if (c === 'Q') { ctx.quadraticCurveTo(px(i), py(i), px(i + 2), py(i + 2)); i += 4; } else ctx.closePath();
    }
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const open = 1 - fold, tall = H * open - gap * open * (rows.length - 1);
    if (tall < 1) return;
    ctx.fillStyle = ink;
    ctx.beginPath();
    const all = rows.reduce((s, r) => s + r.v, 0);
    let y = 0;
    for (const r of rows) {
      const h = tall * r.v / all, room = W - gap * (r.letters.length - 1), sum = r.letters.reduce((s, l) => s + l.v, 0);
      let x = 0;
      for (const l of r.letters) { const w = room * l.v / sum; letter(l.f, x, y, w, h); x += w + gap; }
      y += h + gap * open;
    }
    ctx.fill();
  }
  function frame(now) {
    if (!running) return;
    if (!seen()) { running = false; return; }
    const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000)), soft = 1 - Math.exp(-dt * (finger ? 14 : 2.2));
    last = now; time += dt;
    const to = finger || { x: 0.5 + 0.46 * Math.sin(time * 0.62 - 0.6), y: 0.5 + 0.42 * Math.sin(time * 0.41 - 1.2), s: 0.62 };
    at.x += (to.x - at.x) * soft; at.y += (to.y - at.y) * soft; at.s += (to.s - at.s) * soft;
    aim();
    for (let n = 0; n < 2; n++) for (const r of rows) { pull(r, dt / 2); for (const l of r.letters) if (l.late > 0) l.late -= dt / 2; else pull(l, dt / 2); }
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
  function paint() { ink = getComputedStyle(canvas).color; if (started) draw(); }
  if (!reduced) {
    const place = (e) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / W, y: Math.max(0, Math.min(1, (e.clientY - r.top) / H)), s: 1.5 }; };
    stage.addEventListener('pointerdown', (e) => {
      if (!seen()) return;
      finger = place(e);
      // (a knock, felt all over)
      for (const r of rows) { r.by += (Math.random() - 0.5) * 5; for (const l of r.letters) l.by += (Math.random() - 0.5) * 7; }
      wake();
    });
    addEventListener('pointermove', (e) => { if (finger) finger = place(e); }, { passive: true });
    for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => { finger = null; });
  }
  return {
    wake, paint,
    start() {
      size(); started = true; paint();
      // (in: the letters unfold one after the other)
      if (!reduced) rows.forEach((r, j) => { r.v = 0.3 + 0.5 * j; r.letters.forEach((l, i) => { l.v = 0.02; l.late = 0.05 + j * 0.1 + i * 0.05; }); });
      wake();
    },
    // (f: how far it is folded up; by: how fast the page goes)
    scroll(f, by) {
      if (f === fold) return;
      fold = f;
      if (!reduced && Math.abs(by) > 2) rows.forEach((r, j) => { r.by += (j % 2 ? 1 : -1) * Math.max(-1.2, Math.min(1.2, by * 0.02)); });
      if (running) return;
      if (seen()) wake(); else if (started) draw();
    },
    resize() { if (!started) return; const w = W, h = H; size(); if (w !== W || h !== H) draw(); },
  };
}
