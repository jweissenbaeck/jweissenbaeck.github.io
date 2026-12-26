// The page on a large screen. It shares its feeling with the one for phones (js/phone.js):
// black and white, one typeface, colour only in pictures, calm water. What happens is its
// own, and made for a wide window and a mouse:
//   hero      the name in two lines, and liquid glass that bends its letters and can be
//             pulled about (drop.js). Scrolled on, the lines part to the left and to the
//             right, and the glass flows between them and turns into my picture; beside it
//             one sentence comes up line by line, and the facts under it
//   work      the selected projects as on a phone: a row of cards, pulled, or moved with two
//             arrows. The page itself scrolls past it
//   about     what I do and what I love: the names stand round a drum, the page turns it
//   contact   the word, one button, three links, and the calm sea (water.js)
//   projects  (#projects) all of them on a plane larger than the screen, pulled about with
//             the mouse in every direction. It pours out of the button that opened it
//   cv        (#cv) my curriculum vitae: the years roll as the stations go by (cv.js)
//   project   its picture over the whole screen, words, pictures, and the next one below
// Everything that moves with the page hangs on the way scrolled, by one function a frame
// (onFrame); Lenis only makes the steps of a mouse wheel smooth. The words, the projects
// and the links are those of index.html.
import { makeDrop, NAME, CUT } from './drop.js';
import { makeWater } from './water.js';
import { makeLens } from './lens.js';
import { burn } from './burn.js';
import { CV, said as word, span, lasted, since } from './cv.js';
import { TOOLS } from './tools.js';
import { t, cat, apply as applyLang, setLang, onLang, getLang } from './i18n.js';

const root = document.documentElement;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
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
// (the picture that fills a screen: the first of its own, else the cover)
const wide = (p) => p.pictures[0] || p.cover;
const selected = projects.filter((p) => p.selected);
const picture = (p) => (p.cover ? `<img src="${p.cover}" alt="" loading="lazy" decoding="async" draggable="false">` : letter(p));
const mail = $('.foot-mail').href;
const outside = $$('.foot-links a').map((a) => `<a href="${a.href}" target="_blank" rel="noopener"><span>${a.textContent.trim()}</span><i class="ar ar-up" aria-hidden="true"></i></a>`).join('');
const kinds = $$('.archive-filter button').map((b) => b.cloneNode(true));
const rights = $('.foot-meta p').textContent;
const letter = (p) => `<b class="letter" aria-hidden="true">${p.title[0]}</b>`;
const shown = (p) => (wide(p) ? `<img src="${wide(p)}" alt="" decoding="async">` : letter(p));

// what I do and what I love: each with its picture (img/loves) --------------
const loves = [
  ['skill.0', 'interface'], ['skill.1', 'product'], ['skill.2', 'graphic'], ['skill.3', 'web'],
  ['skill.4', 'video'], ['skill.5', 'cut'], ['skill.6', 'photo'], ['skill.7', 'motion'],
  ['love.ads', 'advertising'], ['love.chess', 'chess'], ['love.gym', 'gym'],
];
// the page --------------------------------------------------------------------
const cutAt = (NAME.h * CUT).toFixed(1);
const main = make(`<main>
<section class="h" id="top" aria-label="Introduction"><div class="h-stage">
  <h1 class="h-name" aria-label="Jacob Weissenbäck"><svg viewBox="0 0 ${NAME.w} ${cutAt}" aria-hidden="true"><path d="${NAME.d}"/></svg><svg viewBox="0 ${cutAt} ${NAME.w} ${(NAME.h * (1 - CUT)).toFixed(1)}" aria-hidden="true"><path d="${NAME.d}"/></svg></h1>
  <div class="h-role"><p data-i18n="hero.what"></p><p data-i18n="hero.where"></p></div>
  <canvas class="h-drop" aria-hidden="true"></canvas>
  <div class="h-me"><h2 data-i18n="nav.me"></h2><p class="h-say"></p><dl class="h-tools"></dl></div>
  <div class="h-place"><div class="h-jack"><img src="img/jacob.webp" alt="Jacob Weissenbäck"></div></div>
</div></section>
<section class="w" id="work" aria-labelledby="work-title"><div class="w-way"><div class="w-stage">
  <div class="w-head"><h2 class="big" id="work-title" data-i18n="work.title"></h2>
    <div class="w-steer"><button class="w-prev" type="button"><i class="ar ar-back" aria-hidden="true"></i></button><a class="w-all" href="#projects">${said('projects.all')}<b>${projects.length}</b></a><button class="w-next" type="button"><i class="ar" aria-hidden="true"></i></button></div></div>
  <ol class="w-strip">${selected.map((p) => `<li><button type="button" data-project="${projects.indexOf(p)}"><span class="w-pic">${picture(p)}</span><span class="w-cap"><b>${p.title}</b><small></small></span></button></li>`).join('')}<li class="w-end"><a href="#projects"><span class="w-far" aria-hidden="true"><span class="w-wall">${projects.map((p) => `<span>${picture(p)}</span>`).join('')}</span></span><span class="w-cap"><b>${said('projects.all')}</b><i class="ar" aria-hidden="true"></i></span></a></li></ol>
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
  <div class="c-row"><a class="c-write live" href="${mail}">${said('hello.write')}<i class="ar" aria-hidden="true"></i></a><div class="c-links">${outside.replace(/<a /g, '<a class="live" ')}</div></div>
  <div class="c-water"><svg><path class="w-row"/><path class="w-row"/><path class="w-row"/><path id="c-arc" fill="none"/><text text-anchor="middle"><textPath href="#c-arc" startOffset="50%">${rights}<tspan dx="1.6em"><a href="legal.html#imprint" data-i18n="imprint"></a></tspan><tspan dx="1.6em"><a href="legal.html#privacy" data-i18n="privacy"></a></tspan><tspan dx="1.6em"><a class="c-cv" download=""><tspan>CV</tspan><tspan dx=".3em">↓</tspan></a></tspan></textPath></text></svg></div>
</footer>`);
const all = make(`<div class="g" role="dialog" aria-modal="true" aria-labelledby="all-title" data-lenis-prevent hidden>
  <div class="g-top"><button class="g-back glass live" type="button"><i class="ar ar-back" aria-hidden="true"></i>${said('room.back')}</button><div class="g-kinds glass" role="group"></div></div>
  <div class="g-plane"><h1 class="g-title" id="all-title"><span class="g-name"><span data-i18n="projects.all"></span></span><sup></sup></h1><ol></ol></div>
</div>`);
const vita = make(`<div class="v" role="dialog" aria-modal="true" aria-labelledby="v-title" data-lenis-prevent hidden>
  <button class="g-back glass live" type="button"><i class="ar ar-back" aria-hidden="true"></i>${said('room.back')}</button>
  <h1 class="v-title big" id="v-title" data-i18n="cv.title"></h1>
  <div class="v-body"></div>
</div>`);
const sheet = make(`<div class="s" role="dialog" aria-modal="true" aria-labelledby="s-title" data-lenis-prevent hidden>
  <div class="s-head"><div class="s-face"></div><h2 id="s-title"></h2><p class="s-meta"><span></span><span></span></p></div>
  <div class="s-body"><div class="s-words"></div><a class="c-write live s-link" target="_blank" rel="noopener" hidden>${said('room.view')}<i class="ar ar-up" aria-hidden="true"></i></a></div>
  <div class="s-pics"></div>
  <button class="s-next" type="button"><span class="s-face" aria-hidden="true"></span><span class="s-to">${said('project.next')}</span><b></b></button>
</div>`);
const dock = make(`<div class="d glass is-away">
  <div class="d-more" id="more" hidden>
    <div class="d-set"><span class="d-lang" role="group" aria-label="Language / Sprache"><button type="button" data-lang="en" lang="en" aria-label="English">EN</button><button type="button" data-lang="de" lang="de" aria-label="Deutsch">DE</button></span>
      <button class="d-theme" type="button" role="switch" data-i18n-aria="dark"><svg class="t-light" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17.5c0-2.2-3-3.6-3-7.5a6 6 0 0 1 12 0c0 3.900-3 5.300-3 7.500ZM9.500 21h5"/></svg><i aria-hidden="true"></i><svg class="t-dark" viewBox="0 0 24 24" aria-hidden="true"><path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10Z"/></svg></button></div>
    <div class="d-out">${outside}<a class="d-cv" download><span>CV</span><i class="ar ar-down" aria-hidden="true"></i></a></div>
  </div>
  <nav class="d-row d-main" aria-label="Menu"><i class="d-soft" aria-hidden="true"></i><i class="d-pill" aria-hidden="true"></i>
    <a href="#me" data-i18n="nav.me"></a><a href="#contact" data-i18n="nav.contact"></a><a href="#projects" data-i18n="nav.projects"></a><a href="#cv" data-i18n="nav.cv"></a>
    <button class="d-btn" type="button" aria-expanded="false" aria-controls="more"><i aria-hidden="true"></i></button></nav>
  <div class="d-row d-sheet" inert><button class="d-prev" type="button"><i class="ar ar-back" aria-hidden="true"></i>${said('card.prev')}</button><button class="d-close" type="button" data-i18n-aria="close"><i aria-hidden="true"></i></button><button class="d-next" type="button">${said('project.next')}<i class="ar" aria-hidden="true"></i></button></div>
</div>`);
const bubble = make('<div class="k" aria-hidden="true"><canvas></canvas><span></span></div>');
const job = make('<dialog class="j" aria-labelledby="j-title"></dialog>');
for (const el of [...document.body.children]) if (!el.matches('.skip, .loader, script')) el.remove();
document.body.append(main, foot, all, vita, sheet, dock, bubble, job);
$('.skip').href = '#work';

