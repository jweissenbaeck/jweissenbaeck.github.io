// The words of the page, in English and in German. The English ones also stand
// in the HTML, so the page reads without any of this; the chosen language is
// laid over them. An element names its words by key: data-i18n (its text),
// data-i18n-html (text with a line break), data-i18n-aria (its label) and
// data-i18n-cursor (what the cursor says over it). The choice is remembered.

const STRINGS = {
  en: {
    skip: 'Skip to work',
    loader: 'Pouring concrete',
    'nav.work': 'Work', 'nav.about': 'About', 'nav.contact': 'Contact',
    'nav.top': 'Jacob Weissenbäck, back to the top',
    'sound.on': 'Sound on', 'sound.off': 'Sound off',
    menu: 'Menu', close: 'Close',
    'gate.kicker': 'Before you enter', 'gate.1': 'This place', 'gate.2': 'has a sound',
    'gate.on': 'Enter with sound', 'gate.off': 'Enter in silence',
    'hero.role': 'UI / UX Designer<br>Salzburg, Austria',
    scroll: 'Scroll', 'scroll.more': ' to descend',
    'work.title': 'Selected Work', 'projects.all': 'All projects', enter: 'Step inside',
    'view.project': 'view project', cover: 'project cover',
    earth: 'And what lies beneath.',
    whatido: 'What I do',
    'skill.0': 'UI / UX Design', 'skill.1': 'Product Design', 'skill.2': 'Graphic Design', 'skill.3': 'Web Design',
    'skill.4': 'Videography', 'skill.5': 'Video Editing', 'skill.6': 'Photography', 'skill.7': 'Motion Design',
    'cat.UI / UX Design': 'UI / UX Design', 'cat.Video Editing': 'Video Editing', 'cat.Photography': 'Photography',
    year: 'Year: ', 'years.all': 'All years',
    'filter.all': 'All', 'filter.ux': 'UI / UX', 'filter.film': 'Film', 'filter.photo': 'Photography',
    'turn.scroll': 'Scroll to turn', 'turn.swipe': 'Swipe to turn', 'esc.close': 'Esc to close',
    'room.kicker': 'Selected Work', 'room.back': 'Back to the tower', 'room.view': 'View project',
    'walk.scroll': 'Scroll to walk', 'walk.swipe': 'Swipe to walk', 'esc.leave': 'Esc to leave',
    'cursor.view': 'View', 'cursor.open': 'Open', 'cursor.close': 'Close', 'cursor.write': 'Write',
    'foot.contact': 'Contact', 'claim.1': 'Let’s bring', 'claim.2': 'color into', 'claim.3': 'your projects.',
    'foot.write': 'Write to me', imprint: 'Imprint', privacy: 'Privacy', top: 'Back to top',
    words: ['Everything has a surface.', 'I design it.'],
    wordsTall: ['Everything', 'has a surface.', 'I design', 'it.'],
  },
  de: {
    skip: 'Zu den Arbeiten',
    loader: 'Beton wird gegossen',
    'nav.work': 'Arbeiten', 'nav.about': 'Über mich', 'nav.contact': 'Kontakt',
    'nav.top': 'Jacob Weissenbäck, nach oben',
    'sound.on': 'Ton an', 'sound.off': 'Ton aus',
    menu: 'Menü', close: 'Schließen',
    'gate.kicker': 'Bevor du eintrittst', 'gate.1': 'Dieser Ort', 'gate.2': 'hat einen Klang',
    'gate.on': 'Mit Klang eintreten', 'gate.off': 'In Stille eintreten',
    'hero.role': 'UI / UX Designer<br>Salzburg, Österreich',
    scroll: 'Scrollen', 'scroll.more': ' und hinabsteigen',
    'work.title': 'Ausgewählte Arbeiten', 'projects.all': 'Alle Projekte', enter: 'Eintreten',
    'view.project': 'Projekt ansehen', cover: 'Projektbild',
    earth: 'Und was darunter liegt.',
    whatido: 'Was ich mache',
    'skill.0': 'UI / UX Design', 'skill.1': 'Produktdesign', 'skill.2': 'Grafikdesign', 'skill.3': 'Webdesign',
    'skill.4': 'Videografie', 'skill.5': 'Videoschnitt', 'skill.6': 'Fotografie', 'skill.7': 'Motion Design',
    'cat.UI / UX Design': 'UI / UX Design', 'cat.Video Editing': 'Videoschnitt', 'cat.Photography': 'Fotografie',
    year: 'Jahr: ', 'years.all': 'Alle Jahre',
    'filter.all': 'Alle', 'filter.ux': 'UI / UX', 'filter.film': 'Film', 'filter.photo': 'Fotografie',
    'turn.scroll': 'Scrollen zum Drehen', 'turn.swipe': 'Wischen zum Drehen', 'esc.close': 'Esc zum Schließen',
    'room.kicker': 'Ausgewählte Arbeit', 'room.back': 'Zurück zum Turm', 'room.view': 'Projekt ansehen',
    'walk.scroll': 'Scrollen zum Gehen', 'walk.swipe': 'Wischen zum Gehen', 'esc.leave': 'Esc zum Verlassen',
    'cursor.view': 'Ansehen', 'cursor.open': 'Öffnen', 'cursor.close': 'Schließen', 'cursor.write': 'Schreiben',
    'foot.contact': 'Kontakt', 'claim.1': 'Bringen wir', 'claim.2': 'Farbe in', 'claim.3': 'deine Projekte.',
    'foot.write': 'Schreib mir', imprint: 'Impressum', privacy: 'Datenschutz', top: 'Nach oben',
    words: ['Alles hat eine Oberfläche.', 'Ich gestalte sie.'],
    wordsTall: ['Alles hat', 'eine Oberfläche.', 'Ich gestalte', 'sie.'],
  },
};

const KEY = 'jw-lang';
// what was chosen before; else the browser's own language; else English
let lang = (() => {
  try { const s = localStorage.getItem(KEY); if (s === 'en' || s === 'de') return s; } catch (e) { /* private mode */ }
  return /^de\b/i.test(navigator.language || '') ? 'de' : 'en';
})();
const listeners = [];

export const getLang = () => lang;
export const t = (key) => STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
// a discipline, as the projects name it in English, in the chosen language
export const cat = (name) => t(`cat.${name}`);
// called with the new language whenever it changes
export const onLang = (fn) => { listeners.push(fn); };

export function setLang(next) {
  if (next === lang || !STRINGS[next]) return;
  lang = next;
  try { localStorage.setItem(KEY, next); } catch (e) { /* private mode */ }
  apply();
  for (const fn of listeners) fn(lang);
}

// lay the chosen language over the page
export function apply(root = document) {
  document.documentElement.lang = lang;
  for (const el of root.querySelectorAll('[data-i18n]')) {
    const v = t(el.dataset.i18n);
    // (a word that scrambles keeps its plain form to settle on)
    el._scr?.kill();
    if ('plain' in el.dataset) el.dataset.plain = v;
    el.textContent = v;
  }
  for (const el of root.querySelectorAll('[data-i18n-html]')) el.innerHTML = t(el.dataset.i18nHtml);
  for (const el of root.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.dataset.i18nAria));
  for (const el of root.querySelectorAll('[data-i18n-cursor]')) el.dataset.cursor = t(el.dataset.i18nCursor);
  for (const b of root.querySelectorAll('.lang button')) b.setAttribute('aria-pressed', b.dataset.lang === lang);
  document.documentElement.classList.remove('i18n-wait');
}
