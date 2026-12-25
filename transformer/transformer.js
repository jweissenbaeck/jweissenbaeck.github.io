// Transformer: turns a video into MP4, WebM, GIF or MP3, and a photo into JPG,
// PNG, WebP or ICO, inside the browser.
//
// How it stays safe:
// - Nothing leaves the device. There is no server and no database, so there is
//   nothing to inject into; the page's Content-Security-Policy also forbids it
//   from loading or sending anything outside its own folder.
// - The chosen file is only ever handed to ffmpeg under a fixed name
//   ("source.<ext>", the ext checked to be 1–5 letters or digits), and every
//   ffmpeg argument below is a constant. Nothing the user types or names ever
//   becomes part of a command.
// - Photos are decoded by the browser itself (an SVG only as an <img>, where it
//   can't run scripts or fetch anything) or, for HEIC and TIFF, by ffmpeg.
// - Text reaches the page through textContent only, never as HTML.
// - ffmpeg runs in its own worker, apart from this page.

import { FFmpeg } from './vendor/ffmpeg/index.js';

const $ = (s, el = document) => el.querySelector(s);

/* no other site may frame this page ------------------------------------------- */
// GitHub Pages can't send the header that forbids framing, so the page guards
// itself: it stays invisible (see transformer.css) unless it is the window's top
// page, and if it is framed it tries to step out of the frame. A frame that
// blocks scripts also blocks the converter, so it shows nothing usable either.
let framed = true;
try { framed = window.top !== window.self; } catch { /* a foreign top: framed */ }
if (framed) {
  try { window.top.location.replace(location.href); } catch { /* the frame forbids it: stay hidden */ }
} else {
  document.documentElement.classList.add('t-own');
}

/* words --------------------------------------------------------------------- */
const WORDS = {
  en: {
    video: 'Video',
    photo: 'Photo',
    lead: 'Turn a video into MP4, WebM, GIF or MP3.',
    leadPhoto: 'Change a photo’s ratio, or turn it into JPG, PNG, WebP or ICO.',
    ratio: 'Ratio',
    original: 'Original',
    crop: 'Crop',
    fit: 'Fit',
    blur: 'Blurred',
    white: 'White',
    black: 'Black',
    drag: 'Drag the frame to choose what stays.',
    frameLabel: 'The part of the photo that stays. Arrow keys move it.',
    doneTitle: 'Done.',
    tweak: 'Change settings',
    noPreview: 'No preview in this browser',
    askPhoto: 'Close this photo?',
    askVideo: 'Close this file?',
    askBusy: 'Stop and close?',
    askText: 'It is only open here, so it will be gone, and your settings with it.',
    askBusyText: 'The conversion is still running and will be stopped.',
    stay: 'Stay',
    leave: 'Close',
    drop: 'Drop a video here',
    dropPhoto: 'Drop a photo here',
    tap: 'Choose a video',
    tapPhoto: 'Choose a photo',
    choose: 'or click to choose one',
    tapSmall: 'from your files or photos',
    change: 'Choose another',
    into: 'Into',
    go: 'Convert',
    cancel: 'Cancel',
    save: 'Download',
    again: 'Convert another file',
    back: 'Portfolio',
    licences: 'Licences',
    fetching: 'Loading the converter, once',
    reading: 'Reading the file',
    working: 'Converting',
    finishing: 'Finishing',
    noVideo: 'This file has no picture, so it can only become an MP3.',
    noAudio: 'This file has no sound, so it can’t become an MP3.',
    gifLong: 'GIFs grow large fast, so only the first 30 seconds are used.',
    big: 'A large file. It works, but may take a while.',
    jpgClear: 'JPG can’t be see-through, so clear parts turn white.',
    icoSmall: 'Icons are at most 256 × 256 pixels, so the photo is scaled down to fit.',
    tooBig: 'This file is larger than 2 GB, which is too much for a browser. Try a shorter one.',
    tooBigPhoto: 'This file is larger than 200 MB, which is too much for a photo.',
    notMedia: 'This doesn’t look like a video or audio file.',
    notImage: 'This doesn’t look like a photo or picture.',
    unreadable: 'This file can’t be read. It may be damaged, or in a format the converter doesn’t know.',
    failed: 'The conversion didn’t work for this file. Another format might.',
    memory: 'The file was too much for the browser’s memory. Try a shorter or smaller one.',
    offline: 'The converter couldn’t be loaded. Check the connection and try again.',
    old: 'This browser is too old for the converter. A current Chrome, Firefox, Safari or Edge will do.',
  },
  de: {
    video: 'Video',
    photo: 'Foto',
    lead: 'Macht aus einem Video MP4, WebM, GIF oder MP3.',
    leadPhoto: 'Ändert das Seitenverhältnis eines Fotos oder macht JPG, PNG, WebP oder ICO daraus.',
    ratio: 'Seitenverhältnis',
    original: 'Original',
    crop: 'Zuschneiden',
    fit: 'Einpassen',
    blur: 'Unscharf',
    white: 'Weiß',
    black: 'Schwarz',
    drag: 'Zieh den Rahmen dorthin, was bleiben soll.',
    frameLabel: 'Der Teil des Fotos, der bleibt. Mit den Pfeiltasten verschieben.',
    doneTitle: 'Fertig.',
    tweak: 'Einstellungen ändern',
    noPreview: 'Keine Vorschau in diesem Browser',
    askPhoto: 'Dieses Foto schließen?',
    askVideo: 'Diese Datei schließen?',
    askBusy: 'Abbrechen und schließen?',
    askText: 'Sie ist nur hier geöffnet und danach weg, samt deinen Einstellungen.',
    askBusyText: 'Die Umwandlung läuft noch und wird abgebrochen.',
    stay: 'Bleiben',
    leave: 'Schließen',
    drop: 'Video hierher ziehen',
    dropPhoto: 'Foto hierher ziehen',
    tap: 'Video wählen',
    tapPhoto: 'Foto wählen',
    choose: 'oder klicken, um eines zu wählen',
    tapSmall: 'aus deinen Dateien oder Fotos',
    change: 'Andere Datei',
    into: 'In',
    go: 'Umwandeln',
    cancel: 'Abbrechen',
    save: 'Herunterladen',
    again: 'Weitere Datei umwandeln',
    back: 'Portfolio',
    licences: 'Lizenzen',
    fetching: 'Der Konverter lädt, nur einmal',
    reading: 'Datei wird gelesen',
    working: 'Wird umgewandelt',
    finishing: 'Wird fertiggestellt',
    noVideo: 'Diese Datei hat kein Bild und kann deshalb nur zu MP3 werden.',
    noAudio: 'Diese Datei hat keinen Ton und kann deshalb nicht zu MP3 werden.',
    gifLong: 'GIFs werden schnell groß, deshalb werden nur die ersten 30 Sekunden verwendet.',
    big: 'Eine große Datei. Das geht, kann aber etwas dauern.',
    jpgClear: 'JPG kennt keine Transparenz, durchsichtige Stellen werden weiß.',
    icoSmall: 'Icons sind höchstens 256 × 256 Pixel groß, deshalb wird das Foto verkleinert.',
    tooBig: 'Diese Datei ist größer als 2 GB, das ist zu viel für einen Browser. Versuch eine kürzere.',
    tooBigPhoto: 'Diese Datei ist größer als 200 MB, das ist zu viel für ein Foto.',
    notMedia: 'Das sieht nicht nach einer Video- oder Audiodatei aus.',
    notImage: 'Das sieht nicht nach einem Foto oder Bild aus.',
    unreadable: 'Diese Datei lässt sich nicht lesen. Vielleicht ist sie beschädigt oder in einem Format, das der Konverter nicht kennt.',
    failed: 'Die Umwandlung hat bei dieser Datei nicht geklappt. Ein anderes Format vielleicht schon.',
    memory: 'Die Datei war zu viel für den Speicher des Browsers. Versuch eine kürzere oder kleinere.',
    offline: 'Der Konverter konnte nicht geladen werden. Prüf die Verbindung und versuch es noch einmal.',
    old: 'Dieser Browser ist zu alt für den Konverter. Ein aktueller Chrome, Firefox, Safari oder Edge geht.',
  },
};

