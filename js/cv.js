// My curriculum vitae, in one place: the page of the large version (js/desk.js, #cv) and
// the sheet for the PDF (cv/print.html) are both written from it. Words are { en, de }, or
// one text for both. The newest comes first.
//   from, to   'year-month'; without "to" it goes on until today
//   apart      true: its steps have nothing to do with each other, no line joins them
//   study      true: a degree; its dates stand beside the place
//   sub        what stands under the role, before the dates (may be left out)
//   grade      of a degree
//   text       what I did there, a list for each language (may be left out)
const cross = { en: 'Austrian Red Cross', de: 'Österreichisches Rotes Kreuz' }, intern = { en: 'IT Internship', de: 'IT-Praktikum' };
export const CV = [
  { at: 'Websline', where: 'Salzburg', steps: [
    { from: '2027-01', role: 'UI / UX Design Professional' },
    { from: '2026-03', to: '2026-12', role: 'Junior UI / UX Designer',
      text: { en: ['High-fidelity prototyping', 'Building and developing a scalable design system', 'Bridge between design and development', 'AI integration in workflows'],
        de: ['High-Fidelity Prototyping', 'Aufbau und Entwicklung eines skalierbaren Design Systems', 'Brücke zwischen Design und Development', 'KI-Integration in Workflows'] } },
    { from: '2025-09', to: '2026-02', role: 'UI / UX Design Trainee' },
  ] },
  { at: { en: 'University of Salzburg', de: 'Universität Salzburg' }, study: true, steps: [
    { from: '2022-10', to: '2025-09', role: 'BSc', sub: { en: 'Digitalisation – Innovation – Society', de: 'Digitalisierung – Innovation – Gesellschaft' }, grade: { en: 'Grade 1.4', de: 'Note 1,4' },
      text: { en: ['Grade 1.4 with distinction', 'Scholarship awarded'], de: ['Note 1,4 mit Auszeichnung', 'Stipendium erhalten'] } },
  ] },
  { at: { en: 'Internships', de: 'Praktika' }, apart: true, steps: [
    { from: '2023-08', to: '2023-08', role: intern, sub: cross,
      text: { en: ['Digital design', 'Maintaining the database of vehicles and equipment'], de: ['Digital Design', 'Pflege der Fahrzeug- und Geräte-Datenbank'] } },
    { from: '2019-08', to: '2019-08', role: intern, sub: cross,
      text: { en: ['Digital design', 'Data synchronisation and data entry in the staff database'], de: ['Digital Design', 'Datensynchronisation und Datenerfassung in der Mitarbeiterdatenbank'] } },
  ] },
];
export const said = (v, lang) => (typeof v === 'string' ? v : v?.[lang] ?? v?.en ?? '');
const count = (s) => { const [y, m] = s.split('-'); return y * 12 + +m - 1; };
const day = (s, lang) => new Intl.DateTimeFormat(lang === 'de' ? 'de-AT' : 'en-GB', { month: 'short', year: 'numeric' }).format(new Date(+s.slice(0, 4), s.slice(5) - 1, 1));
// "Sep 2025 – today"; a single month only once; "from Jan 2027" while that is still to come
export function span({ from, to }, lang, t) {
  const now = new Date();
  if (count(from) > now.getFullYear() * 12 + now.getMonth()) return `${t('cv.from')} ${day(from, lang)}`;
  return from === to ? day(from, lang) : `${day(from, lang)} – ${to ? day(to, lang) : t('cv.today')}`;
}
// is this where I am at the moment?
export function isNow({ from, to }) {
  const now = new Date(), n = now.getFullYear() * 12 + now.getMonth();
  return count(from) <= n && (!to || count(to) >= n);
}
// "10 months", "1 year 2 months": how long it lasted, or lasts by now
export function lasted({ from, to }, t) {
  const now = new Date(), n = (to ? count(to) : now.getFullYear() * 12 + now.getMonth()) - count(from) + 1;
  const say = (k, v) => (v ? `${v} ${t(k).split('|')[+(v > 1)]}` : '');
  return n < 1 ? '' : [say('cv.year', Math.floor(n / 12)), say('cv.month', n % 12)].filter(Boolean).join(' ');
}
// "Salzburg, since Sep 2025"; for a degree its dates
export const since = ({ where, steps, study }, lang, t) => (study ? span(steps[0], lang, t) : [said(where, lang), steps[0].to ? '' : `${t('cv.since')} ${day(steps.at(-1).from, lang)}`].filter(Boolean).join(', '));
