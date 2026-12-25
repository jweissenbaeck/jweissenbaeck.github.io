// The page on a phone: a version of its own, light where the large one is dark.
// It is one morning: its colours come from the picture it opens with.
//   hero      sky, name, mountains and rocks, one behind the other. Scrolling,
//             the name sets behind the mountains and the land fills the screen
//   work      the selected projects as a pile of cards, swiped by hand; the
//             ground takes the hue of each one, always equally light
//   about     what I do: a picture whose outline turns from one shape into the
//             next with every skill
//   contact   the sky again
//   projects  a page of its own (#projects): every project, in two columns
// The dock at the lower edge is the one control: it opens into the menu, and
// over a project it becomes that project's.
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
const mail = $('.foot-mail').href, address = mail.replace('mailto:', '');
const profiles = $$('.foot-links a').map((a) => ({ href: a.href, name: a.textContent.trim() }));
const kinds = $$('.archive-filter button').map((b) => b.cloneNode(true));
const rights = $('.foot-meta p').textContent;
const outside = profiles.map((p) => `<a href="${p.href}" target="_blank" rel="noopener">${p.name}<i class="ar ar-up" aria-hidden="true"></i></a>`).join('');
const picture = (p, lazy = true) => (p.cover ? `<img src="${p.cover}" alt=""${lazy ? ' loading="lazy"' : ''} decoding="async">` : `<b class="letter" aria-hidden="true">${p.title[0]}</b>`);

