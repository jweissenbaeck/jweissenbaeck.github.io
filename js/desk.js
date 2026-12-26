// The page on a large screen. It speaks the language of the one for phones (js/phone.js):
// black and white, one typeface, colour only in the pictures of the projects, and water.
//   hero      the name across the screen, and liquid glass that bends its letters and can
//             be pulled about (drop.js). Scrolled on, the glass turns into my picture,
//             and beside it the text about me comes line by line
//   work      the selected projects, a row that the page pushes sideways as it is
//             scrolled; under the mouse a picture is water (ripple.js)
//   about     what I do and what I love: the names stand round a drum, the page turns it
//   contact   the word, one button, three links, and the calm sea (water.js)
//   projects  a page of its own (#projects): every project, in columns
// Each part lies as a sheet over the one before, which gives way a little. Everything that
// moves hangs on the way scrolled, by one function a frame (onFrame); Lenis only makes the
// steps of a mouse wheel smooth. The words, the projects and the links are those of
// index.html.
import { makeDrop, NAME } from './drop.js';
import { makeWater } from './water.js';
import { makeRipple } from './ripple.js';
import { burn } from './burn.js';
import { t, cat, apply as applyLang, setLang, onLang, getLang } from './i18n.js';

const root = document.documentElement;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mixed = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const make = (html) => { const el = document.createElement('template'); el.innerHTML = html.trim(); return el.content.firstElementChild; };
const said = (key) => `<span data-i18n="${key}">${t(key)}</span>`;
const SETTLE = 'cubic-bezier(.16,1,.3,1)';
const isDark = () => root.dataset.theme === 'dark';

// what index.html holds -------------------------------------------------------
const projects = $$('.work-list .win').map((a) => {
  const cover = $('img', a).getAttribute('src'), [discipline, year] = $$('p span', a).map((s) => s.textContent);
  return {
    a, title: $('h3', a).textContent, discipline, year,
    selected: a.hasAttribute('data-selected'),
    // (none: a tile with its first letter)
    cover: /placeholder\.png$/.test(cover) ? '' : cover,
    pictures: (a.dataset.pictures || '').split(/\s+/).filter(Boolean),
  };
});
const selected = projects.filter((p) => p.selected);
const mail = $('.foot-mail').href;
const outside = $$('.foot-links a').map((a) => `<a href="${a.href}" target="_blank" rel="noopener">${a.textContent.trim()}<i class="ar ar-up" aria-hidden="true"></i></a>`).join('');
const kinds = $$('.archive-filter button').map((b) => b.cloneNode(true));
const rights = $('.foot-meta p').textContent;
const picture = (p, lazy = true) => (p.cover ? `<img src="${p.cover}" alt=""${lazy ? ' loading="lazy"' : ''} decoding="async">` : `<b class="letter" aria-hidden="true">${p.title[0]}</b>`);

// what I do and what I love: each with its picture (img/loves) --------------
const loves = [
  ['skill.0', 'interface'], ['skill.1', 'product'], ['skill.2', 'graphic'], ['skill.3', 'web'],
  ['skill.4', 'video'], ['skill.5', 'cut'], ['skill.6', 'photo'], ['skill.7', 'motion'],
  ['love.ads', 'advertising'], ['love.chess', 'chess'], ['love.gym', 'gym'],
];

