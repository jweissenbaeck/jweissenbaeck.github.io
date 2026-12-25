// The page on a phone: a version of its own, light where the large one is dark.
// It is made like a print: flat colours, and one ink for everything on them.
//   hero      name, the fortress of Salzburg and its old town, one behind the other.
//             Scrolling, the name sets behind the fortress, the town goes by, and
//             below it stands who I am, and I come up to say hello
//   work      the selected projects, a row of cards with the next one in sight;
//             the ground takes the hue of each one, always equally light
//   about     what I do and what I love: the names stand round a drum, as in the
//             index of the large version; the page turns it, and the picture beside
//             it is that of the name on the line
//   contact   one button, three links, and the small print round a hill
//   projects  a page of its own (#projects): every project, in two columns
// The dock at the lower edge is the one control: it opens into the menu (and
// stays open until it is closed), and over a project it becomes that project's.
// The page scrolls as the phone itself scrolls. What moves is moved by transform
// and opacity, by one function a frame (onFrame). The words, the projects and
// the links are those of index.html.
import * as sound from './sound.js';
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
const profiles = $$('.foot-links a').map((a) => ({ href: a.href, name: a.textContent.trim() }));
const kinds = $$('.archive-filter button').map((b) => b.cloneNode(true));
const rights = $('.foot-meta p').textContent;
const outside = profiles.map((p) => `<a href="${p.href}" target="_blank" rel="noopener">${p.name}<i class="ar ar-up" aria-hidden="true"></i></a>`).join('');
const picture = (p, lazy = true) => (p.cover ? `<img src="${p.cover}" alt=""${lazy ? ' loading="lazy"' : ''} decoding="async">` : `<b class="letter" aria-hidden="true">${p.title[0]}</b>`);

// what I do and what I love: each with its picture (img/print), and the colour it
// is printed on ----------------------------------------------------------------
const loves = [
  ['skill.0', 'interface', '#ff6a3d'], ['skill.1', 'product', '#ffc93c'], ['skill.2', 'graphic', '#ff9ec4'], ['skill.3', 'web', '#8fb8ff'],
  ['skill.4', 'video', '#a8e05f'], ['skill.5', 'cut', '#ff6a3d'], ['skill.6', 'photo', '#ffc93c'], ['skill.7', 'motion', '#ff9ec4'],
  ['love.ads', 'advertising', '#8fb8ff'], ['love.chess', 'chess', '#a8e05f'], ['love.gym', 'gym', '#ff6a3d'],
];

