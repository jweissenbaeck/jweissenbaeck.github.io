// The page on a phone: a version of its own, not the large one made small. The
// way down is the same (the window, the clouds, the tower, the earth, the cave,
// the dark), but nothing is worked out in 3D here: the places are pictures taken
// from the scenes of the large version (img/phone), the page scrolls as the phone
// itself scrolls, and what moves is only ever moved, never painted anew.
// The words, the projects and the footer are those of index.html.
import * as sound from './sound.js';
import { t, cat, apply as applyLang, setLang, onLang, getLang } from './i18n.js';
import { createPaint } from './paint.js';

applyLang();

const root = document.documentElement;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const make = (html) => { const el = document.createElement('template'); el.innerHTML = html.trim(); return el.content.firstElementChild; };
const img = (name) => `img/phone/${name}.webp`;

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

// the hero: the wall with its window, in front of the clouds ------------------
const stage = $('.hero-stage');
stage.prepend(
  make(`<div class="p-sky" aria-hidden="true"><img src="${img('sky')}" alt=""></div>`),
  make('<p class="p-words" aria-hidden="true"></p>'),
  make(`<div class="p-cloud" aria-hidden="true"><img src="${img('sky')}" alt=""></div>`),
  make(`<div class="p-room" aria-hidden="true"><i class="p-light"></i><img src="${img('hero-wall')}" alt=""><img class="p-glass" src="${img('hero-glass')}" alt=""></div>`),
);
const wordsEl = $('.p-words');
const writeWords = () => { wordsEl.replaceChildren(...t('wordsTall').map((w) => make(`<span>${w}</span>`))); };
writeWords();

// the tower: one wall, scrolled down past its windows -------------------------
const link = (p) => {
  const href = p.a.getAttribute('href');
  return href && href !== '#' ? href : '';
};
const picture = (p, lazy = true) => (p.cover ? `<img src="${p.cover}" alt=""${lazy ? ' loading="lazy"' : ''} decoding="async">` : '');
const tower = make(`<div class="p-tower">
  <div class="p-crown" aria-hidden="true"></div>
  <div class="p-wall"><ol class="p-works"></ol></div>
</div>`);
const works = $('.p-works', tower);
projects.forEach((p, i) => {
  if (!p.selected) return;
  works.append(make(`<li><button class="p-work" type="button" data-project="${i}">
    <span class="p-view">${picture(p)}<i></i></span>
    <img class="p-frame" src="${img(i % 2 ? 'window-b' : 'window-a')}" alt="" loading="lazy" decoding="async">
    <span class="p-name">${p.title}</span><span class="p-kind"></span>
  </button></li>`));
});
const head = $('.work-head');
$('.p-wall', tower).prepend(head);
const allButton = head.querySelector('.work-index').cloneNode(true);
$('.p-wall', tower).append(allButton);
$('.work').append(tower);
$('.work-stage').remove();
$('.ascent').remove();

// the earth, and the cave under it --------------------------------------------
const earthWords = $('.earth-depth');
const earth = make(`<div class="p-earth"><img src="${img('earth')}" alt="" loading="lazy" decoding="async"></div>`);
earth.append(earthWords);
$('.earth').remove();
$('.earth-void').remove();
$('.work').append(earth);
$('.scene--cave').replaceWith(make(`<div class="p-cave" aria-hidden="true"><img src="${img('cave')}" alt="" loading="lazy" decoding="async"></div>`));
const skills = make('<div class="p-skills" aria-hidden="true"></div>');
[[0, 1, 2, 3], [4, 5, 7, 6]].forEach((side) => skills.append(make(`<p>${side.map((k) => `<span data-i18n="skill.${k}">${t(`skill.${k}`)}</span>`).join('')}</p>`)));
$('.about-stage').append(skills);

$$('.work-index b, .menu-index b').forEach((b) => { b.textContent = projects.length; });
const kinds = () => $$('.p-work').forEach((b) => { $('.p-kind', b).textContent = cat(projects[b.dataset.project].discipline); });
kinds();