// the page --------------------------------------------------------------------
const main = make(`<main>
<section class="h" id="top" aria-label="Introduction"><div class="h-stage">
  <div class="h-sky"><img src="img/dawn-sky.webp" alt=""></div>
  <div class="h-role"><p data-i18n="hero.what"></p><p data-i18n="hero.where"></p></div>
  <h1 class="h-name" aria-label="Jacob Weissenbäck"><span aria-hidden="true">Jacob</span><span aria-hidden="true">Weissenbäck</span></h1>
  <div class="h-far"><img src="img/dawn-far.webp" alt=""></div>
  <div class="h-near"><img src="img/dawn-near.webp" alt=""></div>
  <p class="h-say"></p>
</div></section>
<section class="w" id="work" aria-labelledby="work-title">
  <div class="w-head"><h2 class="big rise" id="work-title" data-rise="work.title"></h2><p class="w-count" aria-hidden="true"><b>1</b>/${selected.length}</p></div>
  <div class="w-deck">
    <ol class="w-cards">${selected.map((p) => `<li><button type="button" data-project="${projects.indexOf(p)}" aria-label="${p.title}">${picture(p, false)}</button></li>`).join('')}</ol>
    <div class="w-swipe" tabindex="-1" aria-hidden="true">${selected.map(() => '<i></i>').join('')}</div>
    <div class="w-cap glass" aria-hidden="true"><p><b></b><span></span></p><i class="ar"></i></div>
  </div>
  <a class="w-all" href="#projects"><span class="w-minis" aria-hidden="true">${selected.slice(-3).map((p) => `<i>${picture(p)}</i>`).join('')}</span>${said('projects.all')}<b>${projects.length}</b><i class="ar" aria-hidden="true"></i></a>
</section>
<section class="a" id="about" aria-labelledby="about-title">
  <h2 class="sr" id="about-title" data-i18n="whatido"></h2>
  <div class="a-band" aria-hidden="true"><div class="a-track">${'<p><span data-i18n="band.0"></span><i></i><span data-i18n="band.1"></span><i></i><span data-i18n="band.2"></span><i></i></p>'.repeat(3)}</div></div>
  <div class="a-way"><div class="a-stage">
    <div class="a-pic" aria-hidden="true"><div class="a-shape"></div></div>
    <ul class="a-list">${[0, 1, 2, 3, 4, 5, 6, 7].map((k) => `<li data-i18n="skill.${k}"></li>`).join(' ')}</ul>
  </div></div>
</section>
</main>`);
const foot = make(`<footer class="c" id="contact"><img class="c-sky" src="img/dawn-sky.webp" alt="">
  <h2 class="c-title rise" data-rise="hello.title"></h2>
  <a class="c-write" href="${mail}">${said('hello.write')}<i class="ar" aria-hidden="true"></i></a>
  <button class="c-copy glass" type="button"><span aria-live="polite"></span><i class="copy" aria-hidden="true"></i></button>
  <div class="c-links">${outside}</div>
  <div class="c-land"><div class="c-hills"><img src="img/dawn-far.webp" alt=""><img src="img/dawn-near.webp" alt=""></div><div class="c-meta"><p>${rights}</p><p><a href="legal.html#imprint" data-i18n="imprint"></a><a href="legal.html#privacy" data-i18n="privacy"></a></p></div></div>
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
    <div class="d-ways"><a href="#top" data-i18n="nav.home"></a><a href="#about" data-i18n="whatido"></a></div>
    <div class="d-set"><span class="d-lang" role="group" aria-label="Language / Sprache"><button type="button" data-lang="en" lang="en">English</button><button type="button" data-lang="de" lang="de">Deutsch</button></span>
      <button class="d-sound" type="button"><span class="d-bars" aria-hidden="true"><i></i><i></i><i></i></span><span class="d-word"></span></button></div>
    <div class="d-out">${outside}</div>
  </div>
  <nav class="d-row d-main" aria-label="Menu"><i class="d-pill" aria-hidden="true"></i>
    <a href="#work" data-i18n="nav.work"></a><a href="#projects" data-i18n="nav.projects"></a><a href="#contact" data-i18n="nav.contact"></a>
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
  say.innerHTML = t('hello').split(' ').map((w) => `<i>${w}</i>`).join(' ');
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

const hero = $('.h'), stage = $('.h-stage'), sky = $('.h-sky'), role = $('.h-role'), name = $('.h-name'), far = $('.h-far'), near = $('.h-near');
const work = $('.w'), deck = $('.w-deck'), swipe = $('.w-swipe'), cards = $$('.w-cards li'), cap = $('.w-cap');
const about = $('.a'), track = $('.a-track'), way = $('.a-way'), shape = $('.a-shape'), skills = $$('.a-list li');
const land = $('.c-hills');
let vw = 0, vh = 0, at = {};

// lines set exactly as wide as their place
function fit(el, width, most = Infinity) {
  el.style.fontSize = '100px';
  const w = el.getBoundingClientRect().width;
  el.style.fontSize = `${Math.min(most, 100 * width / w).toFixed(2)}px`;
}
function measure() {
  vw = stage.clientWidth;
  vh = stage.clientHeight;
  $$('span', name).forEach((el) => fit(el, name.clientWidth));
  const title = $('.c-title'), inner = foot.clientWidth - 40;
  title.style.fontSize = '100px';
  title.style.fontSize = `${Math.min(vh * 0.24, 100 * inner / title.getBoundingClientRect().width).toFixed(2)}px`;
  at = { way: hero.offsetHeight - 2 * vh, work: topOf(work), about: topOf(about), skills: topOf(way), end: topOf(foot), page: root.scrollHeight };
  at.turn = way.offsetHeight - vh;
  at.set = $('p', track).getBoundingClientRect().width;
  at.far = far.offsetTop;
  at.rise = riseEls.map(topOf);
  cardW = deck.clientWidth;
  drawnAtX = -1;
}

// hero: the land comes up faster the nearer it is, the name goes down behind it
function drawHero(y) {
  if (y > at.way + 2 * vh) return;
  const p = clamp(y / at.way), z = clamp(p / 0.56), k = reduced ? 0 : 1, up = at.far - vh * 0.06, on = smooth(0.56, 1, p) * vh * 0.42;
  put(sky, move(0, -z * vh * 0.1 * k));
  put(name, move(0, z * vh * 0.2 * k), 1 - smooth(0.75, 1, z));
  put(role, move(0, -z * vh * 0.1 * k), 1 - smooth(0.1, 0.5, z));
  put(far, move(0, -z * up - on, 1 + z * 0.16 * k));
  put(near, move(0, -z * up * 1.24 - on, 1 + z * 0.4 * k));
  const n = sayWords.length;
  sayWords.forEach((w, i) => { const f = smooth(0, 1, (p - 0.46 - (i / n) * 0.42) / 0.09); put(w, reduced ? 'none' : move(0, (1 - f) * 14), clamp((p - 0.4) / 0.08) * mixed(0.16, 1, f)); });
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
const INK = [33, 16, 38];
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

// the pile: a clear strip over it is what the finger scrolls; the cards follow it.
// The first is drawn away to the side, the next ones come up from under it -------
let cardW = 1, drawnAtX = -1, drawnSpread = -1, card = -1, spread = 0;
const capTitle = $('b', cap), capKind = $('span', cap), workNow = $('.w-count b', work), cardPics = cards.map((li) => $('button', li).firstElementChild);
function drawCards() {
  const here = clamp(swipe.scrollLeft / Math.max(1, swipe.clientWidth), 0, cards.length - 1);
  if (here === drawnAtX && spread === drawnSpread) return;
  drawnAtX = here; drawnSpread = spread;
  cards.forEach((li, i) => {
    const d = i - here;
    if (d <= -1 || d > 3.4) { put(li, 'none', 0); return; }
    if (d < 0) {
      put(li, `translate3d(${(d * (vw + cardW) / 2 * 1.1).toFixed(1)}px,${(d * -10).toFixed(1)}px,0) rotate(${reduced ? 0 : (d * 11).toFixed(2)}deg)`);
      put(cardPics[i], move(reduced ? 0 : -d * cardW * 0.16, 0, 1.0001));
    } else {
      const k = Math.min(d, 3), open = 1 + spread * 2.6;
      put(li, `translate3d(0,${(-k * 13 * open).toFixed(1)}px,0) scale(${(1 - k * 0.065).toFixed(4)}) rotate(${(reduced ? 0 : k * spread * (i % 2 ? 5 : -5)).toFixed(2)}deg)`, 1 - smooth(2, 3, d));
      put(cardPics[i], 'none');
    }
  });
  const a = Math.floor(here), k = here - a, from = tints.get(selected[a]), to = tints.get(selected[Math.min(a + 1, selected.length - 1)]);
  work.style.backgroundColor = css(from.map((v, i) => mixed(v, to[i], smooth(0.1, 0.9, k))));
  const now = Math.round(here);
  if (now === card) return;
  const dir = now > card ? 1 : -1, first = card < 0;
  card = now;
  workNow.textContent = now + 1;
  writeCap();
  if (!reduced && !first) [capTitle, capKind].forEach((el, i) => el.animate([{ transform: `translate3d(0,${dir * 18}px,0)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: i * 40, easing: EASE, fill: 'backwards' }));
  shadeBar();
}
function writeCap() {
  if (card < 0) return;
  const p = selected[card];
  capTitle.textContent = p.title;
  capKind.textContent = `${cat(p.discipline)}, ${p.year}`;
}
cards.forEach((li, i) => { li.style.zIndex = cards.length - i; });
let cardsAsked = false;
swipe.addEventListener('scroll', () => { if (!cardsAsked) { cardsAsked = true; requestAnimationFrame(() => { cardsAsked = false; drawCards(); }); } }, { passive: true });
swipe.addEventListener('click', () => openProject(projects.indexOf(selected[card]), $('button', cards[card])));
// (by keyboard or a screen reader: the card reached is the one on top)
cards.forEach((li, i) => $('button', li).addEventListener('focus', () => swipe.scrollTo({ left: i * swipe.clientWidth, behavior: 'instant' })));
// (the hues are found one after the other, before they are needed)
new IntersectionObserver(async ([e], seen) => {
  if (!e.isIntersecting) return;
  seen.disconnect();
  for (const p of selected) { await tintOf(p); drawnAtX = -1; drawCards(); }
}, { rootMargin: '150% 0px' }).observe(work);