// the page --------------------------------------------------------------------
const main = make(`<main>
<section class="h" id="top" aria-label="Introduction"><div class="h-stage">
  <div class="h-role"><p data-i18n="hero.what"></p><p data-i18n="hero.where"></p></div>
  <h1 class="h-name" aria-label="Jacob Weissenbäck"><svg viewBox="0 0 ${NAME.w} ${NAME.h}" aria-hidden="true"><path d="${NAME.d}"/></svg></h1>
  <canvas class="h-drop" aria-hidden="true"></canvas>
  <div class="h-me"><div class="h-jack"><img src="img/jacob.webp" alt="Jacob Weissenbäck"></div><div class="h-words"><h2 data-i18n="nav.me"></h2><p class="h-say"></p></div></div>
</div></section>
<section class="w" id="work" aria-labelledby="work-title"><div class="w-way"><div class="w-stage">
  <div class="w-head"><h2 class="big rise" id="work-title" data-rise="work.title"></h2>
    <div class="w-steer"><p class="w-count" aria-hidden="true"><b>1</b>/${selected.length}</p><button class="w-prev" type="button"><i class="ar ar-back" aria-hidden="true"></i></button><a class="w-all" href="#projects">${said('projects.all')}<b>${projects.length}</b></a><button class="w-next" type="button"><i class="ar" aria-hidden="true"></i></button></div></div>
  <ol class="w-strip">${selected.map((p) => `<li><button type="button" data-project="${projects.indexOf(p)}"><span class="w-pic">${picture(p, false)}</span><span class="w-cap glass"><span><b>${p.title}</b><small></small></span><i class="ar" aria-hidden="true"></i></span></button></li>`).join('')}</ol>
</div></div></section>
<section class="a" id="about" aria-labelledby="about-title">
  <h2 class="sr" id="about-title" data-i18n="whatido"></h2>
  <div class="a-way"><div class="a-stage">
    <div class="a-band" aria-hidden="true"><div class="a-track">${`<p>${[6, 7, 8].map((k) => `<span data-i18n="band.${k}"></span><i></i>`).join('')}</p>`.repeat(6)}</div></div>
    <div class="a-drum"><ol>${loves.map(([key], i) => `<li><button type="button" data-love="${i}" data-i18n="${key}"></button></li>`).join('')}</ol></div>
    <div class="a-pic" aria-hidden="true">${loves.map(() => '<img alt="" decoding="async">').join('')}</div>
  </div></div>
</section>
</main>`);
const foot = make(`<footer class="c" id="contact">
  <h2 class="c-title rise" data-rise="hello.title"></h2>
  <div class="c-row"><a class="c-write" href="${mail}">${said('hello.write')}<i class="ar" aria-hidden="true"></i></a><div class="c-links">${outside}</div></div>
  <div class="c-water"><svg><path class="w-row"/><path class="w-row"/><path class="w-row"/><path id="c-arc" fill="none"/><text text-anchor="middle"><textPath href="#c-arc" startOffset="50%">${rights}<tspan dx="1.6em"><a href="legal.html#imprint" data-i18n="imprint"></a></tspan><tspan dx="1.6em"><a href="legal.html#privacy" data-i18n="privacy"></a></tspan></textPath></text></svg></div>
</footer>`);
const all = make(`<div class="g" role="dialog" aria-modal="true" aria-labelledby="all-title" data-lenis-prevent hidden>
  <div class="g-top"><button class="g-back glass" type="button"><i class="ar ar-back" aria-hidden="true"></i>${said('room.back')}</button></div>
  <div class="g-head"><h1 class="big" id="all-title" data-i18n="projects.all"></h1><p class="w-count"><b></b></p></div>
  <div class="g-kinds" role="group"></div>
  <div class="g-cols"></div>
</div>`);
const sheet = make(`<div class="s" role="dialog" aria-modal="true" aria-labelledby="s-title" data-lenis-prevent hidden>
  <div class="s-body">
    <div class="s-text"><h2 id="s-title"></h2><p class="s-meta"><span></span><span></span></p><div class="s-words"></div>
      <a class="c-write s-link" target="_blank" rel="noopener" hidden>${said('room.view')}<i class="ar ar-up" aria-hidden="true"></i></a></div>
    <div class="s-pics"></div>
  </div>
  <button class="s-next" type="button"><span class="s-to">${said('project.next')}<b></b></span><span class="s-peek" aria-hidden="true"></span></button>
</div>`);
const dock = make(`<div class="d glass is-away">
  <div class="d-row d-main"><nav aria-label="Menu"><i class="d-pill" aria-hidden="true"></i><a href="#me" data-i18n="nav.me"></a><a href="#contact" data-i18n="nav.contact"></a><a href="#projects" data-i18n="nav.projects"></a></nav>
    <span class="d-lang" role="group" aria-label="Language / Sprache"><button type="button" data-lang="en" lang="en" aria-label="English">EN</button><button type="button" data-lang="de" lang="de" aria-label="Deutsch">DE</button></span>
    <button class="d-theme" type="button" role="switch" data-i18n-aria="dark"><svg class="t-light" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17.5c0-2.2-3-3.6-3-7.5a6 6 0 0 1 12 0c0 3.900-3 5.300-3 7.500ZM9.500 21h5"/></svg><i aria-hidden="true"></i><svg class="t-dark" viewBox="0 0 24 24" aria-hidden="true"><path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10Z"/></svg></button></div>
  <div class="d-row d-sheet" inert><button class="d-close" type="button"><i aria-hidden="true"></i>${said('close')}</button><button class="d-next" type="button">${said('project.next')}<i class="ar" aria-hidden="true"></i></button></div>
</div>`);
for (const el of [...document.body.children]) if (!el.matches('.skip, .loader, script')) el.remove();
document.body.append(main, foot, all, sheet, dock);
$('.skip').href = '#work';

// titles whose letters rise one by one, and the text about me, word by word ----
const riseEls = $$('.rise'), say = $('.h-say');
function writeWords() {
  riseEls.forEach((el) => {
    const s = t(el.dataset.rise);
    el.setAttribute('aria-label', s);
    el.innerHTML = s.split(' ').map((w) => `<span aria-hidden="true">${[...w].map((c) => `<i>${c}</i>`).join('')}</span>`).join(' ');
    el._letters = $$('i', el);
  });
  // ({kind|words}: the words that count, only darker and heavier)
  const text = t('me.text');
  const parts = text.match(/\{[^}]+\}\S*|\S+/g).flatMap((w) => { const m = w.match(/^\{\w+\|([^}]+)\}(.*)$/); return m ? m[1].split(' ').map((v, i, a) => `<i class="is-marked" aria-hidden="true">${i === a.length - 1 ? v + m[2] : v}</i>`) : [`<i aria-hidden="true">${w}</i>`]; });
  say.innerHTML = `<span class="sr">${text.replace(/\{\w+\|([^}]+)\}/g, '$1')}</span>${parts.join(' ')}`;
}
applyLang();
writeWords();