// flying through the window, on the scroll of the first screens ---------------
const room = $('.p-room'), glass = $('.p-glass'), light = $('.p-light'), sky = $('.p-sky'), cloud = $('.p-cloud');
const title = $('.hero-title'), foot = $('.hero-foot'), shade = $('.hero-shade'), hero = $('.hero');
let vw = 0, vh = 0, way = 1, aimX = 0, aimY = 0, words = [], heroWas = -1;
// (each value written only when it has changed)
const put = (el, transform, opacity) => {
  if (el._t !== transform) { el._t = transform; el.style.transform = transform; }
  const o = opacity.toFixed(3);
  if (el._o !== o) { el._o = o; el.style.opacity = o; el.style.visibility = o === '0.000' ? 'hidden' : ''; }
};
function measure() {
  vw = stage.clientWidth;
  vh = stage.clientHeight;
  way = hero.offsetHeight - vh;
  // the picture of the wall covers the screen; the left light of its window is
  // where the way leads through
  const k = Math.max(vw / 1000, vh / 2167), at = vh > vw ? 0.5 : 0.44;
  aimX = (vw - 1000 * k) / 2 + 424 * k;
  aimY = (vh - 2167 * k) * at + 1035 * k;
  room.style.transformOrigin = `${aimX}px ${aimY}px`;
  for (const el of [glass, light]) Object.assign(el.style, { left: `${(vw - 1000 * k) / 2 + 340 * k}px`, top: `${(vh - 2167 * k) * at + 600 * k}px`, width: `${320 * k}px`, height: `${670 * k}px` });
  words = $$('span', wordsEl);
  heroWas = -1;
}
function drawHero(y) {
  const p = clamp(y / way);
  if (p === heroWas) return;
  heroWas = p;
  const leave = smooth(0, 0.16, p);
  put(title, `translate3d(0,${(-leave * vh * 0.16).toFixed(1)}px,0)`, 1 - leave);
  put(foot, 'none', 1 - smooth(0, 0.07, p));
  put(shade, 'none', 1 - smooth(0.05, 0.25, p));
  const z = clamp(p / 0.4), s = reduced ? 1 : Math.pow(11, z * z * (1.6 - 0.6 * z)), m = smooth(0, 0.85, z);
  put(room, reduced ? 'none' : `translate3d(${((vw / 2 - aimX) * m).toFixed(1)}px,${((vh / 2 - aimY) * m).toFixed(1)}px,0) scale(${s.toFixed(4)})`, 1 - smooth(0.78, 1, z));
  put(glass, 'none', 0.4 * (1 - smooth(0.12, 0.6, z)));
  put(light, 'none', 1 - smooth(0.05, 0.7, z));
  // the clouds come nearer, the ones in front a little faster
  const near = reduced ? 0 : p;
  put(sky, `translate3d(0,${(-near * vh * 0.03).toFixed(1)}px,0) scale(${(1.02 + near * 0.1).toFixed(4)})`, 1);
  put(cloud, `translate3d(0,${(-near * vh * 0.05).toFixed(1)}px,0) scale(${(1.02 + near * 0.16).toFixed(4)})`, 1);
  words.forEach((w, i) => {
    const k = smooth(0.34 + i * 0.045, 0.56 + i * 0.045, p);
    put(w, reduced ? 'none' : `translate3d(0,${((1 - k) * vh * 0.24 - near * vh * 0.05).toFixed(1)}px,0)`, reduced ? k : smooth(0, 0.3, k));
  });
}

// how far down the visitor is, for the sound ----------------------------------
let marks = null, mixed = '';
const placeOf = (el) => el.getBoundingClientRect().top + scrollY;
function readMarks() {
  marks = { tower: placeOf(tower), earth: placeOf(earth), about: placeOf($('.about')), foot: placeOf($('.foot')), end: root.scrollHeight };
}
function mix(y) {
  if (!sound.isEnabled() || !marks) return;
  const at = y + vh / 2, out = smooth(vh * 0.7, vh * 1.6, y), inTower = smooth(marks.tower, marks.tower + vh, at);
  const under = smooth(marks.earth, marks.earth + vh, at), deep = smooth(marks.foot - vh * 0.2, marks.foot + vh * 0.5, at);
  const next = {
    chamber: 1 - out, sky: out * (1 - 0.85 * inTower) * (1 - under), tower: inTower * (1 - under),
    cave: under * (1 - 0.85 * deep), deep, gallery: 0, towerDepth: clamp((at - marks.tower) / Math.max(1, marks.earth - marks.tower)),
  };
  if (inside) { for (const k of ['chamber', 'sky', 'tower', 'cave', 'deep']) next[k] = 0; next.gallery = 1; }
  const key = Object.values(next).map((v) => v.toFixed(2)).join();
  if (key !== mixed) { mixed = key; sound.setMix(next); }
}

