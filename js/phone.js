// The page on a phone: a version of its own, light where the large one is dark.
// It is black and white; the only colours are those of the projects' pictures.
//   hero      the name, and liquid glass that bends its letters and can be pulled about with the
//             finger (drop.js). Scrolled on, it goes up and fades, and who I am,
//             comes after it in the same movement; the glass turns
//             into my picture, and the text comes line by line
//   work      the selected projects, a row of cards with the next one in sight
//   about     what I do and what I love: the names stand round a drum, as in the
//             index of the large version; the page turns it, and the picture beside
//             it is that of the name on the line
//   contact   one button, three links, and the small print in the calm sea the page ends in
//             (water.js)
//   projects  a page of its own (#projects): every project, in two columns
//   cv        another one (#cv): the steps of my curriculum vitae, each opens on a
//             sheet of glass, and all of it as a PDF (cv.js)
// All of it in light and in dark (data-theme on the root, chosen in the menu).
// The dock at the lower edge is the one control: it opens into the menu (and
// stays open until it is closed), and over a project it becomes that project's.
// The page scrolls as the phone itself scrolls. What moves is moved by transform
// and opacity, by one function a frame (onFrame). The words, the projects and
// the links are those of index.html.
import { makeDrop, NAME } from './drop.js';
import { makeWater } from './water.js';
import { burn } from './burn.js';
import { CV, said as word, span, lasted, since } from './cv.js';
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
const EASE = 'cubic-bezier(.2,.8,.2,1)';
// light or dark: set by the head of index.html, as chosen before or as the phone is
const isDark = () => root.dataset.theme === 'dark';


// what index.html holds -------------------------------------------------------
const projects = $$('.work-list .win').map((a) => {
  const cover = $('img', a).getAttribute('src'), [discipline, year] = $$('p span', a).map((s) => s.textContent);
  return {
    a, title: $('h3', a).textContent, discipline, year,
    selected: a.hasAttribute('data-selected'), ongoing: a.hasAttribute('data-ongoing'),
    // (none: a tile with its first letter)
    cover: /placeholder\.png$/.test(cover) ? '' : cover,
    pictures: (a.dataset.pictures || '').split(/\s+/).filter(Boolean),
  };
});
const selected = projects.filter((p) => p.selected);
// (a project that goes on: "2025 – now"; the year may be missing)
const yearOf = (p) => (p.year && p.ongoing ? `${p.year}\u00a0–\u2060\u00a0${t('cv.today')}` : p.year), metaOf = (p) => [cat(p.discipline), yearOf(p)].filter(Boolean).join(', ');
const mail = $('.foot-mail').href;
const profiles = $$('.foot-links a').map((a) => ({ href: a.href, name: a.textContent.trim() }));
const kinds = $$('.archive-filter button').map((b) => b.cloneNode(true));
const rights = $('.foot-meta p').textContent;
const outside = profiles.map((p) => `<a href="${p.href}" target="_blank" rel="noopener">${p.name}<i class="ar ar-up" aria-hidden="true"></i></a>`).join('');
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
  <div class="h-me"><div class="h-jack"><img src="img/jacob.webp" alt="Jacob Weissenbäck"></div><h2 data-i18n="nav.me"></h2><p class="h-say"></p></div>
</div></section>
<section class="w" id="work" aria-labelledby="work-title">
  <div class="w-head"><h2 class="big rise" id="work-title" data-rise="work.title"></h2><p class="w-count" aria-hidden="true"><b>1</b>/${selected.length}</p></div>
  <ol class="w-strip">${selected.map((p) => `<li><button type="button" data-project="${projects.indexOf(p)}"><span class="w-pic">${picture(p, false)}</span><span class="w-cap glass"><span><b>${p.title}</b><small></small></span><i class="ar" aria-hidden="true"></i></span></button></li>`).join('')}</ol>
  <div class="w-steer"><button class="w-prev" type="button"><i class="ar ar-back" aria-hidden="true"></i></button><a class="w-all" href="#projects">${said('projects.all')}<b>${projects.length}</b></a><button class="w-next" type="button"><i class="ar" aria-hidden="true"></i></button></div>
</section>
<section class="a" id="about" aria-labelledby="about-title">
  <h2 class="sr" id="about-title" data-i18n="whatido"></h2>
  <div class="a-way"><div class="a-stage">
    <div class="a-band" aria-hidden="true"><div class="a-track">${`<p>${[6, 7, 8].map((k) => `<span data-i18n="band.${k}"></span><i></i>`).join('')}</p>`.repeat(4)}</div></div>
    <div class="a-drum"><ol>${loves.map(([key], i) => `<li><button type="button" data-love="${i}" data-i18n="${key}"></button></li>`).join('')}</ol></div>
    <div class="a-pic" aria-hidden="true">${loves.map(() => '<img alt="" decoding="async">').join('')}</div>
  </div></div>