// what moves, each value written only when it has changed ---------------------
const put = (el, transform, opacity = 1) => {
  if (el._t !== transform) { el._t = transform; el.style.transform = transform; }
  const o = opacity.toFixed(3);
  if (el._o !== o) { el._o = o; el.style.opacity = o; el.style.visibility = o === '0.000' ? 'hidden' : ''; }
};
const down = (y) => (Math.abs(y) < 0.05 ? 'none' : `translate3d(0,${y.toFixed(1)}px,0)`);
const topOf = (el) => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; };

const hero = $('.h'), stage = $('.h-stage'), role = $('.h-role'), name = $('.h-name'), who = $('.h-me'), jack = $('.h-jack'), face = $('img', jack), me = $('.h-me h2');
const work = $('.w'), workStage = $('.w-stage'), strip = $('.w-strip'), cards = $$('.w-strip li'), cardPics = cards.map((li) => $('.w-pic', li).firstElementChild);
const about = $('.a'), aboutStage = $('.a-stage'), track = $('.a-track'), drumBox = $('.a-drum'), names = $$('.a-drum li'), print = $('.a-pic'), prints = $$('.a-pic img');
let vh = 0, vw = 0, lines = [];
const at = {};

// a line set exactly as wide as its place
function fit(el, width, most = Infinity) {
  el.style.fontSize = '100px';
  const w = el.getBoundingClientRect().width;
  el.style.fontSize = `${Math.min(most, 100 * width / w).toFixed(2)}px`;
}
function measure() {
  vh = stage.clientHeight; vw = stage.clientWidth;
  const upright = vh > vw;
  fit(me, me.parentElement.clientWidth, vh * (upright ? 0.12 : 0.2));
  const word = $('.c-title > span'), pad = parseFloat(getComputedStyle(foot).paddingLeft);
  fit(word, (foot.clientWidth - 2 * pad) * 1.015, vh * 0.5);
  // (the title of the projects stays on one line beside its buttons)
  const title = $('.w-head h2'), head = title.parentElement, narrow = getComputedStyle(head).flexDirection === 'column';
  fit(title, head.clientWidth - 2 * pad - (narrow ? 0 : $('.w-steer').offsetWidth + 40), Math.min(vw * 0.074, vh * 0.13));
  // the row of projects: how far it goes, and how much of the page that takes
  const gap = cards[1].offsetLeft - cards[0].offsetLeft;
  at.step = gap;
  at.push = cards[cards.length - 1].offsetLeft + cards[0].offsetWidth + cards[0].offsetLeft - vw;
  $('.w-way').style.height = `${Math.round(at.push / FAST + 2 * vh)}px`;
  Object.assign(at, { way: hero.offsetHeight - 2 * vh, work: topOf(work), about: topOf(about), end: topOf(foot), page: root.scrollHeight });
  // (always the same speed, whatever the length of the words)
  track.style.animationDuration = `${($('p', track).offsetWidth / 74).toFixed(2)}s`;
  measureDrum();
  water.resize();
  drop.resize();
  at.rise = [at.work, at.end];
  lines = [];
  let top = -99;
  $$('i', say).forEach((w) => { if (w.offsetTop > top + 4) { top = w.offsetTop; lines.push([]); } lines[lines.length - 1].push(w); });
}

// hero: one movement, all of it by the finger and nothing by the clock. The name goes up as
// fast as the page and fades; the glass flows to the place of my picture and becomes it;
// what is said beside it comes line by line, and after the last one the work comes over it
const drop = makeDrop(stage, $('.h-drop'), name, role, jack, { reduced, large: true, before: () => drawHero(Math.max(0, scrollY)), isDark, seen: () => scrollY < at.way + vh * 0.5 && !layers.length });
const water = makeWater($('.c-water'), { reduced, high: 2.2, level: 60, seen: () => scrollY > at.end - vh && !layers.length });
const FROM = 0.33, COME = 0.44, TEXT = [0.48, 1.2], SEEN = 0.44, FAST = 1.35;
let wasY = Math.max(0, scrollY);
function drawHero(y) {
  if (y > at.way + 1.6 * vh) return;
  const s = y / vh, ink = 1 - smooth(0.16, 0.4, s), up = -Math.min(y, vh), f = clamp((s - 0.04) / 0.16);
  put(name, down(up), ink);
  put(role, down(-40 * f), 1 - f);
  const left = 1 - clamp((s - FROM) / COME), far = left * left * COME / 2 * vh, near = 1 + left * left * 0.14, to = smooth(0.05, 0.62, s);
  put(who, reduced ? 'none' : down(far), smooth(FROM, FROM + 0.2, s));
  put(face, reduced ? 'none' : `scale(${near.toFixed(4)})`);
  put(jack, 'none', drop.turns() && to < 1 ? 0 : 1);
  // (the letters leave the glass before my face is in it)
  const show = smooth(0.13, 0.3, s);
  drop.scroll(up, y - wasY, -40 * f, 1 - f, ink * (1 - smooth(0.1, 0.2, s)), [to, show], [far, near]);
  wasY = y;
  const each = (TEXT[1] - TEXT[0]) / (lines.length + 2);
  lines.forEach((line, i) => { const k = smooth(0, 3, (s - TEXT[0]) / each - i); line.forEach((w) => put(w, reduced ? 'none' : down((1 - k) * 26), k)); });
  // (covered by the next sheet, it gives way)
  if (!reduced) put(who.parentElement, down(-Math.max(0, y - at.way) * 0.16));
  who.classList.toggle('is-here', s > SEEN);
}

