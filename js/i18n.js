// The words of the page, in English and in German. An element names its words by key:
// data-i18n (its text), data-i18n-aria (its label) and data-i18n-alt (what a picture shows). The choice of the language is
// remembered.

export const STRINGS = {
  en: {
    // (what search engines show, and build/pages.mjs writes)
    'page.title': 'Jacob Weissenbäck, UI/UX Designer in Salzburg | Portfolio', 'page.name': 'Jacob Weissenbäck, UI/UX Designer in Salzburg',
    'page.text': 'Portfolio of Jacob Weissenbäck, UI/UX designer from Salzburg, Austria: digital products, interface design, design systems, video and photography.',
    'page.short': 'Digital products, interface design, design systems, video and photography. Projects, CV and contact.',
    'page.who': 'UI/UX designer from Salzburg, Austria, specialised in scalable digital products and interface design.',
    'page.image': 'The name Jacob Weissenbäck in large black letters, a drop of liquid glass bending some of them',
    skip: 'Skip to work',
    'nav.contact': 'Contact',
    menu: 'Menu', close: 'Close',
    'hero.what': 'UI / UX Designer', 'hero.where': 'Salzburg, Austria',
    'work.title': 'A closer look', 'projects.all': 'All projects',
    whatido: 'What I do',
    'band.6': 'My craft', 'band.7': 'My passion', 'band.8': 'My drive',
    'skill.0': 'UI / UX Design', 'skill.1': 'Product Design', 'skill.2': 'Graphic Design', 'skill.3': 'Web Design',
    'skill.4': 'Videography', 'skill.5': 'Video Editing', 'skill.6': 'Photography', 'skill.7': 'Motion Design',
    'cat.UI / UX Design': 'UI / UX Design', 'cat.Video Editing': 'Video', 'cat.Photography': 'Photo',
    'filter.all': 'All', 'filter.ux': 'UI / UX', 'filter.film': 'Video', 'filter.photo': 'Photo',
    'room.back': 'Back', 'room.view': 'View project', 'project.next': 'Next project',
    'project.soon': 'A few words about this project will follow here soon.',
    'cursor.view': 'View',
    imprint: 'Imprint', privacy: 'Privacy',
    'me.alt': 'Portrait of Jacob Weissenbäck, UI/UX designer from Salzburg', 'work.by': 'by Jacob Weissenbäck', 'work.picture': 'picture',
    'nav.projects': 'Projects', 'nav.me': 'About me', 'card.prev': 'Previous project',
    'me.text': 'I’m a {who|UI and UX designer}, specialised in building {scale|scalable} {product|digital products} and {ui|interface design}. On the side, I do {cut|video editing}, {photo|photography} and {ads|advertising}.',
    'me.lead': 'I’m a UI and UX designer, specialised in building scalable digital products and interface design.',
    'nav.cv': 'CV', 'cv.title': 'Curriculum vitae', 'cv.save': 'Download PDF', 'cv.today': 'now', 'cv.month': 'month|months', 'cv.year': 'year|years',
    'love.ads': 'Advertising', 'love.chess': 'Chess', 'love.gym': 'Gym',
    'hello.title': 'Contact', dark: 'Dark mode',
    'hello.write': 'Write an email',
  },
  de: {
    'page.title': 'Jacob Weissenbäck, UI/UX Designer in Salzburg | Portfolio', 'page.name': 'Jacob Weissenbäck, UI/UX Designer in Salzburg',
    'page.text': 'Portfolio von Jacob Weissenbäck, UI/UX Designer aus Salzburg: digitale Produkte, Interface-Design, Designsysteme, Video und Fotografie.',
    'page.short': 'Digitale Produkte, Interface-Design, Designsysteme, Video und Fotografie. Projekte, Lebenslauf und Kontakt.',
    'page.who': 'UI/UX Designer aus Salzburg, spezialisiert auf skalierbare digitale Produkte und Interface-Design.',
    'page.image': 'Der Name Jacob Weissenbäck in großen schwarzen Buchstaben, ein Tropfen aus flüssigem Glas verbiegt einige davon',
    skip: 'Zu den Arbeiten',
    'nav.contact': 'Kontakt',
    menu: 'Menü', close: 'Schließen',
    'hero.what': 'UI / UX Designer', 'hero.where': 'Salzburg, Österreich',
    'work.title': 'Einblicke', 'projects.all': 'Alle Projekte',
    whatido: 'Was ich mache',
    'band.6': 'Mein Handwerk', 'band.7': 'Meine Leidenschaft', 'band.8': 'Mein Antrieb',
    'skill.0': 'UI / UX Design', 'skill.1': 'Produktdesign', 'skill.2': 'Grafikdesign', 'skill.3': 'Webdesign',
    'skill.4': 'Videografie', 'skill.5': 'Videoschnitt', 'skill.6': 'Fotografie', 'skill.7': 'Motion Design',
    'cat.UI / UX Design': 'UI / UX Design', 'cat.Video Editing': 'Video', 'cat.Photography': 'Foto',
    'filter.all': 'Alle', 'filter.ux': 'UI / UX', 'filter.film': 'Video', 'filter.photo': 'Foto',
    'room.back': 'Zurück', 'room.view': 'Projekt ansehen', 'project.next': 'Nächstes Projekt',
    'project.soon': 'Ein paar Worte zu diesem Projekt folgen hier bald.',
    'cursor.view': 'Ansehen',
    imprint: 'Impressum', privacy: 'Datenschutz',
    'me.alt': 'Porträt von Jacob Weissenbäck, UI/UX-Designer aus Salzburg', 'work.by': 'von Jacob Weissenbäck', 'work.picture': 'Bild',
    'nav.projects': 'Projekte', 'nav.me': 'Über mich', 'card.prev': 'Vorheriges Projekt',
    'me.text': 'Ich bin {who|UI- und UX-Designer} und spezialisiere mich auf die Entwicklung {scale|skalierbarer} {product|digitaler Produkte} und {ui|Interface-Design}. Nebenbei mache ich noch {cut|Videoschnitt}, {photo|Fotografie} und {ads|Advertising}.',
    'me.lead': 'Ich bin UI- und UX-Designer und spezialisiere mich auf die Entwicklung skalierbarer digitaler Produkte und Interface-Design.',
    'nav.cv': 'Lebenslauf', 'cv.title': 'Lebenslauf', 'cv.save': 'PDF herunterladen', 'cv.today': 'heute', 'cv.month': 'Monat|Monate', 'cv.year': 'Jahr|Jahre',
    'love.ads': 'Advertising', 'love.chess': 'Schach', 'love.gym': 'Gym',
    'hello.title': 'Kontakt', dark: 'Dark Mode',
    'hello.write': 'E-Mail schreiben',
  },
};

