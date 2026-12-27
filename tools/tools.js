// Tools: converts videos, photos and sound files into other formats, makes
// videos and photos smaller, and trims, turns and evens them out, inside the browser.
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
// itself: it stays invisible (see tools.css) unless it is the window's top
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
    convert: 'Convert',
    compress: 'Compress',
    video: 'Video',
    photo: 'Photo',
    audio: 'Audio',
    lead: 'Turn a video into MP4, WebM, GIF or MP3.',
    leadAudio: 'Turn a sound file into MP3, M4A, WAV, FLAC or OGG.',
    leadSmallVideo: 'Make a video smaller, down to a size you choose.',
    leadSmallPhoto: 'Make a photo smaller, with as little loss as you like.',
    dropAudio: 'Drop a sound file here',
    tapAudio: 'Choose a sound file',
    goSmall: 'Compress',
    compressing: 'Compressing',
    smaller: 'Once more, a little smaller',
    target: 'Size',
    balanced: 'Balanced',
    resolution: 'Resolution',
    quality: 'Quality',
    side: 'Longest side',
    format: 'Format',
    noSound: 'This file has no sound.',
    noPicture: 'This file has no picture, so there is nothing to make smaller.',
    wavBig: 'WAV is uncompressed: about 10 MB per minute.',
    balancedNote: 'Keeps it looking good; how much smaller it gets depends on the video.',
    scaledTo: 'To fit, the picture is made smaller too: {res}.',
    pngLossless: 'PNG stays lossless, so it only gets smaller through fewer pixels.',
    bigger: 'With these settings it would get bigger. Try a lower quality or a smaller size.',
    alreadySmall: 'This video is already well compressed. Pick a size to make it smaller still.',
    suffix: 'small',
    edit: 'Edit',
    leadEditVideo: 'Trim, turn or mute a video.',
    leadEditPhoto: 'Turn or mirror a photo.',
    leadEditAudio: 'Trim a sound file, or make it louder or quieter.',
    goEdit: 'Apply',
    editing: 'Applying',
    saveAs: 'Save as',
    trim: 'Trim',
    start: 'Start',
    end: 'End',
    playPart: 'Play selection',
    stopPart: 'Stop',
    turn: 'Rotate & mirror',
    left: 'Left',
    right: 'Right',
    flipH: 'Mirror',
    flipV: 'Flip',
    mute: 'Remove sound',
    volume: 'Volume',
    autoLevel: 'Even out automatically',
    autoNote: 'Quiet and loud recordings are brought to one steady, usual loudness.',
    nothingYet: 'Nothing has changed yet.',
    noPictureEdit: 'This file has no picture. Its sound can be trimmed under Audio.',
    edited: 'edited',
    paste: 'or paste with {key}',
    keyV: 'Ctrl+V',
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
    askAudio: 'Close this sound file?',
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
    legal: 'Imprint & Privacy',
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
    convert: 'Umwandeln',
    compress: 'Komprimieren',
    video: 'Video',
    photo: 'Foto',
    audio: 'Audio',
    lead: 'Macht aus einem Video MP4, WebM, GIF oder MP3.',
    leadAudio: 'Macht aus einer Audiodatei MP3, M4A, WAV, FLAC oder OGG.',
    leadSmallVideo: 'Macht ein Video kleiner, bis zu einer Größe, die du wählst.',
    leadSmallPhoto: 'Macht ein Foto kleiner, mit so wenig Verlust, wie du willst.',
    dropAudio: 'Audiodatei hierher ziehen',
    tapAudio: 'Audiodatei wählen',
    goSmall: 'Komprimieren',
    compressing: 'Wird komprimiert',
    smaller: 'Noch einmal, etwas kleiner',
    target: 'Größe',
    balanced: 'Ausgewogen',
    resolution: 'Auflösung',
    quality: 'Qualität',
    side: 'Längste Seite',
    format: 'Format',
    noSound: 'Diese Datei hat keinen Ton.',
    noPicture: 'Diese Datei hat kein Bild, es gibt also nichts zu verkleinern.',
    wavBig: 'WAV ist unkomprimiert: etwa 10 MB pro Minute.',
    balancedNote: 'Sieht weiterhin gut aus; wie viel kleiner es wird, hängt vom Video ab.',
    scaledTo: 'Damit es passt, wird auch das Bild kleiner: {res}.',
    pngLossless: 'PNG bleibt verlustfrei und wird nur über weniger Pixel kleiner.',
    bigger: 'Mit diesen Einstellungen würde es größer. Versuch eine niedrigere Qualität oder eine kleinere Seite.',
    alreadySmall: 'Dieses Video ist schon gut komprimiert. Wähl eine Größe, um es noch kleiner zu machen.',
    suffix: 'klein',
    edit: 'Bearbeiten',
    leadEditVideo: 'Ein Video kürzen, drehen oder stumm schalten.',
    leadEditPhoto: 'Ein Foto drehen oder spiegeln.',
    leadEditAudio: 'Eine Audiodatei kürzen, lauter oder leiser machen.',
    goEdit: 'Übernehmen',
    editing: 'Wird bearbeitet',
    saveAs: 'Speichern als',
    trim: 'Kürzen',
    start: 'Anfang',
    end: 'Ende',
    playPart: 'Auswahl abspielen',
    stopPart: 'Anhalten',
    turn: 'Drehen & spiegeln',
    left: 'Links',
    right: 'Rechts',
    flipH: 'Spiegeln',
    flipV: 'Kippen',
    mute: 'Ton entfernen',
    volume: 'Lautstärke',
    autoLevel: 'Automatisch angleichen',
    autoNote: 'Leise und laute Aufnahmen werden auf eine gleichmäßige, übliche Lautstärke gebracht.',
    nothingYet: 'Noch nichts verändert.',
    noPictureEdit: 'Diese Datei hat kein Bild. Ihren Ton kannst du unter Audio kürzen.',
    edited: 'bearbeitet',
    paste: 'oder mit {key} einfügen',
    keyV: 'Strg+V',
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
    askAudio: 'Diese Audiodatei schließen?',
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
    legal: 'Impressum & Datenschutz',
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
  sub: $('.t-sub'),
  smallVideo: $('.t-small-video'),
  targets: $('.t-targets'),
  reses: $('.t-reses'),
  smallPhoto: $('.t-small-photo'),
  range: $('.t-range'),
  qValue: $('.t-q-value'),
  sides: $('.t-sides'),
  estimate: $('.t-estimate'),
  estFrom: $('.t-est-from'),
  estTo: $('.t-est-to'),
  estPct: $('.t-est-pct'),
  edit: $('.t-edit'),
  trim: $('.t-trim'),
  trimValue: $('.t-trim-value'),
  trimFill: $('.t-trim-fill'),
  trimFrom: $('.t-trim-from'),
  trimTo: $('.t-trim-to'),
  trimA: $('.t-trim-a'),
  trimB: $('.t-trim-b'),
  trimPlay: $('.t-trim-play'),
  turn: $('.t-turn'),
  mute: $('.t-mute'),
  muteBox: $('.t-mute input'),
  volume: $('.t-volume'),
  vol: $('.t-vol'),
  volValue: $('.t-vol-value'),
  autoBox: $('.t-auto input'),
  shape: $('.t-shape'),
  ratios: $('.t-ratios'),
  ways: $('.t-ways'),
  fill: $('.t-fill'),
  stage: $('.t-stage'),
  frame: $('.t-frame'),
  drag: $('.t-drag'),
};