// titles: the letters come up out of their line
function drawRise(y) {
  riseEls.forEach((el, k) => {
    const d = (at.rise[k] - y) / vh;
    if (d > 1.1 || (d < -0.2 && el._done)) return;
    const p = reduced ? 1 : clamp((0.92 - d) / 0.7), n = el._letters.length;
    el._done = p === 1;
    el._letters.forEach((l, i) => { const f = smooth(0, 1, (p - (i / n) * 0.55) / 0.45); put(l, f === 1 ? 'none' : `translate3d(0,${((1 - f) * 108).toFixed(1)}%,0)`); });
  });
}

// a sheet has round shoulders while it comes, and none once it is there
const sheets = [[work, workStage], [about, aboutStage], [foot]];
function drawSheets(y) {
  [at.work, at.about, at.end].forEach((top, k) => {
    const r = `${(clamp((top - y) / (vh * 0.3)) * 48).toFixed(1)}px`;
    for (const el of sheets[k]) if (el._r !== r) { el._r = r; el.style.setProperty('--r', r); }
  });
}

// the selected projects: the page pushes the row sideways -----------------------
let card = -1, drawnAt = -1, returning = false;
const workNow = $('.w-count b', work), prev = $('.w-prev'), nextCard = $('.w-next');
function drawCards(y) {
  if (y < at.work - vh * 1.1 || y > at.about + vh * 0.1) return;
  if (!reduced) put(workStage, down(-Math.max(0, y - (at.about - vh)) * 0.16));
  const p = clamp((y - at.work) * FAST / at.push), x = p * at.push;
  // (on the way in the row comes a little from the side)
  const lead = reduced ? 0 : smooth(0, 1, (at.work - y) / vh) * vw * 0.16;
  if (x - lead === drawnAt) return;
  drawnAt = x - lead;
  put(strip, `translate3d(${(lead - x).toFixed(1)}px,0,0)`);
  if (!reduced) cards.forEach((li, i) => {
    const d = (li.offsetLeft + at.step / 2 + lead - x) / vw - 0.5;
    if (Math.abs(d) < 0.8) put(cardPics[i], `translate3d(${(-d * at.step * 0.16).toFixed(1)}px,0,0)`);
  });
  const now = Math.round(p * (cards.length - 1));
  if (now === card) return;
  card = now;
  workNow.textContent = now + 1;
  prev.disabled = now === 0;
  nextCard.disabled = now === cards.length - 1;
}
const toCard = (i) => go(at.work + at.push / FAST * clamp(i, 0, cards.length - 1) / (cards.length - 1), 0.9);
prev.addEventListener('click', () => toCard(card - 1));
nextCard.addEventListener('click', () => toCard(card + 1));
// (reached with the keyboard, a card is brought into sight by the page, not by the browser)
strip.addEventListener('focusin', (e) => {
  if (returning || !e.target.matches(':focus-visible')) return;
  const li = e.target.closest('li');
  workStage.scrollLeft = 0; strip.scrollLeft = 0;
  toCard(cards.indexOf(li));
});
workStage.addEventListener('scroll', () => { workStage.scrollLeft = 0; });