// scrolling: at most one look a frame -----------------------------------------
let asked = false, lastY = scrollY, turnedAt = scrollY;
const top = $('.top');
function onFrame() {
  asked = false;
  const y = Math.max(0, scrollY);
  if (y < way + vh || heroWas < 1) drawHero(y);
  // the menu goes out of the way going down and comes back going up
  if ((y > lastY) !== (lastY > turnedAt)) turnedAt = lastY;
  if (y < vh * 0.5) top.classList.remove('is-away');
  else if (Math.abs(y - turnedAt) > 24) top.classList.toggle('is-away', y > turnedAt);
  lastY = y;
  mix(y);
}
const ask = () => { if (!asked) { asked = true; requestAnimationFrame(onFrame); } };
addEventListener('scroll', ask, { passive: true });

let width = 0;
function layout() {
  // (the browser's bar coming and going changes only the height: nothing is
  // laid out anew for that)
  if (innerWidth === width) return;
  width = innerWidth;
  measure();
  readMarks();
  ask();
}
addEventListener('resize', layout);
// (what comes in on the way down may move what lies under it)
new ResizeObserver(readMarks).observe(document.body);

// what is on the screen: windows light up as they reach the middle, words come
// in once, the band moves only while it is seen
const watch = (els, margin, change) => {
  const io = new IntersectionObserver((list) => list.forEach((e) => change(e.target, e.isIntersecting, io)), { rootMargin: margin });
  els.forEach((el) => io.observe(el));
};
const once = (el, on, io) => { if (on) { el.classList.add('is-in'); io.unobserve(el); } };
watch($$('.p-work .p-view'), '-32% 0px -32% 0px', (el, on) => el.parentElement.classList.toggle('is-lit', on));
watch([skills], '0px 0px -42% 0px', once);
watch([head, earthWords, $('.foot-claim'), $('.foot-body')], '0px 0px -14% 0px', once);
watch([$('.band')], '10% 0px', (el, on) => el.classList.toggle('is-moving', on));
// (the menu's words are dark while the light stone is under them)
watch([$('.p-wall', tower)], '-28px 0px -95% 0px', (el, on) => top.classList.toggle('is-light', on));

// layers over the page: the menu, all projects, one project. Each is a step of
// the browser's history, so the phone's own way back closes it -----------------
const layers = [];
let inside = false;
const page = [$('main'), $('.foot'), top];
function cover() {
  const n = layers.length;
  root.classList.toggle('is-covered', n > 0);
  page.forEach((el) => { el.inert = n > 0 && !(el === top && layers[n - 1] === menuLayer); });
  layers.forEach((l, i) => { l.el.inert = i < n - 1; });
  inside = layers.includes(sheetLayer);
  if (sound.isEnabled()) sound.setMuffled(n > 0 && !inside);
  mix(Math.max(0, scrollY));
}
function show(l, from) {
  l.from = from || document.activeElement;
  layers.push(l);
  l.el.hidden = false;
  void l.el.offsetWidth;   // (its place below the screen, before it rises)
  l.el.classList.add('is-open');
  l.opened?.();
  cover();
}
function hide(l) {
  l.el.classList.remove('is-open');
  l.closed?.();
  const done = () => { if (!layers.includes(l)) l.el.hidden = true; };
  setTimeout(done, reduced ? 0 : 520);
  cover();
  l.from?.focus?.({ preventScroll: true });
}
function openLayer(l, from) {
  if (layers.includes(l)) return;
  show(l, from);
  history.pushState({ jw: layers.length }, '');
}
let after = null;   // what happens once the way back has been taken
function closeLayer(then) {
  if (!layers.length) return;
  after = then || null;
  history.back();
}
addEventListener('popstate', (e) => {
  const depth = e.state?.jw || 0;
  while (layers.length > depth) hide(layers.pop());
  const f = after;
  after = null;
  // (after the browser has put the page back where it was)
  if (f) requestAnimationFrame(() => requestAnimationFrame(f));
});
if (history.state?.jw) history.replaceState(null, '');
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLayer(); });