const KEY = 'jw-lang';                       // shared with the portfolio
let lang = 'en';
try { const s = localStorage.getItem(KEY); if (s === 'en' || s === 'de') lang = s; } catch { /* private mode */ }
const t = k => WORDS[lang][k] ?? WORDS.en[k] ?? '';

/* the page ------------------------------------------------------------------- */
const el = {
  drop: $('.t-drop'),
  input: $('.t-input'),
  file: $('.t-file'),
  name: $('.t-file-name'),
  size: $('.t-file-size'),
  change: $('.t-change'),
  formats: $('.t-formats'),
  hint: $('.t-hint'),
  go: $('.t-go'),
  busy: $('.t-busy'),
  bar: $('.t-bar'),
  status: $('.t-status-text'),
  pct: $('.t-pct'),
  cancel: $('.t-cancel'),
  done: $('.t-done'),
  preview: $('.t-preview'),
  save: $('.t-save'),
  saveMeta: $('.t-save-meta'),
  again: $('.t-again'),
  tweak: $('.t-tweak'),
  error: $('.t-panel .t-error'),
  errorPick: $('.t-error-pick'),
  main: $('.t-main'),
  intro: $('.t-intro'),
  work: $('.t-work'),
  media: $('.t-media'),
  ask: $('.t-ask'),
  askTitle: $('.t-ask-title'),
  askText: $('.t-ask-text'),
  askStay: $('.t-ask-stay'),
  askLeave: $('.t-ask-leave'),
  shape: $('.t-shape'),
  ratios: $('.t-ratios'),
  ways: $('.t-ways'),
  fill: $('.t-fill'),
  stage: $('.t-stage'),
  frame: $('.t-frame'),
  drag: $('.t-drag'),
};

/* the two modes ----------------------------------------------------------------- */
const MODES = {
  video: {
    formats: [['mp4', 'MP4'], ['webm', 'WebM'], ['gif', 'GIF'], ['mp3', 'MP3']],
    accept: 'video/*,audio/*,.mkv,.mov,.m4v,.avi,.wmv,.flv,.3gp,.ts,.mts,.m2ts,.ogv,.mpg,.mpeg,.vob',
    words: { lead: 'lead', drop: 'drop', tap: 'tap' },
  },
  photo: {
    formats: [['jpg', 'JPG'], ['png', 'PNG'], ['webp', 'WebP'], ['ico', 'ICO']],
    accept: 'image/*,.heic,.heif,.tif,.tiff,.avif,.svg,.ico,.bmp',
    words: { lead: 'leadPhoto', drop: 'dropPhoto', tap: 'tapPhoto' },
  },
};
let mode = location.hash === '#photo' ? 'photo' : 'video';
const picked = { video: 'mp4', photo: 'jpg' };   // the last format chosen in each mode

const MAX_BYTES = 2 * 1024 ** 3;
const MAX_PHOTO_BYTES = 200 * 1024 ** 2;
const BIG_BYTES = 400 * 1024 ** 2;
const GIF_SECONDS = 30;
const MEDIA_EXT = new Set(['mp4', 'm4v', 'mov', 'mkv', 'webm', 'avi', 'wmv', 'flv', '3gp', '3g2', 'ts', 'mts', 'm2ts',
  'ogv', 'ogg', 'mpg', 'mpeg', 'vob', 'gif', 'mp3', 'm4a', 'aac', 'wav', 'flac', 'opus', 'wma', 'aiff', 'aif']);
const IMAGE_EXT = new Set(['jpg', 'jpeg', 'jfif', 'png', 'webp', 'gif', 'bmp', 'avif', 'heic', 'heif', 'tif', 'tiff', 'svg', 'ico']);
const IMAGE_SIDE = 16384;          // larger sides than this no browser canvas takes
const IMAGE_PIXELS = 16777216;     // and Safari on phones stops at this many pixels