// the title at the end, whose letters rise one by one, and the text about me -----
const riseEls = $$('.rise'), say = $('.h-say');
const letters = (s) => s.split(' ').map((w) => `<span aria-hidden="true">${[...w].map((c) => `<i>${c}</i>`).join('')}</span>`).join(' ');
function writeWords() {
  riseEls.forEach((el) => {
    const s = t(el.dataset.rise);
    el.setAttribute('aria-label', s);
    el.innerHTML = letters(s);
    el._letters = $$('i', el);
  });
  // (every word in a frame of its own, out of which it comes up)
  const text = t('me.lead'), lang = getLang();
  say.innerHTML = `<span class="sr">${text}</span>${text.split(' ').map((w) => `<span class="h-word" aria-hidden="true"><i>${w}</i></span>`).join(' ')}`;
  $('.h-tools').innerHTML = TOOLS.map(({ name: n, list }, i) => `<div style="--n:${i}"><dt>${word(n, lang)}</dt><dd>${list.map(([tool, box, drawn]) => `<span><svg viewBox="${box}" aria-hidden="true">${drawn}</svg><em>${tool}</em></span>`).join('')}</dd></div>`).join('');
  const many = $('.d-main a[href="#projects"]');
  many.setAttribute('aria-label', `${t('nav.projects')} (${projects.length})`);
  many.innerHTML = `${t('nav.projects')}<sup aria-hidden="true">${projects.length}</sup>`;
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

const hero = $('.h'), stage = $('.h-stage'), nameLines = $$('.h-name svg'), role = $('.h-role'), name = $('.h-name'), who = $('.h-me'), jack = $('.h-jack'), face = $('img', jack);
const work = $('.w'), workStage = $('.w-stage'), strip = $('.w-strip'), rows = $$('.w-strip li'), cards = rows.filter((li) => !li.matches('.w-end')), cardPics = cards.map((li) => $('.w-pic', li).firstElementChild), about = $('.a'), aboutStage = $('.a-stage'), track = $('.a-track'), drumBox = $('.a-drum'), names = $$('.a-drum li'), print = $('.a-pic'), prints = $$('.a-pic img');
let vh = 0, vw = 0, lines = [], page = 0;
const at = {};
const WAY = 1.65, STAY = 0.12;   // in screens: the hero, and how long the work stands still

// a line set exactly as wide as its place
function fit(el, width, most = Infinity) {
  el.style.fontSize = '100px';
  const w = el.getBoundingClientRect().width;
  el.style.fontSize = `${Math.min(most, 100 * width / w).toFixed(2)}px`;
}
// running text as large as its box lets it be
function fill(el, height, most) {
  let a = 14, b = most;
  for (let i = 0; i < 9; i++) { const m = (a + b) / 2; el.style.fontSize = `${m}px`; if (el.offsetHeight <= height && el.scrollWidth <= el.clientWidth + 1) a = m; else b = m; }
  el.style.fontSize = `${a.toFixed(1)}px`;
}
const one = {}, two = {}, pic = {};
function measure() {
  vh = stage.clientHeight; vw = stage.clientWidth;
  const upright = vh > vw, gut = parseFloat(getComputedStyle(foot).paddingLeft);
  $('.h').style.height = `${Math.round((WAY + 2) * vh)}px`;
  $('.w-way').style.height = `${Math.round((STAY + 2) * vh)}px`;
  // the name: one line at the top on the left, the other further down on the right
  one.w = Math.min(vw * (upright ? 0.8 : 0.66), vh * 1.2); one.h = one.w * NAME.h / NAME.w * CUT; one.x = gut; one.y = Math.max(72, vh * 0.095);
  two.w = Math.min(vw * (upright ? 1 : 0.84) - (upright ? 2 * gut : gut), vh * 1.52); two.h = two.w * NAME.h / NAME.w * (1 - CUT); two.x = vw - gut - two.w; two.y = Math.max(one.y + one.h + 12, vh - Math.max(118, vh * 0.15) - two.h);
  [one, two].forEach((l, i) => { nameLines[i].style.cssText = `left:${l.x}px;top:${l.y}px;width:${l.w}px`; nameLines[i]._o = nameLines[i]._t = undefined; });
  // my picture fills the right side, as high as the screen; the words have the left one
  if (upright) Object.assign(pic, { x: 14, y: 14, w: vw - 28, h: vh * 0.46 }); else { pic.x = Math.round(vw * 0.6); pic.y = 14; pic.w = vw - pic.x - 14; pic.h = vh - 28; }
  jack.style.cssText = `left:${pic.x}px;top:${pic.y}px;width:${pic.w}px;height:${pic.h}px`; jack._o = jack._t = undefined;
  const top = upright ? pic.y + pic.h + 26 : 28, high = vh - top - 118, facts = $('.h-tools');
  who.style.cssText = `left:${gut}px;top:${top}px;width:${upright ? vw - 2 * gut : pic.x - gut - vw * 0.05}px;height:${high}px`; who._o = who._t = undefined;
  fill(say, high - facts.offsetHeight - (upright ? 104 : 96), Math.min(vw * (upright ? 0.066 : 0.05), 104));
  lines = [];
  let last = -99;
  $$('.h-word', say).forEach((w) => { if (w.offsetTop > last + 4) { last = w.offsetTop; lines.push([]); } lines[lines.length - 1].push(w.firstElementChild); });
  shelf.set();
  // (the title of the projects stays on one line beside its buttons)
  const title = $('.w-head h2'), head_ = title.parentElement, narrow = getComputedStyle(head_).flexDirection === 'column';
  fit(title, head_.clientWidth - 2 * gut - (narrow ? 0 : $('.w-steer').offsetWidth + 40), Math.min(vw * 0.074, vh * 0.13));
  // the last word
  const word = $('.c-title > span');
  fit(word, (foot.clientWidth - 2 * gut) * 1.015, vh * 0.5);
  Object.assign(at, { way: hero.offsetHeight - 2 * vh, work: topOf(work), about: topOf(about), end: topOf(foot) });
  page = root.scrollHeight;
  at.rise = [at.end];
  // (always the same speed, whatever the length of the words)
  track.style.animationDuration = `${($('p', track).offsetWidth / 74).toFixed(2)}s`;
  water.resize();
  drop.resize();
  measureDrum();
  drawnAt = -1;
}

// my tools, in cards that make room for one another: the one under the mouse opens, its signs
// grow and stand side by side, the others draw together until only their signs are left. An
// ink-coloured ground glides from card to card. Everything hangs on springs of its own.
// (js moves what the style sheet has laid out; without a mouse, a tap opens a card)
const shelf = (() => {
  const box = $('.h-tools'), under_ = make('<div class="t-under" aria-hidden="true"></div>'), GAP = 8;
  let cards_ = [], parts = [], grounds = [], ink = null, on = -1, plan = [], W = 0, H = 0, running = false, last = 0;
  box.before(under_);
  const spring = (at, stiff, soft = 0.82) => ({ at, to: at, v: 0, stiff, soft });
  function pull_(s, dt) { s.v += ((s.to - s.at) * s.stiff - s.v * 2 * Math.sqrt(s.stiff) * s.soft) * dt; s.at += s.v * dt; if (Math.abs(s.to - s.at) < 0.002 && Math.abs(s.v) < 0.02) { s.at = s.to; s.v = 0; return false; } return true; }
  function set() {
    on = -1; parts = []; grounds = []; ink = null;
    under_.replaceChildren();
    box.classList.remove('is-live');
    if (reduced) return;
    const els = [...box.children];
    els.forEach((el) => { el.classList.remove('is-on'); $$('dt, svg, em', el).forEach((e) => { e.style.transform = ''; e.style.opacity = ''; }); });
    W = box.clientWidth; H = box.clientHeight;
    if (els.some((el) => el.offsetTop !== els[0].offsetTop)) return;   // (in two rows there is no room for it)
    cards_ = els.map((el, i) => {
      const r = el.getBoundingClientRect(), of = (e) => { const q = e.getBoundingClientRect(); return { x: q.left - r.left, y: q.top - r.top, w: q.width, h: q.height }; };
      const tools_ = $$('dd > span', el).map((s) => ({ svg: $('svg', s), em: $('em', s), a: of($('svg', s)), b: of($('em', s)) })), columns = [...new Set(tools_.map((q) => Math.round(q.a.x)))];
      return { i, el, x: el.offsetLeft, w: el.offsetWidth, dt: $('dt', el), d: of($('dt', el)), tools: tools_, columns };
    });
    const line = (el, key, stiff) => { const p = { el, x: spring(0, stiff), y: spring(0, stiff), s: spring(1, stiff, 0.7), o: spring(1, 210, 1), key }; parts.push(p); return p; };
    cards_.forEach((c) => {
      c.head = line(c.dt, 'dt', 190);
      c.tools.forEach((q, j) => { q.p = line(q.svg, 'svg', 210 - j * 13); q.n = line(q.em, 'em', 200 - j * 13); });
      const shell = make(`<i style="--n:${c.i}"><i></i></i>`);
      under_.append(shell);
      grounds.push({ el: shell.firstElementChild, l: spring(c.x, 190, 0.9), r: spring(c.x + c.w, 190, 0.9) });
    });
    const el = make('<i class="t-ink"></i>');
    under_.append(el);
    ink = { el, l: spring(0, 190, 0.9), r: spring(0, 190, 0.9) };
    under_.style.height = `${H}px`;
    box.classList.add('is-live');
    aim(-1);
    [...parts.flatMap((p) => [p.x, p.y, p.s, p.o]), ...grounds.flatMap((g) => [g.l, g.r])].forEach((s) => { s.at = s.to; });
    draw();
  }
  // where everything stands when card k is open (-1: as laid out)
  function aim(k) {
    const sign = cards_[0].tools[0].a.w, air = sign * 0.5, shut = cards_.map((c) => Math.max(sign * 2.5, c.columns.length * sign + (c.columns.length - 1) * air + sign * 1.4));
    const wide_ = W - GAP * (cards_.length - 1) - shut.reduce((a, b, i) => a + (i === k ? 0 : b), 0);
    let x = 0;
    plan = cards_.map((c, i) => { const w = k < 0 ? c.w : i === k ? wide_ : shut[i], at_ = k < 0 ? c.x : x; x += w + GAP; return [at_, at_ + w]; });
    cards_.forEach((c, i) => {
      const [l, r] = plan[i], dx = l - c.x;
      grounds[i].l.to = l; grounds[i].r.to = r;
      const tell = (p, px, py, ps, po) => { p.x.to = px; p.y.to = py; p.s.to = ps; p.o.to = po; p.o.stiff = po ? 150 : 1400; };   // (names go at once and come back calmly)
      if (k < 0) { tell(c.head, 0, 0, 1, 1); c.tools.forEach((q) => { tell(q.p, 0, 0, 1, 1); tell(q.n, 0, 0, 1, 1); }); return; }
      if (i === k) {
        const pad = c.d.x * 1.35, each = (r - l - 2 * pad + sign * 0.4) / c.tools.length, large = Math.min(H * 0.38, each * 0.66), foot_ = H - c.d.y - c.tools[0].b.h;
        tell(c.head, dx + pad - c.d.x, 0, 1, 1);
        c.tools.forEach((q, j) => { const tx = pad + j * each; tell(q.p, dx + tx - q.a.x, foot_ - H * 0.06 - large - q.a.y, large / q.a.w, 1); tell(q.n, dx + tx - q.b.x, foot_ - q.b.y, 1, 1); });
        return;
      }
      const inner = c.columns.length * sign + (c.columns.length - 1) * air, left = (r - l - inner) / 2, rows_ = Math.ceil(c.tools.length / c.columns.length), top_ = (H - rows_ * sign - (rows_ - 1) * air) / 2;
      tell(c.head, dx + left - c.d.x, 0, 1, 0);
      c.tools.forEach((q, j) => { const tx = left + Math.floor(j / rows_) * (sign + air); tell(q.p, dx + tx - q.a.x, top_ + (j % rows_) * (sign + air) - q.a.y, 1, 1); tell(q.n, dx + tx - q.b.x + sign * 0.6, top_ + (j % rows_) * (sign + air) - q.a.y, 1, 0); });
    });
  }
  function draw() {
    for (const p of parts) {
      const still = !p.x.at && !p.y.at && p.s.at === 1;
      p.el.style.transform = still ? '' : `translate(${p.x.at.toFixed(2)}px,${p.y.at.toFixed(2)}px)${p.key === 'svg' ? ` scale(${p.s.at.toFixed(4)})` : ''}`;
      p.el.style.opacity = p.o.at === 1 ? '' : clamp(p.o.at).toFixed(3);
    }
    for (const g of [...grounds, ink]) { g.el.style.transform = `translate(${g.l.at.toFixed(2)}px,0)`; g.el.style.width = `${Math.max(0, g.r.at - g.l.at).toFixed(2)}px`; }
  }
  function frame(now) {
    if (!ink) { running = false; return; }
    let left = clamp((now - last) / 1000, 0.001, 0.05), moves = true;
    last = now;
    const all_ = [...parts.flatMap((p) => [p.x, p.y, p.s, p.o]), ...[...grounds, ink].flatMap((g) => [g.l, g.r])];
    while (left > 0) { const dt = Math.min(left, 0.008); left -= dt; moves = false; for (const s of all_) if (pull_(s, dt)) moves = true; }
    draw();
    if (moves) requestAnimationFrame(frame); else running = false;
  }
  function open_(k) {
    if (!ink || k === on) return;
    const was = on;
    on = k;
    aim(k);
    // (the ground stretches: the edge in front hurries, the one behind follows)
    const [l, r] = plan[k < 0 ? was : k];
    if (was < 0) { ink.l.at = grounds[k].l.at; ink.r.at = grounds[k].r.at; ink.l.v = ink.r.v = 0; }
    const right = l > ink.l.at;
    ink.l.stiff = was < 0 || k < 0 ? 190 : right ? 105 : 260; ink.r.stiff = was < 0 || k < 0 ? 190 : right ? 260 : 105;
    ink.l.to = l; ink.r.to = r;
    ink.el.classList.toggle('is-on', k >= 0);
    cards_.forEach((c, i) => c.el.classList.toggle('is-on', i === k));
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
  }
  const at_ = (e) => { const x = e.clientX - box.getBoundingClientRect().left; return plan.findIndex(([l, r]) => x >= l && x <= r); };
  box.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || !ink || !who.classList.contains('is-here')) return; const k = at_(e); if (k >= 0) open_(k); }, { passive: true });
  box.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') open_(-1); });
  box.addEventListener('click', (e) => { if (e.pointerType === 'mouse' || !ink) return; const k = at_(e); open_(k === on ? -1 : k); });
  return { set };
})();

