import { createHero } from './hero.js';
import { loading, task, clamp, smooth as smoothstep, watchFrames } from './kit.js';
import { createSky } from './sky.js';
import { createWorks } from './works.js';
import { createCave } from './cave.js';
import { createGallery } from './gallery.js';
import * as sound from './sound.js';
import { t, cat, apply as applyLang, setLang, onLang, getLang } from './i18n.js';

// the page in the language chosen before (or the browser's), before anything else
applyLang();

const { gsap, ScrollTrigger, Lenis } = window;
gsap.registerPlugin(ScrollTrigger);
// on a phone the browser's bar comes and goes as you scroll, changing the
// height; the page is not laid out anew for that, or it would jump
ScrollTrigger.config({ ignoreMobileResize: true });

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const root = document.documentElement;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
// where the visitor is on the way down, for the sound: the flight (0..1), the
// arrival at the tower and its turning (0..1 each), the earth (0..2), the end
// (0..1), and how far inside a room behind a window (0..1)
const where = { hero: 0, sky: 0, a: 0, p: 0, e: 0, foot: 0, inside: 0 };

// the visitor's eye: where the pointer is, eased. Without a pointer it rests mid-screen.
const pointer = { x: innerWidth / 2, y: innerHeight / 2, moved: false };
const eye = { x: innerWidth / 2, y: innerHeight / 2 };
addEventListener('pointermove', (e) => {
  pointer.x = e.clientX; pointer.y = e.clientY;
  if (e.pointerType === 'mouse') pointer.moved = true;
}, { passive: true });
gsap.ticker.add(() => {
  const tx = pointer.moved ? pointer.x : innerWidth / 2;
  const ty = pointer.moved ? pointer.y : innerHeight / 2;
  eye.x += (tx - eye.x) * 0.08;
  eye.y += (ty - eye.y) * 0.08;
});
// the eye as -1..1 across the screen (y up), for the scenes that follow it
const aim = (k = 1) => [(eye.x / innerWidth * 2 - 1) * k, -(eye.y / innerHeight * 2 - 1) * k];

// smooth scroll ---------------------------------------------------------------
// After a reload the page comes back where it was, but only once it is fully
// built (the browser would restore the position before the pinned parts have
// their length, and land somewhere else)
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
let resumeAt = 0;
// coming back (from the imprint, say), the answer given at the gate still holds:
// no question, no beginning again (true / false: with sound or without)
let resumeSound = null;
// (only on a reload or going back, as a browser would; a fresh visit starts at the top)
const navType = performance.getEntriesByType?.('navigation')[0]?.type;
if (navType === 'reload' || navType === 'back_forward') {
  try {
    resumeAt = +sessionStorage.getItem('jw-scroll') || 0;
    const s = sessionStorage.getItem('jw-sound');
    if (s === '1' || s === '0') resumeSound = s === '1';
  } catch (e) { /* private mode */ }
}
const keepSound = (on) => { try { sessionStorage.setItem('jw-sound', on ? '1' : '0'); } catch (e) { /* ignore */ } };
addEventListener('pagehide', () => { try { sessionStorage.setItem('jw-scroll', String(Math.round(scrollY))); } catch (e) { /* ignore */ } });
scrollTo(0, 0);
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}

$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const id = a.getAttribute('href');
  if (id.length < 2 || id[0] !== '#') return;
  const target = id === '#top' ? 0 : $(id);
  if (target === null) return;
  e.preventDefault();
  let y = target === 0 ? 0 : target.getBoundingClientRect().top + (lenis ? lenis.scroll : scrollY) - (id === '#work' ? 110 : 0);
  // the work is the tower at its first window (its heading is pinned with it,
  // so where it stands on the screen says nothing of where that is)
  if (id === '#work' && workAt) y = workAt();
  // the about is read at the end of its cave, where everything has come in
  if (id === '#about') y = target.offsetTop + target.offsetHeight - innerHeight;
  if (lenis) lenis.scrollTo(y, { duration: id === '#top' ? 2.6 : 1.8 });
  else scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
}));

// menu (phones): the sections, all projects and the ways out, over the page --
const menu = $('.menu'), menuBtn = $('.menu-btn');
let menuOpen = false;
function setMenu(open) {
  if (open === menuOpen) return;
  menuOpen = open;
  menuBtn.setAttribute('aria-expanded', open);
  $('.menu-label', menuBtn).textContent = t(open ? 'close' : 'menu');
  gsap.killTweensOf(menu);
  if (open) {
    menu.hidden = false;
    lenis?.stop();
    // it rises from below, as the index does; the words come up after it
    gsap.fromTo(menu, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: reduced ? 0 : 0.9, ease: 'expo.inOut' });
    if (!reduced) {
      gsap.fromTo($$('.menu-in', menu), { yPercent: 110 }, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: 0.07, delay: 0.35 });
      gsap.fromTo([$('.menu-index', menu), $('.menu-foot', menu)], { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, delay: 0.6 });
    }
  } else {
    lenis?.start();
    gsap.to(menu, { clipPath: 'inset(0 0 100% 0)', duration: reduced ? 0 : 0.7, ease: 'expo.inOut', onComplete: () => { menu.hidden = true; } });
  }
}
menuBtn.addEventListener('click', () => setMenu(!menuOpen));
// a section chosen: the menu goes first (caught on the way down), then the
// page travels there by the link's own way
menu.addEventListener('click', (e) => { if (e.target.closest('a[href^="#"]')) setMenu(false); }, true);
$('.menu-index', menu).addEventListener('click', () => { setMenu(false); openArchive(); });
addEventListener('keydown', (e) => { if (menuOpen && e.key === 'Escape') setMenu(false); });
// grown past a phone, there is the menu bar again
addEventListener('resize', () => { if (menuOpen && innerWidth > 760) setMenu(false); });

// scramble: letters settle one by one. The font is monospaced, so nothing shifts.
const GLYPHS = '#/\\_-+=<>*:01';
function scramble(el, duration = 0.55) {
  const text = el.dataset.plain ?? (el.dataset.plain = el.textContent);
  el._scr?.kill();
  const o = { p: 0 };
  el._scr = gsap.to(o, {
    p: 1, duration, ease: 'none',
    onUpdate() {
      const done = Math.floor(o.p * text.length);
      let out = '';
      for (let i = 0; i < text.length; i++) {
        const c = text[i];
        out += i < done || c === ' ' ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
    },
    onComplete() { el.textContent = text; },
  });
}
if (!reduced) {
  $$('[data-scramble]').forEach((el) => {
    const host = el.closest('a') || el;
    host.addEventListener('pointerenter', () => scramble(el, 0.45));
  });
}

// cursor ----------------------------------------------------------------------
// what the cursor shows for the thing under it (set up below on a fine pointer)
let cursorFrom = () => {};
// the window of the tower the cursor has settled on, where it is on the screen
// (set by the tower, frame by frame); and whether the hand is over a window
let cursorLock = null, cursorOnHit = false;
if (fine) {
  root.classList.add('has-cursor');
  const [cur, pail, word] = $$('.cursor'), label = $('.cursor-label', word);
  // (a state of the cursor, set on it and on its word together)
  const mark = (cls, on) => { cur.classList.toggle(cls, on); word.classList.toggle(cls, on); };
  const c = { x: -100, y: -100 };
  let scrolledAt = scrollY;
  // settled on a window, the frame leaves the hand and lies round the window,
  // as large as it and turned as it is turned to the eye, each corner on a
  // corner of it (the word stays with the hand); letting go, it comes back.
  // (drawn as a line through four points, which begin as the corners of the
  // square at the hand, so the square in its place is not seen to change)
  let lockK = 0, lockAt = null;
  const lockLines = $$('.cursor-lock polygon', cur);
  const sizeOf = () => (cur.classList.contains('is-view') ? 92 : cur.classList.contains('is-link') ? 34 : 8);
  const SQUARE = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  gsap.ticker.add((time, dt) => {
    c.x += (pointer.x - c.x) * 0.24;
    c.y += (pointer.y - c.y) * 0.24;
    cur.style.transform = pail.style.transform = word.style.transform = `translate3d(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px, 0)`;
    // (a lock not renewed this moment is gone: the tower is no longer drawn)
    const lock = cursorLock && performance.now() - cursorLock.t < 120 ? cursorLock : null;
    if (lock) lockAt = lock;
    if (lock || lockK) {
      lockK += ((lock ? 1 : 0) - lockK) * (1 - Math.exp(-dt / 1000 * (lock ? 13 : 11)));
      if (!lock && lockK < 0.003) lockK = 0;
      mark('is-lock', lockK > 0);
      if (lockK) {
        const e = lockK * lockK * (3 - 2 * lockK), h = sizeOf() / 2;
        const pts = SQUARE.map(([sx, sy], k) => {
          const [qx, qy] = lockAt.quad[k];
          return `${(sx * h + (qx - c.x - sx * h) * e).toFixed(1)},${(sy * h + (qy - c.y - sy * h) * e).toFixed(1)}`;
        }).join(' ');
        lockLines.forEach((l) => l.setAttribute('points', pts));
      }
    }
    // the page moving under a resting hand: what is under it now (the browser
    // tells of it only once the hand moves again)
    if (scrollY !== scrolledAt && pointer.moved) {
      scrolledAt = scrollY;
      cursorFrom(document.elementFromPoint(pointer.x, pointer.y));
    }
  });
  const on = (yes) => [cur, pail, word].forEach((x) => x.classList.toggle('is-on', yes));
  addEventListener('pointermove', () => on(true), { once: true });
  document.addEventListener('mouseleave', () => on(false));
  document.addEventListener('mouseenter', () => on(true));
  cursorFrom = (el) => {
    const t = el && el.closest('[data-cursor], a, button');
    const view = t && t.dataset.cursor;
    cursorOnHit = !!t && t.classList.contains('work-hit');
    mark('is-view', !!view);
    // (over a picture: a window of the tower, the one beside the names, a painting)
    mark('is-solid', !!view && !!t.closest('.work-hit, .archive-pic, .room-canvas'));
    cur.classList.toggle('is-link', !!t && !view);
    const paint = !t && !!el?.closest('.foot-in > span');
    cur.classList.toggle('is-paint', paint);
    pail.classList.toggle('is-paint', paint);
    if (view) label.textContent = view;
  };
  document.addEventListener('pointerover', (e) => cursorFrom(e.target));
}

// sound -----------------------------------------------------------------------
// (the one in the menu, and the one in the index, which covers the menu)
const soundBtns = $$('.sound');
const showSound = (on) => soundBtns.forEach((x) => {
  x.setAttribute('aria-pressed', on);
  $('.sound-label', x).textContent = t(on ? 'sound.on' : 'sound.off');
});
soundBtns.forEach((b) => b.addEventListener('click', () => {
  const on = !sound.isEnabled();
  sound.setEnabled(on);
  showSound(on);
  keepSound(on);
}));
// (the browser may keep the sound held back until a click, a tap or a key)
['pointerdown', 'keydown', 'touchend'].forEach((type) => addEventListener(type, () => sound.wake(), { passive: true }));

// the gate: once loaded, the page lies blurred behind a question, with sound
// or in silence; the answer lifts the blur and the page begins
const gate = $('.gate');
let gateOpen = false;
// how much the room behind follows the hand: not at all while the gate
// stands, coming back slowly once it is passed
const heroLook = { k: 0 };
function showGate(then) {
  gate.hidden = false;
  gateOpen = true;
  const lines = $$('.gate-in', gate), buttons = $$('.gate-actions button', gate);
  if (!reduced) {
    gsap.fromTo(gate, { '--blur': '0px', '--tint': 0 }, { '--blur': '22px', '--tint': 0.42, duration: 1.4, ease: 'power2.out' });
    // quiet and exact: the small line first, then each line of the title rises
    // from behind its edge, then the two choices
    gsap.fromTo(lines, { yPercent: 108 }, { yPercent: 0, duration: 1.5, ease: 'expo.out', stagger: 0.12, delay: 0.4 });
    gsap.fromTo(buttons, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 1.1, ease: 'power3.out', stagger: 0.07, delay: 0.95 });
  }
  // under the question, silence; resting on "Enter with sound" lets the first
  // room be heard, dull. The browser may hold any sound back until the first
  // click, tap or key; it is asked again at each (but not for "in silence")
  sound.startPrelude();
  const wake = (e) => {
    const off = e.target.closest?.('.gate-off') || (e.type === 'keydown' && document.activeElement?.closest?.('.gate-off'));
    if (!off && e.key !== 'Escape') sound.wakePrelude();
  };
  addEventListener('pointerdown', wake);
  addEventListener('keydown', wake);
  setTimeout(() => $('.gate-on', gate).focus({ preventScroll: true }), reduced ? 0 : 900);
  // resting the hand on "Enter with sound", the first room is heard, dull, as
  // if through the wall (once the browser lets any sound be heard at all)
  const on = $('.gate-on', gate);
  on.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && gateOpen) sound.setPreview(true); });
  on.addEventListener('pointerleave', () => { if (gateOpen) sound.setPreview(false); });
  const pass = (withSound) => {
    if (!gateOpen) return;
    gateOpen = false;
    removeEventListener('pointerdown', wake);
    removeEventListener('keydown', wake);
    // with sound, the first room at its full level, opening into the clear; in silence, silence
    sound.endPrelude(withSound);
    showSound(withSound);
    keepSound(withSound);
    const done = () => { gate.remove(); then(); };
    // the room behind begins to follow the hand again, slowly
    gsap.to(heroLook, { k: 1, duration: reduced ? 0 : 2.4, ease: 'power2.inOut', delay: reduced ? 0 : 0.6 });
    if (reduced) { done(); return; }
    // the title sinks back behind its edges, the rest fades, then the blur lifts
    gsap.timeline({ onComplete: done })
      .to(lines, { yPercent: -108, duration: 0.8, ease: 'power3.in', stagger: 0.06 }, 0)
      .to(buttons, { autoAlpha: 0, duration: 0.5, ease: 'power2.in' }, 0.1)
      .to(gate, { '--blur': '0px', '--tint': 0, duration: 1.3, ease: 'power2.inOut' }, 0.55);
  };
  $('.gate-on', gate).addEventListener('click', () => pass(true));
  $('.gate-off', gate).addEventListener('click', () => pass(false));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') pass(false); });
  // the focus stays on the two choices
  gate.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    const [a, b] = $$('.gate-actions button', gate);
    (document.activeElement === a ? b : a).focus();
  });
}

