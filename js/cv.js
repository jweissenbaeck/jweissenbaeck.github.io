// My curriculum vitae, in one place: the page of the large version (js/desk.js, #cv) and
// the sheet for the PDF (cv/print.html) are both written from it. Words are { en, de }, or
// one text for both. The newest comes first.
//   from, to   'year-month'; without "to" it goes on until today
//   up         true: a step up from the one below it
//   text       what I did there, a list for each language (may be left out)
const cross = { en: 'Austrian Red Cross', de: 'Österreichisches Rotes Kreuz' }, intern = { en: 'IT Internship', de: 'IT-Praktikum' };
export const CV = [
  { at: 'Websline', where: 'Salzburg', steps: [
    { from: '2027-01', role: 'UI / UX Design Professional', up: true },
    { from: '2026-03', to: '2026-12', role: 'Junior UI / UX Designer', up: true,
      text: { en: ['High-fidelity prototyping', 'Building and developing a scalable design system', 'Bridge between design and development', 'AI integration in workflows'],
        de: ['High-Fidelity Prototyping', 'Aufbau und Entwicklung eines skalierbaren Design Systems', 'Brücke zwischen Design und Development', 'KI-Integration in Workflows'] } },
    { from: '2025-09', to: '2026-02', role: 'UI / UX Design Trainee' },
  ] },
  { at: cross, where: 'Salzburg', steps: [
    { from: '2023-08', to: '2023-08', role: intern,
      text: { en: ['Digital design', 'Maintaining the database of vehicles and equipment'], de: ['Digital Design', 'Pflege der Fahrzeug- und Geräte-Datenbank'] } },
    { from: '2019-08', to: '2019-08', role: intern,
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
// "Promoted after 6 months": how long the step below it lasted
export function risen(steps, i, t) {
  const last = steps[i + 1];
  return steps[i].up && last ? t('cv.up').replace('#', count(last.to) - count(last.from) + 1) : '';
}
// "Salzburg, since Sep 2025"
export const since = ({ where, steps }, lang, t) => [said(where, lang), steps[0].to ? '' : `${t('cv.since')} ${day(steps.at(-1).from, lang)}`].filter(Boolean).join(', ');
