// The page on a phone: a version of its own. No 3D and no picture of it: a
// poster of type, pictures and depth, on black; the colour is in the projects.
//   hero      the name, and between its lines a portrait written in letters, which
//             comes apart in depth on the way down
//   work      the selected projects, swiped through
//   about     what I do, line by line, from both sides, under the moving band
//   contact   light and plain: how to reach me
//   projects  a page of its own (#projects): every project in one list; the one
//             read shows its picture
// The page scrolls as the phone itself scrolls. What moves is only moved or
// faded, by one function a frame (onFrame), never laid out or painted anew.
// The words, the projects and the footer are those of index.html.
import * as sound from './sound.js';
import portrait, { RAMP, COLS } from './portrait.js';
import { t, cat, apply as applyLang, setLang, onLang, getLang } from './i18n.js';

applyLang();

const root = document.documentElement;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mixed = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const make = (html) => { const el = document.createElement('template'); el.innerHTML = html.trim(); return el.content.firstElementChild; };
const said = (key) => `<span data-i18n="${key}">${t(key)}</span>`;

const projects = $$('.work-list .win').map((a) => {
  const cover = $('img', a).getAttribute('src'), [discipline, year] = $$('p span', a).map((s) => s.textContent);
  return {
    a, title: $('h3', a).textContent, discipline, year,
    selected: a.hasAttribute('data-selected'),
    // (white where it has no picture yet)
    cover: /placeholder\.png$/.test(cover) ? '' : cover,
    pictures: (a.dataset.pictures || '').split(/\s+/).filter(Boolean),
  };
});
const selected = projects.filter((p) => p.selected);
const picture = (src) => (src ? `<img src="${src}" alt="" loading="lazy" decoding="async">` : '');

// the page, built from what index.html holds ----------------------------------
const main = $('main');
const hero = make(`<section class="q-hero" id="top" aria-label="Introduction"><div class="q-stage">
  <p class="q-first" aria-hidden="true"><span>Jacob</span></p>
  <div class="q-face" aria-hidden="true">${'<canvas></canvas>'.repeat(5)}</div>
  <p class="q-last" aria-hidden="true"><span>Weissenbäck</span></p>
  <h1 class="sr">Jacob Weissenbäck</h1>
  <div class="q-role"><p data-i18n="hero.what">${t('hero.what')}</p><p data-i18n="hero.where">${t('hero.where')}</p></div>
  <p class="q-scroll" aria-hidden="true"><i></i>${said('scroll')}</p>
  <p class="q-say"></p>
</div></section>`);
const work = make(`<section class="q-work" id="work" aria-labelledby="work-title">
  <div class="q-head"><h2 class="title" id="work-title" data-i18n="work.title">${t('work.title')}</h2><p class="q-count"><b>1</b> / ${selected.length}</p></div>
  <ol class="q-cards">${selected.map((p) => `<li><button type="button" data-project="${projects.indexOf(p)}">
    <span class="q-pic">${picture(p.cover)}</span><span class="q-name">${p.title}</span><span class="q-kind"></span></button></li>`).join('')}
    <li class="q-all"><a href="#projects"><b>${projects.length}</b>${said('projects.all')}<i class="mark" aria-hidden="true"></i></a></li></ol>
  <div class="q-bar" aria-hidden="true"><i></i></div>
  <a class="q-more" href="#projects">${said('projects.all')}<b>${projects.length}</b><i aria-hidden="true"></i></a>
</section>`);
const band = $('.band');
// (three plain words of it are enough here)
$$('.band-set', band).forEach((set) => [...set.children].slice(6).forEach((el) => el.remove()));
const index = make(`<div class="q-index" role="dialog" aria-modal="true" aria-labelledby="index-title" hidden>
  <button class="q-back" type="button"><i aria-hidden="true"></i>${said('room.back')}</button>
  <div class="q-head"><h1 class="title" id="index-title" data-i18n="projects.all">${t('projects.all')}</h1><p class="q-count"><b></b></p></div>
  <div class="q-filter"><div class="q-kinds" role="group"></div>
    <label class="q-year"><span class="sr" data-i18n="year">${t('year')}</span><select></select><i aria-hidden="true"></i></label></div>
  <div class="q-body"><ol class="q-list">${projects.map((p, i) => `<li><button type="button" data-project="${i}"><b>${p.title}</b><span></span></button></li>`).join('')}</ol>
    <div class="q-side" aria-hidden="true"><div class="q-look"></div></div></div>
</div>`);
const about = make(`<section class="q-about" id="about" aria-labelledby="about-title">
  <h2 class="sr" id="about-title" data-i18n="whatido">${t('whatido')}</h2>
  <ul>${[0, 1, 2, 3, 4, 5, 6, 7].map((k) => `<li data-i18n="skill.${k}">${t(`skill.${k}`)}</li>`).join('')}</ul>
</section>`);
const kindsBox = $('.q-kinds', index);
kindsBox.append(...$$('.archive-filter button').map((b) => b.cloneNode(true)));
main.replaceChildren(hero, work, band, about);
document.body.append(index);
$('.foot-inner').replaceChildren(make(`<h2 class="title" data-i18n="hello.title">${t('hello.title')}</h2>`),
make(`<div class="f-write"><a href="${$('.foot-mail').href}">${said('hello.write')}<i aria-hidden="true"></i></a><button type="button"><span aria-live="polite"></span><i class="f-copy" aria-hidden="true"></i></button></div>`),
make(`<ul class="f-links">${$$('.foot-links a').map((a) => `<li><a href="${a.href}" target="_blank" rel="noopener">${a.textContent.trim()}<i aria-hidden="true"></i></a></li>`).join('')}</ul>`),
$('.foot-meta'));
$('.foot').removeAttribute('style');
$('.foot-time').remove();
for (const s of ['.archive', '.room', '.gate', '.sky', '.cursor', '.cursor', '.cursor']) $(s)?.remove();
$('.skip').href = '#work';