const MIME = { mp4: 'video/mp4', webm: 'video/webm', gif: 'image/gif', mp3: 'audio/mpeg',
  jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', ico: 'image/x-icon' };

let source = null;      // { kind, file, ext, info, image }
let job = 0;            // bumps on every new file, so stale answers are dropped
let cancelled = false;
let resultURL = '';
let sourceURL = '';     // the chosen video itself, for its preview
let downloaded = false; // the result has been saved: closing it loses nothing

/* words on the page ----------------------------------------------------------- */
// On a phone nothing is dragged, so the box simply asks to be tapped.
const TOUCH = matchMedia('(hover: none) and (pointer: coarse)').matches;

function word(k) {
  const own = MODES[mode].words;
  if (TOUCH && k === 'drop') return t(own.tap);
  if (TOUCH && k === 'choose') return t('tapSmall');
  return t(own[k] || k);
}

function paint() {
  document.documentElement.lang = lang;
  for (const node of document.querySelectorAll('[data-t]')) node.textContent = word(node.dataset.t);
  for (const b of document.querySelectorAll('.t-lang button')) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
  for (const b of document.querySelectorAll('.t-mode button')) b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
  el.frame.setAttribute('aria-label', t('frameLabel'));
  if (source) hint();
}
for (const b of document.querySelectorAll('.t-lang button')) {
  b.addEventListener('click', () => {
    lang = b.dataset.lang === 'de' ? 'de' : 'en';
    try { localStorage.setItem(KEY, lang); } catch { /* private mode */ }
    paint();
  });
}

// The format buttons of the current mode, built from the constants above.
function buildFormats() {
  for (const old of el.formats.querySelectorAll('label')) old.remove();
  for (const [value, label] of MODES[mode].formats) {
    const wrap = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'format';
    input.value = value;
    input.checked = value === picked[mode];
    const span = document.createElement('span');
    span.textContent = label;
    wrap.append(input, span);
    el.formats.append(wrap);
  }
}

function setMode(next, { keep = false } = {}) {
  if (next !== 'video' && next !== 'photo') return;
  if (next === mode && !keep) return;
  if (!keep) restart({ focus: false });
  mode = next;
  history.replaceState(null, '', mode === 'photo' ? '#photo' : location.pathname + location.search);
  el.input.accept = MODES[mode].accept;
  buildFormats();
  paint();
}
for (const b of document.querySelectorAll('.t-mode button')) {
  b.addEventListener('click', async () => {
    const next = b.dataset.mode;
    if (next === mode) return;
    if (holding() && !(await ask())) return;
    setMode(next);
  });
}

/* the engine ------------------------------------------------------------------- */
// The 35 MB core is fetched here, with progress, and kept as a blob, so starting
// over after a cancel costs nothing. The browser caches it for the next visit.
const CORE_JS = new URL('./vendor/core/ffmpeg-core.js', import.meta.url).href;
const CORE_WASM = new URL('./vendor/core/ffmpeg-core.wasm', import.meta.url).href;
const WASM_BYTES = 34716119;  // its size unpacked: the server may send it gzipped, with a smaller length
let wasmBlob = null;
let wasmFetch = null;
let engine = null;       // Promise<FFmpeg>
let onFetch = () => {};  // progress of the core's download, 0..1

const logs = [];
let onLog = () => {};

function fetchCore() {
  wasmFetch ??= (async () => {
    const res = await fetch(CORE_WASM, { credentials: 'omit' });
    if (!res.ok || !res.body) throw new Error('core ' + res.status);
    const reader = res.body.getReader();
    const parts = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      got += value.byteLength;
      onFetch(Math.min(got / WASM_BYTES, 0.99));
    }
    wasmBlob = URL.createObjectURL(new Blob(parts, { type: 'application/wasm' }));
    return wasmBlob;
  })();
  wasmFetch.catch(() => { wasmFetch = null; }); // let a later try fetch again
  return wasmFetch;
}

function getEngine() {
  engine ??= (async () => {
    const wasmURL = await fetchCore();
    const ff = new FFmpeg();
    ff.on('log', ({ message }) => {
      if (typeof message !== 'string') return;
      logs.push(message);
      if (logs.length > 400) logs.splice(0, logs.length - 400);
      onLog(message);
    });
    await ff.load({ coreURL: CORE_JS, wasmURL });
    await ff.createDir('/in');
    return ff;
  })();
  engine.catch(() => { engine = null; });
  return engine;
}

function dropEngine() {
  const old = engine;
  engine = null;
  old?.then(ff => ff.terminate(), () => {});
}

// The engine, with its first download shown on the progress bar.
async function engineShown() {
  onFetch = p => progress(p, 'fetching');
  if (!wasmBlob) progress(0, 'fetching');
  const ff = await getEngine();
  onFetch = () => {};
  return ff;
}

