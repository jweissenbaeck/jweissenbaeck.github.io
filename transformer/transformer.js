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
    leadPhoto: 'Turn a photo into JPG, PNG, WebP or ICO.',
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
    leadPhoto: 'Macht aus einem Foto JPG, PNG, WebP oder ICO.',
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
  error: $('.t-error'),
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
for (const b of document.querySelectorAll('.t-mode button')) b.addEventListener('click', () => setMode(b.dataset.mode));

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
function show(step) {
  el.drop.hidden = step !== 'pick';
  el.file.hidden = !(step === 'ready' || step === 'busy');
  el.change.hidden = step !== 'ready';
  el.formats.hidden = step !== 'ready';
  el.go.hidden = step !== 'ready';
  el.busy.hidden = step !== 'busy';
  el.done.hidden = step !== 'done';
  if (step !== 'ready') el.hint.hidden = true;
}
function fail(key) {
  el.error.textContent = t(key);
  el.error.hidden = false;
}
function clearError() { el.error.hidden = true; el.error.textContent = ''; }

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
    if (format() === 'jpg' && info.clear) lines.push(t('jpgClear'));
    if (format() === 'ico' && Math.max(info.w, info.h) > 256) lines.push(t('icoSmall'));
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
  el.name.textContent = file.name;
  el.size.textContent = bytes(file.size);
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
    source.image = got.image;
    source.info = { w: got.w, h: got.h, clear: hasClear(got.image, got.w, got.h) };
    for (const input of el.formats.querySelectorAll('input')) input.disabled = false;
    readyWith([bytes(file.size), dims(got.w, got.h)].join(' · '));
  } catch (e) {
    if (mine !== job) return;
    chooseFailed(e, /^core|fetch|NetworkError/i.test(String(e?.message || e)) ? 'offline' : 'unreadable');
  }
}

const canvasBlob = (c, type, quality) => new Promise(res => c.toBlob(res, type, quality));

// Draws the photo at w × h (smaller if the browser can't hold that many pixels).
async function drawPhoto(fmt) {
  const { image, info } = source;
  let w = info.w, h = info.h;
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
  g.drawImage(image, (c.width - w) / 2, (c.height - h) / 2, w, h);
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

setMode(mode, { keep: true });
show('pick');