// menu
const menu = $('.menu'), menuBtn = $('.menu-btn');
const menuWord = () => { $('.menu-label', menuBtn).textContent = t(layers.includes(menuLayer) ? 'close' : 'menu'); };
const menuState = (open) => { menuBtn.setAttribute('aria-expanded', open); top.classList.toggle('is-menu', open); };
const menuLayer = { el: menu, opened() { menuState(true); menuWord(); }, closed() { menuState(false); menuWord(); } };
menuBtn.addEventListener('click', () => (layers.includes(menuLayer) ? closeLayer() : openLayer(menuLayer, menuBtn)));
$('.menu-index').addEventListener('click', () => {
  // (one gives way to the other: no step back in between)
  hide(layers.pop());
  show(indexLayer, menuBtn);
});

// the sections: a long way is not scrolled through, it is gone at once
function goTo(id) {
  const el = id === 'top' ? null : id === 'work' ? head : document.getElementById(id);
  const y = !el ? 0 : id === 'work' ? placeOf(el) - 72 : placeOf(el) + (id === 'about' ? vh * 0.55 : 0);
  scrollTo({ top: y, behavior: reduced || Math.abs(y - scrollY) > vh * 4 ? 'instant' : 'smooth' });
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault();
  const id = a.getAttribute('href').slice(1);
  if (!id) return;
  if (layers.length) closeLayer(() => goTo(id)); else goTo(id);
});

// all projects: a list, a discipline and a year to choose from ----------------
const index = make(`<div class="p-index" role="dialog" aria-modal="true" aria-labelledby="p-index-title" hidden>
  <div class="p-bar"><h2 id="p-index-title"><span data-i18n="projects.all">${t('projects.all')}</span> <b></b></h2>
    <label class="p-year"><span class="sr" data-i18n="year">${t('year')}</span><select></select><i aria-hidden="true"></i></label>
    <button class="archive-close" type="button"><span data-i18n="close">${t('close')}</span><i aria-hidden="true"></i></button></div>
  <div class="p-filter"><div class="p-kinds" role="group"></div></div>
  <ol class="p-list"></ol>
</div>`);
document.body.append(index);
const indexLayer = { el: index, opened() { $('.archive-close', index).focus({ preventScroll: true }); } };
const list = $('.p-list', index), yearPick = $('select', index), kindsBox = $('.p-kinds', index);
kindsBox.append(...$$('.archive-filter button').map((b) => b.cloneNode(true)));
const kindButtons = $$('button', kindsBox);
$('.archive').remove();
$('.room').remove();
$('.gate').remove();
list.append(...projects.map((p, i) => make(`<li><button type="button" data-project="${i}">
  <span class="p-thumb">${picture(p)}</span><span class="p-row"><b>${p.title}</b><span></span></span><span class="p-when">${p.year}</span></button></li>`)));
const rows = $$('li', list);
const chosen = { kind: '', year: '' };
const years = [...new Set(projects.map((p) => p.year))].sort((a, b) => b - a);
const fits = (p, kind, year) => (!kind || p.discipline === kind) && (!year || p.year === year);
function filter() {
  if (!projects.some((p) => fits(p, chosen.kind, chosen.year))) chosen.kind = '';
  let n = 0;
  rows.forEach((r, i) => { r.hidden = !fits(projects[i], chosen.kind, chosen.year); n += !r.hidden; });
  $('.p-bar b', index).textContent = n;
  kindButtons.forEach((b) => {
    b.setAttribute('aria-pressed', b.dataset.cat === chosen.kind);
    b.disabled = !projects.some((p) => fits(p, b.dataset.cat, chosen.year));
  });
}
function writeIndex() {
  yearPick.replaceChildren(...['', ...years].map((y) => new Option(y || t('years.all'), y, false, y === chosen.year)));
  rows.forEach((r, i) => { $('.p-row span', r).textContent = cat(projects[i].discipline); });
}
writeIndex();
filter();
kindButtons.forEach((b) => b.addEventListener('click', () => { chosen.kind = b.dataset.cat; filter(); index.scrollTop = 0; }));
yearPick.addEventListener('change', () => { chosen.year = yearPick.value; filter(); index.scrollTop = 0; });
$('.archive-close', index).addEventListener('click', () => closeLayer());
[$('.work-index', head), allButton].forEach((b) => b.addEventListener('click', () => openLayer(indexLayer, b)));