/* reading what a file holds ------------------------------------------------------ */
const clock = s => {
  const m = /(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(s);
  return m ? (+m[1]) * 3600 + (+m[2]) * 60 + parseFloat(m[3]) : NaN;
};

function readInfo(lines) {
  const info = { duration: 0, video: '', audio: '' };
  for (const line of lines) {
    if (/^\s*Duration:/.test(line)) {
      const d = clock(line);
      if (d > 0) info.duration = d;
    }
    const v = /Stream #0:\d+.*?: Video: (\w+)/.exec(line);
    if (v && !info.video && !/attached pic/.test(line)) info.video = v[1];
    const a = /Stream #0:\d+.*?: Audio: (\w+)/.exec(line);
    if (a && !info.audio) info.audio = a[1];
  }
  return info;
}

// Mounts the file read-only under a fixed name. The worker reads it piece by
// piece, so even a large file is never copied whole into memory.
async function mountSource(ff) {
  try { await ff.unmount('/in'); } catch { /* not mounted */ }
  const named = new File([source.file], 'source.' + source.ext, { type: source.file.type });
  await ff.mount('WORKERFS', { files: [named] }, '/in');
  return '/in/source.' + source.ext;
}

/* the video commands --------------------------------------------------------------- */
// Every argument is a constant; only the fixed paths go in between.
const FIT = 'scale=w=\'min(iw,1920)\':h=\'min(ih,1920)\':force_original_aspect_ratio=decrease:force_divisible_by=2';

function commands(format, info, src, out) {
  const head = ['-hide_banner', '-i', src];
  switch (format) {
    case 'mp4': {
      const encode = [...head, '-map', '0:v:0', '-map', '0:a:0?', '-sn', '-dn',
        '-vf', FIT, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p',
        '-c:a', 'aac', '-b:a', '160k', '-ac', '2', '-movflags', '+faststart', out];
      // Already H.264? Then the picture is only repacked: no loss, and seconds instead of minutes.
      const copyable = info.video === 'h264' && (!info.audio || info.audio === 'aac' || info.audio === 'mp3');
      const copy = [...head, '-map', '0:v:0', '-map', '0:a:0?', '-sn', '-dn', '-c', 'copy', '-movflags', '+faststart', out];
      return copyable ? [copy, encode] : [encode];
    }
    case 'webm':
      return [[...head, '-map', '0:v:0', '-map', '0:a:0?', '-sn', '-dn',
        '-vf', FIT, '-c:v', 'libvpx', '-deadline', 'realtime', '-cpu-used', '8', '-b:v', '2M', '-crf', '10',
        '-c:a', 'libopus', '-b:a', '128k', '-ac', '2', out]];
    case 'gif':
      return [['-hide_banner', '-t', String(GIF_SECONDS), '-i', src, '-map', '0:v:0', '-an', '-sn', '-dn',
        '-vf', 'fps=12,scale=\'min(480,iw)\':-2:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4',
        '-loop', '0', out]];
    case 'mp3':
      return [[...head, '-map', '0:a:0', '-vn', '-sn', '-dn', '-c:a', 'libmp3lame', '-q:a', '2', out]];
    default:
      return [];
  }
}

/* small helpers --------------------------------------------------------------------- */
function bytes(n) {
  const u = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  while (n >= 1000 && i < u.length - 1) { n /= 1000; i++; }
  return (i ? n.toFixed(n < 10 ? 1 : 0) : String(n)).replace('.', lang === 'de' ? ',' : '.') + ' ' + u[i];
}
function length(s) {
  if (!(s > 0)) return '';
  s = Math.round(s);
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}
const dims = (w, h) => `${w} × ${h}`;
function extOf(name) {
  const m = /\.([^./\\]+)$/.exec(name || '');
  const e = m ? m[1].toLowerCase() : '';
  return /^[a-z0-9]{1,5}$/.test(e) ? e : 'bin';
}
// A tidy name for the download: the original name's letters and digits, nothing else.
function outName(name, format) {
  const base = (name || '').replace(/\.[^.]*$/, '')
    .normalize('NFC')
    .replace(/[^\p{L}\p{N} ._()-]+/gu, '_')
    .replace(/\s+/g, ' ')
    .replace(/^[\s._-]+|[\s._-]+$/g, '')
    .slice(0, 80) || (source?.kind === 'photo' ? 'photo' : 'video');
  return `${base}.${format}`;
}
const format = () => (el.formats.querySelector('input:checked') || {}).value || MODES[mode].formats[0][0];

// What a file is: 'photo', 'video' (sound included) or '' if it can't be told.
function kindOf(file, ext) {
  const type = file.type || '';
  if (type === 'image/gif' || ext === 'gif') return '';   // a still or a moving picture: either fits
  if (type.startsWith('image/') || IMAGE_EXT.has(ext)) return 'photo';
  if (/^(video|audio)\//.test(type) || MEDIA_EXT.has(ext)) return 'video';
  return '';
}

/* the steps on screen ---------------------------------------------------------------- */
// pick: the start page. ready: the file is in, settings beside it. busy: reading
// the file or converting it. done: the result, ready to save.
function show(step) {
  const working = step !== 'pick';
  const photo = source?.kind === 'photo';
  const reading = step === 'busy' && !source?.info;
  el.main.classList.toggle('is-working', working);
  el.intro.hidden = working;
  el.drop.hidden = working;
  el.work.hidden = !working;
  el.frame.hidden = !(photo && !reading && (step === 'ready' || step === 'busy'));
  el.media.hidden = !(reading || (!photo && (step === 'ready' || step === 'busy')));
  el.preview.hidden = step !== 'done';
  el.change.hidden = step !== 'ready';
  el.shape.hidden = !(photo && step === 'ready');
  el.formats.hidden = step !== 'ready';
  el.go.hidden = step !== 'ready';
  el.busy.hidden = step !== 'busy';
  el.done.hidden = step !== 'done';
  if (step !== 'ready') { el.hint.hidden = true; el.drag.hidden = true; pauseMedia(); }
  if (!el.frame.hidden) requestAnimationFrame(drawFrame);
}
function fail(key) {
  const where = el.work.hidden ? el.errorPick : el.error;
  where.textContent = t(key);
  where.hidden = false;
}
function clearError() {
  for (const e of [el.error, el.errorPick]) { e.hidden = true; e.textContent = ''; }
}

// The chosen video (or sound) itself, beside its settings; a quiet box while it is read.
function setMedia(what) {
  el.media.replaceChildren();
  if (what === 'wait') {
    const box = document.createElement('div');
    box.className = 't-wait';
    el.media.append(box);
    return;
  }
  if (!source) return;
  sourceURL ||= URL.createObjectURL(source.file);
  const blank = () => {
    const box = document.createElement('div');
    box.className = 't-blank';
    const big = document.createElement('b');
    big.textContent = source.ext === 'bin' ? '?' : source.ext.toUpperCase();
    const small = document.createElement('span');
    small.textContent = source.info?.video ? t('noPreview') : length(source.info?.duration) || '';
    box.append(big, small);
    return box;
  };
  if (!source.info?.video) {             // sound only
    const audio = document.createElement('audio');
    audio.controls = true;
    audio.preload = 'metadata';
    audio.src = sourceURL;
    el.media.append(blank(), audio);
    return;
  }
  const still = source.ext === 'gif';
  const view = document.createElement(still ? 'img' : 'video');
  if (!still) {
    view.controls = true;
    view.muted = true;
    view.playsInline = true;
    view.preload = 'metadata';
  } else view.alt = '';
  view.addEventListener('error', () => el.media.replaceChildren(blank()), { once: true });
  view.src = sourceURL;
  el.media.append(view);
}
function pauseMedia() {
  for (const m of el.media.querySelectorAll('video, audio')) m.pause();
}

function progress(p, key) {
  if (key) el.status.textContent = t(key);
  const sure = p >= 0;
  el.bar.classList.toggle('is-unsure', !sure);
  const v = sure ? Math.max(0, Math.min(1, p)) : 0;
  $('i', el.bar).style.transform = sure ? `scaleX(${v})` : '';
  el.bar.setAttribute('aria-valuenow', String(Math.round(v * 100)));
  el.pct.textContent = sure ? Math.round(v * 100) + ' %' : '';
}

function hint() {
  const info = source?.info;
  const lines = [];
  if (source?.kind === 'video' && info) {
    if (!info.video) lines.push(t('noVideo'));
    else if (!info.audio) lines.push(t('noAudio'));
    if (format() === 'gif' && info.duration > GIF_SECONDS) lines.push(t('gifLong'));
    if (source.file.size > BIG_BYTES) lines.push(t('big'));
  }
  if (source?.kind === 'photo' && info) {
    const filled = shape.ratio && shape.way === 'fit';
    if (format() === 'jpg' && info.clear && !filled) lines.push(t('jpgClear'));
    const out = plan(source.image);
    if (format() === 'ico' && Math.max(out.W, out.H) > 256) lines.push(t('icoSmall'));
  }
  el.hint.textContent = lines.join(' ');
  el.hint.hidden = !lines.length;
}

function forget() {
  if (resultURL) URL.revokeObjectURL(resultURL);
  resultURL = '';
  el.preview.replaceChildren();
  el.save.removeAttribute('href');
}
function letGo(src) {
  src?.image?.close?.();
  if (sourceURL) URL.revokeObjectURL(sourceURL);
  sourceURL = '';
  el.media.replaceChildren();
}

/* choosing a file ------------------------------------------------------------------------ */
async function choose(file) {
  clearError();
  if (!(file instanceof File)) return;
  const ext = extOf(file.name);
  const kind = kindOf(file, ext);
  if (kind && kind !== mode) setMode(kind, { keep: true });   // a photo dropped on Video, or the other way round
  if (mode === 'photo') return choosePhoto(file, ext, kind);
  return chooseVideo(file, ext, kind);
}

function beginChoice(file, ext) {
  forget();
  letGo(source);
  const mine = ++job;
  source = { kind: mode, file, ext, info: null, image: null };
  downloaded = false;
  el.name.textContent = file.name;
  el.size.textContent = bytes(file.size);
  setMedia('wait');
  show('busy');
  el.cancel.hidden = true;
  return mine;
}

function readyWith(sizeLine) {
  el.size.textContent = sizeLine;
  show('ready');
  hint();
  el.go.focus({ preventScroll: true });
}

function chooseFailed(e, key) {
  letGo(source);
  source = null;
  show('pick');
  fail(key);
  if (e) console.warn('[transformer]', e);
}

async function chooseVideo(file, ext, kind) {
  if (!kind && ext !== 'gif') { fail('notMedia'); return; }
  if (file.size > MAX_BYTES) { fail('tooBig'); return; }
  if (!file.size) { fail('unreadable'); return; }
  const mine = beginChoice(file, ext);

  try {
    const ff = await engineShown();
    if (mine !== job) return;
    progress(-1, 'reading');
    const src = await mountSource(ff);
    const from = logs.length;
    await ff.exec(['-hide_banner', '-i', src]); // fails on purpose (no output) but prints what it found
    if (mine !== job) return;
    const info = readInfo(logs.slice(from));
    if (!info.video && !info.audio) { chooseFailed(null, 'unreadable'); return; }
    source.info = info;

    for (const input of el.formats.querySelectorAll('input')) {
      input.disabled = input.value === 'mp3' ? !info.audio : !info.video;
    }
    const on = el.formats.querySelector('input:checked');
    if (on?.disabled) (el.formats.querySelector('input:not(:disabled)') || {}).checked = true;
    setMedia('source');
    readyWith([bytes(file.size), length(info.duration)].filter(Boolean).join(' · '));
  } catch (e) {
    if (mine !== job) return;
    chooseFailed(e, typeof WebAssembly === 'undefined' || e instanceof WebAssembly.CompileError ? 'old' : (wasmBlob ? 'unreadable' : 'offline'));
  }
}

/* photos ------------------------------------------------------------------------------- */
// An SVG is drawn through an <img>: there it can't run scripts or load anything.
function svgImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      // A drawing has no fixed size: render it large enough to be useful.
      const w = img.naturalWidth || 1024, h = img.naturalHeight || 1024;
      const k = Math.max(1, 2048 / Math.max(w, h));
      resolve({ image: img, w: Math.round(w * k), h: Math.round(h * k) });
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('svg')); };
    img.src = url;
  });
}