</section>
</main>`);
const foot = make(`<footer class="c" id="contact">
  <h2 class="c-title rise" data-rise="hello.title"></h2>
  <a class="c-write" href="${mail}">${said('hello.write')}<i class="ar" aria-hidden="true"></i></a>
  <div class="c-links">${outside}</div>
  <div class="c-water"><svg><path class="w-row"/><path class="w-row"/><path class="w-row"/><path id="c-arc" fill="none"/><text text-anchor="middle"><textPath href="#c-arc" startOffset="50%">${rights}<tspan dx="1em"><a href="legal.html#imprint" data-i18n="imprint"></a></tspan><tspan dx="1em"><a href="legal.html#privacy" data-i18n="privacy"></a></tspan></textPath></text></svg></div>
</footer>`);
const all = make(`<div class="g" role="dialog" aria-modal="true" aria-labelledby="all-title" hidden>
  <button class="g-back glass" type="button"><i class="ar ar-back" aria-hidden="true"></i>${said('room.back')}</button>
  <div class="g-head"><h1 class="big" id="all-title" data-i18n="projects.all"></h1><p class="w-count"><b></b></p></div>
  <div class="g-filter"><div class="g-kinds" role="group"></div>
  </div>
  <div class="g-cols"><ol></ol><ol></ol></div>
</div>`);
const vita = make(`<div class="g v" role="dialog" aria-modal="true" aria-labelledby="v-title" hidden>
  <button class="g-back glass" type="button"><i class="ar ar-back" aria-hidden="true"></i>${said('room.back')}</button>
  <div class="g-head"><h1 class="big" id="v-title">CV</h1><a class="c-write v-save" download>${said('cv.save')}<i class="ar ar-down" aria-hidden="true"></i></a></div>
  <div class="v-list"></div>
</div>`);
const sheet = make(`<div class="s" role="dialog" aria-labelledby="s-title" hidden>
  <div class="s-pics" tabindex="0"></div>
  <div class="s-text"><h2 id="s-title"></h2><p class="s-meta"><span></span><span></span></p><div class="s-words"></div>
    <a class="c-write s-link" target="_blank" rel="noopener" hidden>${said('room.view')}<i class="ar ar-up" aria-hidden="true"></i></a></div>
  <button class="s-next" type="button"><span class="s-peek" aria-hidden="true"></span><span class="s-to">${said('project.next')}<b></b></span></button>
</div>`);
const job = make('<div class="j" role="dialog" aria-modal="true" aria-labelledby="j-title" hidden><div class="j-dim"></div><div class="j-box"></div></div>');
const dock = make(`<div class="d glass is-away">
  <div class="d-more" id="more" hidden>
    <div class="d-set"><span class="d-lang" role="group" aria-label="Language / Sprache"><button type="button" data-lang="en" lang="en" aria-label="English">EN</button><button type="button" data-lang="de" lang="de" aria-label="Deutsch">DE</button></span>
      <button class="d-theme" type="button" role="switch" data-i18n-aria="dark"><svg class="t-light" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17.5c0-2.2-3-3.6-3-7.5a6 6 0 0 1 12 0c0 3.900-3 5.300-3 7.500ZM9.500 21h5"/></svg><i aria-hidden="true"></i><svg class="t-dark" viewBox="0 0 24 24" aria-hidden="true"><path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10Z"/></svg></button></div>
    <div class="d-out">${outside}</div>
  </div>
  <nav class="d-row d-main" aria-label="Menu"><i class="d-pill" aria-hidden="true"></i>
    <a href="#me" data-i18n="nav.me"></a><a href="#contact" data-i18n="nav.contact"></a><a href="#projects" data-i18n="nav.projects"></a><a href="#cv">CV</a>
    <button class="d-btn" type="button" aria-expanded="false" aria-controls="more"><i aria-hidden="true"></i></button></nav>
  <div class="d-row d-sheet" inert><button class="d-close" type="button"><i aria-hidden="true"></i>${said('close')}</button><p aria-hidden="true"></p></div>
