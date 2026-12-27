// My curriculum vitae, in one place: the page of the large version (js/desk.js, #cv) and
// the sheet for the PDF (cv/print.html) are both written from it. Words are { en, de }, or
// one text for both. The newest comes first.
//   from, to   'year-month'; without "to" it goes on until today
//   apart      true: its steps have nothing to do with each other, no line joins them
//   note       what stands beside the place instead of dates (may be left out)
//   study      true: a degree; its dates stand beside the place
//   sub        what stands under the role, before the dates (may be left out)
//   grade      of a degree
//   text       what I did there, a list for each language (may be left out)
const cross = { en: 'Austrian Red Cross', de: 'Österreichisches Rotes Kreuz' }, intern = 'Information Technology';
export const CV = [
  { at: 'Websline', steps: [
    { from: '2027-01', role: 'UI / UX Design Professional' },
    { from: '2026-03', to: '2026-12', role: 'Junior UI / UX Designer',
      text: { en: ['High-fidelity prototyping', 'Building and developing a scalable design system', 'Bridge between design and development', 'AI integration in workflows'],
        de: ['High-Fidelity Prototyping', 'Aufbau und Entwicklung eines skalierbaren Designsystems', 'Brücke zwischen Design und Development', 'KI-Integration in Workflows'] } },
    { from: '2025-09', to: '2026-02', role: 'UI / UX Design Trainee',
      text: { en: ['Onboarding', 'Started reworking the design system', 'First projects of my own', 'Getting to know the workflow'], de: ['Einarbeitung', 'Beginn der Überarbeitung des Designsystems', 'Erste eigene Projekte', 'Kennenlernen des Workflows'] } },
  ] },
  { at: { en: 'University of Salzburg', de: 'Universität Salzburg' }, study: true, steps: [
    { from: '2022-10', to: '2025-09', role: 'BSc', sub: { en: 'Digitalisation – Innovation – Society', de: 'Digitalisierung – Innovation – Gesellschaft' }, grade: { en: 'Grade 1.4', de: 'Note 1,4' },
      text: { en: ['Grade 1.4 with distinction', 'Scholarship awarded', 'Focus on human-computer interaction and design', 'Focus on geoinformatics'], de: ['Note 1,4 mit Auszeichnung', 'Stipendium erhalten', 'Schwerpunkt Human-Computer Interaction und Design', 'Schwerpunkt Geoinformatik'] } },
  ] },
  { at: { en: 'Internships', de: 'Praktika' }, apart: true, note: { en: 'Alongside my education', de: 'Neben meiner Ausbildung' }, steps: [
    { from: '2023-08', to: '2023-08', role: intern, sub: cross,
      text: { en: ['Digital design', 'Maintaining the database of vehicles and equipment'], de: ['Digitales Design', 'Pflege der Fahrzeug- und Geräte-Datenbank'] } },
    { from: '2019-08', to: '2019-08', role: intern, sub: cross,
      text: { en: ['Digital design', 'Data synchronisation and data entry in the staff database'], de: ['Digitales Design', 'Datensynchronisation und Datenerfassung in der Mitarbeiterdatenbank'] } },
  ] },
];
// my life in years, beside the CV of the large version. Only years in which something happened.
//   job        the station it belongs to: number of the place in CV, number of its step
//   part       what belongs together: one line joins it, from its beginning to its end
//   apart      true: done meanwhile; it branches off that line
export const LIFE = [
  { year: 2027, part: 'work', text: 'UI / UX Design Professional', job: '0 0' },
  { year: 2026, part: 'work', text: 'Junior UI / UX Designer', job: '0 1' },
  { year: 2025, part: 'work', text: { en: 'Joined Websline', de: 'Einstieg bei Websline' }, job: '0 2' },
  { year: 2025, part: 'study', text: { en: 'Finished university', de: 'Studium abgeschlossen' }, job: '1 0' },
  { year: 2023, part: 'study', text: { en: 'Second internship', de: 'Zweites Praktikum' }, job: '2 0', apart: true },
  { year: 2022, part: 'study', text: { en: 'Started university', de: 'Studium begonnen' }, job: '1 0' },
  { year: 2021, part: 'school', text: { en: 'Finished high school', de: 'Matura' } },
  { year: 2019, part: 'school', text: { en: 'First internship', de: 'Erstes Praktikum' }, job: '2 1', apart: true },
  { year: 2013, part: 'school', text: { en: 'Started high school', de: 'Gymnasium begonnen' } },
  { year: 2003, text: { en: 'Born', de: 'Geboren' } },
];
// what only the PDF has: what I did at Websline all in all, the degree in short, school,
// what I can do, languages (the tools are those of js/tools.js)
export const DONE = { en: ['High-fidelity prototyping', 'AI integration in workflows', 'Bridge between design and development', 'Independent design of B2B products', 'Web design'],
  de: ['High-Fidelity Prototyping', 'KI-Integration in Workflows', 'Brücke zwischen Design und Development', 'Selbstständiges Design von B2B-Produkten', 'Webdesign'] };