const sayEl = $('.q-say');
let sayWords = [];
// (the sentence of the page, one word after the other coming to light)
const writeSay = () => {
  sayEl.replaceChildren(...t('hello').map((line) => make(`<span>${line.split(' ').map((w) => `<i>${w}</i>`).join(' ')}</span>`)));
  sayWords = $$('i', sayEl);
};
writeSay();

// what moves, each value written only when it has changed ---------------------
const put = (el, transform, opacity = 1) => {
  if (el._t !== transform) { el._t = transform; el.style.transform = transform; }
  const o = opacity.toFixed(3);
  if (el._o !== o) { el._o = o; el.style.opacity = o; el.style.visibility = o === '0.000' ? 'hidden' : ''; }
};
const move = (x, y, s = 1) => `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${s.toFixed(4)})`;
const topOf = (el) => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; };

const stage = $('.q-stage'), first = $('.q-first'), last = $('.q-last'), face = $('.q-face'), sheets = $$('canvas', face);
const role = $('.q-role'), hint = $('.q-scroll'), foot = $('.foot');
const lines = $$('li', about), rows = $$('.q-list li', index), look = $('.q-look');
const cardsEl = $('.q-cards'), cards = $$('.q-cards li', work), bandTrack = $('.band-track');
let vw = 0, vh = 0, at = {};

function measure() {
  vw = stage.clientWidth;
  vh = stage.clientHeight;
  at = { way: hero.offsetHeight - 2 * vh, work: topOf(work), about: topOf(about), end: topOf(foot), band: topOf(band) };
  at.lines = lines.map((el) => topOf(el) + el.offsetHeight / 2);
  at.set = $('.band-set').getBoundingClientRect().width;
  measureCards();
  drawFace();
}