// hero ------------------------------------------------------------------------
const heroEl = $('.hero');
const stage = $('.hero-stage');
const about = $('.about');
const heroDone = task(3);
const hero = createHero($('.hero-canvas'), { onReady: () => { root.classList.add('scene-ready'); heroDone(); } });
if (!hero) { root.classList.add('no-webgl'); heroDone(); }

let heroP = 0;
function run() {
  if (!hero) return;
  if (!document.hidden && heroP < 0.999) hero.start(); else hero.stop();
}
function onHero(s) {
  heroP = s.progress;
  where.hero = heroP;
  hero?.setProgress(heroP);
  stage.style.visibility = heroP >= 0.999 ? 'hidden' : '';
  run();
}
ScrollTrigger.create({ trigger: heroEl, start: 'top top', end: 'bottom bottom', onUpdate: onHero, onRefresh: onHero });
document.addEventListener('visibilitychange', run);
if (hero && !reduced) {
  gsap.ticker.add(() => hero.setPointer(...aim(heroLook.k)));
}

// name and captions leave as the camera starts walking
gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: heroEl, start: 'top top', end: 'bottom bottom', scrub: true } })
  .to('.hero-title', { y: () => -innerHeight * 0.22, autoAlpha: 0, duration: 0.3 }, 0)
  .to('.hero-foot', { autoAlpha: 0, duration: 0.12 }, 0)
  .to('.hero-shade', { autoAlpha: 0, duration: 0.25 }, 0.55)
  .set({}, {}, 1);

// loader ----------------------------------------------------------------------
const loader = $('.loader');
const count = $('.loader-count');
const bar = $('.loader-bar i');
const load = { v: 0 };
const drawLoad = () => {
  count.textContent = String(Math.round(load.v * 100)).padStart(3, '0');
  bar.style.transform = `scaleX(${load.v})`;
};
gsap.set(['.hero-name', '.hero-rule', '.hero-role', '.hero-foot > *'], { autoAlpha: 0 });
// The page lets the visitor in only when everything is ready: every file loaded,
// every scene built and warmed (its materials compiled, its textures on the
// graphics card), so nothing is left to do in the middle of a scroll. The bar
// shows how much of that is done, and nothing else.
const fontsDone = task(1);
document.fonts.ready.then(fontsDone, fontsDone);
function loadTick() {
  const target = loading.total ? loading.done / loading.total : 0;
  load.v += (target - load.v) * 0.14;
  drawLoad();
  if (loading.done >= loading.total && load.v > 0.992) enter();
}
gsap.ticker.add(loadTick);

let entered = false;
// what is made once the visitor is in: the scenes further down, in the background
const onEntered = [];
// (from then on the frames are watched, and the scenes drawn smaller if need
// be; not before the blur of the question has gone, which costs a lot itself)
onEntered.push(() => setTimeout(watchFrames, 3000));
function enter() {
  if (entered) return;
  entered = true;
  gsap.ticker.remove(loadTick);
  // every scene measured, one after the other while nothing else is drawn, one
  // a frame, and set to the size this machine can draw smoothly (kit.js); each
  // its share of a frame, in ms, the sky beside it where it has one
  hero?.stop();
  // (and first the earth painted, see warmEarth)
  const measure = [() => warmEarth?.(), () => hero?.calibrate(8), () => works?.calibrate(8), () => gallery?.calibrate(13), () => caveLive.scene?.calibrate(8)];
  const next = () => {
    const f = measure.shift();
    if (f) { Promise.resolve(f()).then(() => requestAnimationFrame(next)); return; }
    run();
    liftLoader();
  };
  requestAnimationFrame(next);
}
function liftLoader() {
  gsap.timeline()
    .to(load, { v: 1, duration: 0.6, ease: 'power2.inOut', onUpdate: drawLoad })
    .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 1.2, ease: 'expo.inOut' })
    .add(() => {
      root.classList.remove('is-loading');
      if (resumeAt > 0) {
        ScrollTrigger.refresh();
        if (lenis) lenis.scrollTo(resumeAt, { immediate: true, force: true }); else scrollTo(0, resumeAt);
        ScrollTrigger.update();
      }
      // the page is there, blurred, until the sound is chosen; then it begins
      // (and, while the visitor looks round, the rooms behind the windows are
      // made ready). Coming back, it is simply there again, as it was left.
      if (resumeSound === null) { showGate(() => { lenis?.start(); intro(); onEntered.forEach((f) => f()); }); return; }
      gate.remove();
      heroLook.k = 1;
      if (resumeSound) sound.setEnabled(true);
      showSound(resumeSound);
      gsap.set(['.hero-name', '.hero-rule', '.hero-role', '.hero-foot > *'], { autoAlpha: 1 });
      lenis?.start();
      onEntered.forEach((f) => f());
    }, '-=0.55')
    .add(() => loader.remove());
}
// (should a file never answer, the visitor is not kept out for ever)
setTimeout(enter, 40000);

// the name: each of its lines rises from behind its lower edge, the letters
// drawing together as they come; the hairline under it is drawn from the left;
// what and where rise at its ends; last the foot of the screen
function intro() {
  gsap.set(['.hero-name', '.hero-rule', '.hero-role'], { autoAlpha: 1 });
  if (reduced) { gsap.to('.hero-foot > *', { autoAlpha: 1, duration: 0.6 }); return; }
  gsap.fromTo('.hn-in', { yPercent: 112, letterSpacing: '0.12em' }, {
    yPercent: 0, letterSpacing: '-0.045em', duration: 1.9, ease: 'expo.out', stagger: 0.14, delay: 0.1,
    onComplete() { gsap.set('.hn-in', { clearProps: 'letterSpacing' }); },
  });
  gsap.fromTo('.hero-rule', { scaleX: 0 }, { scaleX: 1, duration: 1.5, ease: 'expo.inOut', delay: 0.55 });
  gsap.fromTo('.hr-in', { yPercent: 115 }, { yPercent: 0, duration: 1.2, ease: 'expo.out', stagger: 0.08, delay: 1.25 });
  gsap.fromTo('.hero-foot > *', { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.1, delay: 1.5 });
}

