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
    'gate.1': 'Every room', 'gate.2': 'has a sound',
    'gate.on': 'Enter with sound', 'gate.off': 'Enter in silence',
    'hero.what': 'UI / UX Designer', 'hero.where': 'Salzburg, Austria', 'hero.mine': 'My Portfolio',
    scroll: 'Scroll', 'scroll.more': ' to descend',
    'work.title': 'Selected Work', 'projects.all': 'All projects',
    'view.project': 'view project', cover: 'project cover',
    earth: 'And what lies beneath.',
    whatido: 'What I do',
    // (the band over the cave: what I do, and round it what it comes from)
    'band.0': 'What I do', 'band.1': 'What I love', 'band.2': 'What I make', 'band.3': 'What I chase', 'band.4': 'What drives me', 'band.5': 'What I aspire to',
    // (only on a phone)
    'band.6': 'My craft', 'band.7': 'My passion', 'band.8': 'My drive',
    'skill.0': 'UI / UX Design', 'skill.1': 'Product Design', 'skill.2': 'Graphic Design', 'skill.3': 'Web Design',
    'skill.4': 'Videography', 'skill.5': 'Video Editing', 'skill.6': 'Photography', 'skill.7': 'Motion Design',
    'cat.UI / UX Design': 'UI / UX Design', 'cat.Video Editing': 'Video Editing', 'cat.Photography': 'Photography',
    year: 'Year: ', 'years.all': 'All years',
    'filter.all': 'All', 'filter.ux': 'UI / UX', 'filter.film': 'Film', 'filter.photo': 'Photography',
    'turn.scroll': 'Scroll to turn', 'turn.swipe': 'Swipe to turn',
    'room.kicker': 'Selected Work', 'room.back': 'Back', 'room.view': 'View project', 'project.next': 'Next project',
    'project.soon': 'A few words about this project will follow here soon.',
    'walk.scroll': 'Scroll to walk', 'walk.swipe': 'Swipe to walk', 'esc.leave': 'Esc to leave',
    'cursor.view': 'View', 'cursor.drag': 'Drag', 'cursor.open': 'Open', 'cursor.close': 'Close', 'cursor.write': 'Write',
    'foot.contact': 'Contact', 'claim.1': 'Dark', 'claim.2': 'first.', 'claim.3': 'Then', 'claim.4': 'colour.',
    imprint: 'Imprint', privacy: 'Privacy', 'foot.time': 'Salzburg',
    words: ['Everything has a surface.', 'I design it.'],
    wordsTall: ['Everything', 'has a surface.', 'I design it.'],
    // (the version for phones: js/phone.js)
    'nav.projects': 'Projects', 'nav.me': 'About me', 'card.prev': 'Previous project',
    'me.text': 'I’m a {who|UI and UX designer}, specialised in building {scale|scalable} {product|digital products} and {ui|interface design}. On the side, I do {cut|video editing}, {photo|photography} and {ads|advertising}.',
    // (the version for large screens: js/desk.js, js/cv.js)
    'me.lead': 'I’m a UI and UX designer, specialised in building scalable digital products and interface design.',
    'me.now': 'Now at', 'me.side': 'On the side', 'me.sides': 'Video editing, photography, advertising', 'me.way': 'My way here',
    'nav.cv': 'CV', 'cv.title': 'Curriculum vitae', 'cv.save': 'Download PDF', 'cv.today': 'today',
    'cv.work': 'Experience', 'cv.school': 'Education', 'cv.langs': 'Languages', 'cv.skills': 'What I do', 'cv.tools': 'Tools', 'cv.loves': 'Interests',
    'love.ads': 'Advertising', 'love.chess': 'Chess', 'love.gym': 'Gym',
    'hello.title': 'Contact', dark: 'Dark mode',
    'hello.write': 'Write an email',
  },
  de: {
    skip: 'Zu den Arbeiten',
    loader: 'Beton wird gegossen',
    'nav.work': 'Arbeiten', 'nav.about': 'Über mich', 'nav.contact': 'Kontakt',
    'nav.top': 'Jacob Weissenbäck, nach oben',
    'sound.on': 'Ton an', 'sound.off': 'Ton aus',
    menu: 'Menü', close: 'Schließen',
    'gate.1': 'Jeder Raum', 'gate.2': 'hat einen Klang',
    'gate.on': 'Mit Klang eintreten', 'gate.off': 'In Stille eintreten',
    'hero.what': 'UI / UX Designer', 'hero.where': 'Salzburg, Österreich', 'hero.mine': 'Mein Portfolio',
    scroll: 'Scrollen', 'scroll.more': ' und hinabsteigen',
    'work.title': 'Ausgewählte Arbeiten', 'projects.all': 'Alle Projekte',
    'view.project': 'Projekt ansehen', cover: 'Projektbild',
    earth: 'Und was darunter liegt.',
    whatido: 'Was ich mache',
    'band.0': 'Was ich mache', 'band.1': 'Was ich liebe', 'band.2': 'Was ich gestalte', 'band.3': 'Was ich suche', 'band.4': 'Was mich antreibt', 'band.5': 'Wonach ich strebe',
    'band.6': 'Mein Handwerk', 'band.7': 'Meine Leidenschaft', 'band.8': 'Mein Antrieb',
    'skill.0': 'UI / UX Design', 'skill.1': 'Produktdesign', 'skill.2': 'Grafikdesign', 'skill.3': 'Webdesign',
    'skill.4': 'Videografie', 'skill.5': 'Videoschnitt', 'skill.6': 'Fotografie', 'skill.7': 'Motion Design',
    'cat.UI / UX Design': 'UI / UX Design', 'cat.Video Editing': 'Videoschnitt', 'cat.Photography': 'Fotografie',
    year: 'Jahr: ', 'years.all': 'Alle Jahre',
    'filter.all': 'Alle', 'filter.ux': 'UI / UX', 'filter.film': 'Film', 'filter.photo': 'Fotografie',
    'turn.scroll': 'Scrollen zum Drehen', 'turn.swipe': 'Wischen zum Drehen',
    'room.kicker': 'Ausgewählte Arbeit', 'room.back': 'Zurück', 'room.view': 'Projekt ansehen', 'project.next': 'Nächstes Projekt',
    'project.soon': 'Ein paar Worte zu diesem Projekt folgen hier bald.',
    'walk.scroll': 'Scrollen zum Gehen', 'walk.swipe': 'Wischen zum Gehen', 'esc.leave': 'Esc zum Verlassen',
    'cursor.view': 'Ansehen', 'cursor.drag': 'Ziehen', 'cursor.open': 'Öffnen', 'cursor.close': 'Schließen', 'cursor.write': 'Schreiben',
    'foot.contact': 'Kontakt', 'claim.1': 'Erst', 'claim.2': 'Dunkel.', 'claim.3': 'Dann', 'claim.4': 'Farbe.',
    imprint: 'Impressum', privacy: 'Datenschutz', 'foot.time': 'Salzburg',
    words: ['Alles hat eine Oberfläche.', 'Ich gestalte sie.'],
    wordsTall: ['Alles hat', 'eine Oberfläche.', 'Ich gestalte sie.'],
    'nav.projects': 'Projekte', 'nav.me': 'Über mich', 'card.prev': 'Vorheriges Projekt',
    'me.text': 'Ich bin {who|UI- und UX-Designer} und spezialisiere mich auf die Entwicklung {scale|skalierbarer} {product|digitaler Produkte} und {ui|Interface-Design}. Nebenbei mache ich noch {cut|Videoschnitt}, {photo|Fotografie} und {ads|Advertising}.',
    'me.lead': 'Ich bin UI- und UX-Designer und spezialisiere mich auf die Entwicklung skalierbarer digitaler Produkte und Interface-Design.',
    'me.now': 'Aktuell bei', 'me.side': 'Nebenbei', 'me.sides': 'Videoschnitt, Fotografie, Advertising', 'me.way': 'Mein Weg',
    'nav.cv': 'Lebenslauf', 'cv.title': 'Lebenslauf', 'cv.save': 'PDF herunterladen', 'cv.today': 'heute',
    'cv.work': 'Berufserfahrung', 'cv.school': 'Ausbildung', 'cv.langs': 'Sprachen', 'cv.skills': 'Was ich mache', 'cv.tools': 'Werkzeuge', 'cv.loves': 'Interessen',
    'love.ads': 'Advertising', 'love.chess': 'Schach', 'love.gym': 'Gym',
    'hello.title': 'Kontakt', dark: 'Dark Mode',
    'hello.write': 'E-Mail schreiben',
  },
};

const KEY = 'jw-lang';
// what was chosen before; else English
let lang = (() => {
  try { const s = localStorage.getItem(KEY); if (s === 'en' || s === 'de') return s; } catch (e) { /* private mode */ }
  return 'en';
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