// hero: the water, the name parting, my picture between its lines, the text ---------
let began = 0;
// (where the two lines lie now: they come in from the sides, and part as one scrolls)
function nameAt() {
  const s = Math.max(0, scrollY) / Math.max(1, vh), go_ = clamp(s / 1.05), part_ = reduced ? 0 : go_ * go_ * (2.2 - 1.2 * go_);
  const k = began ? clamp((performance.now() - began) / 1900) : 0, come = reduced ? 0 : (1 - k) ** 4;
  return {
    first: [one.x - (part_ * 1.25 + come * 1.15) * (one.x + one.w), one.y, one.w, one.h],
    second: [two.x + (part_ * 1.25 + come * 1.15) * (vw - two.x), two.y, two.w, two.h],
  };
}
const drop = makeDrop(stage, $('.h-drop'), name, role, jack, { reduced, where: nameAt, before: () => drawHero(Math.max(0, scrollY)), isDark, seen: () => scrollY < at.way + vh * 0.5 && !settled });
const water = makeWater($('.c-water'), { reduced, high: 2.2, level: 60, seen: () => scrollY > at.end - vh && !layers.length });
let settled = false;   // (true: a page lies over this one and covers it)
const TEXT = [0.62, 1.2], FACTS = [1.12, 1.5], SEEN = 0.8, THERE = 0.82;
let wasY = Math.max(0, scrollY);
function drawHero(y) {
  if (y > at.way + 1.6 * vh) return;
  const s = y / vh, n = nameAt();
  // the two lines part
  put(nameLines[0], reduced ? 'none' : `translate3d(${(n.first[0] - one.x).toFixed(1)}px,0,0)`, reduced ? 1 - smooth(0.1, 0.4, s) : 1);
  put(nameLines[1], reduced ? 'none' : `translate3d(${(n.second[0] - two.x).toFixed(1)}px,0,0)`, reduced ? 1 - smooth(0.1, 0.4, s) : 1);
  const f = clamp((s - 0.03) / 0.16);
  put(role, down(-40 * f), 1 - f);
  // the glass flows to the place of my picture and becomes it. (To my face it is only a
  // mask; and the letters leave the glass before my face is in it)
  const to = smooth(0.06, THERE, s), left = 1 - clamp(s / (THERE + 0.12)), near = 1 + left * left * 0.16, show_ = smooth(0.17, 0.4, s);
  const lift = reduced ? 0 : -Math.max(0, y - at.way) * 0.22;
  put(face, reduced ? 'none' : `scale(${near.toFixed(4)})`);
  put(jack, down(lift), reduced ? smooth(0.3, 0.7, s) : drop.turns() ? (to < 1 ? 0 : 1) : to);
  drop.scroll(-Math.min(y, vh), y - wasY, -40 * f, 1 - f, 1 - smooth(0.13, 0.24, s), [to, show_], [0, near]);
  wasY = y;
  put(who, down(lift), smooth(TEXT[0] - 0.12, TEXT[0] + 0.06, s));
  const each = (TEXT[1] - TEXT[0]) / (lines.length + 2);
  lines.forEach((line, i) => { const q = smooth(0, 3, (s - TEXT[0]) / each - i); line.forEach((w) => put(w, reduced || q === 1 ? 'none' : `translate3d(0,${((1 - q) * 118).toFixed(1)}%,0)`)); });
  const q = `${smooth(FACTS[0], FACTS[1], s).toFixed(3)}`;
  if (who._q !== q) { who._q = q; who.style.setProperty('--come', reduced ? 1 : q); }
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

// selected work: a row of cards. The page does not hold it: it is pulled with the mouse or
// a finger, or moved with the two arrows ------------------------------------------------
const prev = $('.w-prev'), nextCard = $('.w-next');
let drawnAt = -1, sliding = 0, aimed = null, comes_ = -1;
const stepOf = () => cards[1].offsetLeft - cards[0].offsetLeft, farOf = () => strip.scrollWidth - strip.clientWidth;
// (the pictures lie a little behind their frames)
function drawStrip() {
  const x = strip.scrollLeft;
  if (x === drawnAt) return;
  drawnAt = x;
  const step = stepOf();
  if (!reduced) cards.forEach((li, i) => { const d = (li.offsetLeft + step / 2 - x) / vw - 0.5; if (Math.abs(d) < 0.8 && cardPics[i].tagName === 'IMG') put(cardPics[i], `translate3d(${(-d * step * 0.16).toFixed(1)}px,0,0)`); });
  prev.disabled = x < 4; nextCard.disabled = x > farOf() - 4;
}
strip.addEventListener('scroll', drawStrip, { passive: true });
// (where the row may rest: each project in the very middle of the screen; only the first
// begins at the margin, and at the end lies the way to all of them)
const rests = () => [0, ...cards.slice(1).map((li) => clamp(li.offsetLeft + (li.offsetWidth - strip.clientWidth) / 2, 0, farOf())), farOf()];
const nearest = (x) => rests().reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));
function slide(to, long = 900) {
  const a = strip.scrollLeft, b = clamp(to, 0, farOf()), mine = ++sliding;
  aimed = b;
  if (reduced) { strip.scrollLeft = b; return; }
  let start = 0;
  requestAnimationFrame(function step(time) {
    if (mine !== sliding) return;
    start ||= time;
    const k = clamp((time - start) / long);
    strip.scrollLeft = a + (b - a) * (1 - (1 - k) ** 4);
    if (k < 1) requestAnimationFrame(step);
  });
}
function turn(by) {
  const from = nearest(aimed ?? strip.scrollLeft), to = rests().filter((x) => (x - from) * by > 2);
  if (to.length) slide(by > 0 ? Math.min(...to) : Math.max(...to));
}
prev.addEventListener('click', () => turn(-1));
nextCard.addEventListener('click', () => turn(1));
strip.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { sliding++; aimed = null; } }, { passive: true });
let grab = null, dragged = false;
strip.addEventListener('pointerdown', (e) => { dragged = false; sliding++; aimed = null; if (e.pointerType === 'mouse' && !e.button) grab = { id: e.pointerId, x: e.clientX, from: strip.scrollLeft, v: 0, last: performance.now(), was: e.clientX }; });
addEventListener('pointermove', (e) => {
  if (!grab || e.pointerId !== grab.id) return;
  if (!dragged && Math.abs(e.clientX - grab.x) < 6) return;
  if (!dragged) { dragged = true; strip.classList.add('is-held'); }
  const time = performance.now();
  grab.v = mixed(grab.v, (e.clientX - grab.was) / Math.max(1, time - grab.last), 0.4); grab.last = time; grab.was = e.clientX;
  strip.scrollLeft = grab.from + grab.x - e.clientX;
}, { passive: true });
function release(e) {
  if (!grab || e.pointerId !== grab.id) return;
  const g = grab;
  grab = null;
  strip.classList.remove('is-held');
  if (dragged) slide(nearest(strip.scrollLeft - (performance.now() - g.last < 80 ? g.v * 380 : 0)), 800);
}
addEventListener('pointerup', release);
addEventListener('pointercancel', release);
strip.addEventListener('click', (e) => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);
strip.addEventListener('dragstart', (e) => e.preventDefault());
function drawWork(y) {
  if (y < at.way - vh * 0.1 || y > at.about + vh * 0.05) return;
  drawStrip();
  // (on the way in the cards come up one after the other)
  const e = reduced ? 1 : clamp((y - at.way) / vh);
  if (e !== comes_) { comes_ = e; rows.forEach((li, i) => put(li, down((1 - smooth(0.1 + Math.min(i, 4) * 0.05, 0.78 + Math.min(i, 4) * 0.05, e)) * (60 + Math.min(i, 4) * 46)))); }
  if (!reduced) put(workStage, down(-Math.max(0, y - (at.about - vh)) * 0.16));
}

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
if (lenis) { const beat = (time) => { lenis.raf(time); requestAnimationFrame(beat); }; requestAnimationFrame(beat); }
function go(y, duration = 1.5) {
  if (lenis) lenis.scrollTo(y, { duration, easing: (k) => 1 - (1 - k) ** 4, force: true });
  else scrollTo({ top: y, behavior: 'instant' });
}
let asked = false, part = '';
const ways = $$('.d-main a', dock), pill = $('.d-pill', dock);
function onFrame() {
  asked = false;
  const y = Math.max(0, scrollY);
  drawHero(y);
  drawWork(y);
  drawSheets(y);
  drawRise(y);
  drawDrum(y);
  drop.wake();
  water.wake();
  const mid = y + vh * 0.5, is = mid > at.end ? 'contact' : mid > at.about ? 'about' : mid > at.work ? 'work' : y > vh * SEEN ? 'me' : 'top';
  if (is !== part) { part = is; mark(); shadeBar(); }
  if (!layers.length) under();
}
const ask = () => { if (!asked) { asked = true; requestAnimationFrame(onFrame); } };
addEventListener('scroll', ask, { passive: true });
function layout() { measure(); comes_ = -1; placeDock(); mark(); ask(); }
let size = '';
addEventListener('resize', () => {
  const is = `${innerWidth} ${innerHeight}`;
  if (is === size) return;
  size = is;
  // (the same place of the page as before, whatever its new length)
  const p = scrollY / Math.max(1, page - vh), first = part === 'top';
  layout();
  if (!all.hidden) spread();
  if (!vita.hidden) { drawVita(); }
  if (!first && !layers.length) scrollTo({ top: p * (page - vh), behavior: 'instant' });
});
const themeEl = $('meta[name="theme-color"]');
function shadeBar() {
  const c = !layers.length && ['top', 'me'].includes(part) ? (isDark() ? '#141414' : '#f2f2f2') : !layers.length && part === 'about' ? (isDark() ? '#0a0a0a' : '#151515') : isDark() ? '#1e1e1e' : '#ffffff';
  if (themeEl.content !== c) themeEl.content = c;
}