// what I do and love: the names round a drum, turned by the page ------------------
const STEP = 20 * Math.PI / 180, drum = { R: 300, len: 1, pos: -1, on: -1 };
function measureDrum() {
  const list = $('ol', drumBox), room = print.offsetLeft - drumBox.offsetLeft - vw * 0.03;
  drum.R = drumBox.clientHeight * 0.5;
  const lh = drum.R * Math.sin(STEP);
  list.style.fontSize = '100px';
  const longest = Math.max(...names.map((li) => li.offsetWidth));
  list.style.fontSize = `${Math.min(lh * 0.92, 100 * room / longest).toFixed(1)}px`;
  list.style.setProperty('--lh', `${lh.toFixed(1)}px`);
  drum.len = $('.a-way').offsetHeight - 2.12 * vh;
  drum.pos = -1;
}
function drawDrum(y) {
  if (drum.pos >= 0 && (y + vh < at.about || y > at.end)) return;
  if (!reduced) put(aboutStage, down(-Math.max(0, y - (at.end - vh)) * 0.16));
  const pos = clamp((y - at.about) / drum.len) * (names.length - 1);
  if (pos === drum.pos) return;
  const back = pos < drum.pos;
  drum.pos = pos;
  names.forEach((li, i) => {
    const d = i - pos, a = d * STEP, near = Math.max(0, 1 - Math.abs(d));
    put(li, `translate3d(0,${(Math.sin(a) * drum.R).toFixed(1)}px,${((Math.cos(a) - 1) * drum.R).toFixed(1)}px) rotateX(${(-a).toFixed(4)}rad)`, Math.max(near, 0.32 * clamp((5 - Math.abs(d)) / 2.4)));
  });
  const on = Math.round(pos);
  if (on === drum.on) return;
  names[drum.on]?.classList.remove('is-on'); names[on].classList.add('is-on');
  showPrint(on, back);
  drum.on = on;
}
// (the new picture is pushed over the old one, from the side the drum turns to)
let depth = 1;
function showPrint(i, back) {
  const img = prints[i];
  img.style.zIndex = ++depth;
  img.classList.add('is-on');
  if (reduced || drum.on < 0) return;
  img.animate([{ clipPath: back ? 'inset(0 0 100% 0)' : 'inset(100% 0 0 0)', transform: `scale(1.18) translateY(${back ? -8 : 8}%)` }, { clipPath: 'inset(0)', transform: 'none' }], { duration: 760, easing: SETTLE });
}
// (all of them fetched before the drum is reached)
new IntersectionObserver(([e], seen) => {
  if (!e.isIntersecting) return;
  seen.disconnect();
  loves.forEach(([, file], i) => { prints[i].src = `img/loves/${file}.webp`; });
}, { rootMargin: '150% 0px' }).observe(about);
drumBox.addEventListener('click', (e) => { const b = e.target.closest('[data-love]'); if (b) go(at.about + drum.len * b.dataset.love / (names.length - 1), 0.9); });

// scrolling: at most one look a frame -----------------------------------------
const lenis = !reduced && window.Lenis ? new window.Lenis({ lerp: 0.11, wheelMultiplier: 1 }) : null;
if (lenis) { const beat = (now) => { lenis.raf(now); requestAnimationFrame(beat); }; requestAnimationFrame(beat); }
function go(y, duration = 1.5) {
  if (lenis) lenis.scrollTo(y, { duration, easing: (k) => 1 - (1 - k) ** 4, force: true });
  else scrollTo({ top: y, behavior: 'instant' });
}
let asked = false, part = '';
const ways = $$('.d-main nav a', dock), pill = $('.d-pill', dock);
function onFrame() {
  asked = false;
  const y = Math.max(0, scrollY);
  drawHero(y);
  drawSheets(y);
  drawRise(y);
  drawCards(y);
  drawDrum(y);
  water.wake();
  const mid = y + vh * 0.5, is = mid > at.end ? 'contact' : mid > at.about ? 'about' : mid > at.work ? 'work' : y > vh * SEEN ? 'me' : 'top';
  if (is !== part) { part = is; mark(); shadeBar(); }
}
const ask = () => { if (!asked) { asked = true; requestAnimationFrame(onFrame); } };
addEventListener('scroll', ask, { passive: true });
function layout() { measure(); drawnAt = -1; placeDock(); mark(); if (!all.hidden) drawAll(); ask(); }
let size = '';
addEventListener('resize', () => {
  const is = `${innerWidth} ${innerHeight}`;
  if (is === size) return;
  size = is;
  // (the same place of the page as before, whatever its new length)
  const p = scrollY / Math.max(1, at.page - vh), first = part === 'top';
  layout();
  fillAll();
  if (!first && !layers.length) scrollTo({ top: p * (at.page - vh), behavior: 'instant' });
});
const themeEl = $('meta[name="theme-color"]');
function shadeBar() {
  const c = !layers.length && (part === 'top' || part === 'me') ? (isDark() ? '#141414' : '#f2f2f2') : !layers.length && part === 'about' ? (isDark() ? '#0a0a0a' : '#151515') : isDark() ? '#1e1e1e' : '#ffffff';
  if (themeEl.content !== c) themeEl.content = c;
}

// under the mouse ---------------------------------------------------------------
if (!reduced && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  // pictures are water
  const touch = makeRipple();
  if (touch) document.addEventListener('pointermove', (e) => { const pic = e.target.closest?.('.w-strip button, .g-cols button'); if (pic) touch($('.w-pic, .g-pic', pic), e); }, { passive: true });
  // and the letters of the last word lie on it: one that is passed goes down and comes up
  const word = $('.c-title');
  let over = -1;
  word.addEventListener('pointermove', (e) => {
    const k = word._letters.reduce((best, el, i) => { const r = el.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - e.clientX); return d < best[1] ? [i, d] : best; }, [0, Infinity])[0];
    if (k === over) return;
    over = k;
    word.firstElementChild.style.overflow = 'visible';
    word._letters.forEach((el, i) => { const d = Math.abs(i - k), h = 0.085 * Math.exp(-d * 0.9); if (h > 0.008) el.animate([{ translate: '0 0' }, { translate: `0 ${h}em`, offset: 0.28 }, { translate: `0 ${-h * 0.45}em`, offset: 0.6 }, { translate: '0 0' }], { duration: 1100, delay: d * 60, easing: 'ease-in-out', composite: 'add' }); });
  });
  word.addEventListener('pointerleave', () => { over = -1; });
}