// sky -------------------------------------------------------------------------
// Out of the window, a short flight, a dive into a cloud, and on down through
// it until the tower comes up out of the haze below. One fixed canvas behind
// everything from the window to the cave.
const skyBox = $('.sky');
const sky = createSky($('canvas', skyBox));
ScrollTrigger.create({
  trigger: '.ascent', start: 'top bottom', end: 'bottom top',
  onUpdate: (s) => { where.sky = s.progress; sky?.setProgress(s.progress); },
});
let skyOn = false, descent = 0;
// deep in the earth nothing of the world above is on screen: the sky and the
// tower rest, so the cave has the machine to itself
let under = false;
let aboutTop = Infinity;
gsap.ticker.add(() => {
  const a = about.getBoundingClientRect();
  aboutTop = a.top;
  // (and not while a room or the index covers the whole screen)
  const want = heroP > 0.3 && a.top > 0 && !under && !document.hidden && !roomCover && !archiveCover;
  if (want !== skyOn) {
    skyOn = want;
    skyBox.style.visibility = want ? 'visible' : 'hidden';
    if (sky) (want ? sky.start() : sky.stop());
  }
  if (!sky) return;
  // still behind the glass, the sky is seen only through the window: only that
  // part of it is drawn; and once the earth comes up, only what is above it
  if (want) {
    const vh = innerHeight, edge = earthTop + 0.2 * vh;
    sky.setClip(hero && heroP < 0.999 ? hero.openingRect() : edge < vh ? { x: 0, y: 0, w: innerWidth, h: Math.max(1, edge) } : null);
  }
  // (the menu needs no switch for light ground: it is drawn in difference)
  if (want && !reduced) sky.setPointer(...aim());
});

// work ------------------------------------------------------------------------
// A round tower in the mist. The section holds still while scrolling turns the
// tower and lifts it, one window after the other coming round to the middle.
const projects = $$('.work-list .win').map((a) => ({
  a,
  img: $('img', a),
  title: $('h3', a).textContent,
  meta: $$('p span', a).map((s) => s.textContent),
}));
const stageEl = $('.work-stage');
let resumeWorks = () => {};   // set once the tower is there
let roomCover = false;        // a room behind a window fills the screen
// the index fills the screen: only once it has fully risen, and no longer from
// the moment it begins to go (until then the page behind it is still seen)
let archiveCover = false;
const worksCanvas = $('.works-canvas');
const selected = projects.filter((p) => p.a.hasAttribute('data-selected'));
const works = createWorks(worksCanvas, selected.map((p) => p.img));
if (!works) root.classList.add('no-works');

const nowTitle = $('.now-title');
const nowMeta = $('.now-meta span');
const nowHint = $('.now-hint');
const hit = $('.work-hit');
let hitIn = false, hitCss = '', hitAt = 0;   // (hitAt: the window the link lies over)
let earthTop = Infinity;   // where the earth's surface is on the screen, as it rises
let warmEarth = null;      // its layers painted ahead, under the loader
let workAt = null;         // the scroll position of the first window of the tower
let shown = -1;
function show(i) {
  if (i === shown) return;
  shown = i;
  const p = selected[i];
  nowTitle.dataset.plain = p.title;
  nowTitle.textContent = p.title;
  nowMeta.textContent = cat(p.meta[0]);
  hit.setAttribute('href', p.a.getAttribute('href'));
  hit.setAttribute('aria-label', `${p.title}, ${t('view.project')}`);
  if (!reduced) scramble(nowTitle, 0.5);
  // the room behind this window is made ready in a quiet moment: its pictures
  // loaded and on the graphics card, their frames cut
  if (works) galleryReady?.then(() => idle(() => gallery.prepare(picturesOf(p))), () => {});
}

// the title arrives when the mist has cleared (declared before the tower's
// scroll is set up: on a reload halfway down, that scroll reports its position
// at once, and may already arrive)
gsap.set(['.work-head', '.work-now', '.now-hint'], { autoAlpha: 0 });
let arrived = false;
function arrive() {
  if (arrived) return;
  arrived = true;
  if (reduced) { gsap.set(['.work-head', '.work-now', '.now-hint'], { autoAlpha: 1 }); return; }
  gsap.fromTo('.work-head', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1.4, ease: 'power3.out' });
  gsap.fromTo(['.work-now', '.now-hint'], { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 1.4, ease: 'power3.out', delay: 0.4, stagger: 0.1 });
  scramble($('#work-title'), 1);
}
if (works) {
  // the fly-in: down out of the cloud while the tower comes up from below;
  // half a screen of scroll per window; then the earth rises over the tower
  const fly = () => innerHeight * 0.95;
  const turn = () => innerHeight * 0.5 * (works.count - 1);
  const sinkLen = () => innerHeight * 1.0;
  const earthEl = $('.earth');
  const strata = $$('.stratum', earthEl);
  const voidEl = $('.earth-void');
  const depthEl = $('.earth-depth');
  // (the words over the tower fade as we sink; each value set only when it
  // changes, and on the words themselves: one set on the stage would reach the
  // tower's canvas too)
  const fadeEls = $$('.work-head, .work-now, .now-hint');
  let fadeNow = '', seenNow = '';
  const st = ScrollTrigger.create({
    trigger: stageEl, start: 'top top', end: () => `+=${fly() + turn() + sinkLen()}`,
    pin: true, invalidateOnRefresh: true,
    onUpdate: (s) => {
      const x = s.progress * (fly() + turn() + sinkLen());
      const a = clamp(x / fly(), 0, 1);
      const p = clamp((x - fly()) / turn(), 0, 1);
      descent = clamp((x - fly() - turn()) / sinkLen(), 0, 1);
      works.setArrive(a);
      where.a = a; where.p = p;
      works.setProgress(p);
      works.setDescent(descent);
      // (down the tower the sky sinks only a little: the tower is what moves)
      sky?.setLower(a * 0.6 + p * 0.28);
      // the tower is there from the start, behind the cloud; it clears as we sink
      worksCanvas.style.opacity = clamp((a - 0.12) / 0.5, 0, 1).toFixed(3);
      const fade = (1 - clamp(descent / 0.3, 0, 1)).toFixed(3);
      if (fade !== fadeNow) { fadeNow = fade; fadeEls.forEach((el) => { el.style.filter = fade === '1.000' ? '' : `opacity(${fade})`; }); }
      if (a > 0.6) arrive();
      const seen = p.toFixed(3);
      if (seen !== seenNow) { seenNow = seen; nowHint.style.setProperty('--seen', seen); }
    },
  });
  // the earth: rises over the foot of the tower, its strata sliding past at their
  // own depths, until the cave lies open below it. It is fixed to the screen and
  // moved by the scroll position alone, at one even speed: tied to the pinned
  // stage it would catch for a frame where the pin lets go, above all going up.
  // (the first window, come down out of the cloud: where the way to the work
  // leads, from wherever it is taken)
  workAt = () => st.start + fly();
  let lastE = NaN, warming = false;
  addEventListener('resize', () => { lastE = NaN; });
  const placeEarth = (top, e, vh) => {
    // (each moved by its own transform: a value set on the earth for its parts
    // to take up would reach every layer in it, and have them all painted anew)
    earthEl.style.transform = voidEl.style.transform = `translate3d(0, ${top.toFixed(1)}px, 0)`;
    strata.forEach((el, k) => { el.style.transform = `translate3d(0, ${(-e * k * vh * 0.09).toFixed(1)}px, 0)`; });
    depthEl.style.transform = `translate3d(0, ${(e * vh * 0.35).toFixed(1)}px, 0)`;
  };
  // Its layers are painted only once they come into view, and painting them
  // stalled the scroll for a moment. So while the loader still covers the
  // screen, the earth is laid over it at the depths it will pass, a few frames
  // each, and is painted then.
  warmEarth = () => new Promise((done) => {
    const vh = innerHeight, depths = [0, 0.5, 1, 1.5, 2];
    let i = 0, n = 0;
    warming = true;
    earthEl.style.visibility = voidEl.style.visibility = 'visible';
    const step = () => {
      if (i === depths.length) { warming = false; lastE = NaN; done(); return; }
      const e = depths[i];
      placeEarth((1.01 - 1.39 * e) * vh, e, vh);
      if (++n === 3) { n = 0; i++; }
      requestAnimationFrame(step);
    };
    step();
  });
  gsap.ticker.add(() => {
    if (warming) return;
    const vh = innerHeight;
    // 0 at the last window, 1 where the stage lets go, 2 where the cave holds
    const e = Math.max(0, (scrollY - (st.start + fly() + turn())) / vh);
    if (e === lastE) return;
    lastE = e;
    where.e = e;
    // its top edge on the screen; fast enough that the ceiling is gone before the cave holds
    const top = (1.01 - 1.39 * e) * vh;
    earthTop = top;
    const vis = top < vh && top + 1.97 * vh > 0 ? 'visible' : 'hidden';
    earthEl.style.visibility = voidEl.style.visibility = vis;
    // once even its surface has left the screen, the world above it is gone for
    // good (before that, the sky still shows above the surface)
    if ((top < -0.14 * vh) !== under) {
      under = top < -0.14 * vh;
      stageEl.classList.toggle('is-under', under);
      runWorks();
    }
    // of the cave below, only what lies under the earth's lower edge is seen
    // (the canvas stands in its section, which holds still once at the top)
    const below = top + 1.45 * vh;
    caveLive.scene?.setBand?.(below > 0 ? [below - Math.max(0, aboutTop), Infinity] : null);
    placeEarth(top, e, vh);
  });
  let stageSeen = false;
  // (not while the index or a room lies over it)
  function runWorks() { stageSeen && !under && !roomCover && !archiveCover ? works.start() : works.stop(); }
  resumeWorks = runWorks;
  new IntersectionObserver(([e]) => { stageSeen = e.isIntersecting; runWorks(); }).observe(stageEl);
  gsap.ticker.add(() => {
    const r = stageEl.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    // (of the tower, only what is above the earth is drawn: as for the sky, down
    // to a little under the broken edge of its surface)
    works.setSeen(earthTop + 0.2 * innerHeight - r.top);
    if (!reduced) works.setPointer(eye.x / innerWidth, eye.y / innerHeight);
    // the window meant: the one under the hand, which may be one beside the
    // front, turning away or coming round; else the one in front
    const aimed = fine && pointer.moved ? works.aim(pointer.x, pointer.y) : -1;
    hitAt = aimed >= 0 ? aimed : works.active;
    show(hitAt);
    // the link lies over it, for the cursor and the click
    const f = works.rectOf(hitAt);
    // only as much of it as can be seen: as the earth comes up over the window,
    // the part under the earth can no longer be pointed at (the line is taken
    // through the middle of the broken edge of the surface)
    const cover = earthTop + innerHeight * 0.07;
    const h = Math.min(f.h, cover - f.y);
    const off = h < 6;
    // (written only when it has moved: a style written every frame makes the
    // browser lay out the page again every frame)
    const css = `left:${f.x.toFixed(1)}px;top:${f.y.toFixed(1)}px;width:${f.w.toFixed(1)}px;height:${Math.max(0, h).toFixed(1)}px`
      + (off ? ';pointer-events:none;visibility:hidden' : '');
    if (css !== hitCss) { hitCss = css; hit.style.cssText = css; }
    // the cursor may be resting on it as the earth passes: let it see what is there now
    const inside = !off && pointer.x > f.x && pointer.x < f.x + f.w && pointer.y > f.y && pointer.y < f.y + h;
    if (inside !== hitIn) { hitIn = inside; cursorFrom(document.elementFromPoint(pointer.x, pointer.y)); }
    // the cursor settles on the window the hand rests on, a frame round all of
    // it, the moment the hand comes over it (still or turning), and its picture
    // comes clear; the hand off it (or the window turned away from under it), it lets go
    const now = performance.now();
    const lock = cursorOnHit && hitIn && !off;
    // (as much of it as stands above the earth)
    cursorLock = lock ? { quad: works.quadOf(hitAt).map(([x, y]) => [x, Math.min(y, cover)]), t: now } : null;
    works.setHover(lock, hitAt);
  });
} else {
  show(0);
}