/* the modes ------------------------------------------------------------------------ */
// Two tasks, convert and compress, each for a few kinds of file. A mode is "task/kind".
const VIDEO_ACCEPT = 'video/*,audio/*,.mkv,.mov,.m4v,.avi,.wmv,.flv,.3gp,.ts,.mts,.m2ts,.ogv,.mpg,.mpeg,.vob';
const PHOTO_ACCEPT = 'image/*,.heic,.heif,.tif,.tiff,.avif,.svg,.ico,.bmp';
const AUDIO_ACCEPT = 'audio/*,video/*,.mp3,.m4a,.aac,.wav,.flac,.ogg,.opus,.wma,.aiff,.aif,.amr,.mka,.weba';
const MODES = {
  'convert/video': {
    task: 'convert', kind: 'video', accept: VIDEO_ACCEPT,
    formats: [['mp4', 'MP4'], ['webm', 'WebM'], ['gif', 'GIF'], ['mp3', 'MP3']],
    words: { lead: 'lead', drop: 'drop', tap: 'tap' },
  },
  'convert/photo': {
    task: 'convert', kind: 'photo', accept: PHOTO_ACCEPT,
    formats: [['jpg', 'JPG'], ['png', 'PNG'], ['webp', 'WebP'], ['ico', 'ICO']],
    words: { lead: 'leadPhoto', drop: 'dropPhoto', tap: 'tapPhoto' },
  },
  'convert/audio': {
    task: 'convert', kind: 'audio', accept: AUDIO_ACCEPT,
    formats: [['mp3', 'MP3'], ['m4a', 'M4A'], ['wav', 'WAV'], ['flac', 'FLAC'], ['ogg', 'OGG']],
    words: { lead: 'leadAudio', drop: 'dropAudio', tap: 'tapAudio' },
  },
  'compress/video': {
    task: 'compress', kind: 'video', accept: VIDEO_ACCEPT,
    formats: [],
    words: { lead: 'leadSmallVideo', drop: 'drop', tap: 'tap', go: 'goSmall', into: 'format' },
  },
  'compress/photo': {
    task: 'compress', kind: 'photo', accept: PHOTO_ACCEPT,
    formats: [['jpg', 'JPG'], ['webp', 'WebP'], ['png', 'PNG']],
    words: { lead: 'leadSmallPhoto', drop: 'dropPhoto', tap: 'tapPhoto', go: 'goSmall', into: 'format' },
  },
  'edit/video': {
    task: 'edit', kind: 'video', accept: VIDEO_ACCEPT,
    formats: [['mp4', 'MP4'], ['webm', 'WebM'], ['gif', 'GIF']],
    words: { lead: 'leadEditVideo', drop: 'drop', tap: 'tap', go: 'goEdit', into: 'saveAs' },
  },
  'edit/photo': {
    task: 'edit', kind: 'photo', accept: PHOTO_ACCEPT,
    formats: [['jpg', 'JPG'], ['png', 'PNG'], ['webp', 'WebP']],
    words: { lead: 'leadEditPhoto', drop: 'dropPhoto', tap: 'tapPhoto', go: 'goEdit', into: 'saveAs' },
  },
  'edit/audio': {
    task: 'edit', kind: 'audio', accept: AUDIO_ACCEPT,
    formats: [['mp3', 'MP3'], ['m4a', 'M4A'], ['wav', 'WAV'], ['flac', 'FLAC'], ['ogg', 'OGG']],
    words: { lead: 'leadEditAudio', drop: 'dropAudio', tap: 'tapAudio', go: 'goEdit', into: 'saveAs' },
  },
};
const TASKS = ['convert', 'compress', 'edit'];
const KINDS = { convert: ['video', 'photo', 'audio'], compress: ['video', 'photo'], edit: ['video', 'photo', 'audio'] };
// The address keeps the mode, so a link can open one (#compress/photo); '#photo' was the old name.
function modeFromHash() {
  const h = location.hash.slice(1);
  if (h === 'photo') return 'convert/photo';
  return Object.hasOwn(MODES, h) ? h : 'convert/video';
}
let mode = modeFromHash();
const M = () => MODES[mode];
const picked = { 'convert/video': 'mp4', 'convert/photo': 'jpg', 'convert/audio': 'mp3', 'compress/video': '', 'compress/photo': 'jpg',
  'edit/video': 'mp4', 'edit/photo': 'jpg', 'edit/audio': 'mp3' };
const lastKind = { convert: 'video', compress: 'video', edit: 'video' };   // the kind last open under each task

const MAX_BYTES = 2 * 1024 ** 3;
const MAX_PHOTO_BYTES = 200 * 1024 ** 2;
const BIG_BYTES = 400 * 1024 ** 2;
const GIF_SECONDS = 30;
const MEDIA_EXT = new Set(['mp4', 'm4v', 'mov', 'mkv', 'webm', 'avi', 'wmv', 'flv', '3gp', '3g2', 'ts', 'mts', 'm2ts',
  'ogv', 'ogg', 'mpg', 'mpeg', 'vob', 'gif', 'mp3', 'm4a', 'aac', 'wav', 'flac', 'opus', 'wma', 'aiff', 'aif']);
const AUDIO_EXT = new Set(['mp3', 'm4a', 'aac', 'wav', 'flac', 'ogg', 'opus', 'wma', 'aiff', 'aif', 'amr', 'mka', 'weba']);
const IMAGE_EXT = new Set(['jpg', 'jpeg', 'jfif', 'png', 'webp', 'gif', 'bmp', 'avif', 'heic', 'heif', 'tif', 'tiff', 'svg', 'ico']);
const IMAGE_SIDE = 16384;          // larger sides than this no browser canvas takes
const IMAGE_PIXELS = 16777216;     // and Safari on phones stops at this many pixels