// The browser reads the common formats itself; HEIC (iPhone photos) and TIFF
// go through ffmpeg into a lossless PNG first.
async function decodePhoto(file, ext, mine) {
  if (ext === 'svg' || file.type === 'image/svg+xml') return svgImage(file);
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    return { image: bmp, w: bmp.width, h: bmp.height };
  } catch { /* not a format this browser reads: try ffmpeg */ }
  const ff = await engineShown();
  if (mine !== job) throw new Error('stale');
  progress(-1, 'reading');
  const src = await mountSource(ff);
  const out = '/still.png';
  try { await ff.deleteFile(out); } catch { /* not there */ }
  const code = await ff.exec(['-hide_banner', '-i', src, '-frames:v', '1', '-c:v', 'png', '-pix_fmt', 'rgba', out]);
  if (code !== 0) throw new Error('unreadable');
  const data = await ff.readFile(out);
  try { await ff.deleteFile(out); } catch { /* fine */ }
  const bmp = await createImageBitmap(new Blob([data], { type: 'image/png' }));
  return { image: bmp, w: bmp.width, h: bmp.height };
}

// Whether a picture has see-through parts, from a small copy of it.
function hasClear(image, w, h) {
  const k = Math.min(1, 128 / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k));
  c.height = Math.max(1, Math.round(h * k));
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(image, 0, 0, c.width, c.height);
  const px = g.getImageData(0, 0, c.width, c.height).data;
  for (let i = 3; i < px.length; i += 4) if (px[i] < 250) return true;
  return false;
}

async function choosePhoto(file, ext, kind) {
  if (!kind && ext !== 'gif') { fail('notImage'); return; }
  if (file.size > MAX_PHOTO_BYTES) { fail('tooBigPhoto'); return; }
  if (!file.size) { fail('unreadable'); return; }
  const mine = beginChoice(file, ext);
  progress(-1, 'reading');

  try {
    const got = await decodePhoto(file, ext, mine);
    if (mine !== job) { got.image.close?.(); return; }
    if (!(got.w > 0 && got.h > 0)) throw new Error('unreadable');
    source.image = got.image instanceof HTMLImageElement ? raster(got.image, got.w, got.h) : got.image;
    source.thumb = raster(source.image, got.w, got.h, 1400);
    source.info = { w: got.w, h: got.h, clear: hasClear(got.image, got.w, got.h) };
    shape.fx = shape.fy = 0.5;
    for (const input of el.formats.querySelectorAll('input')) input.disabled = false;
    readyWith([bytes(file.size), dims(got.w, got.h)].join(' · '));
  } catch (e) {
    if (mine !== job) return;
    chooseFailed(e, /^core|fetch|NetworkError/i.test(String(e?.message || e)) ? 'offline' : 'unreadable');
  }
}

/* a photo's shape ---------------------------------------------------------------------- */
// The ratios on offer, wide over high; 0 keeps the photo's own shape.
const RATIOS = [['original', 0], ['1:1', 1], ['4:5', 4 / 5], ['3:4', 3 / 4], ['2:3', 2 / 3], ['9:16', 9 / 16],
  ['4:3', 4 / 3], ['3:2', 3 / 2], ['16:9', 16 / 9], ['2:1', 2], ['21:9', 21 / 9]];
// The chosen ratio; crop it out or fit the whole photo in; what fills the rest;
// and where the cut sits, 0..1 across the room it has to move in.
const shape = { ratio: 0, way: 'crop', fill: 'blur', fx: 0.5, fy: 0.5 };
const clamp01 = v => Math.max(0, Math.min(1, v));

// A plain canvas copy of a picture, at most `most` pixels on its longer side.
function raster(image, w, h, most = Infinity) {
  const k = Math.min(1, most / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k));
  c.height = Math.max(1, Math.round(h * k));
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(image, 0, 0, c.width, c.height);
  return c;
}

// The largest cut of the chosen ratio, in the photo's own pixels.
function cropRect() {
  const { w, h } = source.info;
  const r = shape.ratio;
  let cw = w, ch = h;
  if (r > w / h) ch = Math.max(1, Math.round(w / r));
  else cw = Math.max(1, Math.round(h * r));
  return { x: Math.round((w - cw) * shape.fx), y: Math.round((h - ch) * shape.fy), w: cw, h: ch };
}