// a room behind every window --------------------------------------------------
// A window clicked, the eye flies into it; its picture becomes a painting in a
// wooden room behind the wall, the other pictures of the work hung beside it,
// walked past by scrolling (gallery.js)
const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 1500));
const roomEl = $('.room');
const roomUI = {
  no: $('.room-no'), title: $('.room-in'), cat: $('.room-cat'), year: $('.room-year'),
  now: $('.room-now'), all: $('.room-all'), pos: $('.room-pos'), link: $('.room-link'), close: $('.room-close'),
  parts: [$('.room-kicker'), $('.room-meta'), $('.room-bar'), $('.room-foot')],
};
if (coarse) { const h = $('.room-hint'); h.dataset.i18n = 'walk.swipe'; h.textContent = t('walk.swipe'); }
let gallery = null, galleryReady = null;
function ensureGallery() {
  if (!galleryReady) {
    gallery = createGallery($('.room-canvas'));
    galleryReady = gallery ? gallery.ready : Promise.reject(new Error('no room'));
    galleryReady.catch(() => {});
  }
  return galleryReady;
}
// (made and warmed while the page loads, so that going in never stalls)
if (works) { const built = task(3); ensureGallery().then(built, built); }
// the pictures of a work: its cover first (the one in the window), then those
// named in its data-pictures; until it has any, its cover hangs six times over
const picturesOf = (p) => {
  const cover = p.img.getAttribute('src');
  const more = (p.a.dataset.pictures || '').split(/\s+/).filter(Boolean);
  return [cover, ...(more.length ? more : Array(5).fill(cover))];
};
const towerWords = ['.work-head', '.work-now', '.now-hint'];
const fly = { k: 0 }, back = { v: 1 };
let roomOpen = false, roomBusy = false, roomAt = 0, roomFrom = null, roomShown = -1;
async function openRoom(i) {
  if (roomOpen || roomBusy || !works) return;
  roomOpen = roomBusy = true;
  roomAt = i;
  roomFrom = document.activeElement;
  const p = selected[i];
  lenis?.stop();
  root.classList.add('in-room');
  gsap.to(towerWords, { autoAlpha: 0, duration: 0.5, ease: 'power2.out', overwrite: 'auto' });
  roomUI.no.textContent = String(i + 1).padStart(2, '0');
  roomUI.title.textContent = p.title;
  roomUI.cat.textContent = cat(p.meta[0]);
  roomUI.year.textContent = p.meta[1];
  const href = p.a.getAttribute('href');
  roomUI.link.hidden = !href || href === '#';
  if (!roomUI.link.hidden) roomUI.link.href = href;
  const ready = ensureGallery().then(() => gallery.open(picturesOf(p)));
  // into the window: slow at first, then faster, as if drawn in
  gsap.to(where, { inside: 1, duration: 3, ease: 'sine.inOut', delay: 0.5, overwrite: true });
  gsap.to(fly, { k: 1, duration: reduced ? 0 : 1.9, ease: 'power2.in', overwrite: true, onUpdate: () => works.setZoom(i, fly.k) });
  let ok = true;
  await Promise.all([ready.catch(() => { ok = false; }), new Promise((res) => gsap.delayedCall(reduced ? 0 : 1.45, res))]);
  if (!ok) { roomBusy = false; leaveRoom(); return; }
  // through it the room comes, out of the picture: the eye close in front of
  // the painting, stepping back from it into the room
  roomEl.hidden = false;
  roomShown = -1;
  roomUI.all.textContent = gallery.count;
  gallery.resize();
  back.v = 0;
  resetLook();
  gallery.setIntro(0);
  gallery.start();
  gsap.fromTo(roomEl, { opacity: 0 }, {
    opacity: 1, duration: reduced ? 0 : 0.55, ease: 'power1.inOut',
    onComplete: () => { roomCover = true; resumeWorks(); },
  });
  gsap.to(back, { v: 1, duration: reduced ? 0 : 3.6, ease: 'expo.out', onUpdate: () => gallery.setIntro(back.v) });
  if (!reduced) {
    gsap.fromTo(roomUI.title, { yPercent: 108 }, { yPercent: 0, duration: 1.5, ease: 'expo.out', delay: 1 });
    gsap.fromTo(roomUI.parts, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 1.2, ease: 'power3.out', stagger: 0.08, delay: 1.2 });
  } else gsap.set(roomUI.parts, { autoAlpha: 1, y: 0 });
  gsap.delayedCall(reduced ? 0 : 1.7, () => { roomBusy = false; if (roomOpen) roomUI.close.focus({ preventScroll: true }); });
}
// back out: the way in, backwards. The eye draws back from the wall across
// the room, faster and faster, and on out through the window, the tower there
// again as it goes
function leaveRoom() {
  if (!roomOpen || roomBusy) return;
  roomBusy = true;
  roomCover = false;
  resumeWorks();
  gsap.to(where, { inside: 0, duration: 1.6, ease: 'sine.inOut', overwrite: true });
  if (!roomEl.hidden) {
    gsap.to(roomUI.parts, { autoAlpha: 0, duration: 0.25, ease: 'power2.out' });
    gsap.to(back, { v: 0, duration: reduced ? 0 : 1.05, ease: 'power2.in', overwrite: true, onUpdate: () => gallery.setIntro(back.v) });
    gsap.to(roomEl, {
      opacity: 0, duration: reduced ? 0 : 0.45, delay: reduced ? 0 : 0.6, ease: 'power1.inOut',
      onComplete: () => { roomEl.hidden = true; gallery.stop(); },
    });
  }
  // the page is the visitor's again as soon as the tower is there; the eye
  // goes on drawing back out of the window while they scroll
  gsap.delayedCall(reduced ? 0 : 1.1, () => {
    roomOpen = false;
    root.classList.remove('in-room');
    lenis?.start();
    gsap.to(towerWords, { autoAlpha: 1, duration: 0.7, ease: 'power2.out' });
    if (roomFrom === hit) hit.classList.add('is-quiet');
    roomFrom?.focus?.({ preventScroll: true });
  });
  gsap.to(fly, {
    k: 0, duration: reduced ? 0 : 1.7, ease: 'power3.out', delay: reduced ? 0 : 0.7, overwrite: true,
    onUpdate: () => works.setZoom(roomAt, fly.k),
    onComplete: () => { roomBusy = false; },
  });
}
// (the window shows its focus again once it has lost it and the keys bring it back)
hit.addEventListener('blur', () => hit.classList.remove('is-quiet'));
hit.addEventListener('pointerdown', () => hit.classList.add('is-quiet'));
hit.addEventListener('click', (e) => {
  e.preventDefault();
  if (works) openRoom(hitAt);
});
roomUI.close.addEventListener('click', leaveRoom);
// looking closer: a painting clicked, the eye goes up to it until it fills
// most of the screen; a click, a turn of the wheel or Escape steps back
const roomCanvas = $('.room-canvas');
const roomFrame = [$('.room-head'), $('.room-foot')];
const zoom = { v: 0 };
let focused = -1;
function lookAt(i) {
  if (!gallery || i < 0) return;
  const from = focused;
  focused = i;
  gallery.setFocus(i);
  if (from >= 0) return;   // already close: it glides on to the next one
  gsap.to(zoom, { v: 1, duration: reduced ? 0 : 1.6, ease: 'expo.inOut', overwrite: true, onUpdate: () => gallery.setZoom(zoom.v) });
  gsap.to(roomFrame, { autoAlpha: 0, duration: 0.5, ease: 'power2.out', overwrite: 'auto' });
  hoverRoom();
}
function stepBack() {
  if (focused < 0) return;
  focused = -1;
  gsap.to(zoom, {
    v: 0, duration: reduced ? 0 : 1.25, ease: 'expo.inOut', overwrite: true,
    onUpdate: () => gallery.setZoom(zoom.v),
    onComplete: () => { if (focused < 0) gallery.setFocus(-1); },
  });
  gsap.to(roomFrame, { autoAlpha: 1, duration: 0.7, delay: reduced ? 0 : 0.55, ease: 'power2.out', overwrite: 'auto' });
  hoverRoom();
}
// (each time the room is entered, it is entered standing back)
function resetLook() {
  focused = -1;
  gsap.killTweensOf(zoom);
  zoom.v = 0;
  gallery?.setZoom(0);
  gallery?.setFocus(-1);
  gsap.set(roomFrame, { autoAlpha: 1 });
}
// what the cursor says over the room: View over a painting, Close when close
let hoverAt = { x: 0, y: 0 };
function hoverRoom() {
  if (!fine || !gallery || !roomOpen) return;
  const label = focused >= 0 ? t('cursor.close') : gallery.pick(hoverAt.x, hoverAt.y) >= 0 ? t('cursor.view') : '';
  if ((roomCanvas.dataset.cursor || '') !== label) {
    if (label) roomCanvas.dataset.cursor = label; else roomCanvas.removeAttribute('data-cursor');
    cursorFrom(document.elementFromPoint(hoverAt.x, hoverAt.y));
  }
}