// under the mouse ---------------------------------------------------------------
// a button fills from its middle. What lies on it is there twice, once in each colour, so that
// words and arrow change exactly along the surface (.live in desk.css)
if (mouse && !reduced) {
  let live = null;
  const over = (el) => {
    if (el === live) return;
    live?.classList.remove('is-live');
    live = el;
    if (!el) return;
    if (!$('.live-ink', el)) {
      const ink = make(`<span class="live-ink" aria-hidden="true">${el.innerHTML}</span>`);
      ink.addEventListener('transitionend', (v) => { if (v.target === ink && !el.classList.contains('is-live')) ink.remove(); });
      el.append(ink);
      void ink.offsetWidth;
    }
    el.classList.add('is-live');
  };
  document.addEventListener('pointerover', (e) => over(e.pointerType === 'mouse' ? e.target.closest?.('.live') : null));
  root.addEventListener('pointerleave', () => over(null));
}
// a drop of glass beside the pointer says what a click does here
const bub = { x: 0, y: 0, key: '', had: false };
const frames = $$('.w-strip .w-pic'), lens = mouse && !reduced ? makeLens($('canvas', bubble), $('span', bubble), { isDark, pictures: () => (!layers.length ? frames : layers.at(-1) === allLayer ? tilePics : []) }) : null;
if (!lens) $('canvas', bubble).remove();
bubble.classList.toggle('is-plain', !lens);
function under(el) {
  if (!mouse || reduced || !bub.had) return;
  const hit = el || document.elementFromPoint(bub.x, bub.y);
  const key = !hit?.closest || hit.closest('.d, .g-top, .w-steer') ? '' : hit.closest('.w-strip button, .g-tile, .s-next') ? 'cursor.view' : '';
  if (key === bub.key) return;
  bub.key = key;
  if (key) $('span', bubble).textContent = t(key);
  bubble.classList.toggle('is-on', !!key);
  lens?.show(!!key);
}
if (mouse && !reduced) {
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    bub.had = true; bub.x = e.clientX; bub.y = e.clientY;
    if (lens) lens.move(bub.x, bub.y); else bubble.style.transform = `translate3d(${bub.x}px,${bub.y}px,0)`;
    under(e.target);
  }, { passive: true });
  root.addEventListener('pointerleave', () => { bub.key = ''; bubble.classList.remove('is-on'); lens?.show(false); });
}