// what I do: one outline for each skill, in polar form; between two of them the
// outline is on its way from one to the other -----------------------------------
const POINTS = 120, square = (n, c) => (a) => c / (Math.abs(Math.cos(a)) ** n + Math.abs(Math.sin(a)) ** n) ** (1 / n), waves = (n, c, d) => (a) => c + d * Math.cos(n * a);
const outlines = [square(5, 0.86), waves(8, 0.9, 0.085), () => 0.98, waves(4, 0.83, 0.15), square(1.35, 0.98), waves(12, 0.92, 0.065), waves(3, 0.86, 0.12), waves(6, 0.88, 0.11)]
  .map((f) => Array.from({ length: POINTS }, (_, i) => f(i / POINTS * Math.PI * 2)));
// (each skill shows work of its kind)
const fitting = ['UI / UX Design', 'UI / UX Design', 'UI / UX Design', 'UI / UX Design', 'Video Editing', 'Video Editing', 'Photography', 'Photography'];
const used = {};
const shown = fitting.map((kind) => { const own = selected.filter((p) => p.cover && p.discipline === kind), pool = own.length ? own : selected; used[kind] = (used[kind] ?? -1) + 1; return pool[used[kind] % pool.length]; });
shape.innerHTML = shown.map((p) => picture(p)).join('');
const skillPics = [...shape.children];
let skill = -1;
function drawSkills(y) {
  if (y + vh < at.skills || y > at.end + vh) return;
  const p = clamp((y - at.skills + vh * 0.25) / (at.turn + vh * 0.25)) * (skills.length - 0.001), i = Math.floor(p), k = smooth(0.55, 1, p - i);
  if (!reduced || i !== skill) {
    const a = outlines[i], b = outlines[Math.min(i + 1, outlines.length - 1)], turn = reduced ? 0 : p * 0.32;
    let s = '';
    for (let n = 0; n < POINTS; n++) {
      const r = mixed(a[n], b[n], reduced ? 0 : k) * 50, w = n / POINTS * Math.PI * 2 + turn;
      s += `${n ? ',' : ''}${(50 + r * Math.cos(w)).toFixed(2)}% ${(50 + r * Math.sin(w)).toFixed(2)}%`;
    }
    shape.style.clipPath = `polygon(${s})`;
  }
  skillPics.forEach((im, n) => { const d = p - n, on = n <= i + 1 && n >= i; put(im, on && !reduced ? move(0, 0, 1.16 - 0.1 * clamp(d)) : 'none', n === i ? 1 : n === i + 1 ? smooth(0.72, 0.95, p - i) : 0); });
  if (i === skill) return;
  skills[skill]?.classList.remove('is-now');
  skill = i;
  skills[i].classList.add('is-now');
}