</div>`);
for (const el of [...document.body.children]) if (!el.matches('.skip, .loader, script')) el.remove();
document.getElementById('wait')?.remove();
document.body.append(main, foot, all, vita, sheet, dock, job);
$('.skip').href = '#work';

// titles whose letters rise one by one, and the sentence, word by word --------
const riseEls = $$('.rise');
const say = $('.h-say');
function writeWords() {
  riseEls.forEach((el) => {
    const s = t(el.dataset.rise);
    el.setAttribute('aria-label', s);
    el.innerHTML = s.split(' ').map((w) => `<span aria-hidden="true">${[...w].map((c) => `<i>${c}</i>`).join('')}</span>`).join(' ');
    el._letters = $$('i', el);
  });
  // ({kind|words}: the words that count; they are in letters, so that they can hop)
  const text = t('me.text'), one = (w) => `<i class="is-marked">${[...w].map((c) => `<b>${c}</b>`).join('')}</i>`;
  const parts = text.match(/\{[^}]+\}\S*|\S+/g).flatMap((w) => { const m = w.match(/^\{\w+\|([^}]+)\}(.*)$/); return m ? m[1].split(' ').map((v, i, all) => one(i === all.length - 1 ? v + m[2] : v)) : [`<i>${w}</i>`]; });
  say.innerHTML = `<span class="sr">${text.replace(/\{\w+\|([^}]+)\}/g, '$1')}</span>${parts.map((w) => w.replace('<i', '<i aria-hidden="true"')).join(' ')}`;
}
applyLang();
writeWords();

// what moves, each value written only when it has changed ---------------------
const put = (el, transform, opacity = 1) => {
  if (el._t !== transform) { el._t = transform; el.style.transform = transform; }
  const o = opacity.toFixed(3);
  if (el._o !== o) { el._o = o; el.style.opacity = o; el.style.visibility = o === '0.000' ? 'hidden' : ''; }
};
const move = (x, y, s = 1) => `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${s.toFixed(4)})`;
const topOf = (el) => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; };

const hero = $('.h'), stage = $('.h-stage'), role = $('.h-role'), name = $('.h-name'), me = $('.h-me h2'), jack = $('.h-jack'), who = $('.h-me');
const work = $('.w'), strip = $('.w-strip'), cards = $$('.w-strip li');
const about = $('.a'), track = $('.a-track'), way = $('.a-way'), drumBox = $('.a-drum'), names = $$('.a-drum li'), print = $('.a-pic'), prints = $$('.a-pic img');
let vh = 0, at = {}, lines = [];

// lines set exactly as wide as their place
function fit(el, width, most = Infinity) {
  el.style.fontSize = '100px';
  const w = el.getBoundingClientRect().width;
  el.style.fontSize = `${Math.min(most, 100 * width / w).toFixed(2)}px`;
}
function measure() {
  vh = stage.clientHeight;
  const words = $$('.c-title > span');
  // (as wide as the screen, whatever its width)
  fit(me, $('.h-me').clientWidth - parseFloat(getComputedStyle($('.h-me')).paddingRight), vh * 0.15);
  fit(words[0], (foot.clientWidth - 40) * 1.035);
  at = { way: hero.offsetHeight - 2 * vh, work: topOf(work), about: topOf(about), end: topOf(foot), page: root.scrollHeight };
  // (always the same speed, whatever the length of the words)
  track.style.animationDuration = `${($('p', track).offsetWidth / 62).toFixed(2)}s`;
  measureDrum();
  water.resize();
  drop.resize();
  at.rise = riseEls.map(topOf);
  // (the text about me, line by line)
  lines = [];
  let top = -99;
  $$('i', say).forEach((w) => { if (w.offsetTop > top + 4) { top = w.offsetTop; lines.push([]); } lines[lines.length - 1].push(w); });
  step = Math.max(1, cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : 1);
  drawnAtX = -1;
}

// hero: one movement, all of it by the finger and nothing by the clock. The name goes up as
// fast as the page and fades; who I am comes after it, at first just as fast, then slower
// and slower until it stands. Then the finger brings the text, one line after the other, and
// after the last one the work comes over it
const drop = makeDrop(stage, $('.h-drop'), name, role, jack, { reduced, before: () => drawHero(Math.max(0, scrollY)), isDark: () => isDark(), seen: () => scrollY < at.way + vh * 0.5 && !layers.length });
const water = makeWater($('.c-water'), { reduced, seen: () => scrollY > at.end - vh && !layers.length });
let wasY = Math.max(0, scrollY);
const FROM = 0.25, COME = 0.4, SEEN = 0.34, TEXT = [0.34, 0.9], face = $('img', jack);
function drawHero(y) {
  if (y > at.way + 2 * vh) return;
  const p = clamp(y / at.way), s = y / vh, up = -Math.min(y, vh), ink = 1 - smooth(0.17, 0.36, s);
  put(name, move(0, up), ink);
  const f = clamp((p - 0.05) / 0.17);
  put(role, move(0, -40 * f), 1 - f);
  // (over COME of a screen; half of that is the way it makes: so it starts at the page's speed)
  const left = 1 - clamp((s - FROM) / COME);
  const far = left * left * COME / 2 * vh, near = 1 + left * left * 0.14, turn = clamp((s - 0.05) / 0.45), to = smooth(0, 1, turn);
  put(who, reduced ? 'none' : `translate3d(0,${far.toFixed(1)}px,0)`, smooth(FROM, FROM + 0.17, s));
  put(face, reduced ? 'none' : `scale(${near.toFixed(4)})`);
  put(jack, 'none', drop.turns() && to < 1 ? 0 : 1);
  drop.scroll(up, y - wasY, -40 * f, 1 - f, ink, [to, smooth(0.15, 0.34, s)], [far, near]);
  wasY = y;
  // (three lines at a time are on their way)
  const each = (TEXT[1] - TEXT[0]) / (lines.length + 2);
  lines.forEach((line, i) => { const k = smooth(0, 3, (s - TEXT[0]) / each - i); line.forEach((w) => put(w, reduced ? 'none' : `translate3d(0,${((1 - k) * 18).toFixed(1)}px,0)`, k)); });
  who.classList.toggle('is-here', s > SEEN);
}

// touched, letters hop, those beside them too
const near = (list, x) => list.reduce((best, el, i) => { const r = el.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - x); return d < best[1] ? [i, d] : best; }, [0, Infinity])[0];
if (!reduced) {
  document.addEventListener('pointerdown', (e) => {
    const line = e.target.closest('.c-title > span, .h-say .is-marked');
    if (!line) return;
    line.style.overflow = 'visible';
    const letters = $$('i, b', line), k = near(letters, e.clientX);
    letters.forEach((el, i) => { const d = Math.abs(i - k), h = 0.2 * Math.exp(-d * 0.8); if (h > 0.01) el.animate([{ translate: '0 0', scale: '1 1' }, { translate: '0 0', scale: `1 ${1 - h * 0.8}` }, { translate: `0 ${-h}em`, scale: `1 ${1 + h * 0.6}` }, { translate: '0 0', scale: `1 ${1 - h * 0.3}` }, { translate: '0 0', scale: '1 1' }], { duration: 620, delay: d * 38, easing: 'ease-in-out' }); });
  });
}

// titles: the letters come up out of their line
function drawRise(y) {
  riseEls.forEach((el, k) => {
    const d = (at.rise[k] - y) / vh;
    if (d > 1.1 || d < -0.4) return;
    const p = reduced ? 1 : clamp((1 - d) / 0.42), n = el._letters.length;
    el._letters.forEach((l, i) => { const f = smooth(0, 1, (p - (i / n) * 0.55) / 0.45); put(l, `translate3d(0,${((1 - f) * 105).toFixed(1)}%,0)`); });
  });
}

// the selected projects: a row the phone itself scrolls, with the next card always
// in sight, and two arrows for those who do not swipe ---------------------------
let step = 1, drawnAtX = -1, card = -1;
const workNow = $('.w-count b', work), prev = $('.w-prev'), nextCard = $('.w-next'), cardPics = cards.map((li) => $('.w-pic', li).firstElementChild);
function drawCards() {
  const here = clamp(strip.scrollLeft / step, 0, cards.length - 1);
  if (here === drawnAtX) return;
  drawnAtX = here;
  cards.forEach((li, i) => {
    const d = clamp(i - here, -1.5, 1.5);
    if (Math.abs(i - here) > 2.5 && li._t) return;
    put(li, reduced ? 'none' : `scale(${(1 - Math.min(1, Math.abs(d)) * 0.07).toFixed(4)})`);
    put(cardPics[i], reduced ? 'none' : move(-d * step * 0.09, 0));
  });
  const now = Math.round(here);
  if (now === card) return;
  card = now;
  workNow.textContent = now + 1;
  prev.disabled = now === 0;
  nextCard.disabled = now === cards.length - 1;
  shadeBar();
}
let cardsAsked = false;
strip.addEventListener('scroll', () => { if (!cardsAsked) { cardsAsked = true; requestAnimationFrame(() => { cardsAsked = false; drawCards(); }); } }, { passive: true });
const toCard = (i) => strip.scrollTo({ left: i * step, behavior: reduced ? 'instant' : 'smooth' });
prev.addEventListener('click', () => toCard(card - 1));
nextCard.addEventListener('click', () => toCard(card + 1));
// what I do and love: the names round a drum. The page turns it, as evenly as it is
// scrolled, from the first name to the last; there it ends ------------------------
const STEP = 15 * Math.PI / 180, drum = { R: 200, len: 1, pos: -1, on: -1 };
function measureDrum() {
  const h = drumBox.clientHeight, list = $('ol', drumBox), room = print.offsetLeft - drumBox.offsetLeft - 14;
  drum.R = h * 0.47;
  const lh = drum.R * Math.sin(STEP);
  list.style.fontSize = '100px';
  const longest = Math.max(...names.map((li) => li.offsetWidth));
  list.style.fontSize = `${Math.min(lh * 0.86, 100 * room / longest).toFixed(1)}px`;
  list.style.setProperty('--lh', `${lh.toFixed(1)}px`);
  drum.len = way.offsetHeight - 1.03 * vh;
  drum.pos = -1;
}
function drawDrum(y) {
  if (drum.pos >= 0 && (y + vh < at.about || y > at.end)) return;
  const pos = clamp((y - at.about) / drum.len) * (names.length - 1);
  if (pos === drum.pos) return;
  drum.pos = pos;
  names.forEach((li, i) => {
    const d = i - pos, a = d * STEP, near = Math.max(0, 1 - Math.abs(d));
    put(li, `translate3d(0,${(Math.sin(a) * drum.R).toFixed(1)}px,${((Math.cos(a) - 1) * drum.R).toFixed(1)}px) rotateX(${(-a).toFixed(4)}rad)`, Math.max(near, 0.34 * clamp((5.4 - Math.abs(d)) / 2.6)));
  });
  const on = Math.round(pos);
  if (on === drum.on) return;
  [names, prints].forEach((list) => { list[drum.on]?.classList.remove('is-on'); list[on].classList.add('is-on'); });
  drum.on = on;
}
// (all of them fetched before the drum is reached)
new IntersectionObserver(([e], seen) => {
  if (!e.isIntersecting) return;
  seen.disconnect();
  loves.forEach(([, file], i) => { prints[i].src = `img/loves/${file}.webp`; });
}, { rootMargin: '120% 0px' }).observe(about);
// (a name touched comes to the line)
drumBox.addEventListener('click', (e) => { const b = e.target.closest('[data-love]'); if (b) scrollTo({ top: at.about + drum.len * b.dataset.love / (names.length - 1), behavior: reduced ? 'instant' : 'smooth' }); });

// scrolling: at most one look a frame -----------------------------------------
let asked = false, part = '';
const ways = $$('.d-main a', dock), pill = $('.d-pill', dock);
function onFrame() {
  asked = false;
  const y = Math.max(0, scrollY);
  drawHero(y);
  water.wake();
  drawRise(y);
  drawDrum(y);
  const mid = y + vh * 0.5, is = y > at.page - vh * 1.4 && mid > at.end ? 'contact' : mid > at.about ? 'about' : mid > at.work ? 'work' : y > vh * SEEN ? 'me' : 'top';
  if (is !== part) { part = is; mark(); shadeBar(); }
}
const ask = () => { if (!asked) { asked = true; requestAnimationFrame(onFrame); } };
addEventListener('scroll', ask, { passive: true });
function layout() { measure(); drawCards(); placeDock(); ask(); }
let width = innerWidth;
addEventListener('resize', () => {
  drop.resize();
  // (the browser's bar coming and going changes only the height)
  if (innerWidth === width) return;
  width = innerWidth;
  const k = card;
  layout();
  strip.scrollTo({ left: k * step, behavior: 'instant' });
  if (!all.hidden) drawAll();
});
// the browser's own bar takes the colour of what is under it
const ground = () => (isDark() ? '#141414' : '#f2f2f2');
const themeEl = $('meta[name="theme-color"]');
function shadeBar() {
  const c = layers.length ? (isDark() ? '#1e1e1e' : '#ffffff') : { top: ground(), me: ground(), work: isDark() ? '#1e1e1e' : '#ffffff', about: isDark() ? '#0a0a0a' : '#151515', contact: isDark() ? '#1e1e1e' : '#ffffff' }[part];
  if (c && themeEl.content !== c) themeEl.content = c;
}

// layers over the page: all projects, one project. Each is a step of the
// browser's history, so the phone's own way back closes it ----------------------
const layers = [], pageTitle = document.title;
const allLayer = { el: all, page: 'projects', opened() { drawAll(); $('.g-back', all).focus({ preventScroll: true }); } };
const vitaLayer = { el: vita, page: 'cv', opened() { $('.g-back', vita).focus({ preventScroll: true }); } };
const jobLayer = { el: job, opened() { $('.j-close', job).focus({ preventScroll: true }); } };
const pages = { projects: allLayer, cv: vitaLayer }, nameOf = { projects: () => t('projects.all'), cv: () => 'CV' };
const nameTab = () => { const id = layers[0]?.page; document.title = id ? `${nameOf[id]()}, Jacob Weissenbäck` : pageTitle; };
const sheetLayer = { el: sheet, opened() { $('.d-close').focus({ preventScroll: true }); } };
function cover() {
  const n = layers.length, project = layers.includes(sheetLayer);
  root.classList.toggle('is-covered', n > 0);
  main.inert = foot.inert = n > 0;
  layers.forEach((l, i) => { l.el.inert = i < n - 1; });
  dock.inert = layers.includes(jobLayer);
  $('.d-main').inert = project;
  $('.d-sheet').inert = !project;
  dock.classList.toggle('is-sheet', project);
  nameTab();
  more(false);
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
  setTimeout(() => { if (!layers.includes(l)) l.el.hidden = true; }, reduced ? 0 : 560);
  cover();
  drop.wake();
  water.wake();
  l.from?.focus?.({ preventScroll: true });
}
// (from one page straight to the other: the new one comes in over the old one, and the way
// back still leads home)
function swapPage(l, from) {
  const old = layers.pop();
  old.el.inert = true;
  old.el.style.zIndex = '';
  l.el.style.zIndex = 31;
  openLayer(l, from, false);
  history.replaceState({ jw: 1, page: l.page }, '', `#${l.page}`);
  setTimeout(() => {
    l.el.style.zIndex = '';
    if (!layers.includes(old)) { old.el.classList.remove('is-open'); old.el.hidden = true; }
  }, reduced ? 0 : 560);
}
let after = null;   // what happens once the way back has been taken
function closeLayer(then, everything = false) {
  if (!layers.length) return;
  after = then || null;
  history.go(everything ? -layers.length : -1);
}
addEventListener('popstate', (e) => {
  const depth = e.state?.jw || 0;
  while (layers.length > depth) hide(layers.pop());
  // (forward again to one of the pages)
  if (pages[e.state?.page] && !layers.length) openLayer(pages[e.state.page], null, false);
  const f = after;
  after = null;
  // (after the browser has put the page back where it was)
  if (f) requestAnimationFrame(() => requestAnimationFrame(f));
});
// (opened or reloaded with its address, that page is there; the way back from it
// leads to this one)
const straight = pages[location.hash.slice(1)];
if (history.state?.jw || straight) history.replaceState(null, '', location.pathname + location.search);
addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (moreOpen) more(false); else closeLayer(); } });
$$('.g-back').forEach((b) => b.addEventListener('click', () => closeLayer()));
$('.d-close').addEventListener('click', () => closeLayer());