// the portrait: its letters lie on five sheets by how much light is on them, the
// brightest nearest. Seen from the front they are one picture
const levels = RAMP.length - 1, cells = [];
portrait.forEach((line, r) => [...line].forEach((ch, c) => {
  const v = RAMP.indexOf(ch);
  if (v > 0) cells.push({ r, c, v, sheet: Math.min(4, Math.floor((v - 1) / levels * 5)) });
}));
let faceW = 0, cw = 0, chh = 0;
function writeCell(g, { r, c }, v) {
  g.clearRect(c * cw, r * chh, cw, chh);
  // (towards its lower edge it goes into the dark)
  g.globalAlpha = (0.34 + 0.66 * v / levels) * smooth(0, 0.24, 1 - (r + 1) / portrait.length);
  g.fillText(RAMP[v], (c + 0.5) * cw, (r + 0.5) * chh);
}
function drawFace() {
  if (face.clientWidth === faceW) return;
  faceW = face.clientWidth;
  // (whole pixels for each letter, so that none is cut by its neighbour)
  cw = Math.max(4, Math.round(faceW * Math.min(3, devicePixelRatio) / COLS));
  chh = Math.round(cw / 0.6);
  sheets.forEach((el, k) => {
    el.width = cw * COLS; el.height = chh * portrait.length;
    const g = el.getContext('2d');
    g.font = `500 ${(chh * 0.98).toFixed(1)}px "Plex Mono", monospace`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#eeede9';
    cells.forEach((q) => { if (q.sheet === k) writeCell(g, q, q.v); });
  });
}
// (a few of its letters keep changing while it is looked at)
let restless = [];
function stir() {
  if (document.hidden || scrollY > vh * 0.3 || layers.length) return;
  restless.forEach((q) => writeCell(sheets[q.sheet].getContext('2d'), q, q.v));
  const k = Math.floor(Math.random() * 5), own = cells.filter((q) => q.sheet === k);
  restless = own.length ? Array.from({ length: 16 }, () => own[Math.floor(Math.random() * own.length)]) : [];
  restless.forEach((q) => writeCell(sheets[k].getContext('2d'), q, clamp(q.v + (Math.random() < 0.5 ? -2 : 2), 1, levels)));
}
// hero: the lines of the name part, the portrait comes nearer and its sheets come
// apart; the sentence is read over what is left of it
function drawHero(y) {
  if (y > at.way + 2 * vh) return;
  const p = clamp(y / at.way), z = clamp(p / 0.6), e = z * z * (3 - 2 * z);
  put(first, move(0, -e * vh * 0.55), 1 - smooth(0.3, 0.8, z));
  put(last, move(0, e * vh * 0.6), 1 - smooth(0.3, 0.8, z));
  put(face, 'none', 1 - 0.84 * smooth(0.25, 0.68, p));
  sheets.forEach((el, k) => put(el, reduced ? 'none' : move(0, -p * (k - 1) * vh * 0.02, 1 + e * (0.25 + k * k * 0.075) + p * 0.12)));
  put(role, move(0, e * vh * 0.6), 1 - smooth(0.05, 0.5, z));
  put(hint, 'none', 1 - smooth(0, 0.15, z));
  const n = sayWords.length;
  sayWords.forEach((w, i) => {
    const k = smooth(0, 1, (p - 0.42 - (i / n) * 0.4) / 0.14);
    put(w, reduced ? 'none' : move(0, (1 - k) * 26), k);
  });
  put(sayEl, move(0, reduced ? 0 : -smooth(0.5, 1, p) * vh * 0.06), p < 0.4 ? 0 : 1);
}

// what I do: each line comes in from its side, is full in the middle of the
// screen, and goes on a little to the other
function drawAbout(y) {
  if (y + vh < at.about || y > at.end) return;
  at.lines.forEach((mid, i) => {
    const d = (mid - y - vh * 0.5) / vh, side = i % 2 ? 1 : -1;
    const near = clamp(1 - Math.abs(d) / 0.42);
    put(lines[i], reduced ? 'none' : move(side * vw * (d > 0 ? d * d * 1.7 + d * 0.12 : d * 0.12), 0), 0.16 + 0.84 * smooth(0, 0.8, near));
  });
}