const MIME = { mp4: 'video/mp4', webm: 'video/webm', gif: 'image/gif', mp3: 'audio/mpeg',
  m4a: 'audio/mp4', wav: 'audio/wav', flac: 'audio/flac', ogg: 'audio/ogg',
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
const MAC = /Mac|iPhone|iPad/.test(navigator.userAgentData?.platform || navigator.platform || '');

function word(k) {
  const own = M().words;
  if (TOUCH && k === 'drop') return t(own.tap);
  if (TOUCH && k === 'choose') return t('tapSmall');
  if (k === 'choose' && M().kind === 'photo' && !framed) return t('choose') + ' · ' + t('paste').replace('{key}', MAC ? '⌘V' : t('keyV'));
  return t(own[k] || k);
}

function paint() {
  document.documentElement.lang = lang;
  for (const node of document.querySelectorAll('[data-t]')) node.textContent = word(node.dataset.t);
  $('.t-title').textContent = t(M().task);   // the heading names the task: Convert, Compress, Edit
  for (const b of document.querySelectorAll('.t-lang button')) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
  for (const b of document.querySelectorAll('.t-mode button')) b.setAttribute('aria-pressed', String(b.dataset.task === M().task));
  for (const b of el.sub.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.kind === M().kind));
  el.frame.setAttribute('aria-label', t('frameLabel'));
  el.trimFrom.setAttribute('aria-label', t('start'));
  el.trimTo.setAttribute('aria-label', t('end'));
  for (const b of el.turn.querySelectorAll('button')) b.title = t(b.dataset.turn);
  paintPlay();
  if (source) { hint(); if (el.estimate.dataset.on === '1') paintEstimate(); }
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
  for (const [value, label] of M().formats) {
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
  el.formats.style.setProperty('--n', String(M().formats.length || 4));
}

function setMode(next, { keep = false } = {}) {
  if (!Object.hasOwn(MODES, next)) return;
  if (next === mode && !keep) return;
  if (!keep) restart({ focus: false });
  mode = next;
  lastKind[M().task] = M().kind;
  history.replaceState(null, '', mode === 'convert/video' ? location.pathname + location.search : '#' + mode);
  el.input.accept = M().accept;
  buildFormats();
  buildSub();
  paint();
}

// The kinds under the chosen task, as tabs under the switch.
function buildSub() {
  el.sub.replaceChildren();
  for (const kind of KINDS[M().task]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.kind = kind;
    b.dataset.t = kind;
    b.setAttribute('aria-pressed', String(kind === M().kind));
    el.sub.append(b);
  }
}
async function goTo(next) {
  if (next === mode) return;
  if (holding() && !(await ask())) return;
  setMode(next);
}
el.sub.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b?.dataset.kind) goTo(M().task + '/' + b.dataset.kind);
});
for (const b of document.querySelectorAll('.t-mode button')) {
  b.addEventListener('click', () => {
    const task = TASKS.includes(b.dataset.task) ? b.dataset.task : 'convert';
    if (task !== M().task) goTo(task + '/' + lastKind[task]);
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
  const info = { duration: 0, video: '', audio: '', w: 0, h: 0, kbps: 0 };
  for (const line of lines) {
    if (/^\s*Duration:/.test(line)) {
      const d = clock(line);
      if (d > 0) info.duration = d;
      const b = /bitrate: (\d+) kb\/s/.exec(line);
      if (b) info.kbps = +b[1];
    }
    const v = /Stream #0:\d+.*?: Video: (\w+)/.exec(line);
    if (v && !info.video && !/attached pic/.test(line)) {
      info.video = v[1];
      const size = /, (\d{2,5})x(\d{2,5})[\s,]/.exec(line);
      if (size) { info.w = +size[1]; info.h = +size[2]; }
    }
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

// Sound into another sound format (from a sound file, or the sound of a video).
function audioCommands(format, info, src, out) {
  const head = ['-hide_banner', '-i', src, '-map', '0:a:0', '-vn', '-sn', '-dn'];
  switch (format) {
    case 'mp3': return [[...head, '-c:a', 'libmp3lame', '-q:a', '2', out]];
    case 'm4a': {
      const encode = [...head, '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out];
      return info.audio === 'aac' ? [[...head, '-c:a', 'copy', '-movflags', '+faststart', out], encode] : [encode];
    }
    case 'wav': return [[...head, '-c:a', 'pcm_s16le', out]];
    case 'flac': return [[...head, '-c:a', 'flac', out]];
    case 'ogg': return [[...head, '-c:a', 'libvorbis', '-q:a', '5', out]];
    default: return [];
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
function outName(name, format, suffix = '') {
  const base = (name || '').replace(/\.[^.]*$/, '')
    .normalize('NFC')
    .replace(/[^\p{L}\p{N} ._()-]+/gu, '_')
    .replace(/\s+/g, ' ')
    .replace(/^[\s._-]+|[\s._-]+$/g, '')
    .slice(0, 80) || source?.kind || 'file';
  return `${base}${suffix ? '-' + suffix : ''}.${format}`;
}
const format = () => (el.formats.querySelector('input:checked') || {}).value || (M().formats[0] || [])[0] || '';

// What a file is: 'photo', 'video' (sound included) or '' if it can't be told.
function kindOf(file, ext) {
  const type = file.type || '';
  if (type === 'image/gif' || ext === 'gif') return '';   // a still or a moving picture: either fits
  if (type.startsWith('audio/') || AUDIO_EXT.has(ext)) return 'audio';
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
  const small = M().task === 'compress';
  const editing = M().task === 'edit' && step === 'ready' && !!source?.info;
  el.shape.hidden = !(photo && step === 'ready' && M().task === 'convert');
  el.edit.hidden = !editing;
  el.trim.hidden = !(editing && !photo && source.info.duration >= 1);
  el.turn.hidden = !(editing && source.kind !== 'audio');
  el.mute.hidden = !(editing && source.kind === 'video' && !!source.info.audio);
  el.volume.hidden = !(editing && source.kind === 'audio');
  el.smallVideo.hidden = !(step === 'ready' && small && !photo);
  el.smallPhoto.hidden = !(step === 'ready' && small && photo);
  el.formats.hidden = !(step === 'ready' && M().formats.length);
  el.estimate.hidden = !(step === 'ready' && small && el.estimate.dataset.on === '1');
  el.go.hidden = step !== 'ready';
  el.busy.hidden = step !== 'busy';
  el.done.hidden = step !== 'done';
  if (step !== 'ready') { el.hint.hidden = true; el.drag.hidden = true; pauseMedia(); }
  turnPreview();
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
    hookMedia(audio);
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
  if (!still) hookMedia(view);
  else view.addEventListener('load', turnPreview);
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
  const small = source?.task === 'compress';
  if (small && source.kind === 'video' && info) {
    const p = videoPlan();
    if (!p.target) lines.push(t('balancedNote'));
    else if (p.capped) lines.push(t('scaledTo').replace('{res}', p.res + 'p'));
    if (source.file.size > BIG_BYTES) lines.push(t('big'));
  }
  if (small && source.kind === 'photo' && info) {
    if (format() === 'png') lines.push(t('pngLossless'));
    if (format() === 'jpg' && info.clear) lines.push(t('jpgClear'));
    if (estimated?.key === smallPhotoKey() && estimated.blob.size >= source.file.size) lines.push(t('bigger'));
  }
  const editing = source?.task === 'edit';
  if (editing && info) {
    if (!edited()) lines.push(t('nothingYet'));
    if (source.kind === 'video' && format() === 'gif' && edit.to - edit.from > GIF_SECONDS) lines.push(t('gifLong'));
    if (source.kind === 'photo' && format() === 'jpg' && info.clear) lines.push(t('jpgClear'));
    if (source.kind === 'audio' && edit.auto) lines.push(t('autoNote'));
    if (source.kind === 'audio' && format() === 'wav') lines.push(t('wavBig'));
  }
  el.go.disabled = editing && !!info && !edited();
  if (!small && !editing && source?.kind === 'audio' && info) {
    if (format() === 'wav') lines.push(t('wavBig'));
  }
  if (!small && !editing && source?.kind === 'video' && info) {
    if (!info.video) lines.push(t('noVideo'));
    else if (!info.audio) lines.push(t('noAudio'));
    if (format() === 'gif' && info.duration > GIF_SECONDS) lines.push(t('gifLong'));
    if (source.file.size > BIG_BYTES) lines.push(t('big'));
  }
  if (!small && !editing && source?.kind === 'photo' && info) {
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
  // A file of another kind moves to where it belongs: a photo dropped on Video, a song on Photo.
  // (A video may stay under Audio: then its sound is used.)
  const task = M().task;
  let next = mode;
  if (kind === 'photo' && M().kind !== 'photo') next = task + '/photo';
  else if (kind === 'video' && M().kind === 'photo') next = task + '/video';
  else if (kind === 'audio' && M().kind !== 'audio') next = (task === 'edit' ? 'edit' : 'convert') + '/audio';
  if (next !== mode) setMode(next, { keep: true });
  if (M().kind === 'photo') return choosePhoto(file, ext, kind);
  return chooseVideo(file, ext, kind);
}

function beginChoice(file, ext) {
  forget();
  letGo(source);
  const mine = ++job;
  source = { kind: M().kind, task: M().task, file, ext, info: null, image: null };
  estimated = null;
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
  if (e) console.warn('[tools]', e);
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
    if (M().kind === 'audio' && !info.audio) { chooseFailed(null, 'noSound'); return; }
    if (M().task === 'compress' && !info.video) { chooseFailed(null, 'noPicture'); return; }
    if (M().task === 'edit' && M().kind === 'video' && !info.video) { chooseFailed(null, 'noPictureEdit'); return; }
    source.info = info;

    for (const input of el.formats.querySelectorAll('input')) {
      input.disabled = M().kind === 'video' && (input.value === 'mp3' ? !info.audio : !info.video);
    }
    if (M().task === 'compress') setupSmallVideo();
    if (M().task === 'edit') setupEdit();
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
    if (M().task === 'compress') setupSmallPhoto();
    if (M().task === 'edit') setupEdit();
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
const ratioOn = () => (M().task === 'convert' ? shape.ratio : 0);   // compressing keeps the shape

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
  const r = ratioOn();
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
  if (source.task === 'edit') { drawTurned(); return; }
  const { w, h } = source.info;
  const fitted = ratioOn() && shape.way === 'fit';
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
    if (ratioOn()) {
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
  if (source.task === 'edit') return turnedCanvas(source.image, source.info.w, source.info.h, fmt);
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

/* making things smaller ------------------------------------------------------------------ */
const MB = 1000 * 1000;
const TARGETS = [['auto', 0], ['100', 100], ['50', 50], ['25', 25], ['10', 10]];   // MB; 0 = balanced
const RESES = [['original', 0], ['1080', 1080], ['720', 720], ['480', 480]];       // the shorter side
const SIDES = [['original', 0], ['3840', 3840], ['2560', 2560], ['1920', 1920], ['1280', 1280]];
const small = { target: 'auto', res: 'original', side: 'original', q: 75 };

// A row of radio chips; the words ones (balanced, original) follow the language.
function buildChips(box, name, items, label) {
  for (const [key] of items) {
    const wrap = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = name;
    input.value = key;
    input.checked = key === small[name];
    const span = document.createElement('span');
    if (key === 'auto') span.dataset.t = 'balanced';
    else if (key === 'original') span.dataset.t = 'original';
    else span.textContent = label(key);
    wrap.append(input, span);
    box.append(wrap);
  }
}
const chipOff = (box, key) => [...box.querySelectorAll('input')].some(i => i.value === key && i.disabled);
function pickChip(box, name, key) {
  small[name] = key;
  for (const input of box.querySelectorAll('input')) input.checked = input.value === key;
}

// How a video is made smaller: its bitrates, and how far its picture shrinks.
function videoPlan(target = +small.target || 0) {
  const info = source.info;
  const shortSide = Math.min(info.w, info.h) || 0;
  let res = +small.res || 0;
  if (shortSide && res >= shortSide) res = 0;
  if (!target || !(info.duration > 0)) return { target: 0, res, capped: false, fits: !target };
  const abit = !info.audio ? 0 : target <= 10 ? 64 : target <= 25 ? 96 : 128;
  const vbit = Math.floor(target * MB * 8 * 0.92 / info.duration / 1000 - abit);   // kbit/s
  // Few bits spread over a large picture look worse than over a smaller one.
  const cap = vbit < 350 ? 360 : vbit < 700 ? 480 : vbit < 1500 ? 720 : vbit < 3000 ? 1080 : 0;
  let capped = false;
  if (cap && (!res || res > cap) && (!shortSide || shortSide > cap)) { res = cap; capped = true; }
  return { target, abit, vbit, res, capped, fits: vbit >= 80 };
}

function smallCommands(p, info, src, out) {
  const portrait = info.h > info.w;
  const vf = p.res ? (portrait ? `scale=${p.res}:-2` : `scale=-2:${p.res}`) : 'scale=trunc(iw/2)*2:trunc(ih/2)*2';
  const args = ['-hide_banner', '-i', src, '-map', '0:v:0', '-map', '0:a:0?', '-sn', '-dn',
    '-vf', vf, '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p'];
  if (p.target) args.push('-b:v', p.vbit + 'k', '-maxrate', Math.round(p.vbit * 1.4) + 'k', '-bufsize', p.vbit * 2 + 'k');
  else args.push('-crf', '28');
  if (info.audio) args.push('-c:a', 'aac', '-b:a', (p.abit || 128) + 'k', '-ac', '2');
  args.push('-movflags', '+faststart', out);
  return args;
}

// A new video: sizes it is already under, or can't reach, are greyed out.
function setupSmallVideo() {
  const { info, file } = source;
  for (const input of el.targets.querySelectorAll('input')) {
    const mb = +input.value || 0;
    input.disabled = !!mb && (mb * MB >= file.size * 0.97 || !videoPlan(mb).fits);
  }
  const shortSide = Math.min(info.w, info.h) || 0;
  for (const input of el.reses.querySelectorAll('input')) {
    input.disabled = !!+input.value && (!shortSide || +input.value >= shortSide);
  }
  if (chipOff(el.targets, small.target)) pickChip(el.targets, 'target', 'auto');
  if (chipOff(el.reses, small.res)) pickChip(el.reses, 'res', 'original');
  paintEstimate();
}

// A new photo: the sides it is already under are greyed out; see-through photos start as WebP.
function setupSmallPhoto() {
  const long = Math.max(source.info.w, source.info.h);
  for (const input of el.sides.querySelectorAll('input')) input.disabled = !!+input.value && +input.value >= long;
  if (chipOff(el.sides, small.side)) pickChip(el.sides, 'side', 'original');
  const start = source.info.clear && picked[mode] === 'jpg' ? 'webp' : picked[mode];
  for (const input of el.formats.querySelectorAll('input')) input.checked = input.value === start;
  estimate();
}

// The line "48 MB → ≈ 12 MB · −75 %".
const pct = (from, to) => (to < from ? '−' : '+') + Math.abs(Math.round((1 - to / from) * 100)) + ' %';
function paintEstimate() {
  const on = !!source?.info && source.task === 'compress';
  let to = '', share = '', worse = false;
  if (on && source.kind === 'video') {
    const p = videoPlan();
    if (p.target) { to = '≈ ' + bytes(p.target * MB); share = pct(source.file.size, p.target * MB) + (p.res ? ' · ' + p.res + 'p' : ''); }
  } else if (on && source.kind === 'photo') {
    if (estimated?.key === smallPhotoKey()) {
      to = bytes(estimated.blob.size);
      share = pct(source.file.size, estimated.blob.size);
      worse = estimated.blob.size >= source.file.size;
    } else to = '…';
  }
  el.estimate.dataset.on = to ? '1' : '';
  el.estimate.hidden = !to || el.go.hidden;
  el.estimate.classList.toggle('is-worse', worse);
  el.estFrom.textContent = on ? bytes(source.file.size) : '';
  el.estTo.textContent = to;
  el.estPct.textContent = share;
}

const smallPhotoKey = () => `${format()}|${small.q}|${small.side}`;
let estimated = null;   // { key, blob, w, h }: the last photo made for the estimate
let estTimer = 0;
let estJob = 0;

async function encodeSmallPhoto(fmt, q, side, mine) {
  const { w: W, h: H } = source.info;
  const k = Math.min(1, side ? side / Math.max(W, H) : 1, IMAGE_SIDE / Math.max(W, H), Math.sqrt(IMAGE_PIXELS / (W * H)));
  const w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (fmt === 'jpg') { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); }
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(source.image, 0, 0, w, h);
  let blob;
  if (fmt === 'png') blob = await canvasBlob(c, 'image/png');
  else blob = await canvasBlob(c, fmt === 'jpg' ? 'image/jpeg' : 'image/webp', q / 100);
  if (!blob) throw new Error('memory');
  if (fmt === 'webp' && blob.type !== 'image/webp') {     // Safari: ffmpeg writes the WebP
    const png = await canvasBlob(c, 'image/png');
    const ff = await getEngine();
    if (mine()) return null;
    await ff.writeFile('/small.png', new Uint8Array(await png.arrayBuffer()));
    const code = await ff.exec(['-hide_banner', '-i', '/small.png', '-c:v', 'libwebp', '-quality', String(q), '/small.webp']);
    if (code !== 0) throw new Error('failed');
    blob = new Blob([await ff.readFile('/small.webp')], { type: MIME.webp });
    for (const f of ['/small.png', '/small.webp']) { try { await ff.deleteFile(f); } catch { /* fine */ } }
  }
  return { blob, w, h };
}

// The photo is made in the background while the settings change, so its size shows before saving.
function estimate() {
  clearTimeout(estTimer);
  if (!source?.info || source.kind !== 'photo' || source.task !== 'compress') return;
  paintEstimate();
  hint();
  if (estimated?.key === smallPhotoKey()) return;
  const key = smallPhotoKey();
  const forFile = source;
  estTimer = setTimeout(async () => {
    const mine = ++estJob;
    const stale = () => mine !== estJob || source !== forFile;
    try {
      const got = await encodeSmallPhoto(format(), small.q, +small.side || 0, stale);
      if (!got || stale() || key !== smallPhotoKey()) return;
      estimated = { key, ...got };
      paintEstimate();
      hint();
    } catch (e) { console.warn('[tools]', e); }
  }, 220);
}

/* editing ------------------------------------------------------------------------------- */
// Trim (video, sound), turn and mirror (video, photo), remove the sound, change the volume.
const edit = { from: 0, to: 0, turn: 0, flipH: false, flipV: false, mute: false, db: 0, auto: false };
const GAP = 0.2;   // the shortest piece that can be kept, in seconds

// A new file: nothing changed, the whole length kept, saved in the format it came in.
function setupEdit() {
  const d = Math.floor((source.info.duration || 0) * 10) / 10;
  Object.assign(edit, { from: 0, to: d, turn: 0, flipH: false, flipV: false, mute: false, db: 0, auto: false });
  for (const input of [el.trimFrom, el.trimTo]) input.max = String(d);
  el.trimFrom.value = '0';
  el.trimTo.value = String(d);
  el.muteBox.checked = false;
  el.autoBox.checked = false;
  el.vol.value = '0';
  el.vol.disabled = false;
  const own = sameFormat();
  for (const input of el.formats.querySelectorAll('input')) input.checked = input.value === own;
  paintTrim();
  paintTurn();
  paintVolume();
}
// The format a file came in, if it is one on offer here.
function sameFormat() {
  const e = { jpeg: 'jpg', jfif: 'jpg', aac: 'm4a', oga: 'ogg', opus: 'ogg' }[source.ext] || source.ext;
  if (M().formats.some(([v]) => v === e)) return e;
  if (source.kind === 'photo') return source.info.clear ? 'png' : 'jpg';
  return M().formats[0][0];
}
function edited() {
  const d = Math.floor((source.info.duration || 0) * 10) / 10;
  const cut = d > 0 && (edit.from > 0 || edit.to < d);
  if (source.kind === 'photo') return !!(edit.turn || edit.flipH || edit.flipV) || format() !== sameFormat();
  if (source.kind === 'audio') return cut || !!edit.db || edit.auto || format() !== sameFormat();
  return cut || !!(edit.turn || edit.flipH || edit.flipV) || edit.mute || format() !== sameFormat();
}

const clockTenths = s => {
  const m = Math.floor(s / 60), r = s - m * 60;
  return `${m}:${r.toFixed(1).padStart(4, '0')}`.replace('.', lang === 'de' ? ',' : '.');
};
function paintTrim() {
  const d = +el.trimTo.max || 1;
  const a = edit.from / d, b = edit.to / d;
  // the thumbs are 14 px wide, so their centres run from 7 px to the width less 7 px
  el.trimFill.style.left = `calc(7px + (100% - 14px) * ${a})`;
  el.trimFill.style.right = `calc(7px + (100% - 14px) * ${1 - b})`;
  el.trimFrom.classList.toggle('is-top', a > 0.5);
  el.trimA.textContent = clockTenths(edit.from);
  el.trimB.textContent = clockTenths(edit.to);
  const len = edit.to - edit.from;
  el.trimValue.textContent = len >= 60 ? clockTenths(len) : len.toFixed(1).replace('.', lang === 'de' ? ',' : '.') + ' s';
}
function trimMoved(which) {
  const d = +el.trimTo.max || 0;
  if (which === 'from') {
    edit.from = Math.max(0, Math.min(+el.trimFrom.value || 0, edit.to - GAP));
    el.trimFrom.value = String(edit.from);
  } else {
    edit.to = Math.min(d, Math.max(+el.trimTo.value || 0, edit.from + GAP));
    el.trimTo.value = String(edit.to);
  }
  const m = mediaEl();
  if (m) { m.pause(); m.currentTime = which === 'from' ? edit.from : edit.to; }
  paintTrim();
  hint();
}

// The chosen video or sound plays only the kept part.
const mediaEl = () => el.media.querySelector('video, audio');
function hookMedia(m) {
  const watch = () => {
    if (m.paused || source?.task !== 'edit' || el.trim.hidden) return;
    if (m.currentTime >= edit.to - 0.02) { m.pause(); m.currentTime = edit.from; return; }
    requestAnimationFrame(watch);
  };
  m.addEventListener('play', () => {
    if (source?.task === 'edit' && !el.trim.hidden && (m.currentTime < edit.from || m.currentTime >= edit.to - 0.05)) m.currentTime = edit.from;
    if (source?.kind === 'audio' && source.task === 'edit') hearGain(m);
    requestAnimationFrame(watch);
    paintPlay();
  });
  m.addEventListener('pause', paintPlay);
  m.addEventListener('loadedmetadata', turnPreview);
}
function paintPlay() {
  const m = mediaEl();
  el.trimPlay.textContent = t(m && !m.paused ? 'stopPart' : 'playPart');
}

// What the volume will sound like, while it plays here.
let ac = null, gain = null, heard = null;
function hearGain(m) {
  try {
    ac ||= new AudioContext();
    if (heard !== m) {
      gain = ac.createGain();
      ac.createMediaElementSource(m).connect(gain).connect(ac.destination);
      heard = m;
    }
    if (ac.state === 'suspended') ac.resume();
    paintVolume();
  } catch { /* no preview of the volume then */ }
}
function paintVolume() {
  el.volValue.textContent = edit.auto ? 'Auto' : (edit.db > 0 ? '+' : edit.db < 0 ? '−' : '') + Math.abs(edit.db) + ' dB';
  el.vol.disabled = edit.auto;
  if (gain) gain.gain.value = edit.auto ? 1 : 10 ** (edit.db / 20);
}

// Turning: right is clockwise. The picture is turned first, then mirrored.
function paintTurn() {
  for (const b of el.turn.querySelectorAll('[aria-pressed]')) b.setAttribute('aria-pressed', String(!!edit[b.dataset.turn]));
  if (source?.kind === 'photo') redraw();
  else turnPreview();
}
function turnPreview() {
  const v = el.media.querySelector('video, img');
  if (!v) return;
  const on = source?.task === 'edit' && !!source.info && !el.edit.hidden;
  const turned = on && (edit.turn || edit.flipH || edit.flipV);
  if (v.tagName === 'VIDEO') v.controls = !turned;     // controls would turn with it
  el.media.classList.toggle('is-turned', !!turned && edit.turn % 180 !== 0);
  if (!turned) { v.style.transform = ''; return; }
  // the picture's own size inside its box, then as large as the box allows once turned
  const bw = v.clientWidth, bh = v.clientHeight;
  const nw = v.videoWidth || v.naturalWidth || bw, nh = v.videoHeight || v.naturalHeight || bh;
  const s = Math.min(bw / nw, bh / nh) || 1;
  const pw = nw * s, ph = nh * s;
  const side = edit.turn % 180 !== 0;
  const W = el.media.clientWidth || bw, H = Math.max(el.media.clientHeight, bh) || bh;
  const k = side ? Math.min(W / ph, H / pw, 1) : 1;
  v.style.transform = `scale(${(edit.flipH ? -1 : 1) * k}, ${(edit.flipV ? -1 : 1) * k}) rotate(${edit.turn}deg)`;
}

// A photo turned and mirrored, on a canvas: for the preview (small) and the result (full).
function turnedCanvas(image, w, h, fmt) {
  const side = edit.turn % 180 !== 0;
  let W = side ? h : w, H = side ? w : h;
  const fit = Math.min(1, IMAGE_SIDE / Math.max(W, H), Math.sqrt(IMAGE_PIXELS / (W * H)));
  if (fit < 1) { W = Math.floor(W * fit); H = Math.floor(H * fit); }
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  if (fmt === 'jpg') { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); }
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  paintTurned(g, image, W, H);
  return c;
}
function paintTurned(g, image, W, H) {
  const side = edit.turn % 180 !== 0;
  const dw = side ? H : W, dh = side ? W : H;
  g.save();
  g.translate(W / 2, H / 2);
  g.scale(edit.flipH ? -1 : 1, edit.flipV ? -1 : 1);
  g.rotate(edit.turn * Math.PI / 180);
  g.drawImage(image, -dw / 2, -dh / 2, dw, dh);
  g.restore();
}
function drawTurned() {
  const { w, h } = source.info;
  const side = edit.turn % 180 !== 0;
  const W0 = side ? h : w, H0 = side ? w : h;
  const pad = parseFloat(getComputedStyle(el.stage).paddingLeft) || 0;
  const roomW = Math.max(80, el.stage.clientWidth - 2 * pad);
  const roomH = WIDE.matches ? Math.max(80, el.stage.clientHeight - 2 * pad) : Math.min(innerHeight * 0.56, 520);
  const k = Math.min(roomW / W0, roomH / H0);
  const cw = Math.max(1, Math.round(W0 * k)), ch = Math.max(1, Math.round(H0 * k));
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const c = el.frame;
  c.width = Math.round(cw * dpr);
  c.height = Math.round(ch * dpr);
  c.style.width = cw + 'px';
  c.style.height = ch + 'px';
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.imageSmoothingQuality = 'high';
  paintTurned(g, source.thumb, cw, ch);
  c.classList.remove('is-movable');
  c.tabIndex = -1;
  el.drag.hidden = true;
}

// The ffmpeg commands for an edited video or sound. All numbers come from the settings above.
const AUDIO_CODEC = {
  mp3: ['-c:a', 'libmp3lame', '-q:a', '2'],
  m4a: ['-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart'],
  wav: ['-c:a', 'pcm_s16le'],
  flac: ['-c:a', 'flac'],
  ogg: ['-c:a', 'libvorbis', '-q:a', '5'],
};
function editCommands(fmt, info, src, out) {
  const d = info.duration || 0;
  const cut = d > 0 && (edit.from > 0 || edit.to < Math.floor(d * 10) / 10);
  const from = edit.from.toFixed(2);
  let len = Math.max(GAP, edit.to - edit.from);
  if (fmt === 'gif') len = Math.min(len, GIF_SECONDS);
  const take = cut || fmt === 'gif' ? ['-ss', from, '-t', len.toFixed(2)] : [];
  const head = ['-hide_banner', ...take, '-i', src];

  if (source.kind === 'audio') {
    const codec = AUDIO_CODEC[fmt];
    if (!codec) return [];
    const base = [...head, '-map', '0:a:0', '-vn', '-sn', '-dn'];
    // (loudnorm hands out short pieces in one block, too large for FLAC: cut it into usual ones)
    if (edit.auto) {
      return [[...base, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000,asetnsamples=n=4096:p=0',
        ...(fmt === 'flac' ? ['-sample_fmt', 's16'] : []), ...codec, out]];
    }
    if (!edit.db) return [[...base, ...codec, out]];
    const vol = `volume=${edit.db}dB`;
    // louder: peaks are held back rather than clipped (if this build can, else just louder)
    return edit.db > 0
      ? [[...base, '-af', vol + ',alimiter=limit=0.97:level=0', ...codec, out], [...base, '-af', vol, ...codec, out]]
      : [[...base, '-af', vol, ...codec, out]];
  }

  const turn = [{ 90: 'transpose=1', 180: 'hflip,vflip', 270: 'transpose=2' }[edit.turn], edit.flipH && 'hflip', edit.flipV && 'vflip'].filter(Boolean);
  const sound = edit.mute || !info.audio ? ['-an'] : null;
  if (fmt === 'gif') {
    return [[...head, '-map', '0:v:0', '-an', '-sn', '-dn', '-vf',
      [...turn, 'fps=12', 'scale=\'min(480,iw)\':-2:flags=lanczos', 'split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4'].join(','),
      '-loop', '0', out]];
  }
  const vf = ['-vf', [...turn, FIT].join(',')];
  if (fmt === 'webm') {
    return [[...head, '-map', '0:v:0', ...(sound ? [] : ['-map', '0:a:0']), '-sn', '-dn', ...vf,
      '-c:v', 'libvpx', '-deadline', 'realtime', '-cpu-used', '8', '-b:v', '2M', '-crf', '10',
      ...(sound || ['-c:a', 'libopus', '-b:a', '128k', '-ac', '2']), out]];
  }
  return [[...head, '-map', '0:v:0', ...(sound ? [] : ['-map', '0:a:0']), '-sn', '-dn', ...vf,
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p',
    ...(sound || ['-c:a', 'aac', '-b:a', '160k', '-ac', '2']), '-movflags', '+faststart', out]];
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

  const shrink = source.task === 'compress';
  const verb = shrink ? 'compressing' : source.task === 'edit' ? 'editing' : 'working';

  if (source.kind === 'photo') {
    el.cancel.hidden = true;
    progress(-1, verb);
    try {
      let done;
      if (shrink) {
        const key = smallPhotoKey();
        done = estimated?.key === key ? estimated : await encodeSmallPhoto(fmt, small.q, +small.side || 0, () => mine !== job);
        if (done && mine === job) estimated = { key, ...done };
      } else done = await convertPhoto(fmt, mine);
      if (!done || mine !== job) return;
      finish(done.blob, fmt, dims(done.w, done.h));
    } catch (e) {
      if (mine !== job) return;
      show('ready');
      hint();
      fail(/memory/.test(String(e?.message)) ? 'memory' : 'failed');
      console.warn('[tools]', e);
    }
    return;
  }

  const vfmt = shrink ? 'mp4' : fmt;
  const out = '/output.' + vfmt;
  const { info } = source;
  const whole = source.task === 'edit' && info.duration > 0 ? edit.to - edit.from : info.duration;
  const span = vfmt === 'gif' ? Math.min(whole || GIF_SECONDS, GIF_SECONDS) : whole;
  el.cancel.hidden = false;
  let say = verb;
  progress(span > 0 ? 0 : -1, say);

  onLog = line => {
    if (mine !== job || !(span > 0)) return;
    const m = /time=\s*(-?[\d:.]+)/.exec(line);
    if (m) { const s = clock(m[1]); if (s >= 0) progress(s / span, say); }
  };

  try {
    const ff = await getEngine();
    const src = await mountSource(ff);
    const run = async list => {
      let from = logs.length;
      for (const args of list) {
        from = logs.length;
        try { await ff.deleteFile(out); } catch { /* not there */ }
        if (await ff.exec(args) === 0) return;
      }
      if (mine !== job) return;
      const said = logs.slice(from).join('\n');
      console.warn('[tools] ffmpeg said:\n' + said.slice(-3000));
      throw new Error(/memory|Cannot allocate|OOM/i.test(said) ? 'memory' : 'failed');
    };
    const p = shrink ? videoPlan() : null;
    await run(shrink ? [smallCommands(p, info, src, out)]
      : source.task === 'edit' ? editCommands(fmt, info, src, out)
      : source.kind === 'audio' ? audioCommands(fmt, info, src, out)
        : commands(fmt, info, src, out));
    if (mine !== job) return;
    let data = await ff.readFile(out);
    // Over the chosen size after all? Once more, with the bitrate cut by as much as it was over.
    if (p?.target && data.byteLength > p.target * MB) {
      const vbit = Math.max(60, Math.floor(p.vbit * (p.target * MB / data.byteLength) * 0.95));
      say = 'smaller';
      progress(0, say);
      await run([smallCommands({ ...p, vbit }, info, src, out)]);
      if (mine !== job) return;
      data = await ff.readFile(out);
    }
    progress(1, 'finishing');
    try { await ff.deleteFile(out); } catch { /* fine */ }
    if (mine !== job) return;
    if (!(data instanceof Uint8Array) || !data.byteLength) throw new Error('failed');
    if (shrink && !p.target && data.byteLength >= source.file.size) throw new Error('alreadySmall');
    finish(new Blob([data], { type: MIME[vfmt] }), vfmt);
  } catch (e) {
    if (mine !== job) return;
    show('ready');
    hint();
    if (cancelled) return;
    const m = String(e?.message || e);
    if (m === 'alreadySmall') { fail('alreadySmall'); return; }
    fail(/memory|RuntimeError|out of bounds|unreachable/i.test(m) ? 'memory' : 'failed');
    console.warn('[tools]', e);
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
  const sound = MIME[fmt].startsWith('audio/');
  if (sound) {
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
  el.preview.classList.toggle('is-audio', sound);
  el.preview.classList.toggle('is-photo', source.kind === 'photo');
  el.preview.replaceChildren(view);
  el.save.href = resultURL;
  const shrink = source.task === 'compress';
  if (source.task === 'edit' && !extra && source.info.duration > 0) {
    const len = edit.to - edit.from;
    extra = len < 60 ? len.toFixed(1).replace('.', lang === 'de' ? ',' : '.') + ' s' : length(len);
  }
  el.save.download = outName(source.file.name, fmt, shrink ? t('suffix') : source.task === 'edit' ? t('edited') : '');
  el.saveMeta.textContent = [fmt.toUpperCase(), extra, bytes(blob.size), shrink ? pct(source.file.size, blob.size) : '']
    .filter(Boolean).join(' · ');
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
  el.askTitle.textContent = t(busy ? 'askBusy' : source?.kind === 'photo' ? 'askPhoto' : source?.kind === 'audio' ? 'askAudio' : 'askVideo');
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
el.formats.addEventListener('change', () => { picked[mode] = format(); hint(); estimate(); });
el.targets.addEventListener('change', e => { if (e.target.name === 'target') { small.target = e.target.value; paintEstimate(); hint(); } });
el.reses.addEventListener('change', e => { if (e.target.name === 'res') { small.res = e.target.value; paintEstimate(); hint(); } });
el.sides.addEventListener('change', e => { if (e.target.name === 'side') { small.side = e.target.value; estimate(); } });
el.trimFrom.addEventListener('input', () => trimMoved('from'));
el.trimTo.addEventListener('input', () => trimMoved('to'));
el.trimPlay.addEventListener('click', () => {
  const m = mediaEl();
  if (!m) return;
  if (!m.paused) { m.pause(); return; }
  m.currentTime = edit.from;
  m.play().catch(() => {});
});
el.turn.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || !source?.info) return;
  const k = b.dataset.turn;
  if (k === 'left') edit.turn = (edit.turn + 270) % 360;
  else if (k === 'right') edit.turn = (edit.turn + 90) % 360;
  else if (k === 'flipH' || k === 'flipV') edit[k] = !edit[k];
  else return;
  paintTurn();
  hint();
});
el.muteBox.addEventListener('change', () => { edit.mute = el.muteBox.checked; hint(); });
el.vol.addEventListener('input', () => { edit.db = Math.max(-20, Math.min(20, Math.round(+el.vol.value) || 0)); paintVolume(); hint(); });
el.autoBox.addEventListener('change', () => { edit.auto = el.autoBox.checked; paintVolume(); hint(); });
el.range.addEventListener('input', () => {
  small.q = Math.max(10, Math.min(95, Math.round(+el.range.value) || 75));
  el.qValue.textContent = String(small.q);
  estimate();
});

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
  addEventListener('hashchange', () => setMode(modeFromHash()));
  // A screenshot (or a copied file) pasted anywhere on the page.
  addEventListener('paste', async e => {
    const f = e.clipboardData?.files?.[0];
    if (!f || el.ask.open || !el.busy.hidden) return;
    e.preventDefault();
    if (holding() && !(await ask())) return;
    const plain = !f.name || /^image\.\w+$/i.test(f.name);
    const d = new Date(), two = n => String(n).padStart(2, '0');
    const name = `screenshot ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}.${two(d.getMinutes())}.${extOf(f.name) === 'bin' ? 'png' : extOf(f.name)}`;
    choose(plain ? new File([f], name, { type: f.type, lastModified: f.lastModified }) : f);
  });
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
new ResizeObserver(() => { redraw(); turnPreview(); }).observe(el.stage);

buildRatios();
buildChips(el.targets, 'target', TARGETS, k => k + ' MB');
buildChips(el.reses, 'res', RESES, k => k + 'p');
buildChips(el.sides, 'side', SIDES, k => k);
setMode(mode, { keep: true });
show('pick');