// walking: the wheel (either way), a drag of the room past the eye, the arrows
roomEl.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (!roomOpen || !gallery) return;
  const k = e.deltaMode === 1 ? 33 : 1;
  const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  if (focused >= 0) { if (Math.abs(d * k) > 4) stepBack(); return; }
  gallery.walk(clamp(d * k, -240, 240) * 0.0045);
}, { passive: false });
const walkDrag = { on: false, x: 0, y: 0, v: 0, t: 0, far: 0, x0: 0, y0: 0 };
const metresPerPx = () => 4.2 / Math.min(innerWidth, 1100);
roomCanvas.addEventListener('pointerdown', (e) => {
  if (!roomOpen || !gallery) return;
  Object.assign(walkDrag, { on: true, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, far: 0, v: 0, t: performance.now() });
  roomEl.classList.add('is-dragging');
});
addEventListener('pointermove', (e) => {
  if (roomOpen && !walkDrag.on && e.pointerType === 'mouse') { hoverAt = { x: e.clientX, y: e.clientY }; hoverRoom(); }
  if (!walkDrag.on) return;
  const dx = e.clientX - walkDrag.x, dy = e.clientY - walkDrag.y;
  walkDrag.far = Math.max(walkDrag.far, Math.hypot(e.clientX - walkDrag.x0, e.clientY - walkDrag.y0));
  walkDrag.x = e.clientX; walkDrag.y = e.clientY;
  // (close to a painting the hand does not walk)
  if (focused >= 0) return;
  const d = -(Math.abs(dx) >= Math.abs(dy) ? dx : dy);
  gallery.walk(d * metresPerPx());
  const now = performance.now();
  walkDrag.v = d / Math.max(1, now - walkDrag.t);
  walkDrag.t = now;
});
const endWalk = (e) => {
  if (!walkDrag.on) return;
  walkDrag.on = false;
  roomEl.classList.remove('is-dragging');
  // hardly moved: a click (or a tap), on a painting or to step back
  if (e.type === 'pointerup' && walkDrag.far < 7) {
    if (focused >= 0) stepBack(); else lookAt(gallery.pick(e.clientX, e.clientY));
    return;
  }
  // let go while moving, it carries on a little
  if (focused < 0 && performance.now() - walkDrag.t < 80) gallery.walk(walkDrag.v * 220 * metresPerPx());
};
addEventListener('pointerup', endWalk);
addEventListener('pointercancel', endWalk);
addEventListener('keydown', (e) => {
  if (!roomOpen) return;
  if (e.key === 'Escape') { if (focused >= 0) stepBack(); else leaveRoom(); return; }
  const dir = ['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key) ? 1 : ['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key) ? -1 : 0;
  if (dir) {
    e.preventDefault();
    // close to one painting, the arrows go on to the next, still close
    if (focused >= 0) lookAt(clamp(focused + dir, 0, gallery.count - 1)); else gallery?.step(dir);
  }
  if (e.key === 'Tab') {
    // the focus stays in the room
    const f = $$('button, a', roomEl).filter((el) => !el.hidden && el.offsetParent !== null);
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});
gsap.ticker.add(() => {
  if (!roomOpen || !gallery || roomEl.hidden) return;
  if (fine && !reduced) gallery.setPointer(...aim());
  const k = gallery.index;
  if (k !== roomShown) { roomShown = k; roomUI.now.textContent = k + 1; }
  roomUI.pos.style.setProperty('--walked', gallery.progress.toFixed(3));
});

// the header: light words, dark ones only on the white of the cloud
const topBar = $('.top');
let topLight = false;
// (where the header ends, for the hand)
// the cursor takes the colour of the header's words wherever it is, light or
// dark (light over the index, which is dark whatever lies under it)
let cursorDark = false;
const cursorEls = $$('.cursor'), indexEl = $('.archive');
gsap.ticker.add(() => {
  // dark only inside the white of the cloud; on the shaded side of the tower,
  // where the words stand, light reads better
  const light = !menuOpen && where.sky > 0.8 && where.a < 0.38;
  if (light !== topLight) { topLight = light; topBar.classList.toggle('is-light', light); }
  const dark = light && indexEl.hidden;
  if (dark !== cursorDark) { cursorDark = dark; cursorEls.forEach((el) => el.classList.toggle('is-dark', dark)); }
});

// all projects: the names stand round a drum that turns like the tower --------
// The one on the middle line (or the one the hand rests on) is shown beside
// it, a plain picture.
const archive = $('.archive');
const archiveList = $('.archive-list');
const drumEl = $('.archive-drum');
const bodyEl = $('.archive-body');
const viewEl = $('.archive-view');
const picEl = $('.archive-pic');
const info = { title: $('.ai-title'), cat: $('.ai-cat'), year: $('.ai-year') };
archiveList.innerHTML = projects.map((p) => `<li data-cat="${p.meta[0]}"><a href="${p.a.getAttribute('href')}" data-cursor="${t('cursor.view')}" data-i18n-cursor="cursor.view">${p.title}<span class="sr">, ${cat(p.meta[0])}, ${p.meta[1]}</span></a></li>`).join('');
$('.work-index b').textContent = projects.length;
$('.menu-index b').textContent = projects.length;
// on a touch screen the drum is turned by a swipe
if (coarse) { const h = $('.af-turn'); h.dataset.i18n = 'turn.swipe'; h.textContent = t('turn.swipe'); }
const rows = $$('li', archiveList);
const links = rows.map((r) => $('a', r));
const STEP = (15 * Math.PI) / 180;           // the angle from one name to the next
const LEAD = 5;                               // how far ahead of the drum the wheel may ask it to be
const drum = { pos: 0, target: 0, spin: 0, set: rows.map((_, i) => i), R: 300, lh: 70, shown: -1, shownAt: 0, hover: -1, hoverAt: 0, drag: null, moved: false, snap: 0 };
const narrow = () => innerWidth <= 760;
// the distance of the k-th name from the middle line, the shorter way round
function wrapD(k, n, p) { let d = (((k - p) % n) + n) % n; if (d > n / 2) d -= n; return d; }
function measureDrum() {
  const h = bodyEl.clientHeight;
  drum.R = h * 0.48;
  drum.lh = drum.R * Math.sin(STEP);
  // the longest name has to fit before the picture (or the screen's edge)
  const left = archiveList.getBoundingClientRect().left;
  const right = narrow() ? innerWidth - left : picEl.getBoundingClientRect().left - 80;
  const longest = Math.max(...projects.map((p) => p.title.length));
  const fs = Math.min(drum.lh * 0.9, (right - left) / (longest * 0.56));
  archiveList.style.setProperty('--fs', `${fs.toFixed(1)}px`);
  archiveList.style.setProperty('--lh', `${drum.lh.toFixed(1)}px`);
}
// which of how many (of those the filters let through) is on the line: it
// follows the drum frame by frame and counts one at a time, the shorter way
// round, so even a fast turn reads 7, 8, 9, 10 and never 7, 10
const posNow = $('.af-now'), posAll = $('.af-all');
// (when the drum is set up anew, it starts on the name on the line at once)
const pos = { shown: 0, snap: true };
function countTo(k) {
  const n = drum.set.length;
  if (!n) return;
  if (pos.snap) { pos.snap = false; pos.shown = k; posNow.textContent = k + 1; return; }
  if (k === pos.shown) return;
  const ahead = (((k - pos.shown) % n) + n) % n;
  pos.shown = (pos.shown + (ahead <= n / 2 ? 1 : -1) + n) % n;
  posNow.textContent = pos.shown + 1;
  // (each name that comes onto the line, heard as a small tick; not while a
  // project lies open over the names)
  if (detail < 0) sound.tick();
}
function showProject(ri) {
  drum.shown = ri;
  const p = projects[ri];
  info.cat.textContent = cat(p.meta[0]);
  info.year.textContent = p.meta[1];
  info.title.dataset.plain = p.title;
  info.title.textContent = p.title;
  if (!reduced) scramble(info.title, 0.4);
  drum.shownAt = performance.now();
  // the new picture rises over the old from below, as the index itself came,
  // settling as it rises. Each one is a layer of its own over what is there:
  // a fast hand, passing name after name, sees each rise over the last just
  // as that one stood, and nothing jumps. A layer fully risen takes away
  // those under it. A project with no picture of its own yet shows the white ground.
  const pane = document.createElement('i');
  if (!/placeholder\.png$/.test(p.img.src)) pane.style.backgroundImage = `url("${p.img.src}")`;
  picEl.append(pane);
  if (reduced) { picEl.replaceChildren(pane); return; }
  const done = () => { while (pane.previousElementSibling) pane.previousElementSibling.remove(); };
  // (one change hard on another, as the drum spins, is a quick fade instead:
  // rises cut off one after the other would leave the picture in strips)
  const now = performance.now(), quick = now - picAt < 350;
  picAt = now;
  if (quick) gsap.fromTo(pane, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power1.out', onComplete: done });
  else gsap.fromTo(pane, { clipPath: 'inset(100% 0 0 0)', scale: 1.12 }, { clipPath: 'inset(0% 0 0 0)', scale: 1, duration: 0.75, ease: 'expo.out', onComplete: done });
}
let picAt = 0;
// every picture of the index fetched and made ready as it opens, so none has
// to be waited for when its name comes onto the line
let picsReady = null;
function readyPictures() {
  if (picsReady) return;
  picsReady = projects.filter((p) => !/placeholder\.png$/.test(p.img.src)).map((p) => {
    const im = new Image();
    im.src = p.img.src;
    im.decode().catch(() => {});
    return im;
  });
}
let opener = null, archiveOpen = false;
addEventListener('resize', () => { if (archiveOpen) measureDrum(); });
function openArchive() {
  if (archiveOpen) return;
  archiveOpen = true;
  opener = document.activeElement;
  archive.hidden = false;
  readyPictures();
  lenis?.stop();
  sound.setMuffled(true);
  measureDrum();
  drum.pos = drum.target = Math.round(drum.target);
  pos.snap = true;
  // hidden below its lower edge, in place, at the first moment of its rise
  gsap.set(archive, { clipPath: 'inset(100% 0 0 0)' });
  if (!reduced) {
    gsap.set(drum, { spin: -6 });
    gsap.set(viewEl, { autoAlpha: 0, y: 40 });
    gsap.set(archive, { '--rule': 0 });
  }
  // The first picture of the index costs the browser a frame or two (laying it
  // out, the layers of the names). The page does not smooth over a slow frame
  // (the smooth scroll needs that), so a wipe started now would jump past its
  // slow beginning and look rushed. It starts once those frames are drawn.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (!archiveOpen) return;
    gsap.to(archive, {
      clipPath: 'inset(0% 0 0 0)', duration: reduced ? 0 : 1.1, ease: 'expo.inOut',
      onComplete() { if (archiveOpen) { archiveCover = true; resumeWorks(); } },
    });
    if (reduced) return;
    // the drum comes round into place as the index rises, the picture after it
    gsap.to(drum, { spin: 0, duration: 2.2, ease: 'expo.out', delay: 0.2 });
    gsap.to(viewEl, { autoAlpha: 1, y: 0, duration: 1.3, ease: 'expo.out', delay: 0.55 });
    gsap.to(archive, { '--rule': 1, duration: 1.4, ease: 'expo.out', delay: 0.5 });
  }));
  $('.archive-close').focus({ preventScroll: true });
}
function closeArchive() {
  if (!archiveOpen) return;
  if (detail >= 0) dropDetail();
  archiveOpen = false;
  setYearMenu(false);
  sound.setMuffled(false);
  archiveCover = false;
  resumeWorks();
  gsap.to(archive, {
    clipPath: 'inset(0 0 100% 0)', duration: reduced ? 0 : 0.9, ease: 'expo.inOut',
    onComplete() { archive.hidden = true; lenis?.start(); opener?.focus?.({ preventScroll: true }); },
  });
}
$('.work-index').addEventListener('click', openArchive);
$('.archive-close').addEventListener('click', closeArchive);