// What comes out: its size W × H, and how to paint it at any size from `img`
// (the photo itself, or its small copy for the preview).
function plan(img) {
  const { w, h } = source.info;
  const s = img.width / w;
  const r = shape.ratio;
  if (!r) return { W: w, H: h, paint: (g, W, H) => g.drawImage(img, 0, 0, W, H) };
  if (shape.way === 'crop') {
    const c = cropRect();
    return { W: c.w, H: c.h, paint: (g, W, H) => g.drawImage(img, c.x * s, c.y * s, c.w * s, c.h * s, 0, 0, W, H) };
  }
  let W = w, H = h;
  if (r > w / h) W = Math.round(h * r);
  else H = Math.round(w / r);
  return {
    W, H,
    paint: (g, W2, H2) => {
      const k = W2 / W;
      backdrop(g, W2, H2);
      g.drawImage(img, (W - w) / 2 * k, (H - h) / 2 * k, w * k, h * k);
    },
  };
}

// What fills the room around a fitted photo: white, black, or the photo itself, blurred.
function backdrop(g, W, H) {
  if (shape.fill !== 'blur') {
    g.fillStyle = shape.fill === 'black' ? '#000' : '#fff';
    g.fillRect(0, 0, W, H);
    return;
  }
  const thumb = source.thumb;
  // Where the browser can blur while drawing: the photo, enlarged to cover, softly blurred.
  if (typeof g.filter === 'string') {
    const k = Math.max(W / thumb.width, H / thumb.height) * 1.3;
    g.save();
    g.filter = `blur(${Math.max(8, Math.round(Math.max(W, H) / 22))}px)`;
    g.drawImage(thumb, (W - thumb.width * k) / 2, (H - thumb.height * k) / 2, thumb.width * k, thumb.height * k);
    g.filter = 'none';
    g.fillStyle = 'rgba(0,0,0,.14)';
    g.fillRect(0, 0, W, H);
    g.restore();
    return;
  }
  // Elsewhere: the small copy, shrunk to a few pixels and spread out again.
  const tw = 12, th = Math.max(1, Math.round(12 * H / W));
  const tiny = document.createElement('canvas');
  tiny.width = tw;
  tiny.height = th;
  const k = Math.max(tw / thumb.width, th / thumb.height) * 1.15;
  tiny.getContext('2d').drawImage(thumb, (tw - thumb.width * k) / 2, (th - thumb.height * k) / 2, thumb.width * k, thumb.height * k);
  const mid = document.createElement('canvas');
  mid.width = tw * 10;
  mid.height = th * 10;
  const m = mid.getContext('2d');
  m.imageSmoothingQuality = 'high';
  m.drawImage(tiny, 0, 0, mid.width, mid.height);
  g.save();
  g.imageSmoothingQuality = 'high';
  g.drawImage(mid, 0, 0, W, H);
  g.fillStyle = 'rgba(0,0,0,.14)';
  g.fillRect(0, 0, W, H);
  g.restore();
}

// The ratio buttons, each with a little outline of its shape.
function buildRatios() {
  for (const [key, r] of RATIOS) {
    const wrap = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'ratio';
    input.value = key;
    input.checked = r === shape.ratio;
    const span = document.createElement('span');
    const icon = document.createElement('i');
    if (r) {
      icon.style.width = (r >= 1 ? 18 : 18 * r).toFixed(1) + 'px';
      icon.style.height = (r >= 1 ? 18 / r : 18).toFixed(1) + 'px';
    } else icon.className = 'is-own';
    const text = document.createElement('b');
    if (r) text.textContent = key;
    else text.dataset.t = 'original';
    span.append(icon, text);
    wrap.append(input, span);
    el.ratios.append(wrap);
  }
}

// The preview: the whole photo with the cut marked, or the fitted result.
const WIDE = matchMedia('(min-width: 920px)');
let view = { k: 1 };
function drawFrame() {
  if (!source?.thumb || el.frame.hidden) return;
  const { w, h } = source.info;
  const fitted = shape.ratio && shape.way === 'fit';
  const out = fitted ? plan(source.thumb) : null;
  const W0 = fitted ? out.W : w, H0 = fitted ? out.H : h;
  // as large as the stage allows: its inner box beside the settings, or most of a phone's height
  const pad = parseFloat(getComputedStyle(el.stage).paddingLeft) || 0;
  const roomW = Math.max(80, el.stage.clientWidth - 2 * pad);
  const roomH = WIDE.matches ? Math.max(80, el.stage.clientHeight - 2 * pad) : Math.min(innerHeight * 0.56, 520);
  const k = Math.min(roomW / W0, roomH / H0);
  const cw = Math.max(1, Math.round(W0 * k)), ch = Math.max(1, Math.round(H0 * k));
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const c = el.frame;
  if (c.width !== Math.round(cw * dpr) || c.height !== Math.round(ch * dpr)) {
    c.width = Math.round(cw * dpr);
    c.height = Math.round(ch * dpr);
  }
  c.style.width = cw + 'px';
  c.style.height = ch + 'px';
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, cw, ch);
  g.imageSmoothingQuality = 'high';
  view = { k };

  let movable = false;
  if (fitted) out.paint(g, cw, ch);
  else {
    g.drawImage(source.thumb, 0, 0, cw, ch);
    if (shape.ratio) {
      const r = cropRect();
      const x = r.x * k, y = r.y * k, rw = r.w * k, rh = r.h * k;
      movable = r.w < w || r.h < h;
      // dim what goes, outline what stays, with faint thirds to help place it
      g.fillStyle = 'rgba(7,7,7,.66)';
      g.beginPath();
      g.rect(0, 0, cw, ch);
      g.rect(x, y, rw, rh);
      g.fill('evenodd');
      g.strokeStyle = 'rgba(238,237,233,.28)';
      g.lineWidth = 1;
      g.beginPath();
      for (const f of [1 / 3, 2 / 3]) {
        g.moveTo(x + rw * f, y); g.lineTo(x + rw * f, y + rh);
        g.moveTo(x, y + rh * f); g.lineTo(x + rw, y + rh * f);
      }
      g.stroke();
      g.strokeStyle = '#eeede9';
      g.lineWidth = 1.5;
      g.strokeRect(x + 0.75, y + 0.75, rw - 1.5, rh - 1.5);
    }
  }
  c.classList.toggle('is-movable', movable);
  c.tabIndex = movable ? 0 : -1;
  el.drag.hidden = !(movable && !el.shape.hidden);
}