const KEY = 'jw-lang';
// /en/ is English; everywhere else what was chosen before, else German
const inEnglish = () => /^\/en(\/|$)/.test(location.pathname);
let lang = (() => {
  try { if (inEnglish() || localStorage.getItem(KEY) === 'en') return 'en'; } catch (e) { /* private mode, or no browser at all */ }
  return 'de';
})();
const listeners = [];

export const getLang = () => lang;
export const t = (key) => STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
// a discipline, as the projects name it in English, in the chosen language
export const cat = (name) => t(`cat.${name}`);
// what a picture of a project shows, for search engines and screen readers
export const altOf = (p, n) => `${p.title}, ${cat(p.discipline)} ${t('work.by')}${n > 1 ? `, ${t('work.picture')} ${n}` : ''}`;
// called with the new language whenever it changes
export const onLang = (fn) => { listeners.push(fn); };

export function setLang(next) {
  if (next === lang || !STRINGS[next]) return;
  lang = next;
  try { localStorage.setItem(KEY, next); } catch (e) { /* private mode */ }
  apply();
  for (const fn of listeners) fn(lang);
}

// each language has an address of its own, / and /en/. It changes with the language, and
// nothing is loaded again
export function keepAddress() {
  const put = () => { const path = lang === 'en' ? '/en/' : '/'; if (location.pathname !== path) history.replaceState(history.state, '', path + location.search + location.hash); };
  put();
  onLang(put);
  // (a step back may lead to the address of the other one)
  addEventListener('popstate', put);
}

// lay the chosen language over the page
export function apply(root = document) {
  document.documentElement.lang = lang;
  for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of root.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.dataset.i18nAria));
  for (const el of root.querySelectorAll('[data-i18n-alt]')) el.alt = t(el.dataset.i18nAlt);
  // (the legal notes open in the language of the page)
  for (const a of root.querySelectorAll('a[href*="legal.html"]')) a.setAttribute('href', a.getAttribute('href').replace(/\.html(\?en)?/, lang === 'en' ? '.html?en' : '.html'));
}
