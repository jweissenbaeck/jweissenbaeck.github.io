// Transformer: turns a video into MP4, WebM, GIF or MP3 inside the browser.
//
// How it stays safe:
// - Nothing leaves the device. There is no server and no database, so there is
//   nothing to inject into; the page's Content-Security-Policy also forbids it
//   from loading or sending anything outside its own folder.
// - The chosen file is only ever handed to ffmpeg under a fixed name
//   ("source.<ext>", the ext checked to be 1–5 letters or digits), and every
//   ffmpeg argument below is a constant. Nothing the user types or names ever
//   becomes part of a command.
// - Text reaches the page through textContent only, never as HTML.
// - ffmpeg runs in its own worker, apart from this page.

import { FFmpeg } from './vendor/ffmpeg/index.js';

const $ = (s, el = document) => el.querySelector(s);

/* words --------------------------------------------------------------------- */
const WORDS = {
  en: {
    lead: 'Turn a video into MP4, WebM, GIF or MP3.',
    drop: 'Drop a video here',
    tap: 'Choose a video',
    choose: 'or click to choose one',
    tapSmall: 'from your files or photos',
    change: 'Choose another',
    into: 'Into',
    go: 'Convert',
    cancel: 'Cancel',
    save: 'Download',
    again: 'Convert another file',
    private: 'Everything happens on your own device. Your file is never uploaded anywhere.',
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
    tooBig: 'This file is larger than 2 GB, which is too much for a browser. Try a shorter one.',
    notMedia: 'This doesn’t look like a video or audio file.',
    unreadable: 'This file can’t be read. It may be damaged, or in a format the converter doesn’t know.',
    failed: 'The conversion didn’t work for this file. Another format might.',
    memory: 'The file was too much for the browser’s memory. Try a shorter or smaller one.',
    offline: 'The converter couldn’t be loaded. Check the connection and try again.',
    old: 'This browser is too old for the converter. A current Chrome, Firefox, Safari or Edge will do.',
  },
  de: {
    lead: 'Macht aus einem Video MP4, WebM, GIF oder MP3.',
    drop: 'Video hierher ziehen',
    tap: 'Video wählen',
    choose: 'oder klicken, um eines zu wählen',
    tapSmall: 'aus deinen Dateien oder Fotos',
    change: 'Andere Datei',
    into: 'In',
    go: 'Umwandeln',
    cancel: 'Abbrechen',
    save: 'Herunterladen',
    again: 'Weitere Datei umwandeln',
    private: 'Alles passiert auf deinem eigenen Gerät. Deine Datei wird nirgendwohin hochgeladen.',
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
    tooBig: 'Diese Datei ist größer als 2 GB, das ist zu viel für einen Browser. Versuch eine kürzere.',
    notMedia: 'Das sieht nicht nach einer Video- oder Audiodatei aus.',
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

const MAX_BYTES = 2 * 1024 ** 3;
const BIG_BYTES = 400 * 1024 ** 2;
const GIF_SECONDS = 30;
const MEDIA_EXT = new Set(['mp4', 'm4v', 'mov', 'mkv', 'webm', 'avi', 'wmv', 'flv', '3gp', '3g2', 'ts', 'mts', 'm2ts',
  'ogv', 'ogg', 'mpg', 'mpeg', 'vob', 'gif', 'mp3', 'm4a', 'aac', 'wav', 'flac', 'opus', 'wma', 'aiff', 'aif']);

const MIME = { mp4: 'video/mp4', webm: 'video/webm', gif: 'image/gif', mp3: 'audio/mpeg' };

let source = null;      // { file, ext, info }
let job = 0;            // bumps on every new file, so stale answers are dropped
let cancelled = false;
let resultURL = '';

/* words on the page ----------------------------------------------------------- */
// On a phone nothing is dragged, so the box simply asks to be tapped.
const TOUCH = matchMedia('(hover: none) and (pointer: coarse)').matches;
const ON_TOUCH = { drop: 'tap', choose: 'tapSmall' };

function paint() {
  document.documentElement.lang = lang;
  for (const node of document.querySelectorAll('[data-t]')) {
    const k = node.dataset.t;
    node.textContent = t(TOUCH && ON_TOUCH[k] ? ON_TOUCH[k] : k);
  }
  for (const b of document.querySelectorAll('.t-lang button')) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
  if (source) hint();
}
for (const b of document.querySelectorAll('.t-lang button')) {
  b.addEventListener('click', () => {
    lang = b.dataset.lang === 'de' ? 'de' : 'en';
    try { localStorage.setItem(KEY, lang); } catch { /* private mode */ }
    paint();
  });
}
paint();

/* the engine ------------------------------------------------------------------- */
// The 35 MB core is fetched here, with progress, and kept as a blob, so starting
// over after a cancel costs nothing. The browser caches it for the next visit.
const CORE_JS = new URL('./vendor/core/ffmpeg-core.js', import.meta.url).href;
const CORE_WASM = new URL('./vendor/core/ffmpeg-core.wasm', import.meta.url).href;
const WASM_BYTES = 34716119;  // its size unpacked: the server may send it gzipped, with a smaller length
let wasmBlob = null;
let wasmFetch = null;
let engine = null;       // Promise<FFmpeg>
let onFetch = () => {};  // progress of the core's download, 0..1 or -1 if unknown

const logs = [];
let onLog = () => {};

function fetchCore() {
  wasmFetch ??= (async () => {
    const res = await fetch(CORE_WASM, { credentials: 'omit' });
    if (!res.ok || !res.body) throw new Error('core ' + res.status);
    const total = WASM_BYTES;
    const reader = res.body.getReader();
    const parts = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      got += value.byteLength;
      onFetch(Math.min(got / total, 0.99));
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

/* the commands --------------------------------------------------------------------- */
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
    .slice(0, 80) || 'video';
  return `${base}.${format}`;
}
const format = () => (el.formats.querySelector('input:checked') || {}).value || 'mp4';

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
  if (info) {
    if (!info.video) lines.push(t('noVideo'));
    else if (!info.audio) lines.push(t('noAudio'));
    if (format() === 'gif' && info.duration > GIF_SECONDS) lines.push(t('gifLong'));
  }
  if (source && source.file.size > BIG_BYTES) lines.push(t('big'));
  el.hint.textContent = lines.join(' ');
  el.hint.hidden = !lines.length;
}

function forget() {
  if (resultURL) URL.revokeObjectURL(resultURL);
  resultURL = '';
  el.preview.replaceChildren();
  el.save.removeAttribute('href');
}

/* choosing a file ------------------------------------------------------------------------ */
async function choose(file) {
  clearError();
  if (!(file instanceof File)) return;
  const ext = extOf(file.name);
  const typed = /^(video|audio)\//.test(file.type) || file.type === 'image/gif';
  if (!typed && !MEDIA_EXT.has(ext)) { fail('notMedia'); return; }
  if (file.size > MAX_BYTES) { fail('tooBig'); return; }
  if (!file.size) { fail('unreadable'); return; }

  forget();
  const mine = ++job;
  source = { file, ext, info: null };
  el.name.textContent = file.name;
  el.size.textContent = bytes(file.size);
  show('busy');
  el.cancel.hidden = true;

  try {
    onFetch = p => progress(p, 'fetching');
    progress(wasmBlob ? -1 : 0, wasmBlob ? 'reading' : 'fetching');
    const ff = await getEngine();
    if (mine !== job) return;
    progress(-1, 'reading');
    const src = await mountSource(ff);
    const from = logs.length;
    await ff.exec(['-hide_banner', '-i', src]); // fails on purpose (no output) but prints what it found
    if (mine !== job) return;
    const info = readInfo(logs.slice(from));
    if (!info.video && !info.audio) { source = null; show('pick'); fail('unreadable'); return; }
    source.info = info;
    el.size.textContent = [bytes(file.size), length(info.duration)].filter(Boolean).join(' · ');

    for (const input of el.formats.querySelectorAll('input')) {
      input.disabled = input.value === 'mp3' ? !info.audio : !info.video;
    }
    const picked = el.formats.querySelector('input:checked');
    if (picked?.disabled) (el.formats.querySelector('input:not(:disabled)') || {}).checked = true;
    show('ready');
    hint();
    el.go.focus({ preventScroll: true });
  } catch (e) {
    if (mine !== job) return;
    source = null;
    show('pick');
    fail(e instanceof WebAssembly.CompileError || typeof WebAssembly === 'undefined' ? 'old' : (wasmBlob ? 'unreadable' : 'offline'));
    console.warn('[transformer]', e);
  }
}

/* converting ---------------------------------------------------------------------------- */
async function convert() {
  if (!source?.info) return;
  clearError();
  forget();
  const mine = ++job;
  const fmt = format();
  const out = '/output.' + fmt;
  const { info } = source;
  const span = fmt === 'gif' ? Math.min(info.duration || GIF_SECONDS, GIF_SECONDS) : info.duration;
  cancelled = false;
  show('busy');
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

function finish(blob, fmt) {
  resultURL = URL.createObjectURL(blob);
  let view;
  if (fmt === 'gif') {
    view = document.createElement('img');
    view.alt = '';
  } else if (fmt === 'mp3') {
    view = document.createElement('audio');
    view.controls = true;
  } else {
    view = document.createElement('video');
    view.controls = true;
    view.playsInline = true;
    view.muted = true;
    view.loop = true;
  }
  view.src = resultURL;
  el.preview.classList.toggle('is-audio', fmt === 'mp3');
  el.preview.replaceChildren(view);
  el.save.href = resultURL;
  el.save.download = outName(source.file.name, fmt);
  el.saveMeta.textContent = `${fmt.toUpperCase()} · ${bytes(blob.size)}`;
  show('done');
  el.save.focus({ preventScroll: true });
}

function cancel() {
  cancelled = true;
  job++;
  dropEngine();           // the only way to stop ffmpeg mid-way; the core stays cached
  onLog = () => {};
  if (source?.info) { show('ready'); hint(); } else { source = null; show('pick'); }
}

function restart() {
  job++;
  forget();
  source = null;
  el.input.value = '';
  clearError();
  show('pick');
  el.input.focus({ preventScroll: true });
}

/* wiring --------------------------------------------------------------------------------- */
el.input.addEventListener('change', () => { const f = el.input.files?.[0]; el.input.value = ''; if (f) choose(f); });
el.change.addEventListener('click', restart);
el.again.addEventListener('click', restart);
el.go.addEventListener('click', convert);
el.cancel.addEventListener('click', cancel);
el.formats.addEventListener('change', hint);

// Dropping anywhere on the page works, and a stray drop never opens the file in the tab.
let depth = 0;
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

addEventListener('pagehide', forget);
show('pick');