function setRatio(key) {
  const found = RATIOS.find(([k]) => k === key);
  if (!found) return;
  shape.ratio = found[1];
  shape.fx = shape.fy = 0.5;
  el.ways.hidden = !shape.ratio;
  drawFrame();
  hint();
}
function setWay(way) {
  if (way !== 'crop' && way !== 'fit') return;
  shape.way = way;
  for (const b of el.ways.querySelectorAll('[data-way]')) b.setAttribute('aria-pressed', String(b.dataset.way === way));
  el.fill.hidden = way !== 'fit';
  drawFrame();
  hint();
}
function setFill(fill) {
  if (fill !== 'blur' && fill !== 'white' && fill !== 'black') return;
  shape.fill = fill;
  for (const b of el.fill.querySelectorAll('[data-fill]')) b.setAttribute('aria-pressed', String(b.dataset.fill === fill));
  drawFrame();
}

// Moving the cut: drag it, or use the arrow keys.
function nudge(dx, dy) {
  if (source?.kind !== 'photo' || !source.info || !shape.ratio) return;
  const { w, h } = source.info;
  const r = cropRect();
  if (w > r.w) shape.fx = clamp01(shape.fx + dx / (w - r.w));
  if (h > r.h) shape.fy = clamp01(shape.fy + dy / (h - r.h));
}
let dragging = null;
let queued = false;
const redraw = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; drawFrame(); }); } };

const canvasBlob = (c, type, quality) => new Promise(res => c.toBlob(res, type, quality));

// Draws the photo at w × h (smaller if the browser can't hold that many pixels).
async function drawPhoto(fmt) {
  const out = plan(source.image);
  let w = out.W, h = out.H;
  if (fmt === 'ico') {
    const k = Math.min(1, 256 / Math.max(w, h));
    w = Math.max(1, Math.round(w * k));
    h = Math.max(1, Math.round(h * k));
  }
  const fit = Math.min(1, IMAGE_SIDE / Math.max(w, h), Math.sqrt(IMAGE_PIXELS / (w * h)));
  if (fit < 1) { w = Math.floor(w * fit); h = Math.floor(h * fit); }
  const side = fmt === 'ico' ? Math.max(w, h) : 0;          // an icon is square, the picture centred in it
  const c = document.createElement('canvas');
  c.width = side || w;
  c.height = side || h;
  const g = c.getContext('2d');
  if (fmt === 'jpg') { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.translate((c.width - w) / 2, (c.height - h) / 2);
  out.paint(g, w, h);
  return c;
}

// An .ico is a 22-byte header in front of a PNG.
async function icoFrom(png, size) {
  const body = new Uint8Array(await png.arrayBuffer());
  const head = new DataView(new ArrayBuffer(22));
  head.setUint16(2, 1, true);                    // type: icon
  head.setUint16(4, 1, true);                    // one image
  head.setUint8(6, size >= 256 ? 0 : size);      // width (0 means 256)
  head.setUint8(7, size >= 256 ? 0 : size);      // height
  head.setUint16(10, 1, true);                   // colour planes
  head.setUint16(12, 32, true);                  // bits per pixel
  head.setUint32(14, body.byteLength, true);     // size of the PNG
  head.setUint32(18, 22, true);                  // where it starts
  return new Blob([head.buffer, body], { type: MIME.ico });
}

async function convertPhoto(fmt, mine) {
  const c = await drawPhoto(fmt);
  if (mine !== job) return null;
  let blob;
  if (fmt === 'jpg') blob = await canvasBlob(c, 'image/jpeg', 0.92);
  else if (fmt === 'webp') blob = await canvasBlob(c, 'image/webp', 0.9);
  else blob = await canvasBlob(c, 'image/png');
  if (!blob) throw new Error('memory');
  // Safari draws WebP but can't write it: then ffmpeg writes it from a PNG.
  if (fmt === 'webp' && blob.type !== 'image/webp') {
    const png = await canvasBlob(c, 'image/png');
    const ff = await engineShown();
    if (mine !== job) return null;
    progress(-1, 'working');
    await ff.writeFile('/still.png', new Uint8Array(await png.arrayBuffer()));
    const code = await ff.exec(['-hide_banner', '-i', '/still.png', '-c:v', 'libwebp', '-quality', '90', '/still.webp']);
    if (code !== 0) throw new Error('failed');
    blob = new Blob([await ff.readFile('/still.webp')], { type: MIME.webp });
    for (const f of ['/still.png', '/still.webp']) { try { await ff.deleteFile(f); } catch { /* fine */ } }
  }
  if (fmt === 'ico') blob = await icoFrom(blob, c.width);
  return { blob, w: c.width, h: c.height };
}

/* converting ---------------------------------------------------------------------------- */
async function convert() {
  if (!source?.info) return;
  clearError();
  forget();
  const mine = ++job;
  const fmt = format();
  picked[mode] = fmt;
  cancelled = false;
  show('busy');

  if (source.kind === 'photo') {
    el.cancel.hidden = true;
    progress(-1, 'working');
    try {
      const done = await convertPhoto(fmt, mine);
      if (!done || mine !== job) return;
      finish(done.blob, fmt, dims(done.w, done.h));
    } catch (e) {
      if (mine !== job) return;
      show('ready');
      hint();
      fail(/memory/.test(String(e?.message)) ? 'memory' : 'failed');
      console.warn('[transformer]', e);
    }
    return;
  }

  const out = '/output.' + fmt;
  const { info } = source;
  const span = fmt === 'gif' ? Math.min(info.duration || GIF_SECONDS, GIF_SECONDS) : info.duration;
  el.cancel.hidden = false;
  progress(span > 0 ? 0 : -1, 'working');

  onLog = line => {
    if (mine !== job || !(span > 0)) return;
    const m = /time=\s*(-?[\d:.]+)/.exec(line);
    if (m) { const s = clock(m[1]); if (s >= 0) progress(s / span, 'working'); }
  };

  try {
    const ff = await getEngine();
    const src = await mountSource(ff);
    let ok = false;
    let from = logs.length;
    for (const args of commands(fmt, info, src, out)) {
      from = logs.length;
      try { await ff.deleteFile(out); } catch { /* not there */ }
      const code = await ff.exec(args);
      if (code === 0) { ok = true; break; }
    }
    if (mine !== job) return;
    if (!ok) {
      const said = logs.slice(from).join('\n');
      console.warn('[transformer] ffmpeg said:\n' + said.slice(-3000));
      throw new Error(/memory|Cannot allocate|OOM/i.test(said) ? 'memory' : 'failed');
    }
    progress(1, 'finishing');
    const data = await ff.readFile(out);
    try { await ff.deleteFile(out); } catch { /* fine */ }
    if (mine !== job) return;
    if (!(data instanceof Uint8Array) || !data.byteLength) throw new Error('failed');
    finish(new Blob([data], { type: MIME[fmt] }), fmt);
  } catch (e) {
    if (mine !== job) return;
    show('ready');
    hint();
    if (cancelled) return;
    const m = String(e?.message || e);
    fail(/memory|RuntimeError|out of bounds|unreachable/i.test(m) ? 'memory' : 'failed');
    console.warn('[transformer]', e);
    // A crash can leave the engine's memory in a mess; start it fresh next time.
    if (!/^failed$/.test(m)) dropEngine();
  } finally {
    onLog = () => {};
  }
}

function finish(blob, fmt, extra = '') {
  resultURL = URL.createObjectURL(blob);
  downloaded = false;
  let view;
  if (fmt === 'mp3') {
    view = document.createElement('audio');
    view.controls = true;
  } else if (MIME[fmt].startsWith('image/')) {
    view = document.createElement('img');
    view.alt = '';
  } else {
    view = document.createElement('video');
    view.controls = true;
    view.playsInline = true;
    view.muted = true;
    view.loop = true;
  }
  view.src = resultURL;
  el.preview.classList.toggle('is-audio', fmt === 'mp3');
  el.preview.classList.toggle('is-photo', source.kind === 'photo');
  el.preview.replaceChildren(view);
  el.save.href = resultURL;
  el.save.download = outName(source.file.name, fmt);
  el.saveMeta.textContent = [fmt.toUpperCase(), extra, bytes(blob.size)].filter(Boolean).join(' · ');
  show('done');
  el.save.focus({ preventScroll: true });
}

function cancel() {
  cancelled = true;
  job++;
  dropEngine();           // the only way to stop ffmpeg mid-way; the core stays cached
  onLog = () => {};
  if (source?.info) { show('ready'); hint(); } else { letGo(source); source = null; show('pick'); }
}

function restart({ focus = true } = {}) {
  const busy = !el.busy.hidden && !el.cancel.hidden;
  job++;
  if (busy) dropEngine();
  forget();
  letGo(source);
  source = null;
  el.input.value = '';
  clearError();
  show('pick');
  if (focus) el.input.focus({ preventScroll: true });
}

/* wiring --------------------------------------------------------------------------------- */
el.input.addEventListener('change', () => { const f = el.input.files?.[0]; el.input.value = ''; if (f) choose(f); });
el.change.addEventListener('click', () => restart());
el.again.addEventListener('click', () => restart());
el.tweak.addEventListener('click', () => { forget(); show('ready'); hint(); el.go.focus({ preventScroll: true }); });
el.save.addEventListener('click', () => { downloaded = true; });

/* before an open file is closed ----------------------------------------------------------- */
// Switching between video and photo, or following a link away, first asks; closing
// or reloading the tab gets the browser's own question.
let leaving = false;
function holding() {
  if (!source) return false;
  return !(downloaded && !el.done.hidden);   // a saved result loses nothing
}
function ask() {
  const busy = !el.busy.hidden && !el.cancel.hidden;
  el.askTitle.textContent = t(busy ? 'askBusy' : source?.kind === 'photo' ? 'askPhoto' : 'askVideo');
  el.askText.textContent = t(busy ? 'askBusyText' : 'askText');
  return new Promise(resolve => {
    const end = answer => {
      el.askStay.onclick = el.askLeave.onclick = el.ask.oncancel = el.ask.onclick = null;
      if (el.ask.open) el.ask.close();
      resolve(answer);
    };
    el.askStay.onclick = () => end(false);
    el.askLeave.onclick = () => end(true);
    el.ask.oncancel = e => { e.preventDefault(); end(false); };          // Esc
    el.ask.onclick = e => {                                              // a click beside the box
      const r = el.ask.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) end(false);
    };
    el.ask.showModal();
    el.askStay.focus();
  });
}
document.addEventListener('click', async e => {
  const a = e.target.closest('a[href]');
  if (!a || a === el.save || a.target === '_blank' || e.defaultPrevented) return;
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (!holding()) return;
  e.preventDefault();
  if (await ask()) { leaving = true; location.href = a.href; }
});
addEventListener('beforeunload', e => {
  if (!holding() || leaving) return;
  e.preventDefault();
  e.returnValue = '';
});
el.go.addEventListener('click', convert);
el.cancel.addEventListener('click', cancel);
el.formats.addEventListener('change', () => { picked[mode] = format(); hint(); });