// the page --------------------------------------------------------------------
// (a round with a wavy edge: one sees it roll)
const scallop = (n, r, d) => `M${Array.from({ length: 180 }, (_, i) => { const a = i / 90 * Math.PI, q = r + d * Math.cos(a * n); return `${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}`; }).join('L')}Z`;
const main = make(`<main>
<section class="h" id="top" aria-label="Introduction"><div class="h-stage">
  <div class="h-role"><p data-i18n="hero.what"></p><p data-i18n="hero.where"></p></div>
  <h1 class="h-name" aria-label="Jacob Weissenbäck"><span aria-hidden="true">Jacob</span><span aria-hidden="true">Weissenbäck</span></h1>
  <div class="h-far"><img src="img/salzburg-far.webp" alt=""></div>
  <div class="h-near"><img src="img/salzburg-near.webp" alt=""></div>
  <div class="h-me"><div class="h-jack"><svg class="h-disc" viewBox="-54 -54 108 108" aria-hidden="true"><path d="${scallop(14, 48, 4)}"/></svg><span class="h-pop"><img src="img/jacob.webp" alt="Jacob Weissenbäck"></span><b class="h-hi">Servus!</b></div><h2 data-i18n="nav.me"></h2><p class="h-say"></p></div>
</div></section>
<section class="w" id="work" aria-labelledby="work-title">
  <div class="w-head"><h2 class="big rise" id="work-title" data-rise="work.title"></h2><p class="w-count" aria-hidden="true"><b>1</b>/${selected.length}</p></div>
  <ol class="w-strip">${selected.map((p) => `<li><button type="button" data-project="${projects.indexOf(p)}"><span class="w-pic">${picture(p, false)}</span><span class="w-cap glass"><span><b>${p.title}</b><small></small></span><i class="ar" aria-hidden="true"></i></span></button></li>`).join('')}</ol>
  <div class="w-steer"><button class="w-prev" type="button"><i class="ar ar-back" aria-hidden="true"></i></button><a class="w-all" href="#projects">${said('projects.all')}<b>${projects.length}</b></a><button class="w-next" type="button"><i class="ar" aria-hidden="true"></i></button></div>
</section>
<section class="a" id="about" aria-labelledby="about-title">
  <h2 class="sr" id="about-title" data-i18n="whatido"></h2>
  <div class="a-way"><div class="a-stage">
    <div class="a-band" aria-hidden="true"><div class="a-track">${`<p>${[1, 0, 2, 4].map((k) => `<span data-i18n="band.${k}"></span><i></i>`).join('')}</p>`.repeat(3)}</div></div>
    <div class="a-drum"><ol>${loves.map(([key, , c], i) => `<li style="--c:${c}"><button type="button" data-love="${i}" data-i18n="${key}"></button></li>`).join('')}</ol></div>
    <div class="a-pic" aria-hidden="true"></div>
  </div></div>
</section>
</main>`);
const foot = make(`<footer class="c" id="contact">
  <h2 class="c-title rise" data-rise="hello.title"></h2>
  <a class="c-write" href="${mail}">${said('hello.write')}<i class="ar" aria-hidden="true"></i></a>
  <div class="c-links">${outside}</div>
  <div class="c-hill"><svg viewBox="0 0 390 80"><path id="c-arc" d="M-20 74.5A676 676 0 0 1 410 74.5" fill="none"/><text text-anchor="middle"><textPath href="#c-arc" startOffset="50%">${rights}<tspan dx="13"><a href="legal.html#imprint" data-i18n="imprint"></a></tspan><tspan dx="13"><a href="legal.html#privacy" data-i18n="privacy"></a></tspan></textPath></text></svg></div>
</footer>`);
const all = make(`<div class="g" role="dialog" aria-modal="true" aria-labelledby="all-title" hidden>
  <button class="g-back glass" type="button"><i class="ar ar-back" aria-hidden="true"></i>${said('room.back')}</button>
  <div class="g-head"><h1 class="big" id="all-title" data-i18n="projects.all"></h1><p class="w-count"><b></b></p></div>
  <div class="g-filter"><div class="g-kinds" role="group"></div>
    <label class="g-year"><span class="sr" data-i18n="year"></span><select></select><i aria-hidden="true"></i></label></div>
  <div class="g-cols"><ol></ol><ol></ol></div>
</div>`);
const sheet = make(`<div class="s" role="dialog" aria-labelledby="s-title" hidden>
  <div class="s-pics" tabindex="0"></div>
  <div class="s-text"><h2 id="s-title"></h2><p class="s-meta"><span></span><span></span></p><div class="s-words"></div>
    <a class="c-write s-link" target="_blank" rel="noopener" hidden>${said('room.view')}<i class="ar ar-up" aria-hidden="true"></i></a></div>
  <button class="s-next" type="button"><span class="s-peek" aria-hidden="true"></span><span class="s-to">${said('project.next')}<b></b></span></button>
</div>`);
const dock = make(`<div class="d glass is-away">
  <div class="d-more" id="more" hidden>
    <div class="d-set"><span class="d-lang" role="group" aria-label="Language / Sprache"><button type="button" data-lang="en" lang="en" aria-label="English">EN</button><button type="button" data-lang="de" lang="de" aria-label="Deutsch">DE</button></span>
      <button class="d-sound" type="button"><span class="d-bars" aria-hidden="true"><i></i><i></i><i></i></span><span class="d-word"></span></button></div>
    <div class="d-out">${outside}</div>
  </div>
  <nav class="d-row d-main" aria-label="Menu"><i class="d-pill" aria-hidden="true"></i>
    <a href="#me" data-i18n="nav.me"></a><a href="#contact" data-i18n="nav.contact"></a><a href="#projects" data-i18n="nav.projects"></a>
    <button class="d-btn" type="button" aria-expanded="false" aria-controls="more"><i aria-hidden="true"></i></button></nav>
  <div class="d-row d-sheet" inert><button class="d-close" type="button"><i aria-hidden="true"></i>${said('close')}</button><p aria-hidden="true"></p></div>
</div>`);
for (const el of [...document.body.children]) if (!el.matches('.skip, .loader, script')) el.remove();
document.body.append(main, foot, all, sheet, dock);
$('.skip').href = '#work';