// one project, opened from the index ------------------------------------------
// A name clicked: the picture beside the names comes to the middle of the
// screen and grows, the index dims behind it, and under the picture are the
// project's words and its other pictures, scrolled like a page. Closed, the
// picture goes back to its place beside the names.
// The words come from the project in the list in index.html: data-text (and
// data-text-de, in German), paragraphs parted by an empty line.
const ad = $('.ad'), adShade = $('.ad-shade', ad), adScroll = $('.ad-scroll', ad), adInner = $('.ad-inner', ad);
const adPic = $('.ad-pic', ad), adImg = $('img', adPic), adBody = $('.ad-body', ad);
const adText = $('.ad-text', ad), adMore = $('.ad-more', ad), adLink = $('.ad-link', ad), adClose = $('.ad-close', ad);
adScroll.tabIndex = -1;   // (so the keys scroll it)
let detail = -1, detailFrom = null;
function fillDetail(ri) {
  const p = projects[ri], d = p.a.dataset;
  $('.ad-cat', ad).textContent = cat(p.meta[0]);
  $('.ad-year', ad).textContent = p.meta[1];
  $('.ad-title', ad).textContent = p.title;
  const text = (getLang() === 'de' && d.textDe) || d.text || t('project.soon');
  adText.replaceChildren(...text.split(/\n\s*\n/).map((s) => { const el = document.createElement('p'); el.textContent = s.trim(); return el; }));
  // (white where it has no picture yet, as beside the names)
  if (/placeholder\.png$/.test(p.img.src)) adImg.removeAttribute('src'); else adImg.src = p.img.src;
  adImg.alt = p.img.alt;
  adMore.replaceChildren(...(d.pictures || '').split(/\s+/).filter(Boolean).map((src) => {
    const im = new Image();
    im.loading = 'lazy'; im.decoding = 'async'; im.alt = '';
    im.src = src;
    return im;
  }));
  const href = p.a.getAttribute('href');
  adLink.hidden = !href || href === '#';
  if (!adLink.hidden) adLink.href = href;
}
onLang(() => { if (detail >= 0) fillDetail(detail); });
// where the picture stands beside the names (none on a narrow screen, where it is not shown)
const besideRect = () => (picEl.offsetParent ? picEl.getBoundingClientRect() : null);
function openDetail(ri) {
  if (detail >= 0 || !archiveOpen) return;
  detail = ri;
  detailFrom = document.activeElement;
  // the name to the line, its picture beside it
  const k = drum.set.indexOf(ri);
  if (k >= 0) drum.target = Math.round(drum.pos + wrapD(k, drum.set.length, drum.pos));
  if (drum.shown !== ri) showProject(ri);
  fillDetail(ri);
  ad.hidden = false;
  adScroll.scrollTop = 0;
  adScroll.focus({ preventScroll: true });
  const from = besideRect(), to = adPic.getBoundingClientRect();
  gsap.killTweensOf([adPic, adShade, adBody]);
  if (reduced) { gsap.set(adShade, { opacity: 1 }); gsap.set([adPic, adBody], { clearProps: 'all' }); return; }
  gsap.to(adShade, { opacity: 1, duration: 0.8, ease: 'power2.out' });
  if (from) {
    // it lifts off from where it stood: that one hidden, this one put in its place, then brought here
    picEl.style.visibility = 'hidden';
    gsap.fromTo(adPic, { x: from.left - to.left, y: from.top - to.top, scale: from.width / to.width },
      { x: 0, y: 0, scale: 1, duration: 1.1, ease: 'expo.inOut' });
  } else {
    gsap.fromTo(adPic, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out' });
  }
  gsap.fromTo(adBody, { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 1.1, ease: 'expo.out', delay: 0.6 });
}
// at once, with nothing to see (the index itself is going)
function dropDetail() {
  detail = -1;
  gsap.killTweensOf([adPic, adShade, adBody]);
  ad.hidden = true;
  picEl.style.visibility = '';
  gsap.set([adPic, adBody, adShade], { clearProps: 'all' });
}
function closeDetail() {
  if (detail < 0) return;
  detail = -1;
  const done = () => {
    ad.hidden = true;
    picEl.style.visibility = '';
    gsap.set([adPic, adBody, adShade], { clearProps: 'all' });
    detailFrom?.focus?.({ preventScroll: true });
  };
  gsap.killTweensOf([adPic, adShade, adBody]);
  if (reduced) { done(); return; }
  const from = besideRect();
  gsap.to(adBody, { autoAlpha: 0, duration: 0.3, ease: 'power2.in' });
  gsap.to(adShade, { opacity: 0, duration: 0.8, ease: 'power2.inOut', delay: 0.2 });
  if (from) {
    // (measured as it lies in the page, whatever it is doing now, and wherever it is scrolled to)
    const r = adPic.getBoundingClientRect(), x = gsap.getProperty(adPic, 'x'), y = gsap.getProperty(adPic, 'y'), s = gsap.getProperty(adPic, 'scale') || 1;
    const left = r.left - x, top = r.top - y, width = r.width / s;
    gsap.to(adPic, { x: from.left - left, y: from.top - top, scale: from.width / width, duration: 0.95, ease: 'expo.inOut', onComplete: done });
  } else {
    gsap.to(adPic, { autoAlpha: 0, y: 30, duration: 0.5, ease: 'power2.in', onComplete: done });
  }
}
adClose.addEventListener('click', closeDetail);
// (a click beside it, on the dimmed index, closes it too)
adScroll.addEventListener('click', (e) => { if (e.target === adScroll || e.target === adInner) closeDetail(); });
archiveList.addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (!a || e.defaultPrevented) return;
  e.preventDefault();
  openDetail(rows.indexOf(a.closest('li')));
});
// (the picture beside the names opens the one it shows)
picEl.addEventListener('click', () => { if (drum.shown >= 0) openDetail(drum.shown); });
// turn it: one notch of the wheel, one name; it comes to rest on a name
archive.addEventListener('wheel', (e) => {
  // (a project open over it is scrolled as a page)
  if (detail >= 0) return;
  e.preventDefault();
  if (yearOpen) return;
  let dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
  dy = Math.max(-240, Math.min(240, dy));
  // (however hard the wheel is thrown, the drum is never asked to be more than a
  // few names ahead of where it is: a fast turn stays a turn, not a blur of jumps)
  drum.target = clamp(drum.target + dy / 100, drum.pos - LEAD, drum.pos + LEAD);
  clearTimeout(drum.snap);
  drum.snap = setTimeout(() => { drum.target = Math.round(drum.target); }, 130);
}, { passive: false });
// by hand on a touch screen: drag it, flick it
drumEl.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse') return;
  drum.drag = { y: e.clientY, from: drum.target, last: e.clientY, t: performance.now(), v: 0 };
  drum.moved = false;
});
addEventListener('pointermove', (e) => {
  const g = drum.drag;
  if (!g) return;
  const dy = e.clientY - g.y;
  if (Math.abs(dy) > 6) drum.moved = true;
  drum.target = g.from - dy / drum.lh;
  const now = performance.now();
  g.v = (e.clientY - g.last) / Math.max(1, now - g.t);
  g.last = e.clientY; g.t = now;
});
const release = () => {
  const g = drum.drag;
  if (!g) return;
  drum.drag = null;
  drum.target = Math.round(drum.target - (g.v * 260) / drum.lh);
};
addEventListener('pointerup', release);
addEventListener('pointercancel', release);
archiveList.addEventListener('click', (e) => { if (drum.moved) { e.preventDefault(); drum.moved = false; } }, true);
// by key: the arrows turn it; a name that takes the focus is turned to the line
archiveList.addEventListener('focusin', (e) => {
  const k = drum.set.indexOf(rows.indexOf(e.target.closest('li')));
  if (k >= 0) drum.target = Math.round(drum.pos + wrapD(k, drum.set.length, drum.pos));
});
addEventListener('keydown', (e) => {
  if (!archiveOpen) return;
  // a project open over it: Escape closes that; the focus stays in it; the
  // arrows and the rest scroll it as a page
  if (detail >= 0) {
    if (e.key === 'Escape') closeDetail();
    if (e.key === 'Tab') {
      const f = [adClose, ...$$('a', ad).filter((el) => !el.closest('[hidden]'))];
      const i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus({ preventScroll: true });
    }
    return;
  }
  // Escape closes the list of years first, then the index
  if (e.key === 'Escape') {
    if (yearOpen) { setYearMenu(false); yearBtn.focus({ preventScroll: true }); } else closeArchive();
    return;
  }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    const dir = e.key === 'ArrowDown' ? 1 : -1;
    // in the list of years the arrows walk the years
    if (yearOpen) {
      const i = yearItems.indexOf(document.activeElement);
      yearItems[(i + dir + yearItems.length) % yearItems.length].focus({ preventScroll: true });
      return;
    }
    drum.target = Math.round(drum.target) + dir;
    if (archiveList.contains(document.activeElement)) {
      const n = drum.set.length;
      links[drum.set[((drum.target % n) + n) % n]].focus({ preventScroll: true });
    }
  }
  if (e.key === 'Tab') {
    if (yearOpen) setYearMenu(false);
    // keep the focus inside the index while it is open
    const f = $$('button, a', archive).filter((el) => el.offsetParent !== null && !el.disabled && !el.closest('[hidden]'));
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});
// filters: a year, from the list under the chevron, and a discipline ----------
const years = [...new Set(projects.map((p) => p.meta[1]))].sort((a, b) => b - a);
const filter = { cat: '', year: '' };         // it opens on every year
const catButtons = $$('.archive-filter button');
const yearBtn = $('.year-btn');
const yearMenu = $('.year-menu');
yearMenu.innerHTML = ['', ...years].map((y) => `<button type="button" role="menuitemradio" aria-checked="false" data-year="${y}">${y || t('years.all')}</button>`).join('');
const yearItems = $$('button', yearMenu);
const fits = (i, f = filter) => (!f.cat || projects[i].meta[0] === f.cat) && (!f.year || projects[i].meta[1] === f.year);
const matching = () => rows.map((_, i) => i).filter((i) => fits(i));
function syncFilters() {
  catButtons.forEach((b) => {
    b.setAttribute('aria-pressed', b.dataset.cat === filter.cat);
    // a discipline with nothing in the chosen year cannot be chosen
    b.disabled = !rows.some((_, i) => fits(i, { cat: b.dataset.cat, year: filter.year }));
  });
  yearItems.forEach((b) => b.setAttribute('aria-checked', b.dataset.year === filter.year));
  $('.year-now').textContent = filter.year || t('years.all');
}
function setDrum(next) {
  rows.forEach((r, i) => { r.hidden = !next.includes(i); });
  drum.set = next;
  drum.pos = drum.target = 0;
  drum.shown = -1;
  pos.snap = true;
  posAll.textContent = next.length;
}
// a filter takes the drum away and brings it back round with only its own names
function applyFilters() {
  syncFilters();
  const next = matching();
  gsap.to(archiveList, {
    autoAlpha: 0, duration: reduced ? 0 : 0.22, overwrite: true,
    onComplete() {
      setDrum(next);
      if (!reduced) gsap.fromTo(drum, { spin: -4 }, { spin: 0, duration: 1.6, ease: 'expo.out' });
      gsap.to(archiveList, { autoAlpha: 1, duration: reduced ? 0 : 0.35 });
    },
  });
}
syncFilters();
setDrum(matching());
catButtons.forEach((b) => b.addEventListener('click', () => {
  if (b.dataset.cat === filter.cat) return;
  filter.cat = b.dataset.cat;
  applyFilters();
}));
let yearOpen = false;
function setYearMenu(open) {
  if (open === yearOpen) return;
  yearOpen = open;
  yearBtn.setAttribute('aria-expanded', open);
  if (open) {
    yearMenu.hidden = false;
    requestAnimationFrame(() => yearMenu.classList.add('is-open'));
  } else {
    yearMenu.classList.remove('is-open');
    setTimeout(() => { if (!yearOpen) yearMenu.hidden = true; }, 550);
  }
}
yearBtn.addEventListener('click', () => {
  setYearMenu(!yearOpen);
  if (yearOpen) (yearItems.find((b) => b.getAttribute('aria-checked') === 'true') || yearItems[0]).focus({ preventScroll: true });
});
yearItems.forEach((b) => b.addEventListener('click', () => {
  setYearMenu(false);
  yearBtn.focus({ preventScroll: true });
  if (b.dataset.year === filter.year) return;
  filter.year = b.dataset.year;
  // the discipline chosen has nothing in that year: show all of the year
  if (!matching().length) filter.cat = '';
  applyFilters();
}));
addEventListener('pointerdown', (e) => { if (yearOpen && !e.target.closest('.archive-year')) setYearMenu(false); });
gsap.ticker.add((time, dt) => {
  if (archive.hidden || !drum.set.length) return;
  const ease = (r) => 1 - Math.pow(1 - r, dt / 16.67);
  // (and it turns no faster than a few names a second, so each name is still
  // seen to pass, however far it has to go)
  const step = (drum.target - drum.pos) * ease(drum.drag ? 0.45 : 0.11), most = (drum.drag ? 0.6 : 0.22) * dt / 16.67;
  drum.pos += clamp(step, -most, most);
  const n = drum.set.length, p = drum.pos + drum.spin;
  const reach = n >= 12 ? 5.6 : n / 2;       // how many names show above and below
  // the name the hand rests on, if any
  let hover = -1;
  if (fine && pointer.moved && !drum.drag && !yearOpen) {
    const li = document.elementFromPoint(pointer.x, pointer.y)?.closest?.('.archive-list li');
    if (li) hover = drum.set.indexOf(rows.indexOf(li));
  }
  const centre = ((Math.round(p) % n) + n) % n;
  const act = hover >= 0 ? hover : centre;
  drum.set.forEach((ri, k) => {
    const d = wrapD(k, n, p), ad = Math.abs(d), a = d * STEP;
    let o = 0;
    if (ad < reach && Math.abs(a) < 1.5) {
      const edge = Math.min(1, (reach - ad) / 0.5);
      const away = Math.min(1, Math.max(0, (Math.cos(a) - 0.08) / 0.4));
      o = (k === act ? 1 : 0.12 + 0.6 * Math.exp(-ad * ad * 2.4)) * edge * away;
    }
    const li = rows[ri];
    li.style.transform = `translate3d(0,${(Math.sin(a) * drum.R).toFixed(2)}px,${((Math.cos(a) - 1) * drum.R).toFixed(2)}px) rotateX(${(-a).toFixed(4)}rad)`;
    li.style.opacity = o.toFixed(3);
    li.style.pointerEvents = o > 0.06 ? '' : 'none';
  });
  countTo(act);
  // the picture changes at once for the hand and for a drum come (nearly) to
  // rest; while it turns fast, it follows the names a few times a second
  // (the hand has to rest on a name a moment: swept quickly over the names, it
  // changes the picture only where it stops)
  const ri = drum.set[act], now = performance.now();
  if (hover !== drum.hover) { drum.hover = hover; drum.hoverAt = now; }
  const settled = hover >= 0 ? now - drum.hoverAt > 90 : Math.abs(drum.target - p) < 0.5 || now - drum.shownAt > 110;
  // (not while one is open over it: its picture is the one that goes back there)
  if (detail < 0 && ri !== drum.shown && settled) showProject(ri);
});