// Dropping anywhere on the page works, and a stray drop never opens the file in the tab.
// (Not in a foreign frame: there the page takes nothing at all.)
let depth = 0;
if (!framed) {
  addEventListener('dragenter', e => { e.preventDefault(); depth++; el.drop.classList.add('is-over'); });
  addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; el.drop.classList.remove('is-over'); } });
  addEventListener('dragover', e => { e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = el.drop.hidden ? 'none' : 'copy'; });
  addEventListener('drop', e => {
    e.preventDefault();
    depth = 0;
    el.drop.classList.remove('is-over');
    if (el.drop.hidden) return;
    const f = e.dataTransfer?.files?.[0];
    if (f) choose(f);
  });
  addEventListener('hashchange', () => setMode(location.hash === '#photo' ? 'photo' : 'video'));
}
addEventListener('pagehide', forget);

// a photo's shape
el.ratios.addEventListener('change', e => { if (e.target.name === 'ratio') setRatio(e.target.value); });
el.ways.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b?.dataset.way) setWay(b.dataset.way);
  else if (b?.dataset.fill) setFill(b.dataset.fill);
});
el.frame.addEventListener('pointerdown', e => {
  if (!el.frame.classList.contains('is-movable') || source?.kind !== 'photo') return;
  e.preventDefault();
  el.frame.setPointerCapture(e.pointerId);
  el.frame.classList.add('is-dragging');
  dragging = { x: e.clientX, y: e.clientY };
});
el.frame.addEventListener('pointermove', e => {
  if (!dragging) return;
  nudge((e.clientX - dragging.x) / view.k, (e.clientY - dragging.y) / view.k);
  dragging = { x: e.clientX, y: e.clientY };
  redraw();
});
for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  el.frame.addEventListener(end, () => { dragging = null; el.frame.classList.remove('is-dragging'); });
}
el.frame.addEventListener('keydown', e => {
  if (source?.kind !== 'photo' || !source.info) return;
  const step = (e.shiftKey ? 0.1 : 0.02) * Math.max(source.info.w, source.info.h);
  const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
  if (!move || !el.frame.classList.contains('is-movable')) return;
  e.preventDefault();
  nudge(...move);
  redraw();
});
new ResizeObserver(redraw).observe(el.stage);

buildRatios();
setMode(mode, { keep: true });
show('pick');