// titles whose letters rise one by one, and the sentence, word by word --------
const riseEls = $$('.rise');
const say = $('.h-say');
let sayWords = [];
function writeWords() {
  riseEls.forEach((el) => {
    const s = t(el.dataset.rise);
    el.setAttribute('aria-label', s);
    el.innerHTML = s.split(' ').map((w) => `<span aria-hidden="true">${[...w].map((c) => `<i>${c}</i>`).join('')}</span>`).join(' ');
    el._letters = $$('i', el);
  });
  // ({kind|words}: words that are marked, each in the manner of what it names)
  say.innerHTML = t('me.text').match(/\{[^}]+\}\S*|\S+/g).map((w) => { const m = w.match(/^\{(\w+)\|([^}]+)\}(.*)$/); return m ? `<i class="is-marked"><mark class="m-${m[1]}">${m[2]}</mark>${m[3]}</i>` : `<i>${w}</i>`; }).join(' ');
  sayWords = $$('i', say);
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

const hero = $('.h'), stage = $('.h-stage'), role = $('.h-role'), name = $('.h-name'), far = $('.h-far'), near = $('.h-near'), me = $('.h-me h2'), jack = $('.h-jack'), disc = $('.h-disc');
const work = $('.w'), strip = $('.w-strip'), cards = $$('.w-strip li');
const about = $('.a'), track = $('.a-track'), way = $('.a-way'), drumBox = $('.a-drum'), names = $$('.a-drum li'), print = $('.a-pic');
let vh = 0, at = {};

// lines set exactly as wide as their place
function fit(el, width, most = Infinity) {
  el.style.fontSize = '100px';
  const w = el.getBoundingClientRect().width;
  el.style.fontSize = `${Math.min(most, 100 * width / w).toFixed(2)}px`;
}
function measure() {
  vh = stage.clientHeight;
  $$('span', name).forEach((el) => fit(el, name.clientWidth));
  const title = $('.c-title'), words = $$('.c-title > span');
  title.style.fontSize = '100px';
  title.style.fontSize = `${Math.min(vh * 0.21, 100 * (foot.clientWidth - 40) / Math.max(...words.map((el) => el.getBoundingClientRect().width))).toFixed(2)}px`;
  at = { way: hero.offsetHeight - 2 * vh, work: topOf(work), about: topOf(about), end: topOf(foot), page: root.scrollHeight };
  // (always the same speed, whatever the length of the words)
  track.style.animationDuration = `${($('p', track).offsetWidth / 62).toFixed(2)}s`;
  measureDrum();
  // (so far up that the houses have left the place of the words)
  at.up = Math.max(far.offsetTop - vh * 0.06, far.offsetTop + far.offsetWidth * 0.72 - $('.h-me').offsetTop);
  at.rise = riseEls.map(topOf);
  step = Math.max(1, cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : 1);
  drawnAtX = -1;
}