// the band drifts with the page
function drawBand(y) {
  if (reduced || y + vh < at.band || y > at.band + 300 || !at.set) return;
  bandTrack.style.transform = `translate3d(${(-(((y - at.band + vh) * 0.6) % at.set)).toFixed(2)}px,0,0)`;
}

// the page of all projects: the name read is the one shown. The line it is read
// on goes down the screen with the scroll, so the first and the last are reached
let active = -1;
function drawIndex() {
  const shown = rows.map((el, i) => i).filter((i) => !rows[i].hidden);
  if (index.hidden || !shown.length) return;
  const mid = (i) => rows[i].offsetTop + rows[i].offsetHeight / 2, a = mid(shown[0]), b = mid(shown[shown.length - 1]);
  const line = mixed(a, b, clamp(index.scrollTop / Math.max(1, index.scrollHeight - index.clientHeight)));
  const best = shown.reduce((was, i) => (Math.abs(mid(i) - line) < Math.abs(mid(was) - line) ? i : was));
  if (best === active) return;
  rows[active]?.classList.remove('is-now');
  active = best;
  rows[best].classList.add('is-now');
  // its picture rises over the last one, settling as it comes
  const p = projects[best], pane = make(`<div>${p.cover ? `<img src="${p.cover}" alt="" decoding="async">` : ''}</div>`);
  look.append(pane);
  const done = () => { while (pane.previousElementSibling) pane.previousElementSibling.remove(); };
  if (reduced) { done(); return; }
  pane.animate([{ transform: 'translate3d(0,100%,0)' }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' }).finished.then(done, () => {});
  pane.firstElementChild?.animate([{ transform: 'translate3d(0,-60%,0) scale(1.25)' }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' });
}

// the selected projects: swiped by hand ---------------------------------------
let card = -1, step = 1, wideOf = 1, cardsX = -1;
const cardBits = cards.map((li) => ({ pic: $('.q-pic', li), img: $('img', li), name: $('.q-name', li), kind: $('.q-kind', li) }));
function measureCards() { step = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : 1; wideOf = cards[0].offsetWidth; cardsX = -1; }
const workNow = $('.q-count b', work), workBar = $('.q-bar i', work);
function drawCards() {
  const x = cardsEl.scrollLeft;
  if (x === cardsX) return;
  cardsX = x;
  const here = x / step;
  cardBits.forEach((c, i) => {
    const d = i - here;
    if (!c.pic || Math.abs(d) > 1.6) return;
    // the picture behind its frame, the frame, the words: three depths
    if (!reduced) {
      put(c.pic, `scale(${(1 - Math.min(1, Math.abs(d)) * 0.08).toFixed(4)})`);
      if (c.img) put(c.img, move(-clamp(d, -1, 1) * wideOf * 0.12, 0));
      put(c.name, move(d * step * 0.42, 0), 1 - clamp(Math.abs(d) * 1.2));
      put(c.kind, move(d * step * 0.7, 0), 1 - clamp(Math.abs(d) * 1.4));
    }
  });
  put(workBar, `scaleX(${clamp((here + 1) / selected.length, 0, 1).toFixed(4)})`);
  const now = clamp(Math.round(here), 0, selected.length - 1);
  if (now === card) return;
  card = now;
  workNow.textContent = now + 1;
}
let cardsAsked = false;
cardsEl.addEventListener('scroll', () => { if (!cardsAsked) { cardsAsked = true; requestAnimationFrame(() => { cardsAsked = false; drawCards(); }); } }, { passive: true });

// how far down the visitor is, for the sound ----------------------------------
let heard = '';
function mix(y) {
  if (!sound.isEnabled()) return;
  const mid = y + vh / 2, out = smooth(vh * 0.4, vh * 1.4, y), inWork = smooth(at.work, at.work + vh, mid);
  const under = smooth(at.about - vh * 0.5, at.about + vh * 0.5, mid), deep = smooth(at.end - vh * 0.3, at.end + vh * 0.4, mid);
  const next = {
    chamber: 1 - out, sky: out * (1 - 0.85 * inWork) * (1 - under), tower: inWork * (1 - under), cave: under * (1 - 0.85 * deep), deep, gallery: 0,
    towerDepth: clamp((mid - at.work) / Math.max(1, at.about - at.work)),
  };
  if (inside) { for (const k of ['chamber', 'sky', 'tower', 'cave', 'deep']) next[k] = 0; next.gallery = 1; }
  const key = Object.values(next).map((v) => v.toFixed(2)).join();
  if (key !== heard) { heard = key; sound.setMix(next); }
}

// scrolling: at most one look a frame -----------------------------------------
let soft = scrollY, drawnAt = 0, asked = false, lastY = scrollY, turnedAt = scrollY;
const top = $('.top');
function onFrame() {
  asked = false;
  const y = Math.max(0, scrollY);
  drawHero(y);
  // (the head of the work and its cards arrive at two speeds)
  if (!reduced && y + vh > at.work && y < at.work + vh) put(cardsEl, move(0, clamp((at.work - y) / vh) * 110));
  // (what moves sideways follows the finger softly and glides to its rest,
  // instead of starting and stopping with it)
  const now = performance.now(), gone = Math.min(50, now - drawnAt);
  drawnAt = now;
  soft = reduced || Math.abs(y - soft) > vh * 2 ? y : mixed(y, soft, Math.exp(-gone / 130));
  if (Math.abs(y - soft) < 0.3) soft = y;
  drawBand(soft);
  drawAbout(soft);
  // the menu goes out of the way going down and comes back going up
  if ((y > lastY) !== (lastY > turnedAt)) turnedAt = lastY;
  if (y < vh * 0.1) top.classList.remove('is-away');
  else if (Math.abs(y - turnedAt) > 24) top.classList.toggle('is-away', y > turnedAt);
  lastY = y;
  // (its words are dark while light ground is under them)
  top.classList.toggle('is-light', !layers.length && ((y + 30 > at.band && y + 30 < at.about) || y + 30 > at.end));
  mix(y);
  if (soft !== y) ask();
}
const ask = () => { if (!asked) { asked = true; requestAnimationFrame(onFrame); } };
addEventListener('scroll', ask, { passive: true });
let indexAsked = false;
index.addEventListener('scroll', () => { if (!indexAsked) { indexAsked = true; requestAnimationFrame(() => { indexAsked = false; drawIndex(); }); } }, { passive: true });
function layout() { measure(); drawCards(); ask(); }
let width = innerWidth;
addEventListener('resize', () => {
  // (the browser's bar coming and going changes only the height)
  if (innerWidth === width) return;
  width = innerWidth;
  const k = card;
  layout();
  cardsEl.scrollTo({ left: k * step, behavior: 'instant' });
});
new ResizeObserver(layout).observe(main);

// layers over the page: the menu, one project. Each is a step of the browser's
// history, so the phone's own way back closes it ------------------------------
const layers = [], title = document.title;
let inside = false;
const page = [main, foot, top];
function cover() {
  const n = layers.length;
  root.classList.toggle('is-covered', n > 0);
  // (the header stands over the menu and over the page of all projects)
  page.forEach((el) => { el.inert = n > 0 && !(el === top && layers[n - 1] !== sheetLayer); });
  layers.forEach((l, i) => { l.el.inert = i < n - 1; });
  top.classList.toggle('is-over', n > 0);
  document.title = layers.includes(indexLayer) ? `${t('projects.all')}, Jacob Weissenbäck` : title;
  ask();
  inside = layers.includes(sheetLayer);
  if (sound.isEnabled()) sound.setMuffled(layers.includes(menuLayer));
  mix(Math.max(0, scrollY));
}
function openLayer(l, from, step = true) {
  if (layers.includes(l)) return;
  l.from = from || document.activeElement;
  layers.push(l);
  l.el.hidden = false;
  void l.el.offsetWidth;   // (its place below the screen, before it rises)
  l.el.classList.add('is-open');
  l.opened?.();
  cover();
  if (step) history.pushState({ jw: layers.length, page: l.page }, '', l.page ? `#${l.page}` : undefined);
}
function hide(l) {
  l.el.classList.remove('is-open');
  l.closed?.();
  setTimeout(() => { if (!layers.includes(l)) l.el.hidden = true; }, reduced ? 0 : 520);
  cover();
  l.from?.focus?.({ preventScroll: true });
}
let after = null;   // what happens once the way back has been taken
function closeLayer(then, all = false) {
  if (!layers.length) return;
  after = then || null;
  history.go(all ? -layers.length : -1);
}
addEventListener('popstate', (e) => {
  const depth = e.state?.jw || 0;
  while (layers.length > depth) hide(layers.pop());
  // (forward again to the page of all projects)
  if (e.state?.page === 'projects' && !layers.length) openLayer(indexLayer, null, false);
  const f = after;
  after = null;
  // (after the browser has put the page back where it was)
  if (f) requestAnimationFrame(() => requestAnimationFrame(f));
});
// (opened or reloaded with its address, that page is there; the way back from it
// leads to this one)
const straight = location.hash === '#projects';
if (history.state?.jw || straight) history.replaceState(null, '', location.pathname + location.search);
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLayer(); });

const menu = $('.menu'), menuBtn = $('.menu-btn');
const menuWord = () => { $('.menu-label', menuBtn).textContent = t(layers.includes(menuLayer) ? 'close' : 'menu'); };
const menuState = (open) => { menuBtn.setAttribute('aria-expanded', open); top.classList.toggle('is-menu', open); menuWord(); };
const menuLayer = { el: menu, opened: () => menuState(true), closed: () => menuState(false) };
$('.menu-index').remove();
$('.menu-list li').after(make(`<li><a href="#projects"><span class="menu-in">${said('nav.projects')}<sup>${projects.length}</sup></span></a></li>`));
menuBtn.addEventListener('click', () => (layers.includes(menuLayer) ? closeLayer() : openLayer(menuLayer, menuBtn)));
const indexLayer = { el: index, page: 'projects', opened() { drawIndex(); $('.q-back', index).focus({ preventScroll: true }); } };
$('.q-back', index).addEventListener('click', () => closeLayer());

// the sections: a long way is not scrolled through, it is gone at once
function goTo(id) {
  const y = { top: 0, work: at.work, about: at.band - 64, contact: root.scrollHeight }[id];
  if (y === undefined) return;
  scrollTo({ top: y, behavior: reduced || Math.abs(y - scrollY) > vh * 3 ? 'instant' : 'smooth' });
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault();
  const id = a.getAttribute('href').slice(1);
  if (id === 'projects') {
    // (from the menu: it gives way first; over that page already, only it goes)
    if (layers.includes(indexLayer)) closeLayer();
    else if (layers.length) closeLayer(() => openLayer(indexLayer, menuBtn));
    else openLayer(indexLayer, a);
    return;
  }
  if (layers.length) closeLayer(() => goTo(id), true); else goTo(id);
});

// the filters of the list -----------------------------------------------------
const yearPick = $('select', index), kindButtons = $$('button', kindsBox), indexCount = $('.q-count b', index);
const chosen = { kind: '', year: '' };
const years = [...new Set(projects.map((p) => p.year))].sort((a, b) => b - a);
const fits = (p, kind, year) => (!kind || p.discipline === kind) && (!year || p.year === year);
function filter() {
  if (!projects.some((p) => fits(p, chosen.kind, chosen.year))) chosen.kind = '';
  let n = 0;
  rows.forEach((r, i) => { r.hidden = !fits(projects[i], chosen.kind, chosen.year); n += !r.hidden; });
  indexCount.textContent = n;
  kindButtons.forEach((b) => {
    b.setAttribute('aria-pressed', b.dataset.cat === chosen.kind);
    b.disabled = !projects.some((p) => fits(p, b.dataset.cat, chosen.year));
  });
}
function choose(what) {
  Object.assign(chosen, what);
  filter();
  index.scrollTop = 0;
  drawIndex();
}
function writeList() {
  yearPick.replaceChildren(...['', ...years].map((y) => new Option(y || t('years.all'), y, false, y === chosen.year)));
  rows.forEach((r, i) => { $('span', r).textContent = `${cat(projects[i].discipline)}, ${projects[i].year}`; });
  cardBits.forEach((c, i) => { if (c.kind) c.kind.textContent = `${cat(selected[i].discipline)}, ${selected[i].year}`; });
}
writeList();
filter();
kindButtons.forEach((b) => b.addEventListener('click', () => choose({ kind: b.dataset.cat })));
yearPick.addEventListener('change', () => choose({ year: yearPick.value }));

// one project: its pictures, swiped through, and its words --------------------
const sheet = make(`<div class="p-sheet" role="dialog" aria-modal="true" aria-labelledby="p-sheet-title" hidden>
  <div class="p-top"><p class="p-count" aria-hidden="true"></p>
    <button class="archive-close" type="button">${said('close')}<i aria-hidden="true"></i></button></div>
  <div class="p-pics" tabindex="0"></div>
  <div class="p-text"><p class="ad-meta"><span></span><span></span></p><h2 class="ad-title" id="p-sheet-title"></h2><div class="ad-text"></div>
    <a class="ad-link" target="_blank" rel="noopener" hidden>${said('room.view')}<i class="mark" aria-hidden="true"></i></a></div>
  <button class="p-next" type="button">${said('project.next')}<b></b></button>
</div>`);
document.body.append(sheet);
const pics = $('.p-pics', sheet), count = $('.p-count', sheet), next = $('.p-next', sheet);
let open = -1;
const sheetLayer = { el: sheet, opened() { $('.archive-close', sheet).focus({ preventScroll: true }); } };
function writeSheet() {
  const p = projects[open], d = p.a.dataset, [kind, year] = $$('.ad-meta span', sheet);
  kind.textContent = cat(p.discipline);
  year.textContent = p.year;
  $('.ad-title', sheet).textContent = p.title;
  const text = (getLang() === 'de' && d.textDe) || d.text || t('project.soon');
  $('.ad-text', sheet).replaceChildren(...text.split(/\n\s*\n/).map((s) => { const el = document.createElement('p'); el.textContent = s.trim(); return el; }));
  const a = $('.ad-link', sheet), href = p.a.getAttribute('href');
  a.hidden = !href || href === '#';
  if (a.hidden) a.removeAttribute('href'); else a.href = href;
  $('b', next).textContent = projects[(open + 1) % projects.length].title;
}
const counting = () => {
  const n = pics.children.length, k = clamp(Math.round(pics.scrollLeft / Math.max(1, pics.clientWidth)), 0, n - 1);
  const s = n > 1 ? `${k + 1} / ${n}` : '';
  if (count.textContent !== s) count.textContent = s;
};
pics.addEventListener('scroll', counting, { passive: true });
function fillSheet(i) {
  open = i;
  const p = projects[i];
  writeSheet();
  pics.replaceChildren(...[p.cover, ...p.pictures].map((src, k) => {
    const box = make('<div></div>');
    if (!src) { box.className = 'is-bare'; return box; }
    const el = new Image();
    // (only the first two at once, the others as they come near)
    if (k > 1) el.loading = 'lazy';
    el.decoding = k ? 'async' : 'sync';
    el.alt = k ? '' : `${p.title}, ${t('cover')}`;
    el.src = src;
    box.append(el);
    return box;
  }));
}
function openProject(i, from) {
  // the picture touched is the one that opens: it goes from where it stands to
  // its place in the project
  const was = from.querySelector('.q-pic')?.getBoundingClientRect();
  fillSheet(i);
  if (was) sheet.classList.add('is-lifted');
  openLayer(sheetLayer, from);
  sheet.scrollTop = 0;
  pics.scrollTo({ left: 0, behavior: 'instant' });
  counting();
  if (!was) return;
  if (!reduced) {
    const el = pics.firstElementChild, to = el.getBoundingClientRect();
    // (as large as the cover is seen in its place: 4 by 5, as in the cards)
    const w = Math.min(to.width, to.height * 0.8);
    const move0 = `translate3d(${was.left + was.width / 2 - to.left - to.width / 2}px,${was.top + was.height / 2 - to.top - to.height / 2}px,0) scale(${was.width / w})`;
    el.animate([{ transform: move0 }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.3,.9,.2,1)' });
    $('.p-text', sheet).animate([{ opacity: 0, transform: 'translate3d(0,40px,0)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 160, easing: 'cubic-bezier(.2,.7,.1,1)', fill: 'backwards' });
  }
  setTimeout(() => sheet.classList.remove('is-lifted'), 650);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-project]');
  if (b) openProject(+b.dataset.project, b);
});
next.addEventListener('click', () => {
  fillSheet((open + 1) % projects.length);
  sheet.scrollTop = 0;
  pics.scrollTo({ left: 0, behavior: 'instant' });
  counting();
  if (!reduced) [pics, $('.p-text', sheet)].forEach((el, k) => el.animate([{ opacity: 0, transform: 'translate3d(0,60px,0)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: k * 90, easing: 'cubic-bezier(.2,.7,.1,1)', fill: 'backwards' }));
});
$('.archive-close', sheet).addEventListener('click', () => closeLayer());

// sound, off until it is asked for --------------------------------------------
const soundBtn = $('.top .sound');
const showSound = () => {
  soundBtn.setAttribute('aria-pressed', sound.isEnabled());
  $('.sound-label', soundBtn).textContent = t(sound.isEnabled() ? 'sound.on' : 'sound.off');
};
soundBtn.addEventListener('click', () => {
  sound.setEnabled(!sound.isEnabled());
  heard = '';
  mix(Math.max(0, scrollY));
  showSound();
});
['pointerdown', 'touchend'].forEach((type) => addEventListener(type, () => sound.wake(), { passive: true }));

// footer ----------------------------------------------------------------------
// the address, for those who write from somewhere else
const copyBtn = $('.f-write button'), copyWord = $('span', copyBtn), address = $('.f-write a').getAttribute('href').replace('mailto:', '');
let copied = 0;
const showCopy = () => { copyWord.textContent = copied ? t('hello.copied') : address; };
copyBtn.setAttribute('aria-label', `${t('hello.copy')}: ${address}`);
copyBtn.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(address); } catch (e) { location.href = `mailto:${address}`; return; }
  clearTimeout(copied);
  copied = setTimeout(() => { copied = 0; showCopy(); }, 1800);
  showCopy();
});
showCopy();

// language --------------------------------------------------------------------
$$('.lang button').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
onLang(() => {
  copyBtn.setAttribute('aria-label', `${t('hello.copy')}: ${address}`);
  showCopy();
  if (layers.includes(indexLayer)) document.title = `${t('projects.all')}, Jacob Weissenbäck`;
  writeSay();
  writeList();
  if (open >= 0) writeSheet();
  menuWord();
  showSound();
  layout();
});
showSound();

// in: as soon as the first screen is there ------------------------------------
if (straight) openLayer(indexLayer);
// (the portrait is written in the font of the page)
Promise.race([Promise.allSettled([document.fonts.load('500 16px "Plex Mono"'), document.fonts.ready]), new Promise((r) => setTimeout(r, 5000))]).then(() => {
  layout();
  onFrame();
  root.classList.remove('is-loading');
  root.classList.add('is-in');
  setTimeout(() => $('.loader').remove(), 900);
  if (reduced) return;
  // (its sheets arrive one after the other, the dark ones first)
  sheets.forEach((el, k) => el.animate([{ opacity: 0, transform: `scale(${1.08 + k * 0.05})` }, { opacity: 1, transform: 'none' }], { duration: 1100, delay: 150 + k * 130, easing: 'cubic-bezier(.2,.7,.1,1)', fill: 'backwards' }));
  setInterval(stir, 110);
});