// band: drifts on its own, scrolling pushes it and leans it -------------------
const track = $('.band-track');
let bx = 0, dir = 1, lean = 0;
gsap.ticker.add((t, dt) => {
  if (reduced) return;
  const v = lenis ? lenis.velocity : 0;
  if (v) dir = v > 0 ? 1 : -1;
  const w = track.firstElementChild.offsetWidth;
  if (!w) return;
  bx -= (0.045 + Math.min(Math.abs(v) * 0.012, 0.9)) * dt * dir;
  if (bx <= -w) bx += w;
  if (bx > 0) bx -= w;
  lean += (clamp(v * -0.35, -8, 8) - lean) * 0.1;
  track.style.transform = `translate3d(${bx.toFixed(1)}px, 0, 0) skewX(${lean.toFixed(2)}deg)`;
});

// a live scene: built a screen or so before it is reached, drawn only while its
// section is on screen, and moved by how far the section has come in. One that
// is already near when the page loads (a reload far down) holds the loader until
// it is ready; one further down is built in the background once the visitor is
// in, so the loader does not wait for what lies at the bottom of the page.
function liveScene({ host, canvas, create, ahead, end, onShown }) {
  let scene = null, seen = false;
  const st = ScrollTrigger.create({
    trigger: host, start: 'top bottom', end,
    onUpdate: (s) => scene?.setProgress(s.progress),
  });
  const sync = () => { if (scene) (seen && !document.hidden ? scene.start() : scene.stop()); };
  const make = () => {
    if (scene !== null) return;
    const built = task(3);
    scene = create(canvas, { onReady: () => { onShown?.(); built(); } }) || false;
    if (!scene) { built(); return; }
    // built after a jump: start where the scroll already is
    scene.setProgress(st.progress);
    if (!reduced) gsap.ticker.add(() => scene.setPointer(...aim()));
    sync();
  };
  // (seen only with more than its edge: at the very bottom of the page its
  // lower edge rests on the top of the screen, and that counts as touching)
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) make(); sync(); }, { rootMargin: '-2px 0px' }).observe(host);
  new IntersectionObserver(([e]) => { if (e.isIntersecting) make(); }, { rootMargin: `${ahead} 0px` }).observe(host);
  document.addEventListener('visibilitychange', sync);
  // (built while the page loads, not on the way down: building it takes the
  // browser a moment, and that moment would be a stutter in the scroll)
  make();
  return { get scene() { return scene || null; } };
}

// about: the cave; its words stand in it, drawn in 3D (cave.js) ---------------
const caveBox = $('.scene--cave');
const caveLive = liveScene({
  host: about, canvas: $('canvas', caveBox), create: createCave,
  ahead: '120%', end: 'bottom top',
  onShown: () => caveBox.classList.add('is-ready'),
});

// sound follows the visitor, fading from room to room with the scroll: the
// chamber behind the window; out of it only wind, thinning the lower you sink;
// the chord of the tower; the hollow of the cave; at the very end, the deep
const foot = $('.foot');
let mixed = '';
gsap.ticker.add(() => {
  const { hero: h, sky: s, a, p, e, foot: f, inside } = where;
  // coming up to the window the wind outside can already be heard, and the
  // chamber behind us grows quieter; through it, the chamber is gone and the
  // wind is all. Inside a room behind a window, only the room.
  const near = smoothstep(0.45, 1, h), out = smoothstep(0, 0.45, s), outside = 1 - inside;
  const mix = {
    chamber: (1 - 0.55 * near) * (1 - out) * outside,
    sky: (0.5 * near + 0.5 * out) * (1 - 0.35 * smoothstep(0.67, 1, s)) * (1 - 0.9 * smoothstep(0, 1, a * 0.3 + p * 0.7)) * (1 - smoothstep(0, 0.5, e)) * outside,
    tower: smoothstep(0.1, 0.8, a) * (1 - smoothstep(0.15, 0.8, e)) * outside,
    cave: smoothstep(0.45, 1.3, e) * (1 - 0.85 * smoothstep(0.15, 0.8, f)) * outside,
    deep: smoothstep(0.3, 0.95, f) * outside,
    gallery: inside,
    // how far down the tower: its chord sinks with you, and rises again
    towerDepth: p,
  };
  // only tell the sound when something has really changed
  const key = Object.values(mix).map((v) => v.toFixed(2)).join();
  if (key !== mixed) { mixed = key; sound.setMix(mix); }
});