let jackUp = false;
// (touched, I duck and come up again)
jack.addEventListener('click', () => { jack.classList.remove('is-up'); setTimeout(() => jack.classList.toggle('is-up', jackUp), 420); });
// hero: the land comes up faster the nearer it is, the name goes down behind it
function drawHero(y) {
  if (y > at.way + 2 * vh) return;
  const p = clamp(y / at.way), z = clamp(p / 0.56), k = reduced ? 0 : 1, up = at.up, on = smooth(0.56, 1, p) * vh * 0.42;
  put(name, move(0, z * vh * 0.2 * k), 1 - smooth(0.75, 1, z));
  put(role, move(0, -z * vh * 0.1 * k), 1 - smooth(0.1, 0.5, z));
  put(far, move(0, -z * up - on, 1 + z * 0.16 * k));
  put(near, move(0, -z * up * 1.2 - on, 1 + z * 0.16 * k));
  put(me, 'none', smooth(0.44, 0.52, p));
  // (the round rolls in from the side, as far as it turns; there, I come up in it)
  const roll = 1 - smooth(0.36, 0.6, p), from = innerWidth * 1.05;
  put(jack, move(roll * from * k, 0), p < 0.34 ? 0 : 1);
  put(disc, `rotate(${(roll * from / (disc.clientWidth / 2) * k).toFixed(3)}rad)`);
  if (p > 0.58 !== jackUp && (p > 0.58 || p < 0.5)) { jackUp = !jackUp; jack.classList.toggle('is-up', jackUp); }
  const n = sayWords.length;
  sayWords.forEach((w, i) => {
    const f = smooth(0, 1, (p - 0.52 - (i / n) * 0.34) / 0.08), big = w.className ? 0.75 + 0.25 * f : 1;
    put(w, reduced ? 'none' : move(0, (1 - f) * 14, big), clamp((p - 0.46) / 0.06) * mixed(w.className ? 0 : 0.18, 1, f));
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

// colours: of each picture only the hue is taken. Lightness and strength are the
// same for all, so every ground fits the others and the words on it --------------
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const gam = (v) => Math.round(255 * clamp(v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
function hueOf([r, g, b]) {
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const l = Math.cbrt(0.4122 * R + 0.5363 * G + 0.0815 * B), m = Math.cbrt(0.2119 * R + 0.6807 * G + 0.1074 * B), s = Math.cbrt(0.0883 * R + 0.2817 * G + 0.63 * B);
  return Math.atan2(0.0259 * l + 0.7828 * m - 0.8087 * s, 1.978 * l - 2.4286 * m + 0.4506 * s);
}
function toned(h, L = 0.87, C = 0.09) {
  const a = Math.cos(h) * C, b = Math.sin(h) * C;
  const l = (L + 0.3963 * a + 0.2158 * b) ** 3, m = (L - 0.1056 * a - 0.0639 * b) ** 3, s = (L - 0.0895 * a - 1.2915 * b) ** 3;
  return [gam(4.0767 * l - 3.3077 * m + 0.231 * s), gam(-1.2685 * l + 2.6098 * m - 0.3413 * s), gam(-0.0042 * l - 0.7034 * m + 1.7076 * s)];
}
const css = (c) => `rgb(${c.map(Math.round).join(',')})`;
const tints = new Map(projects.map((p, i) => [p, toned(p.cover ? 5.1 : (i * 2.4) % 6.28)]));
const asking = new Map();
function tintOf(p) {
  if (!p.cover) return Promise.resolve(tints.get(p));
  if (!asking.has(p)) {
    asking.set(p, (async () => {
      const im = new Image();
      im.src = p.cover;
      await im.decode();
      const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
      c.width = 12; c.height = 15;
      g.drawImage(im, 0, 0, 12, 15);
      const d = g.getImageData(0, 0, 12, 15).data, sum = [0, 0, 0], bins = Array.from({ length: 12 }, () => [0, 0, 0, 0]);
      for (let i = 0; i < d.length; i += 4) {
        const rgb = [d[i], d[i + 1], d[i + 2]], c0 = (Math.max(...rgb) - Math.min(...rgb)) / 255;
        if (c0 < 0.05) continue;
        const bin = bins[Math.floor((hueOf(rgb) + Math.PI) / 6.2832 * 12) % 12];
        bin[3] += c0;
        rgb.forEach((v, k) => { bin[k] += v * c0; sum[k] += v; });
      }
      const best = bins.reduce((a, b) => (b[3] > a[3] ? b : a));
      if (best[3] > 0) tints.set(p, toned(hueOf([0, 1, 2].map((k) => best[k] / best[3]))));
      return tints.get(p);
    })().catch(() => tints.get(p)));
  }
  return asking.get(p);
}

// the selected projects: a row the phone itself scrolls, with the next card always
// in sight, and two arrows for those who do not swipe ---------------------------
let step = 1, drawnAtX = -1, card = -1;
const workNow = $('.w-count b', work), prev = $('.w-prev'), nextCard = $('.w-next'), badge = $('.w-all b'), cardPics = cards.map((li) => $('.w-pic', li).firstElementChild);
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
  const a = Math.floor(here), k = here - a, from = tints.get(selected[a]), to = tints.get(selected[Math.min(a + 1, selected.length - 1)]);
  work.style.backgroundColor = badge.style.backgroundColor = css(from.map((v, i) => mixed(v, to[i], smooth(0.1, 0.9, k))));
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
// (the hues are found one after the other, before they are needed)
new IntersectionObserver(async ([e], seen) => {
  if (!e.isIntersecting) return;
  seen.disconnect();
  for (const p of selected) { await tintOf(p); drawnAtX = -1; drawCards(); }
}, { rootMargin: '150% 0px' }).observe(work);

// what I do and love: the names round a drum. The page turns it, from the first to
// the last, and each name rests on the line for a moment ------------------------
const STEP = 15 * Math.PI / 180, drum = { R: 200, len: 1, pos: -1, on: -1 };
function measureDrum() {
  const h = drumBox.clientHeight, list = $('ol', drumBox), room = print.offsetLeft - drumBox.offsetLeft - 14;
  drum.R = h * 0.47;
  const lh = drum.R * Math.sin(STEP);
  list.style.fontSize = '100px';
  const longest = Math.max(...names.map((li) => li.offsetWidth));
  list.style.fontSize = `${Math.min(lh * 0.86, 100 * room / longest).toFixed(1)}px`;
  list.style.setProperty('--lh', `${lh.toFixed(1)}px`);
  drum.len = way.offsetHeight - 1.12 * vh;
  drum.pos = -1;
}
function drawDrum(y) {
  if (drum.pos >= 0 && (y + vh < at.about || y > at.end)) return;
  const n = names.length, q = clamp((y - at.about) / drum.len) * (n - 1), k = Math.floor(q), pos = k + smooth(0.14, 0.86, q - k);
  if (pos === drum.pos) return;
  drum.pos = pos;
  names.forEach((li, i) => {
    let d = (((i - pos) % n) + n) % n;
    if (d > n / 2) d -= n;
    const a = d * STEP, near = Math.max(0, 1 - Math.abs(d));
    put(li, `translate3d(0,${(Math.sin(a) * drum.R).toFixed(1)}px,${((Math.cos(a) - 1) * drum.R).toFixed(1)}px) rotateX(${(-a).toFixed(4)}rad)`, Math.max(near, 0.34 * clamp((5.4 - Math.abs(d)) / 2.6)));
  });
  const on = Math.round(pos);
  if (on === drum.on) return;
  if (drum.on >= 0) { names[drum.on].classList.remove('is-on'); if (y > at.about - vh * 0.5) sound.tick(); }
  names[on].classList.add('is-on');
  drum.on = on;
  showPrint(on);
}
// the new picture rises over the old one, and leans a little to the other side
let printAt = 0;
function showPrint(i) {
  const el = new Image(), now = performance.now(), quick = now - printAt < 260;
  printAt = now;
  el.alt = '';
  el.decoding = 'async';
  el.style.backgroundColor = loves[i][2];
  el.src = `img/print/${loves[i][1]}.webp`;
  print.append(el);
  while (print.children.length > 4) print.firstElementChild.remove();
  if (reduced) { print.replaceChildren(el); return; }
  print.style.transform = `rotate(${i % 2 ? 3 : -3}deg)`;
  el.animate(quick ? [{ opacity: 0 }, { opacity: 1 }] : [{ clipPath: 'inset(100% 0 0 0)', transform: 'scale(1.14)' }, { clipPath: 'inset(0 0 0 0)', transform: 'none' }], { duration: quick ? 220 : 620, easing: EASE }).onfinish = () => { while (el.previousElementSibling) el.previousElementSibling.remove(); };
}
// (all of them fetched before the drum is reached)
new IntersectionObserver(([e], seen) => {
  if (!e.isIntersecting) return;
  seen.disconnect();
  loves.forEach(([, file]) => { new Image().src = `img/print/${file}.webp`; });
}, { rootMargin: '120% 0px' }).observe(about);
// (a name touched comes to the line)
drumBox.addEventListener('click', (e) => { const b = e.target.closest('[data-love]'); if (b) scrollTo({ top: at.about + drum.len * b.dataset.love / (names.length - 1), behavior: reduced ? 'instant' : 'smooth' }); });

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
  if (layers.includes(sheetLayer)) { for (const k of ['chamber', 'sky', 'tower', 'cave', 'deep']) next[k] = 0; next.gallery = 1; }
  const key = Object.values(next).map((v) => v.toFixed(2)).join();
  if (key !== heard) { heard = key; sound.setMix(next); }
}

// scrolling: at most one look a frame -----------------------------------------
let asked = false, part = '';
const ways = $$('.d-main a', dock), pill = $('.d-pill', dock);
function onFrame() {
  asked = false;
  const y = Math.max(0, scrollY);
  drawHero(y);
  drawRise(y);
  drawDrum(y);
  const mid = y + vh * 0.5, is = y > at.page - vh * 1.4 && mid > at.end ? 'contact' : mid > at.about ? 'about' : mid > at.work ? 'work' : y > at.way * 0.45 ? 'me' : 'top';
  if (is !== part) { part = is; mark(); shadeBar(); }
  mix(y);
}
const ask = () => { if (!asked) { asked = true; requestAnimationFrame(onFrame); } };
addEventListener('scroll', ask, { passive: true });
function layout() { measure(); drawCards(); placeDock(); ask(); }
let width = innerWidth;
addEventListener('resize', () => {
  // (the browser's bar coming and going changes only the height)
  if (innerWidth === width) return;
  width = innerWidth;
  const k = card;
  layout();
  strip.scrollTo({ left: k * step, behavior: 'instant' });
  if (!all.hidden) drawAll();
});
// the browser's own bar takes the colour of what is under it
const themeEl = $('meta[name="theme-color"]');
function shadeBar() {
  const c = layers.includes(sheetLayer) ? css(tints.get(projects[open])) : layers.includes(allLayer) ? '#fff4ec' : { top: '#ff6a3d', me: '#ff6a3d', work: css(tints.get(selected[Math.max(0, card)])), about: '#1a1412', contact: '#ff6a3d' }[part];
  if (c && themeEl.content !== c) themeEl.content = c;
}

// layers over the page: all projects, one project. Each is a step of the
// browser's history, so the phone's own way back closes it ----------------------
const layers = [], pageTitle = document.title;
const allLayer = { el: all, page: 'projects', opened() { drawAll(); $('.g-back').focus({ preventScroll: true }); } };
const sheetLayer = { el: sheet, opened() { $('.d-close').focus({ preventScroll: true }); } };
function cover() {
  const n = layers.length, project = layers.includes(sheetLayer);
  root.classList.toggle('is-covered', n > 0);
  main.inert = foot.inert = n > 0;
  layers.forEach((l, i) => { l.el.inert = i < n - 1; });
  $('.d-main').inert = project;
  $('.d-sheet').inert = !project;
  dock.classList.toggle('is-sheet', project);
  document.title = layers.includes(allLayer) ? `${t('projects.all')}, Jacob Weissenbäck` : pageTitle;
  more(false);
  mark();
  placeDock();
  shadeBar();
  mix(Math.max(0, scrollY));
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
  l.from?.focus?.({ preventScroll: true });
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
addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (moreOpen) more(false); else closeLayer(); } });
$('.g-back').addEventListener('click', () => closeLayer());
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
  if (id === 'projects') { if (layers.length) all.scrollTo({ top: 0, behavior: 'smooth' }); else openLayer(allLayer, a); return; }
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
  const id = layers.includes(allLayer) ? 'projects' : part, on = ways.find((a) => a.getAttribute('href') === `#${id}`);
  ways.forEach((a) => { if (a === on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  pill.style.opacity = on ? 1 : 0;
  if (on) { pill.style.transform = `translate3d(${on.offsetLeft}px,0,0)`; pill.style.width = `${on.offsetWidth}px`; }
}
function more(to) {
  if (to === moreOpen) return;
  moreOpen = to;
  if (to) moreEl.hidden = false;
  else setTimeout(() => { if (!moreOpen) moreEl.hidden = true; }, reduced ? 0 : 420);
  dock.classList.toggle('is-more', to);
  moreBtn.setAttribute('aria-expanded', to);
  moreBtn.setAttribute('aria-label', t(to ? 'close' : 'menu'));
  placeDock();
}
moreBtn.addEventListener('click', () => more(!moreOpen));

// all projects: two columns; the right one starts lower and both end together ---
const kindsBox = $('.g-kinds'), cols = $$('.g-cols ol'), yearPick = $('select', all), allCount = $('.w-count b', all);
kindsBox.append(...kinds);
const tiles = projects.map((p, i) => make(`<li><button type="button" data-project="${i}"><span class="g-pic" style="background:${css(tints.get(p))}">${picture(p)}</span><b>${p.title}</b><span class="g-kind"></span></button></li>`));
const chosen = { kind: '', year: '' };
const years = [...new Set(projects.map((p) => p.year))].sort((a, b) => b - a);
const fits = (p, kind, year) => (!kind || p.discipline === kind) && (!year || p.year === year);
function drawAll() {
  if (all.hidden) return;
  const p = clamp(all.scrollTop / Math.max(1, all.scrollHeight - all.clientHeight));
  put(cols[1], reduced ? 'none' : move(0, mixed(44, cols[0].offsetHeight - cols[1].offsetHeight, p)));
}
let allAsked = false;
all.addEventListener('scroll', () => { if (!allAsked) { allAsked = true; requestAnimationFrame(() => { allAsked = false; drawAll(); }); } }, { passive: true });
function filter(anew) {
  if (!projects.some((p) => fits(p, chosen.kind, chosen.year))) chosen.kind = '';
  const list = tiles.filter((_, i) => fits(projects[i], chosen.kind, chosen.year));
  cols.forEach((c, k) => c.replaceChildren(...list.filter((_, i) => i % 2 === k)));
  allCount.textContent = list.length;
  kinds.forEach((b) => {
    b.setAttribute('aria-pressed', b.dataset.cat === chosen.kind);
    b.disabled = !projects.some((p) => fits(p, b.dataset.cat, chosen.year));
  });
  if (!anew) return;
  all.scrollTop = 0;
  drawAll();
  if (!reduced) list.slice(0, 8).forEach((li, i) => li.animate([{ opacity: 0, transform: 'translate3d(0,26px,0) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: i * 35, easing: EASE, fill: 'backwards' }));
}
kinds.forEach((b) => b.addEventListener('click', () => { chosen.kind = b.dataset.cat; filter(true); }));
yearPick.addEventListener('change', () => { chosen.year = yearPick.value; filter(true); });
function writeLists() {
  yearPick.replaceChildren(...['', ...years].map((y) => new Option(y || t('years.all'), y, false, y === chosen.year)));
  tiles.forEach((li, i) => { $('.g-kind', li).textContent = `${cat(projects[i].discipline)}, ${projects[i].year}`; });
  cards.forEach((li, i) => { $('small', li).textContent = `${cat(selected[i].discipline)}, ${selected[i].year}`; });
}
writeLists();
filter();

// one project: its pictures, swiped through, its words, and the next one -------
const pics = $('.s-pics'), count = $('.d-sheet p'), next = $('.s-next');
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
  const paint = () => { if (open === i) { sheet.style.backgroundColor = css(tints.get(p)); shadeBar(); } };
  paint();
  tintOf(p).then(paint);
  tintOf(to).then((c) => { if (open === i) next.style.backgroundColor = css(c); });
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

// sound, off until it is asked for --------------------------------------------
const soundBtn = $('.d-sound');
const showSound = () => {
  soundBtn.setAttribute('aria-pressed', sound.isEnabled());
  $('.d-word').textContent = t(sound.isEnabled() ? 'sound.on' : 'sound.off');
};
soundBtn.addEventListener('click', () => { sound.setEnabled(!sound.isEnabled()); heard = ''; mix(Math.max(0, scrollY)); showSound(); });
['pointerdown', 'touchend'].forEach((type) => addEventListener(type, () => sound.wake(), { passive: true }));

// language --------------------------------------------------------------------
$$('.d-lang button').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
const showLang = () => $$('.d-lang button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === getLang()));
function words() { showLang(); showSound(); moreBtn.setAttribute('aria-label', t(moreOpen ? 'close' : 'menu')); prev.setAttribute('aria-label', t('card.prev')); nextCard.setAttribute('aria-label', t('project.next')); }
onLang(() => {
  words();
  writeWords();
  writeLists();
  if (open >= 0) writeSheet();
  if (layers.includes(allLayer)) document.title = `${t('projects.all')}, Jacob Weissenbäck`;
  layout();
  mark();
});
words();

// in: as soon as the first screen is there ------------------------------------
layout();
onFrame();
new ResizeObserver(layout).observe(main);
if (straight) openLayer(allLayer);
const first = $$('.h-far img, .h-near img').map((im) => im.decode());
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
  setTimeout(() => $('.loader')?.remove(), 900);
});