// layers over the page: all projects, one project. Each is a step of the
// browser's history, so the way back closes it ----------------------------------
const layers = [], pageTitle = document.title;
const allLayer = { el: all, page: 'projects', opened() { fillAll(); $('.g-back').focus({ preventScroll: true }); } };
const sheetLayer = { el: sheet, opened() { $('.d-close').focus({ preventScroll: true }); } };
function cover() {
  const n = layers.length, project = layers.includes(sheetLayer);
  root.classList.toggle('is-covered', n > 0);
  if (n) lenis?.stop(); else lenis?.start();
  main.inert = foot.inert = n > 0;
  layers.forEach((l, i) => { l.el.inert = i < n - 1; });
  $('.d-main').inert = project;
  $('.d-sheet').inert = !project;
  dock.classList.toggle('is-sheet', project);
  document.title = layers.includes(allLayer) ? `${t('projects.all')}, Jacob Weissenbäck` : pageTitle;
  mark();
  placeDock();
  shadeBar();
}
function openLayer(l, from, step = true) {
  if (layers.includes(l)) return;
  l.from = from || document.activeElement;
  layers.push(l);
  l.el.hidden = false;
  void l.el.offsetWidth;   // (its place off the screen, before it comes in)
  l.el.classList.add('is-open');
  cover();
  l.opened?.();
  if (step) history.pushState({ jw: layers.length, page: l.page }, '', l.page ? `#${l.page}` : undefined);
}
function hide(l) {
  l.el.classList.remove('is-open');
  setTimeout(() => { if (!layers.includes(l)) l.el.hidden = true; }, reduced ? 0 : 720);
  cover();
  drop.wake();
  water.wake();
  returning = true;   // (to where one was, and the page stays as it is)
  l.from?.focus?.({ preventScroll: true });
  returning = false;
}
let after = null;   // what happens once the way back has been taken
function closeLayer(then, everything = false) {
  if (!layers.length) return;
  after = then || null;
  history.go(everything ? -layers.length : -1);
}
addEventListener('popstate', (e) => {
  const deep = e.state?.jw || 0;
  while (layers.length > deep) hide(layers.pop());
  // (forward again to the page of all projects)
  if (e.state?.page === 'projects' && !layers.length) openLayer(allLayer, null, false);
  const f = after;
  after = null;
  // (after the browser has put the page back where it was)
  if (f) requestAnimationFrame(() => requestAnimationFrame(f));
});
// (opened or reloaded with its address, that page is there; the way back from it
// leads to this one)
const straight = location.hash === '#projects';
if (history.state?.jw || straight) history.replaceState(null, '', location.pathname + location.search);
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeLayer();
  if (layers.at(-1) === sheetLayer && e.key === 'ArrowRight') nextProject();
  if (!layers.length && part === 'work' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); toCard(card + (e.key === 'ArrowRight' ? 1 : -1)); }
});
$('.g-back').addEventListener('click', () => closeLayer());
$('.d-close').addEventListener('click', () => closeLayer());

function goTo(id) {
  const y = { top: 0, me: at.way, work: at.work, contact: at.page - vh }[id];
  if (y === undefined) return;
  // (a long way is not scrolled through, it is gone at once)
  if (Math.abs(y - scrollY) > vh * 2.6) { if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo({ top: y, behavior: 'instant' }); veil(); } else go(y);
}
// (behind a short breath of the ground)
function veil() {
  if (reduced) return;
  [main, foot].forEach((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 620, easing: 'ease-out' }));
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-project]');
  if (b) { openProject(+b.dataset.project, b); return; }
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault();
  const id = a.getAttribute('href').slice(1);
  if (id === 'projects') { if (layers.length) all.scrollTo({ top: 0, behavior: 'smooth' }); else openLayer(allLayer, a); return; }
  if (layers.length) closeLayer(() => goTo(id), true); else goTo(id);
});