// a page pours out of a point, and runs back into it: an outline that is nowhere quite
// round, and a thin film of water that goes ahead of it ----------------------------
let pouring = 0;   // (while it is above nothing, the glass on the pages is not blurred: that would be too much at once)
function pour(el, [x, y], opening, done) {
  el._pour?.();
  if (reduced) { done?.(); return; }
  const W = innerWidth, H = innerHeight, far = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) * 1.34, seed = Math.random() * 6, long = opening ? 1150 : 850, N = 44;
  const film = make('<div class="film" aria-hidden="true"></div>');
  el.before(film);
  film.style.zIndex = getComputedStyle(el).zIndex;
  const path = (r, k) => {
    const at_ = (i) => { const a = i / N * Math.PI * 2, q = r * (1 + 0.1 * Math.sin(a * 3 + seed + k) + 0.06 * Math.sin(a * 5 - seed * 2 + k * 3) + 0.03 * Math.sin(a * 9 + seed * 3 - k * 2)); return [x + Math.cos(a) * q, y + Math.sin(a) * q]; };
    let d = '';
    for (let i = 0; i < N; i++) { const p = at_(i), n = at_(i + 1), mx = (p[0] + n[0]) / 2, my = (p[1] + n[1]) / 2; if (!i) { const b = at_(N - 1); d = `M${((b[0] + p[0]) / 2).toFixed(1)} ${((b[1] + p[1]) / 2).toFixed(1)}`; } d += `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`; }
    return `path("${d}Z")`;
  };
  const curve = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
  let going = true, start = 0;
  const end = () => { going = false; el._pour = null; film.remove(); el.style.clipPath = ''; root.classList.toggle('is-pouring', --pouring > 0); };
  el._pour = end;
  root.classList.toggle('is-pouring', ++pouring > 0);
  const set = (k) => { const c = opening ? curve(k) : 1 - curve(k); el.style.clipPath = path(far * c, k); film.style.clipPath = path(far * Math.min(1.05, c * 1.12 + 0.03 * Math.sin(Math.min(1, c * 1.4) * Math.PI)), k + 0.25); };
  set(0);
  requestAnimationFrame(function step(time) {
    if (!going) return;
    start ||= time;
    const k = clamp((time - start) / long);
    if (k === 1) { end(); done?.(); return; }
    set(k);
    requestAnimationFrame(step);
  });
}
const middle = (el) => { const r = el?.getBoundingClientRect?.(); return r?.width ? [clamp(r.left + r.width / 2, 0, innerWidth), clamp(r.top + r.height / 2, 0, innerHeight)] : [innerWidth / 2, innerHeight / 2]; };

// layers over the page: all projects, one project. Each is a step of the
// browser's history, so the way back closes it ----------------------------------
const layers = [], pageTitle = document.title;
let returning = false;
const allLayer = { el: all, page: 'projects', opened() { chosen = ''; nameAll(); spread(true, this.point); $('.g-back').focus({ preventScroll: true }); } };
const vitaLayer = { el: vita, page: 'cv', opened() { vita.scrollTop = 0; pointed = 0; drawVita(); $('.g-back', vita).focus({ preventScroll: true }); } };
const pages = { projects: allLayer, cv: vitaLayer }, nameOf = { projects: 'projects.all', cv: 'cv.title' };
const pageOn = () => layers.find((l) => l.page);
const sheetLayer = { el: sheet, opened() { $('.d-close').focus({ preventScroll: true }); } };
function covers() {
  const n = layers.length, project = layers.includes(sheetLayer);
  root.classList.toggle('is-covered', n > 0);
  if (n) lenis?.stop(); else lenis?.start();
  main.inert = foot.inert = n > 0;
  layers.forEach((l, i) => { l.el.inert = i < n - 1; });
  $('.d-main').inert = project;
  $('.d-sheet').inert = !project;
  dock.classList.toggle('is-sheet', project);
  document.title = pageOn() ? `${t(nameOf[pageOn().page])}, Jacob Weissenbäck` : pageTitle;
  mark();
  placeDock();
  shadeBar();
}
function openLayer(l, from, step = true) {
  if (layers.includes(l)) return;
  more(false);
  l.from = from || document.activeElement;
  l.point = from ? middle(from) : [innerWidth / 2, innerHeight * 0.9];
  layers.push(l);
  l.el.hidden = false;
  covers();
  l.opened?.();
  under();
  const there = () => { if (layers.length) settled = true; };
  if (!from) there(); else pour(l.el, l.point, true, there);
  if (step) history.pushState({ jw: layers.length, page: l.page }, '', l.page ? `#${l.page}` : undefined);
}
function hide(l) {
  if (l === sheetLayer) pushed?.();
  settled = false;
  l.el.inert = true;
  pour(l.el, l.point, false, () => { if (!layers.includes(l)) l.el.hidden = true; under(); });
  covers();
  ask();
  returning = true;   // (to where one was, and the page stays as it is)
  l.from?.focus?.({ preventScroll: true });
  returning = false;
}
// from one of the pages to another: the new one pours over the old one, which lies still
// under it until it is covered. It takes its place in the history too
function swapPage(to, from) {
  const old = layers.pop();
  old.el._pour?.();
  old.el.style.zIndex = '';
  Object.assign(to, { from: old.from, point: middle(from) });
  layers.push(to);
  to.el._pour?.();
  to.el.hidden = false;
  to.el.style.zIndex = 31;
  old.el.inert = true;
  covers();
  to.opened?.();
  under();
  pour(to.el, to.point, true, () => { to.el.style.zIndex = ''; if (!layers.includes(old)) old.el.hidden = true; under(); });
  history.replaceState({ jw: layers.length, page: to.page }, '', `#${to.page}`);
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
  if (layers.length) settled = true;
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
const ARROWS = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
addEventListener('keydown', (e) => {
  if (job.open) return;
  if (e.key === 'Escape') { if (moreOpen) { more(false); moreBtn.focus(); } else closeLayer(); return; }
  const way = ARROWS[e.key], top = layers.at(-1);
  if (!way || e.ctrlKey || e.metaKey || e.altKey) return;
  if (top === allLayer) { if (way[1]) { e.preventDefault(); pan(0, way[1] * innerHeight * 0.35); } return; }
  if (top === sheetLayer && way[0]) turnTo(way[0]);
  if (!top && way[0] && part === 'work') { e.preventDefault(); turn(way[0]); }
});
$$('.g-back').forEach((b) => b.addEventListener('click', () => closeLayer()));
$('.d-close').addEventListener('click', () => closeLayer());

function goTo(id) {
  const y = { top: 0, me: at.way, work: at.work, contact: page - vh }[id];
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
  if (moreOpen && !e.target.closest('.d')) more(false);
  const b = e.target.closest('[data-project]');
  if (b) { openProject(+b.dataset.project, b); return; }
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault();
  const id = a.getAttribute('href').slice(1);
  more(false);
  const to = pages[id];
  if (to) {
    if (!layers.length) openLayer(to, a);
    else if (layers.at(-1) !== to && layers.length === 1) swapPage(to, a);
    else if (layers.at(-1) !== to) closeLayer(() => openLayer(to, a), true);
    else if (to === allLayer) { plane.tx = plane.ty = 0; roll(); } else vita.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    return;
  }
  if (layers.length) closeLayer(() => goTo(id), true); else goTo(id);
});