// the band drifts with the page
function drawBand(y) {
  if (reduced || y + vh < at.about || y > at.about + 400 || !at.set) return;
  track.style.transform = `translate3d(${(-((y - at.about + vh) * 0.5) % at.set).toFixed(2)}px,0,0)`;
}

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
let soft = scrollY, drawnAt = 0, asked = false, part = '';
const ways = $$('.d-main a', dock), pill = $('.d-pill', dock);
function onFrame() {
  asked = false;
  const y = Math.max(0, scrollY);
  drawHero(y);
  drawRise(y);
  if (y + vh > at.work && y < at.work + vh) { spread = reduced ? 0 : 1 - smooth(0.25, 1, (y + vh - at.work) / vh); drawCards(); }
  if (!reduced && y + vh > at.end) put(land, move(0, (1 - clamp((y + vh - at.end) / (at.page - at.end))) * vh * 0.16));
  // (the shapes and the band follow the finger softly and glide to their rest,
  // instead of starting and stopping with it)
  const now = performance.now(), gone = Math.min(50, now - drawnAt);
  drawnAt = now;
  soft = reduced || Math.abs(y - soft) > vh * 2 ? y : mixed(y, soft, Math.exp(-gone / 120));
  if (Math.abs(y - soft) < 0.3) soft = y;
  drawBand(soft);
  drawSkills(soft);
  const mid = y + vh * 0.5, is = y > at.page - vh * 1.4 && mid > at.end ? 'contact' : mid > at.about ? 'about' : mid > at.work ? 'work' : y > at.way * 0.45 ? 'land' : 'top';
  if (is !== part) { part = is; mark(); shadeBar(); }
  mix(y);
  if (soft !== y) ask();
}
const ask = () => { if (!asked) { asked = true; requestAnimationFrame(onFrame); } };
addEventListener('scroll', () => { if (moreOpen) more(false); ask(); }, { passive: true });
function layout() { measure(); drawCards(); placeDock(); ask(); }
let width = innerWidth;
addEventListener('resize', () => {
  // (the browser's bar coming and going changes only the height)
  if (innerWidth === width) return;
  width = innerWidth;
  const k = card;
  layout();
  swipe.scrollTo({ left: k * swipe.clientWidth, behavior: 'instant' });
  if (!all.hidden) drawAll();
});
// the browser's own bar takes the colour of what is under it
const themeEl = $('meta[name="theme-color"]');
function shadeBar() {
  const c = layers.includes(sheetLayer) ? css(tints.get(projects[open])) : layers.includes(allLayer) ? '#ebe6ff' : { top: '#9ea3e6', land: css(INK), work: css(tints.get(selected[Math.max(0, card)])), about: '#ffcb57', contact: '#b3b0ff' }[part];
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
  const y = { top: 0, work: at.work, about: at.about, contact: at.page }[id];
  if (y === undefined) return;
  scrollTo({ top: y, behavior: reduced || Math.abs(y - scrollY) > vh * 2.5 ? 'instant' : 'smooth' });
}
document.addEventListener('click', (e) => {
  if (moreOpen && !e.target.closest('.d')) more(false);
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
  dock.style.width = `${moreOpen ? Math.min(innerWidth - 24, 400) : row.offsetWidth}px`;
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
all.addEventListener('scroll', () => { if (moreOpen) more(false); if (!allAsked) { allAsked = true; requestAnimationFrame(() => { allAsked = false; drawAll(); }); } }, { passive: true });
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
  writeCap();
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
  const el = from.querySelector('.g-pic') || from, was = el.getBoundingClientRect();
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

// the address, for those who write from somewhere else ------------------------
const copyBtn = $('.c-copy'), copyWord = $('span', copyBtn);
let copied = 0;
const showCopy = () => { copyWord.textContent = copied ? t('hello.copied') : address; copyBtn.setAttribute('aria-label', `${t('hello.copy')}: ${address}`); };
copyBtn.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(address); } catch (e) { location.href = mail; return; }
  clearTimeout(copied);
  copied = setTimeout(() => { copied = 0; showCopy(); }, 1800);
  showCopy();
});

// language --------------------------------------------------------------------
$$('.d-lang button').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
const showLang = () => $$('.d-lang button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === getLang()));
function words() { showLang(); showCopy(); showSound(); moreBtn.setAttribute('aria-label', t(moreOpen ? 'close' : 'menu')); }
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
const first = $$('.h-stage img').map((im) => im.decode());
Promise.race([Promise.allSettled([document.fonts.load('700 40px Archivo'), document.fonts.ready, ...first]), new Promise((r) => setTimeout(r, 5000))]).then(() => {
  layout();
  mark();
  // (what the phone has to prepare before it can draw it for the first time, cards,
  // shadows, glass, is drawn once behind the loader, not during the first scroll)
  const once = make('<div class="once" aria-hidden="true" inert></div>');
  once.append(work.cloneNode(true));
  $$('[id]', once).forEach((el) => el.removeAttribute('id'));
  once.firstElementChild.removeAttribute('id');
  document.body.append(once);
  return new Promise((r) => setTimeout(r, 260)).then(() => once.remove());
}).then(() => {
  root.classList.remove('is-loading');
  root.classList.add('is-in');
  dock.classList.remove('is-away');
  setTimeout(() => $('.loader')?.remove(), 900);
});