export const DEGREE = { en: ['Grade 1.4 with distinction', 'Scholarship awarded', 'Focus: HCI, geoinformatics'], de: ['Note 1,4 mit Auszeichnung', 'Stipendium erhalten', 'Schwerpunkte: HCI, Geoinformatik'] };
export const SCHOOL = { at: 'BG/BRG Seekirchen', from: '2013-09', to: '2021-07', role: 'Matura' };
export const SKILLS = { en: ['UX Design', 'UI Design', 'Design Systems', 'Figma', 'Product Design', 'Web Design', 'Web Development', 'Video Editing', 'Videography', 'Photo Editing', 'Photography', 'Digital Transformation'],
  de: ['UX Design', 'UI Design', 'Designsysteme', 'Figma', 'Produktdesign', 'Webdesign', 'Webentwicklung', 'Videoschnitt', 'Videografie', 'Fotobearbeitung', 'Fotografie', 'Digitale Transformation'] };
export const LANGUAGES = [
  [{ en: 'German', de: 'Deutsch' }, { en: 'Native', de: 'Muttersprache' }],
  [{ en: 'English', de: 'Englisch' }, { en: 'Fluent', de: 'Fließend' }],
  [{ en: 'French', de: 'Französisch' }, { en: 'Good', de: 'Gute Kenntnisse' }],
  [{ en: 'Russian', de: 'Russisch' }, { en: 'Basic', de: 'Grundkenntnisse' }],
];
export const said = (v, lang) => (typeof v === 'string' ? v : v?.[lang] ?? v?.en ?? '');
const count = (s) => { const [y, m] = s.split('-'); return y * 12 + +m - 1; };
const dates = {};
const day = (s, lang) => (dates[lang] ??= new Intl.DateTimeFormat(lang === 'de' ? 'de-AT' : 'en-GB', { month: 'short', year: 'numeric' })).format(new Date(+s.slice(0, 4), s.slice(5) - 1, 1));
// "Sept 2025 – now"; a single month only once
export function span({ from, to }, lang, t) {
  return from === to ? day(from, lang) : `${day(from, lang)} – ${to ? day(to, lang) : t('cv.today')}`;
}
// "10 months", "1 year 2 months": how long it lasted, or lasts by now
export function lasted({ from, to }, t) {
  const now = new Date(), n = (to ? count(to) : now.getFullYear() * 12 + now.getMonth()) - count(from) + 1;
  const say = (k, v) => (v ? `${v} ${t(k).split('|')[+(v > 1)]}` : '');
  return n < 1 ? '' : [say('cv.year', Math.floor(n / 12)), say('cv.month', n % 12)].filter(Boolean).join(' ');
}
// what stands beside a place: from the first step there until now, or the dates of a degree, or its note
export const since = ({ steps, study, note }, lang, t) => (note ? said(note, lang) : study ? span(steps[0], lang, t) : steps[0].to ? '' : span({ from: steps.at(-1).from }, lang, t));