// footer ----------------------------------------------------------------------
// The end of the way down, in the dark. How far it is uncovered sets the sound
// of the deep; its parts come as it is uncovered from below: the address and
// the ways out first, the words at the top last, rising line by line.
ScrollTrigger.create({ trigger: foot, start: 'top bottom', end: 'bottom bottom', onUpdate: (s) => { where.foot = s.progress; } });
// paint: a click on the words throws a splash of colour at them, a new colour
// each time. It is the words' own colour that is painted (clipped to their
// letters), so the dark between them takes none.
const claim = $('.foot-claim'), words = $$('.foot-in > span', claim);
const sheets = words.map(() => document.createElement('canvas'));
const COLOURS = ['#e63a2e', '#f39a1f', '#f7d11e', '#2f6ee5', '#20a86c', '#e0408f', '#7b45e0', '#19a9c9'];
let colour = Math.floor(Math.random() * COLOURS.length), sized = false, landing = 0;
// (the colour coming next is already in the pail the cursor carries here)
const bucket = $('.cursor-bucket g');
const nextColour = () => root.style.setProperty('--paint', COLOURS[colour]);
nextColour();
const clearPaint = () => {
  sized = false;
  landing++;
  claim.classList.remove('is-painted');
  words.forEach((w) => { URL.revokeObjectURL(w._paint); w._paint = ''; w.style.backgroundImage = ''; });
};
const sizePaint = () => {
  sized = true;
  const d = Math.min(devicePixelRatio || 1, 2);
  words.forEach((w, i) => {
    const r = w.getBoundingClientRect();
    sheets[i].width = Math.round(r.width * d);
    sheets[i].height = Math.round(r.height * d);
    w.style.backgroundSize = `${r.width}px ${r.height}px`;
  });
};
// a splash, around 0,0 and some r across: a wobbling blot, a few tongues of
// paint thrown out from it each ending in a drop, and loose drops further off
function splash(r) {
  const p = new Path2D(), rnd = (a, b) => a + Math.random() * (b - a), n = 26;
  const ph = [rnd(0, 6.3), rnd(0, 6.3), rnd(0, 6.3)];
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 0.78 + 0.12 * Math.sin(a * 3 + ph[0]) + 0.08 * Math.sin(a * 5 + ph[1]) + 0.06 * Math.sin(a * 8 + ph[2]) + rnd(-0.06, 0.06);
    pts.push([Math.cos(a) * r * k, Math.sin(a) * r * k]);
  }
  const mid = (i) => { const a = pts[i % n], b = pts[(i + 1) % n]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  p.moveTo(...mid(0));
  for (let i = 1; i <= n; i++) p.quadraticCurveTo(...pts[i % n], ...mid(i));
  p.closePath();
  for (let i = 0, m = 3 + Math.floor(rnd(0, 4)); i < m; i++) {
    const a = rnd(0, Math.PI * 2), len = r * rnd(1.05, 1.6), w = r * rnd(0.1, 0.2);
    const cx = Math.cos(a), sy = Math.sin(a), nx = -sy, ny = cx, b = r * 0.5, h = (b + len) / 2;
    const tip = [cx * len, sy * len], dw = w * rnd(0.55, 0.9);
    p.moveTo(cx * b + nx * w, sy * b + ny * w);
    p.quadraticCurveTo(cx * h + nx * w * 0.25, sy * h + ny * w * 0.25, tip[0] + nx * dw * 0.3, tip[1] + ny * dw * 0.3);
    p.lineTo(tip[0] - nx * dw * 0.3, tip[1] - ny * dw * 0.3);
    p.quadraticCurveTo(cx * h - nx * w * 0.25, sy * h - ny * w * 0.25, cx * b - nx * w, sy * b - ny * w);
    p.closePath();
    p.moveTo(tip[0] + dw, tip[1]);
    p.arc(tip[0], tip[1], dw, 0, Math.PI * 2);
  }
  for (let i = 0, m = 4 + Math.floor(rnd(0, 6)); i < m; i++) {
    const a = rnd(0, Math.PI * 2), d = r * rnd(1.15, 1.9), s = r * rnd(0.03, 0.1);
    p.moveTo(Math.cos(a) * d + s, Math.sin(a) * d);
    p.arc(Math.cos(a) * d, Math.sin(a) * d, s, 0, Math.PI * 2);
  }
  return p;
}
// (thrown on a click or a tap only: a finger passing over the words on its
// way up or down the page throws nothing)
claim.addEventListener('click', (e) => {
  // (on the letters only, not the empty line beside them)
  if (e.button !== 0 || !e.target.closest('.foot-in > span')) return;
  if (!sized) sizePaint();
  const fill = COLOURS[colour];
  colour = (colour + 1 + Math.floor(Math.random() * (COLOURS.length - 1))) % COLOURS.length;
  nextColour();
  // the pail swings forward as it throws, and back
  if (!reduced) gsap.fromTo(bucket, { rotation: -38, transformOrigin: '50% 90%' }, { rotation: 0, duration: 0.55, ease: 'back.out(2.2)', overwrite: true });
  const size = parseFloat(getComputedStyle(claim).fontSize) * 0.42 * (0.85 + Math.random() * 0.3);
  const shape = splash(size);
  const turn = Math.random() * Math.PI * 2;
  sound.splat(size / parseFloat(getComputedStyle(claim).fontSize));
  words.forEach((w, i) => {
    const c = sheets[i], r = w.getBoundingClientRect(), d = c.width / (r.width || 1), g = c.getContext('2d');
    g.setTransform(d, 0, 0, d, (e.clientX - r.left) * d, (e.clientY - r.top) * d);
    g.rotate(turn);
    g.fillStyle = fill;
    g.fill(shape);
    commit(i);
  });
  // and a little of it runs on down the letters, slowly, now and then into the line below
  if (!reduced) drip(e.clientX, e.clientY + scrollY, size, fill);
});
// the painted sheet laid over its word, once it is ready, so the word never
// stands bare for a moment in between; one at a time for each word, the
// latest always last
function commit(i) {
  const w = words[i], c = sheets[i], at = landing;
  if (w._busy) { w._again = true; return; }
  w._busy = true;
  c.toBlob((blob) => {
    const url = blob && URL.createObjectURL(blob), img = new Image();
    if (url) img.src = url;
    (url ? img.decode().catch(() => {}) : Promise.resolve()).then(() => {
      w._busy = false;
      if (url && at === landing) {
        URL.revokeObjectURL(w._paint);
        w._paint = url;
        w.style.backgroundImage = `url(${url})`;
        claim.classList.add('is-painted');
      } else if (url) URL.revokeObjectURL(url);
      if (w._again) { w._again = false; if (at === landing) commit(i); }
    });
  });
}
// Runs of paint from the lower edge of a splash: each grows down at a slowing
// pace, a bead at its end, and is drawn in steps a little apart (each step is
// a new picture of the words). Kept in page coordinates, so a scroll meanwhile
// does not move them.
function drip(x, y, r, fill) {
  const at = landing, rnd = (a, b) => a + Math.random() * (b - a);
  const runs = Array.from({ length: 1 + Math.floor(Math.random() * 3) }, () => ({
    x: x + rnd(-0.55, 0.55) * r, y0: y + r * rnd(0.35, 0.6),
    w: r * rnd(0.07, 0.13), len: r * rnd(1.2, 3.6), dur: rnd(1600, 2800), was: 0,
  }));
  const t0 = performance.now();
  const step = () => {
    if (at !== landing) return;
    const now = performance.now();
    let going = false;
    const touched = new Set();
    for (const run of runs) {
      const k = Math.min(1, (now - t0) / run.dur), l = run.len * (1 - Math.pow(1 - k, 3));
      if (k < 1) going = true;
      // (the last step always drawn: it sets the full bead)
      if (run.done || (l - run.was < 0.5 && k < 1)) continue;
      if (k >= 1) run.done = true;
      words.forEach((w, i) => {
        const b = w.getBoundingClientRect(), top = run.y0 + run.was - scrollY, end = run.y0 + l - scrollY;
        if (end < b.top - run.w || top > b.bottom + run.w) return;
        const g = sheets[i].getContext('2d'), d = sheets[i].width / (b.width || 1);
        g.setTransform(d, 0, 0, d, -b.left * d, -b.top * d);
        g.fillStyle = fill;
        // (the run narrows a little as it goes, its bead at the end)
        // (on the way, hardly wider than the run, so it leaves no beads behind)
        const wd = run.w * (1 - 0.25 * (l / run.len));
        g.fillRect(run.x - wd / 2, top - 1, wd, end - top + 1);
        g.beginPath();
        g.arc(run.x, end, wd * (run.done ? 0.85 : 0.56), 0, Math.PI * 2);
        g.fill();
        touched.add(i);
      });
      run.was = l;
    }
    touched.forEach(commit);
    if (going) setTimeout(step, 90);
  };
  setTimeout(step, 260);
}
// (the words laid out anew or in another language: a clean page again)
addEventListener('resize', () => { if (sized) clearPaint(); });

// the time in Salzburg, kept to the minute
const clock = $('.foot-clock');
const hhmm = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Vienna' });
const tickClock = () => {
  const [h, m] = hhmm.format(new Date()).split(':');
  if (clock.dateTime === `${h}:${m}`) return;   // (the colon keeps blinking undisturbed)
  clock.innerHTML = `${h}<i>:</i>${m}`;
  clock.dateTime = `${h}:${m}`;
};
tickClock();
setInterval(tickClock, 15000);
if (!reduced) {
  const reveal = { trigger: foot, end: 'bottom bottom', scrub: true };
  gsap.fromTo(['.foot-mail', '.foot-links li'], { y: 40, opacity: 0 }, { y: 0, opacity: 1, ease: 'none', stagger: 0.06, scrollTrigger: { ...reveal, start: 'top 85%', end: 'top 35%' } });
  gsap.fromTo('.foot-meta', { opacity: 0 }, { opacity: 1, ease: 'none', scrollTrigger: { ...reveal, start: 'top 60%', end: 'top 20%' } });
  // (all the lines at once)
  gsap.fromTo('.foot-in', { yPercent: 105 }, { yPercent: 0, ease: 'none', scrollTrigger: { ...reveal, start: 'top 40%' } });
}

// layout ----------------------------------------------------------------------
// laid out anew for a new width; on a touch screen not for the height alone
// (that is the browser's bar coming and going while you scroll)
let rt, lastW = innerWidth;
addEventListener('resize', () => {
  if (coarse && innerWidth === lastW) return;
  lastW = innerWidth;
  clearTimeout(rt);
  rt = setTimeout(() => ScrollTrigger.refresh(), 200);
});
document.fonts.ready.then(() => ScrollTrigger.refresh());

// language ------------------------------------------------------------------
// EN or DE, in the header. The words of the page change in place (i18n.js);
// what the page writes itself is written again here; the words drawn into the
// clouds and the cave are drawn again by their scenes.
const langButtons = $$('.lang button');
langButtons.forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
const coverAlts = () => projects.forEach((p) => { p.img.alt = `${p.title}, ${t('cover')}`; });
coverAlts();
onLang(() => {
  if (sized) clearPaint();
  coverAlts();
  showSound(sound.isEnabled());
  $('.menu-label', menuBtn).textContent = t(menuOpen ? 'close' : 'menu');
  // the project in the window, its words in the room, in the index
  const front = shown < 0 ? 0 : shown;
  shown = -1;
  show(front);
  if (roomOpen) roomUI.cat.textContent = cat(selected[roomAt].meta[0]);
  rows.forEach((r, i) => { $('.sr', r).textContent = `, ${cat(projects[i].meta[0])}, ${projects[i].meta[1]}`; });
  if (drum.shown >= 0) info.cat.textContent = cat(projects[drum.shown].meta[0]);
  yearItems[0].textContent = t('years.all');
  syncFilters();
  // (the cursor may be resting on something whose label just changed)
  cursorFrom(document.elementFromPoint(pointer.x, pointer.y));
});