// the sections: a long way is not scrolled through, it is gone at once
function goTo(id) {
  const y = { top: 0, me: at.way, work: at.work, contact: at.page }[id];
  if (y === undefined) return;
  scrollTo({ top: y, behavior: reduced || Math.abs(y - scrollY) > vh * 2.5 ? 'instant' : 'smooth' });
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-project]');
  if (b) { openProject(+b.dataset.project, b); return; }
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault();
  more(false);
  const id = a.getAttribute('href').slice(1);
  const page = pages[id];
  if (page) { if (layers[0] === page) page.el.scrollTo({ top: 0, behavior: 'smooth' }); else if (layers.length) swapPage(page, a); else openLayer(page, a); return; }
  if (layers.length) closeLayer(() => goTo(id), true); else goTo(id);
});

// the dock --------------------------------------------------------------------
let moreOpen = false;
const moreEl = $('.d-more', dock), moreBtn = $('.d-btn', dock), rowMain = $('.d-main', dock), rowSheet = $('.d-sheet', dock);
// (its size goes over from one of its forms to the other)
function placeDock() {
  const row = layers.includes(sheetLayer) ? rowSheet : rowMain;
  root.style.setProperty('--dock', `${rowMain.offsetWidth}px`);
  dock.style.width = `${row.offsetWidth}px`;
  dock.style.height = `${row.offsetHeight + (moreOpen ? moreEl.offsetHeight : 0)}px`;
}
function mark() {
  const id = layers[0]?.page ?? part, on = ways.find((a) => a.getAttribute('href') === `#${id}`);
  ways.forEach((a) => { if (a === on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  pill.style.opacity = on ? 1 : 0;
  if (on) { pill.style.transform = `translate3d(${on.offsetLeft}px,0,0)`; pill.style.width = `${on.offsetWidth}px`; }
}
function more(to) {
  if (to === moreOpen) return;
  moreOpen = to;
  // (it has to have been there once, unseen, or it would be in its place at once)
  if (to) { moreEl.hidden = false; void moreEl.offsetWidth; } else setTimeout(() => { if (!moreOpen) moreEl.hidden = true; }, reduced ? 0 : 540);
  dock.classList.toggle('is-more', to);
  moreBtn.setAttribute('aria-expanded', to);
  moreBtn.setAttribute('aria-label', t(to ? 'close' : 'menu'));
  placeDock();
}
moreBtn.addEventListener('click', () => more(!moreOpen));

// all projects: two columns; the right one starts lower and both end together ---
const kindsBox = $('.g-kinds'), cols = $$('.g-cols ol'), allCount = $('.w-count b', all);
kindsBox.append(...kinds);
applyLang(kindsBox);
const tiles = projects.map((p, i) => make(`<li><button type="button" data-project="${i}"><span class="g-pic">${picture(p)}</span><b>${p.title}</b><span class="g-kind"></span></button></li>`));
let chosen = '';
function drawAll() {
  if (all.hidden) return;
  const p = clamp(all.scrollTop / Math.max(1, all.scrollHeight - all.clientHeight));
  put(cols[1], reduced ? 'none' : move(0, mixed(44, cols[0].offsetHeight - cols[1].offsetHeight, p)));
}
let allAsked = false;
all.addEventListener('scroll', () => { if (!allAsked) { allAsked = true; requestAnimationFrame(() => { allAsked = false; drawAll(); }); } }, { passive: true });
function filter(anew) {
  const list = tiles.filter((_, i) => !chosen || projects[i].discipline === chosen);
  cols.forEach((c, k) => c.replaceChildren(...list.filter((_, i) => i % 2 === k)));
  allCount.textContent = list.length;
  kinds.forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat === chosen));
  if (!anew) return;
  all.scrollTop = 0;
  drawAll();
  if (!reduced) list.slice(0, 8).forEach((li, i) => li.animate([{ opacity: 0, transform: 'translate3d(0,26px,0) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: i * 35, easing: EASE, fill: 'backwards' }));
}
kinds.forEach((b) => b.addEventListener('click', () => { chosen = b.dataset.cat; filter(true); }));
function writeLists() {
  tiles.forEach((li, i) => { $('.g-kind', li).textContent = metaOf(projects[i]); });
  cards.forEach((li, i) => { $('small', li).textContent = metaOf(selected[i]); });
}
writeLists();
filter();

// my curriculum vitae: a step opens what I did there, on a sheet of glass over the page ----
// (a line may end after the dates, not within them)
const whenOf = (e) => [span(e, getLang(), t), lasted(e, t)].filter(Boolean).map((x) => `<span>${x}</span>`).join(', ');
const steps = $('.v-list'), jobBox = $('.j-box', job);
function writeVita() {
  const lang = getLang();
  $('.v-save').href = `cv/CV-Jacob-Weissenbaeck-${lang}.pdf`;
  steps.innerHTML = CV.map((c, i) => `<section class="${c.apart ? 'is-apart' : c.study ? 'is-study' : ''}"><header><h2>${word(c.at, lang)}</h2><p>${since(c, lang, t)}</p></header>
    ${c.steps.map((e, k) => `<article${e === CV[0].steps[0] ? ' class="is-now"' : ''}><h3><button type="button" aria-haspopup="dialog" data-job="${i} ${k}">${word(e.role, lang)}<i class="v-plus" aria-hidden="true"></i></button></h3>${e.sub ? `<p>${word(e.sub, lang)}</p>` : ''}<p>${c.study ? word(e.grade, lang) : whenOf(e)}</p></article>`).join('')}</section>`).join('');
}
writeVita();
function openJob(b) {
  const [i, k] = b.dataset.job.split(' ').map(Number), lang = getLang(), c = CV[i], e = c.steps[k], from = b.closest('article').getBoundingClientRect();
  jobBox.innerHTML = `<p class="j-at">${word(c.at, lang)}</p>
    <h2 id="j-title">${word(e.role, lang)}</h2>${e.sub ? `<p class="j-sub">${word(e.sub, lang)}</p>` : ''}${c.study || c.apart ? '' : `<p class="j-when">${whenOf(e)}</p>`}
    ${e.text ? `<ul>${word(e.text, lang).map((s) => `<li>${s}</li>`).join('')}</ul>` : ''}<button class="j-close" type="button" aria-label="${t('close')}"><i aria-hidden="true"></i></button>`;
  // (it comes from the side of the line that was touched, and goes back there)
  job.style.setProperty('--from', `${(clamp((from.top + from.height / 2 - innerHeight / 2) * 0.2, -60, 60)).toFixed(0)}px`);
  openLayer(jobLayer, b);
  jobBox.scrollTop = 0;
}
steps.addEventListener('click', (e) => { const b = $('button', e.target.closest('article') || job); if (b && e.target.closest('article')) openJob(b); });
job.addEventListener('click', (e) => { if (e.target.closest('.j-close') || !e.target.closest('.j-box')) closeLayer(); });

// one project: its pictures, swiped through, its words, and the next one -------
const pics = $('.s-pics'), count = $('.d-sheet p'), next = $('.s-next');
let open = -1;
function writeSheet() {
  const p = projects[open], d = p.a.dataset, [kind, year] = $$('.s-meta span'), to = projects[(open + 1) % projects.length];
  kind.textContent = cat(p.discipline);
  year.textContent = yearOf(p);
  $('#s-title').textContent = p.title;
  const text = (getLang() === 'de' && d.textDe) || d.text || t('project.soon');
  $('.s-words').replaceChildren(...text.split(/\n\s*\n/).map((s) => { const el = document.createElement('p'); el.textContent = s.trim(); return el; }));
  const a = $('.s-link'), href = p.a.getAttribute('href');
  a.hidden = !href || href === '#';
  if (a.hidden) a.removeAttribute('href'); else a.href = href;
  $('b', next).textContent = to.title;
}
const counting = () => {
  const n = pics.children.length, k = clamp(Math.round(pics.scrollLeft / Math.max(1, pics.clientWidth)), 0, n - 1), s = `${k + 1} / ${n}`;
  if (count.textContent !== s) count.textContent = s;
};
pics.addEventListener('scroll', counting, { passive: true });
function fillSheet(i) {
  open = i;
  const p = projects[i], to = projects[(i + 1) % projects.length];
  writeSheet();
  pics.replaceChildren(...[p.cover, ...p.pictures].map((src, k) => {
    const box = make('<div></div>');
    if (!src) { box.append(make(`<span class="s-tile">${picture(p)}</span>`)); return box; }
    const el = new Image();
    // (only the first two at once, the others as they come near)
    if (k > 1) el.loading = 'lazy';
    el.decoding = k ? 'async' : 'sync';
    el.alt = k ? '' : `${p.title}, ${t('cover')}`;
    el.src = src;
    box.append(el);
    return box;
  }));
  $('.s-peek').innerHTML = picture(to);
  shadeBar();
}
function openProject(i, from) {
  // the picture touched is the one that opens: it goes from where it stands to
  // its place in the project
  const el = from.querySelector('.g-pic, .w-pic') || from, was = el.getBoundingClientRect();
  fillSheet(i);
  sheet.classList.add('is-lifted');
  openLayer(sheetLayer, from);
  sheet.scrollTop = 0;
  pics.scrollTo({ left: 0, behavior: 'instant' });
  counting();
  placeDock();
  if (!reduced) {
    const pic = pics.firstElementChild.firstElementChild, to = pic.getBoundingClientRect();
    if (to.width) pic.animate([{ transform: `translate3d(${was.left + was.width / 2 - to.left - to.width / 2}px,${was.top + was.height / 2 - to.top - to.height / 2}px,0) scale(${was.width / to.width})` }, { transform: 'none' }], { duration: 640, easing: 'cubic-bezier(.3,.9,.2,1)' });
    [...$('.s-text').children].forEach((c, k) => c.animate([{ opacity: 0, transform: 'translate3d(0,44px,0)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 140 + k * 60, easing: EASE, fill: 'backwards' }));
  }
  setTimeout(() => sheet.classList.remove('is-lifted'), 660);
}
next.addEventListener('click', () => {
  const peek = $('.s-peek').getBoundingClientRect();
  fillSheet((open + 1) % projects.length);
  sheet.scrollTop = 0;
  pics.scrollTo({ left: 0, behavior: 'instant' });
  counting();
  if (reduced) return;
  const pic = pics.firstElementChild.firstElementChild, to = pic.getBoundingClientRect();
  if (to.width) pic.animate([{ transform: `translate3d(${peek.left + peek.width / 2 - to.left - to.width / 2}px,${peek.top + peek.height / 2 - to.top - to.height / 2}px,0) scale(${peek.width / to.width})` }, { transform: 'none' }], { duration: 640, easing: 'cubic-bezier(.3,.9,.2,1)' });
  $('.s-text').animate([{ opacity: 0, transform: 'translate3d(0,60px,0)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 100, easing: EASE, fill: 'backwards' });
});

// light or dark ---------------------------------------------------------------
const themeBtn = $('.d-theme');
const showTheme = () => {
  themeBtn.setAttribute('aria-checked', isDark());
  shadeBar();
  drop.paint();
};
// the other one eats its way out from the middle, as fire does through paper: uneven,
// here faster, there slower, with a grey edge (burn.js)
const BURN = 1500, FRAMES = 84;
async function impulse(turn, to) {
  const { fresh, left } = burn(innerWidth, innerHeight, FRAMES);
  // (every frame an outline of its own: one after the other, nothing in between)
  const film = (list) => [...list, list[list.length - 1]].map((clipPath) => ({ clipPath, easing: 'steps(1, end)' }));
  const how = { duration: BURN, fill: 'both' };
  if (document.startViewTransition) {
    const go = document.startViewTransition(turn);
    try {
      await go.ready;
      root.animate(film(fresh), { ...how, pseudoElement: '::view-transition-new(root)' });
      root.animate(film(left), { ...how, pseudoElement: '::view-transition-old(root)' });
    } catch (e) { /* (left out by the browser: the change itself is done) */ }
    await go.finished.catch(() => {});
  } else {
    // (a browser that cannot show both at once: the plain ground, and the page under it)
    const sheet = make('<div class="burn" aria-hidden="true"></div>');
    sheet.style.backgroundColor = to === 'dark' ? '#141414' : '#f2f2f2';
    document.body.append(sheet);
    await sheet.animate(film(fresh), how).finished;
    turn();
    await sheet.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'both' }).finished;
    sheet.remove();
  }
}
let turning = false;
// (the bulb is light, the moon is dark; anywhere else, it goes over to the other)
themeBtn.addEventListener('click', async (e) => {
  const now = isDark() ? 'dark' : 'light', to = e.target.closest('.t-light') ? 'light' : e.target.closest('.t-dark') ? 'dark' : isDark() ? 'light' : 'dark';
  if (turning || to === now) return;
  turning = true;
  try { localStorage.setItem('jw-theme', to); } catch (e) { /* private mode */ }
  const turn = () => { root.dataset.theme = to; showTheme(); };
  if (reduced) turn(); else await impulse(turn, to);
  turning = false;
});

// language --------------------------------------------------------------------
$$('.d-lang button').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
const showLang = () => $$('.d-lang button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === getLang()));
function words() { showLang(); moreBtn.setAttribute('aria-label', t(moreOpen ? 'close' : 'menu')); prev.setAttribute('aria-label', t('card.prev')); nextCard.setAttribute('aria-label', t('project.next')); }
onLang(() => {
  words();
  writeWords();
  writeLists();
  if (open >= 0) writeSheet();
  writeVita();
  nameTab();
  layout();
  mark();
});
words();
showTheme();

// in: as soon as the first screen is there ------------------------------------
layout();
onFrame();
new ResizeObserver(layout).observe(main);
if (straight) openLayer(straight);
const first = [$('img', jack).decode()];
Promise.race([Promise.allSettled([document.fonts.load('700 40px Archivo'), document.fonts.ready, ...first]), new Promise((r) => setTimeout(r, 5000))]).then(() => {
  layout();
  mark();
  // (what the phone has to prepare before it can draw it for the first time, cards,
  // the drum, glass, is drawn once behind the loader, not during the first scroll)
  const once = make('<div class="once" aria-hidden="true" inert></div>');
  once.append(work.cloneNode(true), about.cloneNode(true));
  $$('[id]', once).forEach((el) => el.removeAttribute('id'));
  document.body.append(once);
  return new Promise((r) => setTimeout(r, 260)).then(() => once.remove());
}).then(() => {
  root.classList.remove('is-loading');
  root.classList.add('is-in');
  dock.classList.remove('is-away');
  drop.start();
  drawHero(Math.max(0, scrollY));
  setTimeout(() => $('.loader')?.remove(), 900);
});