// the dock --------------------------------------------------------------------
let moreOpen = false;
const moreEl = $('.d-more', dock), moreBtn = $('.d-btn', dock), rowMain = $('.d-main', dock), rowSheet = $('.d-sheet', dock);
// (the wheel over it turns what lies under it)
dock.addEventListener('wheel', (e) => { const l = layers.at(-1), k = e.deltaMode ? 32 : 1; if (l === allLayer) pan(0, e.deltaY * k); else if (l) l.el.scrollBy({ top: e.deltaY * k }); }, { passive: true });
// (its size goes over from one of its forms to the other)
function placeDock() {
  const row = layers.includes(sheetLayer) ? rowSheet : rowMain;
  root.style.setProperty('--dock', `${rowMain.offsetWidth}px`);
  dock.style.width = `${row.offsetWidth}px`;
  dock.style.height = `${row.offsetHeight + (moreOpen ? moreEl.offsetHeight : 0)}px`;
}
function mark() {
  const id = pageOn()?.page || part, on = ways.find((a) => a.getAttribute('href') === `#${id}`);
  ways.forEach((a) => { if (a === on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  pill.style.opacity = on ? 1 : 0;
  if (on) { pill.style.transform = `translate3d(${on.offsetLeft}px,0,0)`; pill.style.width = `${on.offsetWidth}px`; }
}
// (a soft shade goes along under the mouse, from one way to the next)
const soft = $('.d-soft', dock);
rowMain.addEventListener('pointerover', (e) => {
  const el = e.pointerType === 'mouse' && e.target.closest('a, button');
  if (!el) return;
  const first = !soft.classList.contains('is-on');
  if (first) soft.style.transition = 'opacity .25s';
  soft.style.transform = `translate3d(${el.offsetLeft}px,0,0)`; soft.style.width = `${el.offsetWidth}px`;
  if (first) { void soft.offsetWidth; soft.style.transition = ''; }
  soft.classList.toggle('is-on', !el.matches('[aria-current]'));
});
rowMain.addEventListener('pointerleave', () => soft.classList.remove('is-on'));
function more(to) {
  if (to === moreOpen) return;
  moreOpen = to;
  if (to) { moreEl.hidden = false; void moreEl.offsetWidth; } else setTimeout(() => { if (!moreOpen) moreEl.hidden = true; }, reduced ? 0 : 500);
  dock.classList.toggle('is-more', to);
  moreBtn.setAttribute('aria-expanded', to);
  moreBtn.setAttribute('aria-label', t(to ? 'close' : 'menu'));
  placeDock();
}
moreBtn.addEventListener('click', () => more(!moreOpen));

// all projects: columns, longer than the screen, scrolled or pulled up and down ------------
const kindsBox = $('.g-kinds'), planeEl = $('.g-plane'), heading = $('.g-title'), allCount = $('sup', heading);
kindsBox.append(...kinds);
applyLang(kindsBox);
const tiles = projects.map((p, i) => ({ p, el: make(`<li class="g-tile"><button type="button" data-project="${i}"><span class="g-pic">${p.cover ? `<img src="${p.cover}" alt="" loading="lazy" decoding="async" draggable="false">` : letter(p)}</span><b>${p.title}</b><span class="g-kind"></span></button></li>`), x: 0, y: 0, o: 0, X: 0, Y: 0, O: 1, deep: 0 }));
$('ol', planeEl).append(...tiles.map((q) => q.el));
const tilePics = tiles.map((q) => $('.g-pic', q.el));
const plane = { x: 0, y: 0, tx: 0, ty: 0, w: 0, h: 0, held: null, grip: 0, running: false, last: 0 };
let chosen = '';
// the title says what is shown: all projects, or the kind that is chosen. The old words
// fade, the new ones come up in their place, and the number glides to where they end
function nameAll(moves) {
  const now = $('.g-name > span:last-child', heading), key = kinds.find((b) => chosen && b.dataset.cat === chosen)?.dataset.i18n || 'projects.all';
  if (now.dataset.i18n === key) return;
  const x = allCount.getBoundingClientRect().left, seen = getComputedStyle(now).opacity, old = now.cloneNode(true);
  $$('.is-old', heading).forEach((el) => el.remove());
  [now, allCount].forEach((el) => el.getAnimations().forEach((f) => f.cancel()));
  now.dataset.i18n = key; now.textContent = t(key);
  if (!moves || reduced) return;
  old.className = 'is-old'; old.setAttribute('aria-hidden', 'true'); old.removeAttribute('data-i18n');
  now.before(old);
  // (it is out of the way of the letters: they are gone before it comes back over their
  // place, and there only after it has gone on)
  const by = x - allCount.getBoundingClientRect().left, wider = by < 0;
  old.animate([{ opacity: seen, transform: 'none' }, { opacity: 0, transform: 'translate3d(0,-14%,0)' }], { duration: 280, easing: 'ease-out', fill: 'forwards' }).onfinish = () => old.remove();
  now.animate([{ opacity: 0, transform: 'translate3d(0,20%,0)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: wider ? 330 : 230, easing: SETTLE, fill: 'backwards' });
  allCount.animate([{ transform: `translate3d(${by}px,0,0)` }, { transform: 'none' }], { duration: wider ? 560 : 850, delay: wider ? 0 : 90, easing: wider ? 'cubic-bezier(.4,0,.1,1)' : 'cubic-bezier(.6,0,.1,1)', fill: 'backwards' });
}
// every tile gets its place: columns that start at different heights
function spread(anew = false, from = null) {
  const W = all.clientWidth, H = innerHeight, gut = parseFloat(getComputedStyle(foot).paddingLeft), list = tiles.filter((q) => !chosen || q.p.discipline === chosen);
  const n = W < 600 ? 2 : W < 900 ? 3 : W < 1200 ? 4 : 5, gap = clamp(W * 0.018, 14, 40), tw = (W - 2 * gut - (n - 1) * gap) / n;
  planeEl.style.setProperty('--tw', `${tw}px`);
  const head = heading.offsetTop + heading.offsetHeight + tw * 0.12, left = gut, low = Array.from({ length: n }, (_, k) => head + [0, 0.3, 0.12, 0.38, 0.06][k % 5] * tw);
  list.forEach((q, i) => { const k = i % n; q.X = left + k * (tw + gap); q.Y = low[k]; q.O = 1; q.deep = k % 2 ? 0.07 : 0; low[k] += q.el.offsetHeight + gap * 1.5; });
  tiles.forEach((q) => { const is = list.includes(q); if (!is) q.O = 0; q.el.inert = !is; });
  plane.h = Math.max(0, Math.max(...low) - gap + 120 - H);
  allCount.textContent = list.length;
  kinds.forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat === chosen));
  if (from) { plane.x = plane.y = plane.tx = plane.ty = 0; }
  // (while the page pours in, they drift to their places from further out)
  if (from) tiles.forEach((q) => { q.x = from[0] + (q.X - from[0]) * 1.4; q.y = from[1] + (q.Y - from[1]) * 1.4; q.o = q.O; });
  if (reduced || !anew) tiles.forEach((q) => { q.x = q.X; q.y = q.Y; q.o = q.O; });
  plane.tx = clamp(plane.tx, 0, plane.w); plane.ty = clamp(plane.ty, 0, plane.h);
  roll();
}
function rollStep(time) {
  const c = plane, dt = Math.min(0.05, (time - c.last) / 1000), k = reduced ? 1 : 1 - Math.exp(-dt * 9), slow = reduced ? 1 : 1 - Math.exp(-dt * 5.5); c.last = time;
  // (pulled over its edge, it comes back)
  if (!c.held) { c.tx += (clamp(c.tx, 0, c.w) - c.tx) * k; c.ty += (clamp(c.ty, 0, c.h) - c.ty) * k; }
  c.x += (c.tx - c.x) * k; c.y += (c.ty - c.y) * k; c.grip += ((c.held?.moved ? 1 : 0) - c.grip) * k;
  let rest = Math.abs(c.tx - c.x) + Math.abs(c.ty - c.y) + c.grip + Math.abs(clamp(c.tx, 0, c.w) - c.tx) + Math.abs(clamp(c.ty, 0, c.h) - c.ty);
  tiles.forEach((q) => {
    q.x += (q.X - q.x) * slow; q.y += (q.Y - q.y) * slow; q.o += (q.O - q.o) * k;
    rest += Math.abs(q.X - q.x) + Math.abs(q.Y - q.y) + Math.abs(q.O - q.o);
    if (Math.abs(q.O - q.o) < 0.004) q.o = q.O;
    put(q.el, `translate3d(${(q.x - c.x).toFixed(1)}px,${(q.y - c.y * (1 + q.deep)).toFixed(1)}px,0) scale(${((0.7 + 0.3 * q.o) * (1 - 0.035 * c.grip)).toFixed(4)})`, q.o);
  });
  put(heading, `translate3d(${(-c.x).toFixed(1)}px,${(-c.y).toFixed(1)}px,0)`);
  if (rest < 0.3 && !c.held) { c.running = false; return; }
  requestAnimationFrame(rollStep);
}
function roll() { if (all.hidden || plane.running) return; plane.running = true; plane.last = performance.now(); requestAnimationFrame(rollStep); }
function pan(dx, dy) { plane.tx = clamp(plane.tx + dx, 0, plane.w); plane.ty = clamp(plane.ty + dy, 0, plane.h); roll(); }
all.addEventListener('wheel', (e) => { if (e.ctrlKey) return; e.preventDefault(); pan(0, e.deltaY * (e.deltaMode ? 32 : 1)); }, { passive: false });
let pulled = false;
all.addEventListener('pointerdown', (e) => {
  pulled = false;
  if (e.button || plane.held || e.target.closest('.g-top')) return;
  plane.held = { id: e.pointerId, x: e.clientX, y: e.clientY, tx: plane.tx, ty: plane.ty, moved: false, vx: 0, vy: 0, last: performance.now() };
});
addEventListener('pointermove', (e) => {
  const h = plane.held;
  if (!h || e.pointerId !== h.id) return;
  const dx = e.clientX - h.x, dy = e.clientY - h.y, time = performance.now();
  if (!h.moved && Math.hypot(dx, dy) < 6) return;
  if (!h.moved) { h.moved = pulled = true; all.classList.add('is-held'); }
  const soft = (v, most) => (v < 0 ? v * 0.3 : v > most ? most + (v - most) * 0.3 : v), nx = 0, ny = soft(h.ty - dy, plane.h), dt = Math.max(1, time - h.last);
  h.vx = mixed(h.vx, (nx - plane.tx) / dt, 0.4); h.vy = mixed(h.vy, (ny - plane.ty) / dt, 0.4); h.last = time;
  plane.tx = nx; plane.ty = ny;
  roll();
}, { passive: true });
function letGo(e) {
  const h = plane.held;
  if (!h || e.pointerId !== h.id) return;
  plane.held = null;
  all.classList.remove('is-held');
  // (it glides on a little)
  if (h.moved && performance.now() - h.last < 80) pan(h.vx * 260, h.vy * 260); else roll();
}
addEventListener('pointerup', letGo);
addEventListener('pointercancel', letGo);
all.addEventListener('click', (e) => { if (pulled) { e.preventDefault(); e.stopPropagation(); pulled = false; } }, true);
all.addEventListener('dragstart', (e) => e.preventDefault());
// (reached with the keyboard, a tile is brought into sight)
all.addEventListener('scroll', () => { all.scrollTop = all.scrollLeft = 0; });
planeEl.addEventListener('focusin', (e) => {
  const q = tiles.find((v) => v.el.contains(e.target));
  if (!q || returning || !e.target.matches(':focus-visible')) return;
  plane.tx = clamp(q.X - (innerWidth - q.el.offsetWidth) / 2, 0, plane.w); plane.ty = clamp((q.Y - (innerHeight - q.el.offsetHeight) / 2) / (1 + q.deep), 0, plane.h);
  roll();
});
kinds.forEach((b) => b.addEventListener('click', () => { chosen = b.dataset.cat; nameAll(true); plane.tx = plane.ty = 0; spread(true); }));
function writeLists() {
  tiles.forEach((q) => { $('.g-kind', q.el).textContent = `${cat(q.p.discipline)}, ${q.p.year}`; });
  cards.forEach((li, i) => { $('small', li).textContent = `${cat(selected[i].discipline)}, ${selected[i].year}`; });
}
writeLists();

// one project: its picture, its words, its pictures, and the next one ---------------
const head = $('.s-head'), pics = $('.s-pics'), next = $('.s-next');
let open = -1;
// (round in a ring: first those with pictures, then the others)
const ring = [...projects.filter((p) => p.cover), ...projects.filter((p) => !p.cover)].map((p) => projects.indexOf(p));
const beside = (i, by) => ring[(ring.indexOf(i) + by + ring.length) % ring.length], after_ = (i) => beside(i, 1);
function writeSheet() {
  const p = projects[open], d = p.a.dataset, [kind, year] = $$('.s-meta span', sheet);
  kind.textContent = cat(p.discipline);
  year.textContent = p.year;
  const h = $('#s-title');
  h.innerHTML = '<span></span>'; h.firstElementChild.textContent = p.title;
  const text = (getLang() === 'de' && d.textDe) || d.text || t('project.soon');
  $('.s-words', sheet).replaceChildren(...text.split(/\n\s*\n/).map((s) => { const el = document.createElement('p'); el.textContent = s.trim(); return el; }));
  const a = $('.s-link', sheet), href = p.a.getAttribute('href');
  a.hidden = !href || href === '#';
  if (a.hidden) a.removeAttribute('href'); else a.href = href;
  $('b', next).textContent = projects[after_(open)].title;
}
function fitSheet() {
  const most = Math.min(vw * 0.125, vh * 0.23);
  fit($('#s-title span'), head.clientWidth - 60 - ($('.s-meta', sheet).offsetWidth + 40), most);
}
function fillSheet(i) {
  open = i;
  const p = projects[i];
  writeSheet();
  $('.s-face', head).innerHTML = shown(p);
  $('.s-face', next).innerHTML = shown(projects[after_(i)]);
  new Image().src = wide(projects[beside(i, -1)]) || 'data:,';
  const rest = wide(p) === p.cover ? p.pictures : [p.cover, ...p.pictures.slice(1)];
  pics.replaceChildren(...rest.filter(Boolean).map((src) => {
    const box = make('<div></div>'), el = new Image();
    el.decoding = 'async'; el.alt = '';
    // (two beside one another are equally high, whatever their shapes)
    const shape = () => { const k = el.naturalWidth / el.naturalHeight; if (k) { box.style.flexGrow = k.toFixed(3); box.style.aspectRatio = k.toFixed(3); } };
    el.addEventListener('load', shape, { once: true });
    el.src = src;
    box.append(el);
    if (!reduced) { box.classList.add('is-waiting'); comes.observe(box); }
    return box;
  }));
  sheet.scrollTop = 0;
  fitSheet();
  drawSheet();
}
const comes = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { e.target.classList.remove('is-waiting'); comes.unobserve(e.target); } }), { root: sheet, rootMargin: '0px 0px -8% 0px' });
// (its picture stays behind a little as it is scrolled away)
function drawSheet() { const f = $('.s-face', head), y = sheet.scrollTop; if (y < head.offsetHeight + 40) put(f, reduced ? 'none' : down(y * 0.28)); }
let sheetAsked = false;
sheet.addEventListener('scroll', () => { if (!sheetAsked) { sheetAsked = true; requestAnimationFrame(() => { sheetAsked = false; drawSheet(); }); } }, { passive: true });
// the picture on the screen is the one that opens: it only makes room for the words
function settle(was) {
  if (reduced) return;
  const to = head.getBoundingClientRect(), how = { duration: 1100, easing: SETTLE, fill: 'backwards' };
  head.animate([{ transform: `translate3d(0,${was.top - to.top}px,0)`, height: `${was.height}px` }, { transform: 'none', height: `${to.height}px` }], how);
  $('#s-title').animate([{ transform: 'translate3d(0,-68px,0)' }, { transform: 'none' }], how);
  $('.s-meta', sheet).animate([{ opacity: 0 }, { opacity: 1 }], { ...how, delay: 250 });
  [$('.s-body', sheet), pics].forEach((c, k) => c.animate([{ opacity: 0, transform: 'translate3d(0,90px,0)' }, { opacity: 1, transform: 'none' }], { ...how, delay: 120 + k * 90 }));
}
function openProject(i, from) {
  sheet.hidden = false;
  fillSheet(i);
  openLayer(sheetLayer, from);
  sheet.scrollTop = 0;
}
// the next one pushes the one that is here out to the left, the one before it to the right
let pushed = null;
function turnTo(by, grows = false) {
  const r = next.getBoundingClientRect(), to = beside(open, by);
  // (its picture at the end of the page, clicked, opens from where it is)
  if (grows && r.top < innerHeight * 0.85 && r.top > -r.height) { fillSheet(to); settle(r); } else {
    if (reduced) { fillSheet(to); return; }
    // (turned on before it has come to rest, it goes on from where it is)
    const x = new DOMMatrix(getComputedStyle(sheet).transform).m41, W = sheet.offsetWidth, y = sheet.scrollTop, how = { duration: 950, easing: 'cubic-bezier(.66,0,.12,1)' };
    pushed?.();
    const old = sheet.cloneNode(true);
    old.inert = true; old.classList.add('is-under');
    $$('[id]', old).forEach((el) => el.removeAttribute('id')); old.removeAttribute('role');
    sheet.before(old); old.scrollTop = y;
    fillSheet(to);
    const film = [[old, x, -by * W], [sheet, x + by * W, 0]].map(([el, a, b]) => el.animate([{ transform: `translate3d(${a}px,0,0)` }, { transform: `translate3d(${b}px,0,0)` }], how));
    root.classList.toggle('is-pouring', ++pouring > 0);
    pushed = () => { pushed = null; film.forEach((f) => f.cancel()); old.remove(); root.classList.toggle('is-pouring', --pouring > 0); };
    film[1].onfinish = pushed;
  }
}
next.addEventListener('click', () => turnTo(1, true));
const turns = [[$('.d-prev'), -1], [$('.d-next'), 1]];
turns.forEach(([b, by]) => b.addEventListener('click', () => turnTo(by)));

// my curriculum vitae: on the left a year whose figures roll to the station the mouse is on,
// on the right, and under it the way to the PDF; both stay where they are ------------------------
const vitaBody = $('.v-body'), pdf = () => `cv/CV-Jacob-Weissenbaeck-${getLang()}.pdf`;
let stations = [], figures = [], pointed = 0;
function writeVita() {
  const lang = getLang();
  vitaBody.innerHTML = `<div class="v-side"><div class="v-year" aria-hidden="true">${'<span><i>0<br>1<br>2<br>3<br>4<br>5<br>6<br>7<br>8<br>9</i></span>'.repeat(4)}</div><a class="v-save live" href="${pdf()}" download><span>${t('cv.save')}</span><i class="ar ar-down" aria-hidden="true"></i></a></div>
    <div class="v-list"><i class="v-mark" aria-hidden="true"></i>${CV.map((c, i) => `<section class="${c.apart ? 'is-apart' : c.study ? 'is-study' : ''}"><header><h2>${word(c.at, lang)}</h2><p>${since(c, lang, t)}</p></header>
      ${c.steps.map((e, k) => `<article data-year="${e.from.slice(0, 4)}"><h3><button type="button" aria-haspopup="dialog" data-job="${i} ${k}">${word(e.role, lang)}</button></h3><p>${[word(e.sub, lang), ...(c.study ? [word(e.grade, lang)] : [span(e, lang, t), lasted(e, t)])].filter(Boolean).join(', ')}</p><i class="v-plus" aria-hidden="true"></i></article>`).join('')}</section>`).join('')}</div>`;
  stations = $$('article', vitaBody); figures = $$('.v-year i', vitaBody);
}
// (the shade lies behind the station the mouse was on last, at first behind the newest;
// scrolling changes nothing)
function drawVita() {
  const on = stations[pointed];
  const list = $('.v-list', vitaBody).getBoundingClientRect(), r = on.getBoundingClientRect(), mark_ = $('.v-mark', vitaBody);
  mark_.style.transform = `translate3d(0,${(r.top - list.top).toFixed(1)}px,0)`; mark_.style.height = `${r.height.toFixed(1)}px`;
  stations.forEach((e) => e.classList.toggle('is-on', e === on));
  figures.forEach((f, i) => { f.style.transform = `translate3d(0,${-10 * +on.dataset.year[i]}%,0)`; });
}
for (const kind of ['pointerover', 'focusin']) vitaBody.addEventListener(kind, (e) => { const i = stations.indexOf(e.target.closest('article')); if (i < 0 || i === pointed) return; pointed = i; drawVita(); });
// what I did at a station: a small sheet of glass over the page. A drop hangs on its corner,
// and in it lies the cross that closes it
let bead = null;
const beadBox = make('<div class="k j-k" aria-hidden="true"><canvas></canvas><span></span></div>');
function hang() {
  const r = job.getBoundingClientRect();
  bead?.move(r.right - 34, r.top + 34);
}
addEventListener('resize', () => { if (job.open) hang(); });
job.addEventListener('pointerover', (e) => bead?.swell(!!e.target.closest('.j-close')));
function openJob(b) {
  const [i, k] = b.dataset.job.split(' ').map(Number), lang = getLang(), c = CV[i], e = c.steps[k], from = b.closest('article').getBoundingClientRect();
  job.innerHTML = `<div class="j-box"><p class="j-at">${word(c.at, lang)}</p>
    <h2 id="j-title">${word(e.role, lang)}</h2>${e.sub ? `<p class="j-sub">${word(e.sub, lang)}</p>` : ''}<p class="j-when">${[span(e, lang, t), lasted(e, t)].filter(Boolean).join(', ')}</p>
    ${e.text ? `<ul>${word(e.text, lang).map((s) => `<li>${s}</li>`).join('')}</ul>` : ''}<a class="c-write live" href="#projects"><span>${t('cv.see')}</span><i class="ar" aria-hidden="true"></i></a></div><button class="j-close" type="button" aria-label="${t('close')}"><i aria-hidden="true"></i></button>`;
  job.append(beadBox);
  job._from = from;
  job.showModal();
  if (!reduced) bead ??= makeLens($('canvas', beadBox), $('span', beadBox), { isDark, pictures: () => $$('.j-box', job), unit: 290 });
  job.classList.toggle('is-plain', !bead);
  hang(); bead?.swell(false); bead?.show(true);
  moveJob(true);
}
// (it comes from the line that was clicked, and goes back there)
function moveJob(open_) {
  const r = job.getBoundingClientRect(), y = clamp((job._from.top + job._from.height / 2 - r.top - r.height / 2) * 0.35, -120, 120);
  const film = [{ opacity: 0, transform: `translate3d(0,${y.toFixed(0)}px,0) scale(.94)` }, { opacity: 1, transform: 'none' }];
  if (!open_) bead?.show(false);
  $('.j-close', job).animate(open_ ? [{ opacity: 0 }, { opacity: 0, offset: 0.35 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }], { duration: reduced ? 1 : open_ ? 620 : 160, fill: open_ ? 'none' : 'forwards' });
  return $('.j-box', job).animate(open_ ? film : film.reverse(), { duration: reduced ? 1 : open_ ? 620 : 260, easing: open_ ? SETTLE : 'ease-in', fill: open_ ? 'none' : 'forwards' });
}
async function closeJob() {
  if (!job.open || job.classList.contains('is-going')) return;
  job.classList.add('is-going');
  const film = moveJob(false);
  await film.finished.catch(() => {});
  job.close(); film.cancel(); job.classList.remove('is-going');
}
vitaBody.addEventListener('click', (e) => { const b = e.target.closest('[data-job]'); if (b) openJob(b); });
job.addEventListener('cancel', (e) => { e.preventDefault(); closeJob(); });
job.addEventListener('click', (e) => {
  const a = e.target.closest('a');
  // (on to the projects: the page pours out of the button)
  if (a) { e.preventDefault(); e.stopPropagation(); swapPage(allLayer, a); bead?.show(false); job.close(); return; }
  if (e.target === job || e.target.closest('.j-close')) closeJob();
});
writeVita();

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
  const is = isDark() ? 'dark' : 'light', to = e.target.closest('.t-light') ? 'light' : e.target.closest('.t-dark') ? 'dark' : isDark() ? 'light' : 'dark';
  if (turning || to === is) return;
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
  moreBtn.setAttribute('aria-label', t(moreOpen ? 'close' : 'menu'));
  prev.setAttribute('aria-label', t('card.prev')); nextCard.setAttribute('aria-label', t('project.next'));
  // (the PDF in the language of the page)
  $$('.c-cv, .d-cv').forEach((a) => { a.setAttribute('href', pdf()); a.setAttribute('aria-label', `CV, ${t('cv.save')}`); });
  $('span', bubble).textContent = t('cursor.view');
}
onLang(() => {
  words();
  writeWords();
  writeLists();
  layout();
  if (open >= 0) { writeSheet(); if (!sheet.hidden) fitSheet(); }
  writeVita();
  if (pageOn()) document.title = `${t(nameOf[pageOn().page])}, Jacob Weissenbäck`;
  if (layers.includes(allLayer)) spread(true);
  if (!vita.hidden) { drawVita(); }
});
words();
showTheme();

// in: as soon as the first screen is there ------------------------------------
layout();
onFrame();
new ResizeObserver(() => { if (root.scrollHeight !== page) layout(); }).observe(main);
if (straight) openLayer(straight);
Promise.race([Promise.allSettled([document.fonts.load('700 40px Archivo'), document.fonts.ready, face.decode()]), new Promise((r) => setTimeout(r, 4000))]).then(() => {
  layout();
  if (straight === allLayer) spread();
  // (what has to be prepared before it can be drawn for the first time is drawn once behind
  // the loader, not during the first scroll)
  const once = make('<div class="once" aria-hidden="true" inert></div>');
  once.append(...[jack, workStage, aboutStage, dock].map((el) => { const c = el.cloneNode(true); c.style.cssText = ''; return c; }));
  $('.d', once).classList.remove('is-away');
  $$('[id]', once).forEach((el) => el.removeAttribute('id'));
  document.body.append(once);
  return new Promise((r) => setTimeout(r, 200)).then(() => once.remove());
}).then(() => {
  root.classList.remove('is-loading');
  root.classList.add('is-in');
  dock.classList.remove('is-away');
  began = performance.now();
  drop.start();
  onFrame();
  setTimeout(() => $('.loader')?.remove(), 1000);
});