// one project: its pictures, swiped through, and its words --------------------
const sheet = make(`<div class="p-sheet" role="dialog" aria-modal="true" aria-labelledby="p-sheet-title" hidden>
  <div class="p-bar"><p class="p-count" aria-hidden="true"></p>
    <button class="archive-close" type="button"><span data-i18n="close">${t('close')}</span><i aria-hidden="true"></i></button></div>
  <div class="p-pics" tabindex="0"></div>
  <div class="p-text"><p class="ad-meta"><span></span><span></span></p><h2 class="ad-title" id="p-sheet-title"></h2><div class="ad-text"></div>
    <a class="ad-link" target="_blank" rel="noopener" hidden><span data-i18n="room.view">${t('room.view')}</span><i class="mark" aria-hidden="true"></i></a></div>
</div>`);
document.body.append(sheet);
const pics = $('.p-pics', sheet), count = $('.p-count', sheet);
let open = -1;
const sheetLayer = { el: sheet, opened() { $('.archive-close', sheet).focus({ preventScroll: true }); } };
function writeSheet() {
  const p = projects[open], d = p.a.dataset, [kind, year] = $$('.ad-meta span', sheet);
  kind.textContent = cat(p.discipline);
  year.textContent = p.year;
  $('.ad-title', sheet).textContent = p.title;
  const text = (getLang() === 'de' && d.textDe) || d.text || t('project.soon');
  $('.ad-text', sheet).replaceChildren(...text.split(/\n\s*\n/).map((s) => { const el = document.createElement('p'); el.textContent = s.trim(); return el; }));
  const a = $('.ad-link', sheet), href = link(p);
  a.hidden = !href;
  if (href) a.href = href; else a.removeAttribute('href');
}
const counting = () => {
  const n = pics.children.length, k = clamp(Math.round(pics.scrollLeft / Math.max(1, pics.clientWidth)), 0, n - 1);
  const s = n > 1 ? `${k + 1} / ${n}` : '';
  if (count.textContent !== s) count.textContent = s;
};
pics.addEventListener('scroll', counting, { passive: true });
function openProject(i, from) {
  open = i;
  const p = projects[i];
  writeSheet();
  pics.replaceChildren(...[p.cover, ...p.pictures].map((src, k) => {
    const box = make('<div></div>');
    if (!src) { box.className = 'is-bare'; return box; }
    const el = new Image();
    // (only the first two at once, the others as they come near)
    if (k > 1) el.loading = 'lazy';
    el.decoding = 'async';
    el.alt = k ? '' : `${p.title}, ${t('cover')}`;
    el.src = src;
    box.append(el);
    return box;
  }));
  openLayer(sheetLayer, from);
  sheet.scrollTop = 0;
  pics.scrollTo({ left: 0, behavior: 'instant' });
  counting();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-project]');
  if (b) openProject(+b.dataset.project, b);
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
  mixed = '';
  mix(Math.max(0, scrollY));
  showSound();
});
['pointerdown', 'touchend'].forEach((type) => addEventListener(type, () => sound.wake(), { passive: true }));

// footer ----------------------------------------------------------------------
const clean = createPaint($('.foot-claim'), { reduced, thrown: (k) => sound.splat(k) });
const clock = $('.foot-clock');
const hhmm = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Vienna' });
const tick = () => {
  const now = hhmm.format(new Date());
  if (clock.dateTime === now) return;
  clock.innerHTML = now.replace(':', '<i>:</i>');
  clock.dateTime = now;
};
tick();
setInterval(tick, 15000);

// language --------------------------------------------------------------------
$$('.lang button').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
onLang(() => {
  clean();
  writeWords();
  words = $$('span', wordsEl);
  heroWas = -1;
  kinds();
  writeIndex();
  if (open >= 0) writeSheet();
  menuWord();
  showSound();
  ask();
});
showSound();

// in: as soon as the first screen is there --------------------------------------
layout();
onFrame();
const bar = $('.loader-bar i'), digits = $('.loader-count');
const first = [document.fonts.ready, ...$$('img', stage).map((el) => el.decode().catch(() => {}))];
let ready = 0;
const step = () => {
  ready++;
  const k = ready / first.length;
  bar.style.transform = `scaleX(${k})`;
  digits.textContent = String(Math.round(k * 100)).padStart(3, '0');
};
first.forEach((p) => p.then(step, step));
Promise.race([Promise.allSettled(first), new Promise((r) => setTimeout(r, 6000))]).then(() => {
  root.classList.remove('is-loading');
  root.classList.add('is-in');
  setTimeout(() => $('.loader').remove(), 900);
});