// the dock --------------------------------------------------------------------
// (the wheel over it turns what lies under it)
dock.addEventListener('wheel', (e) => { const l = layers.at(-1); if (l) l.el.scrollBy({ top: e.deltaY * (e.deltaMode ? 32 : 1) }); }, { passive: true });
const rowMain = $('.d-main', dock), rowSheet = $('.d-sheet', dock);
// (its size goes over from one of its forms to the other)
function placeDock() {
  const row = layers.includes(sheetLayer) ? rowSheet : rowMain;
  dock.style.width = `${row.offsetWidth}px`;
}
function mark() {
  const id = layers.includes(allLayer) ? 'projects' : part, on = ways.find((a) => a.getAttribute('href') === `#${id}`);
  ways.forEach((a) => { if (a === on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  pill.style.opacity = on ? 1 : 0;
  if (on) { pill.style.transform = `translate3d(${on.offsetLeft}px,0,0)`; pill.style.width = `${on.offsetWidth}px`; }
}

// all projects: columns that start at different heights and end together ----------
const kindsBox = $('.g-kinds'), colsBox = $('.g-cols'), allCount = $('.w-count b', all);
kindsBox.append(...kinds);
applyLang(kindsBox);
const tiles = projects.map((p, i) => make(`<li><button type="button" data-project="${i}"><span class="g-pic">${picture(p)}</span><b>${p.title}</b><span class="g-kind"></span></button></li>`));
let chosen = '', cols = [];
function drawAll() {
  const p = clamp(all.scrollTop / Math.max(1, all.scrollHeight - all.clientHeight));
  cols.forEach((c, k) => { if (k && !reduced) put(c.el, down(mixed(c.from, c.to, p))); });
}
// (as many columns as there is room for)
function fillAll(anew) {
  if (all.hidden) return;
  const n = innerWidth < 900 ? 2 : innerWidth < 1240 ? 3 : 4, list = tiles.filter((_, i) => !chosen || projects[i].discipline === chosen);
  if (cols.length !== n) { colsBox.replaceChildren(...Array.from({ length: n }, () => document.createElement('ol'))); cols = [...colsBox.children].map((el) => ({ el })); }
  cols.forEach((c, k) => c.el.replaceChildren(...list.filter((_, i) => i % n === k)));
  const h = cols.map((c) => c.el.offsetHeight), most = Math.max(...h);
  cols.forEach((c, k) => { c.from = k % 2 ? 72 : 0; c.to = list.length > n ? most - h[k] : c.from; });
  allCount.textContent = list.length;
  kinds.forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat === chosen));
  drawAll();
  if (anew && !reduced) list.slice(0, 12).forEach((li, i) => li.animate([{ opacity: 0, transform: 'translate3d(0,40px,0)' }, { opacity: 1, transform: 'none' }], { duration: 620, delay: i * 32, easing: SETTLE, fill: 'backwards' }));
}
let allAsked = false;
all.addEventListener('scroll', () => { if (!allAsked) { allAsked = true; requestAnimationFrame(() => { allAsked = false; drawAll(); }); } }, { passive: true });
kinds.forEach((b) => b.addEventListener('click', () => { chosen = b.dataset.cat; all.scrollTop = 0; fillAll(true); }));
function writeLists() {
  tiles.forEach((li, i) => { $('.g-kind', li).textContent = `${cat(projects[i].discipline)}, ${projects[i].year}`; });
  cards.forEach((li, i) => { $('small', li).textContent = `${cat(selected[i].discipline)}, ${selected[i].year}`; });
}
writeLists();

// one project: its words stay on the left, its pictures go by on the right ---------
const pics = $('.s-pics'), next = $('.s-next');
let open = -1;
function writeSheet() {
  const p = projects[open], d = p.a.dataset, [kind, year] = $$('.s-meta span'), to = projects[(open + 1) % projects.length];
  kind.textContent = cat(p.discipline);
  year.textContent = p.year;
  $('#s-title').textContent = p.title;
  const text = (getLang() === 'de' && d.textDe) || d.text || t('project.soon');
  $('.s-words').replaceChildren(...text.split(/\n\s*\n/).map((s) => { const el = document.createElement('p'); el.textContent = s.trim(); return el; }));
  const a = $('.s-link'), href = p.a.getAttribute('href');
  a.hidden = !href || href === '#';
  if (a.hidden) a.removeAttribute('href'); else a.href = href;
  $('b', next).textContent = to.title;
}
function fillSheet(i) {
  open = i;
  const p = projects[i], to = projects[(i + 1) % projects.length];
  writeSheet();
  pics.replaceChildren(...[p.cover, ...p.pictures].map((src, k) => {
    if (!src) return make(`<div class="s-one"><span class="s-tile">${picture(p)}</span></div>`);
    const box = make(`<div class="${k ? '' : 's-one'}"></div>`), el = new Image();
    if (k > 1) el.loading = 'lazy';
    el.decoding = k ? 'async' : 'sync';
    el.alt = k ? '' : `${p.title}, ${t('cover')}`;
    el.src = src;
    box.append(el);
    // (every further picture comes up as it is reached)
    if (k && !reduced) { box.classList.add('is-waiting'); comes.observe(box); }
    return box;
  }));
  $('.s-peek').innerHTML = picture(to);
  sheet.scrollTop = 0;
}
const comes = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { e.target.classList.remove('is-waiting'); comes.unobserve(e.target); } }), { root: sheet, rootMargin: '0px 0px -8% 0px' });
// the picture touched is the one that opens: it goes from where it stands to its place
function fly(was) {
  if (reduced) return;
  const pic = pics.firstElementChild.firstElementChild, to = pic.getBoundingClientRect();
  if (to.width) pic.animate([{ transform: `translate3d(${was.left + was.width / 2 - to.left - to.width / 2}px,${was.top + was.height / 2 - to.top - to.height / 2}px,0) scale(${was.width / to.width})` }, { transform: 'none' }], { duration: 900, easing: SETTLE });
  [...$('.s-text').children].forEach((c, k) => c.animate([{ opacity: 0, transform: 'translate3d(0,56px,0)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: 160 + k * 70, easing: SETTLE, fill: 'backwards' }));
}
function openProject(i, from) {
  const was = ($('.g-pic, .w-pic', from) || from).getBoundingClientRect();
  sheet.hidden = false;
  fillSheet(i);
  sheet.classList.add('is-lifted');
  openLayer(sheetLayer, from);
  sheet.scrollTop = 0;
  fly(was);
  setTimeout(() => sheet.classList.remove('is-lifted'), 920);
}
function nextProject() {
  const peek = $('.s-peek').getBoundingClientRect(), seen = peek.top < innerHeight && peek.bottom > 0;
  fillSheet((open + 1) % projects.length);
  fly(seen ? peek : { left: innerWidth, top: innerHeight * 0.2, width: innerWidth * 0.3, height: innerHeight * 0.6 });
}
next.addEventListener('click', nextProject);
$('.d-next').addEventListener('click', nextProject);

// light or dark ---------------------------------------------------------------
const themeBtn = $('.d-theme');
const showTheme = () => { themeBtn.setAttribute('aria-checked', isDark()); shadeBar(); drop.paint(); };
// the other one eats its way out from the middle, as fire does through paper (burn.js)
const FRAMES = 84;
async function impulse(turn, to) {
  const { fresh, left } = burn(innerWidth, innerHeight, FRAMES, Math.max(10, Math.round(innerWidth / 130)));
  const film = (list) => [...list, list[list.length - 1]].map((clipPath) => ({ clipPath, easing: 'steps(1, end)' }));
  const how = { duration: 1500, fill: 'both' };
  if (document.startViewTransition) {
    const change = document.startViewTransition(turn);
    try {
      await change.ready;
      root.animate(film(fresh), { ...how, pseudoElement: '::view-transition-new(root)' });
      root.animate(film(left), { ...how, pseudoElement: '::view-transition-old(root)' });
    } catch (e) { /* (left out by the browser: the change itself is done) */ }
    await change.finished.catch(() => {});
  } else {
    const ground = make('<div class="burn" aria-hidden="true"></div>');
    ground.style.backgroundColor = to === 'dark' ? '#141414' : '#f2f2f2';
    document.body.append(ground);
    await ground.animate(film(fresh), how).finished;
    turn();
    await ground.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'both' }).finished;
    ground.remove();
  }
}
let turning = false;
// (the bulb is light, the moon is dark; anywhere else, it goes over to the other)
themeBtn.addEventListener('click', async (e) => {
  const now = isDark() ? 'dark' : 'light', to = e.target.closest('.t-light') ? 'light' : e.target.closest('.t-dark') ? 'dark' : isDark() ? 'light' : 'dark';
  if (turning || to === now) return;
  turning = true;
  try { localStorage.setItem('jw-theme', to); } catch (err) { /* private mode */ }
  const turn = () => { root.dataset.theme = to; showTheme(); };
  if (reduced) turn(); else await impulse(turn, to);
  turning = false;
});

// language --------------------------------------------------------------------
$$('.d-lang button').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
function words() {
  $$('.d-lang button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === getLang()));
  prev.setAttribute('aria-label', t('card.prev')); nextCard.setAttribute('aria-label', t('project.next'));
}
onLang(() => {
  words();
  writeWords();
  writeLists();
  if (open >= 0) writeSheet();
  if (layers.includes(allLayer)) document.title = `${t('projects.all')}, Jacob Weissenbäck`;
  layout();
});
words();
showTheme();

// in: as soon as the first screen is there ------------------------------------
layout();
onFrame();
new ResizeObserver(() => { const h = root.scrollHeight; if (h !== at.page) layout(); }).observe(main);
if (straight) openLayer(allLayer);
Promise.race([Promise.allSettled([document.fonts.load('700 40px Archivo'), document.fonts.ready, face.decode(), ...cardPics.slice(0, 4).map((img) => img.decode?.())]), new Promise((r) => setTimeout(r, 4000))]).then(() => {
  layout();
  // (what has to be prepared before it can be drawn for the first time, pictures, glass,
  // the drum, is drawn once behind the loader, not during the first scroll)
  const once = make('<div class="once" aria-hidden="true" inert></div>');
  once.append(...[workStage, aboutStage, jack].map((el) => { const c = el.cloneNode(true); c.style.cssText = ''; return c; }));
  $$('[id]', once).forEach((el) => el.removeAttribute('id'));
  document.body.append(once);
  return new Promise((r) => setTimeout(r, 240)).then(() => once.remove());
}).then(() => {
  root.classList.remove('is-loading');
  root.classList.add('is-in');
  dock.classList.remove('is-away');
  drop.start();
  onFrame();
  setTimeout(() => $('.loader')?.remove(), 1000);
});
