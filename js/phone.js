// The page on a phone: a version of its own. No 3D and no picture of it: a
// poster of type, pictures and depth. It begins in black; the colour comes from
// the projects.
//   hero      the name, and between its lines a window that grows over the screen
//   work      the selected projects, swiped through, the page taking their colour
//   about     what I do, line by line, from both sides, under the moving band
//   contact   light and plain: how to reach me
//   projects  a page of its own (#projects): every project in one list; the one
//             read shows its picture
// The page scrolls as the phone itself scrolls. What moves is only moved or
// faded, by one function a frame (onFrame), never laid out or painted anew.
// The words, the projects and the footer are those of index.html.
import * as sound from './sound.js';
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
// (photographs fill a whole screen better than drawings of one)
const wide = selected.filter((p) => p.cover && p.discipline !== 'UI / UX Design');
const reel = (wide.length ? wide : selected).slice(0, 5).map((p) => p.cover);
const hero = make(`<section class="q-hero" id="top" aria-label="Introduction"><div class="q-stage">
  <p class="q-first" aria-hidden="true"><span>Jacob</span></p>
  <div class="q-window" aria-hidden="true"><div class="q-reel"><img src="${reel[0]}" alt=""><div class="q-dim"></div></div></div>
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
$('.foot-inner').replaceChildren(make(`<div class="f-hello">
  <h2><span data-i18n="hello.1">${t('hello.1')}</span><span data-i18n="hello.2">${t('hello.2')}</span></h2>
  <div class="f-window" aria-hidden="true"><img src="${reel[Math.min(2, reel.length - 1)]}" alt="" loading="lazy" decoding="async"></div></div>`),
make(`<p class="f-text" data-i18n="hello.text">${t('hello.text')}</p>`),
make(`<div class="f-write"><a href="${$('.foot-mail').href}">${said('hello.write')}<i aria-hidden="true"></i></a><button type="button"><span aria-live="polite"></span><i class="f-copy" aria-hidden="true"></i></button></div>`),
make(`<ul class="f-links">${$$('.foot-links a').map((a) => `<li><a href="${a.href}" target="_blank" rel="noopener">${a.textContent.trim()}<i aria-hidden="true"></i></a></li>`).join('')}</ul>`),
$('.foot-meta'));
$('.foot').removeAttribute('style');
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

const stage = $('.q-stage'), first = $('.q-first'), last = $('.q-last'), windowEl = $('.q-window'), reelEl = $('.q-reel');
const dim = $('.q-dim'), role = $('.q-role'), hint = $('.q-scroll'), foot = $('.foot'), footPic = $('.f-window img');
const lines = $$('li', about), rows = $$('.q-list li', index), look = $('.q-look');
const cardsEl = $('.q-cards'), cards = $$('.q-cards li', work), bandTrack = $('.band-track');
let vw = 0, vh = 0, at = {}, grown = 6;

function measure() {
  vw = stage.clientWidth;
  vh = stage.clientHeight;
  // how far the window has to grow until its straight sides and its point have left the screen
  const w = windowEl.offsetWidth, h = windowEl.offsetHeight;
  grown = Math.max(vw / w * 1.5, vh / h * 2.1);
  at = { ww: w, wh: h, near: at.near, mid: at.mid, way: hero.offsetHeight - 2 * vh, work: topOf(work), about: topOf(about), end: topOf(foot), band: topOf(band), page: root.scrollHeight };
  at.lines = lines.map((el) => topOf(el) + el.offsetHeight / 2);
  at.set = $('.band-set').offsetWidth;
  measureCards();
}

// hero: the two lines of the name part, the window between them grows
function drawHero(y) {
  if (y > at.way + 2 * vh) return;
  const p = clamp(y / at.way), z = clamp(p / 0.46), e = z * z * (3 - 2 * z);
  const s = reduced ? mixed(1, grown, z > 0.5 ? 1 : 0) : Math.pow(grown, e);
  put(first, move(0, -e * vh * 0.55), 1 - smooth(0.5, 0.95, z));
  put(last, move(0, e * vh * 0.6), 1 - smooth(0.5, 0.95, z));
  put(windowEl, move(0, -y * 0.02 + (vh / 2 - at.mid) * e, s));
  // (the picture in it is held against that, so it opens rather than being blown up)
  // (and is never smaller than what the window shows of it)
  const seen = Math.min(1.12, Math.max(at.ww * s / vw, at.wh * s / vh) * 1.06);
  put(reelEl, `scale(${(Math.max(mixed(0.66, 1.12, e), seen) / s).toFixed(5)})`);
  put(role, move(0, e * vh * 0.6), 1 - smooth(0.05, 0.5, z));
  put(hint, 'none', 1 - smooth(0, 0.15, z));
  put(dim, 'none', 0.1 + 0.62 * smooth(0.42, 0.62, p));
  const n = sayWords.length;
  sayWords.forEach((w, i) => {
    const k = smooth(0, 1, (p - 0.5 - (i / n) * 0.36) / 0.12);
    put(w, reduced ? 'none' : move(0, (1 - k) * 26), k);
  });
  put(sayEl, move(0, reduced ? 0 : -smooth(0.5, 1, p) * vh * 0.06), p < 0.46 ? 0 : 1);
}
function measureHero() { at.mid = windowEl.offsetTop + windowEl.offsetHeight / 2; }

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
  put(bandTrack, move(-(((y - at.band + vh) * 1.15) % at.set), 0));
}

// the end: the picture in its window moves against the page
function drawFoot(y) {
  if (reduced || y + vh < at.end) return;
  put(footPic, move(0, (clamp((y + vh - at.end) / foot.offsetHeight) - 1) * footPic.offsetHeight * 0.22));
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
// the colour of a picture: its strongest one, made dark enough to read on
const tints = new Map();
async function tintOf(p) {
  if (tints.has(p)) return tints.get(p);
  let tint = '#070707';
  if (p.cover) {
    try {
      const im = new Image();
      im.src = p.cover;
      await im.decode();
      const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
      c.width = 10; c.height = 12;
      g.drawImage(im, 0, 0, 10, 12);
      const d = g.getImageData(0, 0, 10, 12).data, bins = Array.from({ length: 12 }, () => ({ w: 0, x: 0, y: 0, s: 0 }));
      for (let i = 0; i < d.length; i += 4) {
        const [r, gr, b] = [d[i] / 255, d[i + 1] / 255, d[i + 2] / 255], hi = Math.max(r, gr, b), lo = Math.min(r, gr, b), c0 = hi - lo;
        if (c0 < 0.05) continue;
        const h = ((hi === r ? (gr - b) / c0 : hi === gr ? 2 + (b - r) / c0 : 4 + (r - gr) / c0) * 60 + 360) % 360, bin = bins[Math.floor(h / 30)];
        bin.w += c0; bin.x += Math.cos(h * Math.PI / 180) * c0; bin.y += Math.sin(h * Math.PI / 180) * c0; bin.s += c0 * c0;
      }
      const top = bins.reduce((a, b) => (b.w > a.w ? b : a));
      if (top.w > 1) {
        const h = Math.atan2(top.y, top.x) * 180 / Math.PI, s = clamp(24 + top.s / top.w * 70, 24, 62);
        tint = `hsl(${h.toFixed(0)} ${s.toFixed(0)}% 17%)`;
      }
    } catch (e) { /* stays dark */ }
  }
  tints.set(p, tint);
  return tint;
}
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
  if (at.near) colour();
}
async function colour() {
  const k = card, tint = await tintOf(selected[k]);
  if (k === card) work.style.backgroundColor = tint;
  if (selected[k + 1]) tintOf(selected[k + 1]);
}
let cardsAsked = false;
cardsEl.addEventListener('scroll', () => { if (!cardsAsked) { cardsAsked = true; requestAnimationFrame(() => { cardsAsked = false; drawCards(); }); } }, { passive: true });
new IntersectionObserver(([e]) => { if (e.isIntersecting && !at.near) { at.near = true; colour(); } }, { rootMargin: '100% 0px' }).observe(work);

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
let asked = false, lastY = scrollY, turnedAt = scrollY;
const top = $('.top');
function onFrame() {
  asked = false;
  const y = Math.max(0, scrollY);
  drawHero(y);
  // (the head of the work and its cards arrive at two speeds)
  if (!reduced && y + vh > at.work && y < at.work + vh) put(cardsEl, move(0, clamp((at.work - y) / vh) * 110));
  drawBand(y);
  drawAbout(y);
  drawFoot(y);
  // the menu goes out of the way going down and comes back going up
  if ((y > lastY) !== (lastY > turnedAt)) turnedAt = lastY;
  if (y < vh * 0.1) top.classList.remove('is-away');
  else if (Math.abs(y - turnedAt) > 24) top.classList.toggle('is-away', y > turnedAt);
  lastY = y;
  // (its words are dark while light ground is under them)
  top.classList.toggle('is-light', !layers.length && ((y + 30 > at.band && y + 30 < at.about) || y + 30 > at.end));
  mix(y);
}
const ask = () => { if (!asked) { asked = true; requestAnimationFrame(onFrame); } };
addEventListener('scroll', ask, { passive: true });
let indexAsked = false;
index.addEventListener('scroll', () => { if (!indexAsked) { indexAsked = true; requestAnimationFrame(() => { indexAsked = false; drawIndex(); }); } }, { passive: true });
function layout() { measure(); measureHero(); drawCards(); ask(); }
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

// the pictures in the window of the hero, one cut after the other while it is
// looked at, until the visitor sets off
let shot = 0;
function roll() {
  reel.slice(1).forEach((src) => { const im = new Image(); im.alt = ''; im.src = src; im.decode().then(() => { im.className = 'is-off'; dim.before(im); }, () => {}); });
  if (reduced) return;
  setInterval(() => {
    const all = $$('img', reelEl);
    if (document.hidden || all.length < 2 || scrollY > vh * 0.25) return;
    all[shot].classList.add('is-off');
    shot = (shot + 1) % all.length;
    all[shot].classList.remove('is-off');
  }, 1300);
}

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
  sheet.style.backgroundColor = '#070707';
  tintOf(p).then((tint) => { if (open === i) sheet.style.backgroundColor = tint; });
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
layout();
onFrame();
if (straight) openLayer(indexLayer);
Promise.race([Promise.allSettled([document.fonts.ready, $('img', reelEl).decode()]), new Promise((r) => setTimeout(r, 5000))]).then(() => {
  layout();
  root.classList.remove('is-loading');
  root.classList.add('is-in');
  setTimeout(() => $('.loader').remove(), 900);
  setTimeout(roll, 900);
});
